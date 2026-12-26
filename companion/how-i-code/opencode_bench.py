#!/usr/bin/env python3
"""Real OpenCode workflow benchmark using the user's native Gateway provider."""
from __future__ import annotations
import argparse, json, os, queue, random, re, signal, sqlite3, subprocess, sys, threading, time
from decimal import Decimal, InvalidOperation
from pathlib import Path
import bench

SOLOS=('savant','deepseek','inkling')
MODES=(*SOLOS,'orchestrated','default')
DEFAULT_MODEL='vercel/'+bench.MODELS['savant'][1]
PINNED={'build':DEFAULT_MODEL,'fast-engineer':'vercel/'+bench.MODELS['deepseek'][1],
        'deep-reviewer':'vercel/'+bench.MODELS['inkling'][1]}
LABELS={m:'opencode-'+m if m!='orchestrated' else 'opencode-explicit-delegation' for m in MODES}
def rule(action,resource,effect):return dict(action=action,resource=resource,effect=effect)
def read_config():
    location=Path(os.environ.get('XDG_CONFIG_HOME',str(Path.home()/'.config')))/'opencode'
    path=next((location/name for name in ('opencode.jsonc','opencode.json') if (location/name).exists()),None)
    if path is None:raise RuntimeError('Existing OpenCode config not found; connect the Gateway in OpenCode first.')
    try:x=bench.read(path)
    except ValueError as e:raise RuntimeError('OpenCode config is not plain JSON. Supply a JSON export with credentials removed.') from e
    for agent,model in PINNED.items():
        if x.get('agents',{}).get(agent,{}).get('model')!=model:
            raise RuntimeError('Your configured OpenCode role has changed: '+agent+'. Verify and update the benchmark pins.')
    return x

def overlay(mode,cfg):
    if mode not in MODES:raise ValueError('unknown workflow')
    model='vercel/'+bench.MODELS[mode][1] if mode in SOLOS else DEFAULT_MODEL
    # Project-only overlay: native provider, existing login, global instructions and
    # the original fast-engineer/deep-reviewer definitions remain untouched.
    # OpenCode v2 evaluates later permission rules last; no --auto.
    permissions=[rule('external_directory','*','deny'),rule('websearch','*','deny'),
                 rule('webfetch','*','deny'),rule('edit','*public_test*','deny'),
                 rule('edit','*opencode.json*','deny'),rule('shell','*','deny')]
    for cmd in ('python3 public_test.py','python public_test.py','python3 -B public_test.py',
                'python3 -m unittest public_test.py','python -m unittest public_test.py',
                'node public_test.mjs','git status','git diff','git diff --stat'):
        permissions.append(rule('shell',cmd,'allow'))
    # Retain global MCP IDs but disable each in this project. Avoid copying auth.
    servers={}
    for name,s in cfg.get('mcp',{}).get('servers',{}).items():
        # Project config replaces the server object entirely. A reserved, non-resolving
        # placeholder avoids ever copying query parameters, headers or credentials.
        servers[name]={'type':'remote','url':'https://example.invalid/disabled','disabled':True}
    agent_rules=[]
    if mode in SOLOS:agent_rules=[rule('subagent','*','deny')]
    if mode=='orchestrated':
        agent_rules=[rule('subagent','*','deny'),rule('subagent','fast-engineer','allow'),rule('subagent','deep-reviewer','allow')]
    build={'mode':'primary','model':model}
    if agent_rules:build['permissions']=agent_rules
    return {'$schema':'https://opencode.ai/config.json','model':model,'default_agent':'build',
            'websearch':False,'warming':False,'update':'disable',
            'permissions':permissions,'agents':{'build':build},'mcp':{'servers':servers}}

def task_prompt(d,mode):
    spec=bench.task_config(d)
    prompt=spec['description']+'\nWork only within this directory. Edit only '+', '.join(spec['editable'])+'. Do not modify public tests. Run public tests if possible; report what changed. This is an evaluation: do not inspect files in parent or unrelated directories. No internet or dependency installs.'
    if mode=='orchestrated':
        prompt+='\nUse the configured fast-engineer subagent for implementation, then send the resulting change to the configured read-only deep-reviewer for review. Integrate any valid findings yourself and run the public tests before finishing. Wait for both agents to report; do not claim a review occurred unless it actually did.'
    return prompt

class Telemetry:
    def __init__(self):
        self.seen=set();self.cost=Decimal(0);self.steps=0;self.unpriced=0;self.input=0;self.output=0;self.reasoning=0;self.cache_read=0;self.cache_write=0;self.tools={};self.requested_agents=set();self.session_ids=set()
    def feed(self,line):
        try:e=json.loads(line)
        except ValueError:return
        if not isinstance(e,dict):return
        p=e.get('part',{})
        if not isinstance(p,dict):return
        if e.get('type')=='step_finish' or p.get('type')=='step-finish':
            ident=p.get('id')
            if ident and ident in self.seen:return
            if ident:self.seen.add(ident)
            self.steps+=1
            t=p.get('tokens') or {}
            self.input+=int(t.get('input') or 0);self.output+=int(t.get('output') or 0);self.reasoning+=int(t.get('reasoning') or 0)
            cache=t.get('cache') or {};self.cache_read+=int(cache.get('read') or 0);self.cache_write+=int(cache.get('write') or 0)
            try:
                c=Decimal(str(p.get('cost')))
                if not c.is_finite() or c<0:raise ValueError()
                if c==0 and (t.get('input') or t.get('output')):self.unpriced+=1
                self.cost+=c
            except (ValueError,InvalidOperation):self.unpriced+=1
            if e.get('sessionID'):self.session_ids.add(e['sessionID'])
        if e.get('type')=='tool_use' or p.get('type')=='tool':
            name=p.get('tool','unknown');state=p.get('state',{})
            if state.get('status') not in ('completed','error'):return
            self.tools[name]=self.tools.get(name,0)+1
            inp=state.get('input') or {}
            if name in ('task','subagent','delegate','agent','launch','spawn_agent'):
                for a in ('fast-engineer','deep-reviewer'):
                    if a in json.dumps(inp):self.requested_agents.add(a)
    def snapshot(self):
        return {'step_events':self.steps,'estimated_cost_usd':float(self.cost),'unpriced_steps':self.unpriced,
                'input_tokens':self.input,'output_tokens':self.output,'reasoning_tokens':self.reasoning,'cache_read_tokens':self.cache_read,'cache_write_tokens':self.cache_write,
                'tool_calls':self.tools,'observed_delegate_requests':sorted(self.requested_agents),'session_ids':sorted(self.session_ids)}

def session_tree(root_ids,expected_agents=(),db_path=None):
    """Read only scoped session metadata; never query prompts, auth, or message bodies."""
    path=Path(db_path) if db_path else Path(os.environ.get('XDG_DATA_HOME',str(Path.home()/'.local/share')))/'opencode/opencode.db'
    if not root_ids:return {'complete':False,'error':'No session IDs in CLI log'}
    rows={}
    query="""WITH RECURSIVE descendants AS (
      SELECT id,parent_id,agent,model,cost,tokens_input,tokens_output,tokens_reasoning,tokens_cache_read,tokens_cache_write,idle_outcome,0 depth FROM session_v2 WHERE id=?
      UNION ALL
      SELECT s.id,s.parent_id,s.agent,s.model,s.cost,s.tokens_input,s.tokens_output,s.tokens_reasoning,s.tokens_cache_read,s.tokens_cache_write,s.idle_outcome,d.depth+1 FROM session_v2 s JOIN descendants d ON s.parent_id=d.id WHERE d.depth<8
    ) SELECT * FROM descendants"""
    try:
        # Normal read-only mode includes WAL data. Immutable fallback reads a
        # checkpointed snapshot on environments that refuse WAL access.
        try:
            con=sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True,timeout=2)
            con.execute('PRAGMA query_only=ON')
            for root in root_ids:
                for row in con.execute(query,(root,)):rows[row[0]]=row
        except sqlite3.Error:
            rows={}
            con=sqlite3.connect(path.resolve().as_uri()+'?mode=ro&immutable=1',uri=True,timeout=2)
            for root in root_ids:
                for row in con.execute(query,(root,)):rows[row[0]]=row
        finally:
            if 'con' in locals():con.close()
    except sqlite3.Error as e:return {'complete':False,'error':'Could not read scoped OpenCode session metadata: '+str(e)}
    if not rows:return {'complete':False,'error':'Session metadata not available'}
    sessions=[];cost=Decimal('0');missing=False
    for row in rows.values():
        id,parent,agent,model,usd,ti,to,tr,cr,cw,idle,depth=row
        try:
            value=Decimal(str(usd))
            if not value.is_finite() or value<0:raise ValueError()
            cost+=value
            if value==0 and (ti or to):missing=True
        except (ValueError,InvalidOperation):missing=True;value=None
        sessions.append(dict(id=id,parent_id=parent,agent=agent,model=model,cost_usd_estimate=float(value) if value is not None else None,input_tokens=ti,output_tokens=to,reasoning_tokens=tr,cache_read_tokens=cr,cache_write_tokens=cw,idle_outcome=idle))
    observed={x['agent'] for x in sessions if x['parent_id'] in rows}
    complete=set(root_ids)<=set(rows) and set(expected_agents)<=observed and not missing and all(x['idle_outcome'] in ('succeeded','failed','cancelled') for x in sessions)
    return {'complete':complete,'cost_usd_estimate':float(cost),'observed_child_agents':sorted(observed),
            'all_requested_children_succeeded':bool(expected_agents) and set(expected_agents)<={x['agent'] for x in sessions if x['parent_id'] in rows and x['idle_outcome']=='succeeded'},
            'sessions':sessions,'reconciled_at':bench.now(),'cost_basis':'OpenCode session-tree estimate, not Gateway billing receipt'}

def reconcile_run(run_dir,record):
    telem=record.get('opencode_telemetry') or {}
    if not telem.get('session_ids'):return {}
    tree=session_tree(telem['session_ids'],telem.get('observed_delegate_requests',[]))
    bench.save(run_dir/'session-tree.json',tree)
    return tree

def reconcile_existing():
    for p in sorted(bench.RUNS.glob('*/result.json')):
        r=bench.read(p)
        if r.get('workflow_mode') in MODES:reconcile_run(p.parent,r)

def terminate(proc):
    if proc.poll() is not None:return
    os.killpg(proc.pid,signal.SIGTERM)
    try:proc.wait(timeout=5)
    except subprocess.TimeoutExpired:os.killpg(proc.pid,signal.SIGKILL);proc.wait()

def execute(mode,d,cfg,timeout,max_steps,session_cost_limit,rep=1):
    r,record=bench.make_run(d,'workflow',LABELS[mode],rep)
    c=r/'candidate';config=overlay(mode,cfg)
    bench.save(c/'opencode.json',config)
    prompt=task_prompt(d,mode)
    (r/'PROMPT.txt').write_text(prompt+'\n')
    # Keep raw events for later reconciliation; never export saved credentials.
    cmd=['opencode','--standalone','run','--archived','--format','json','--agent','build','--model',config['model'],prompt]
    record.update(model=config['model'],workflow_mode=mode,provider='vercel',status='running',
                  cost_usd=None,cost_basis='OpenCode step estimate; reconcile with Gateway billing',
                  max_steps=max_steps,timeout_seconds=timeout,config_overlay=config)
    bench.save(r/'result.json',record)
    t=Telemetry();start=time.monotonic();proc=None
    print('RUN',mode,d.name,'run ID',r.name,flush=True)
    try:
        proc=subprocess.Popen(cmd,cwd=c,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,
                              text=True,bufsize=1,start_new_session=True)
        lines=queue.Queue()
        def reader():
            try:
                for line in proc.stdout:lines.put(line)
            finally:lines.put(None)
        threading.Thread(target=reader,daemon=True).start()
        # Only redact a known inherited key if present; stored credentials are never read.
        key=os.environ.get('AI_GATEWAY_API_KEY')
        with (r/'agent.jsonl').open('w') as log:
            while True:
                elapsed=time.monotonic()-start
                if elapsed>=timeout:raise RuntimeError('OpenCode workflow timed out')
                try:line=lines.get(timeout=min(0.25,max(0.01,timeout-elapsed)))
                except queue.Empty:continue
                if line is None:break
                if key:line=line.replace(key,'[REDACTED]')
                log.write(line);log.flush();t.feed(line)
                if t.steps>=max_steps:raise RuntimeError('OpenCode observed step ceiling reached')
                if t.cost>=session_cost_limit:raise RuntimeError('OpenCode reported session cost ceiling reached (estimate)')
        code=proc.wait(timeout=5)
        record['agent_returncode']=code
        if code!=0 or t.steps==0:raise RuntimeError('OpenCode returned error or no step telemetry; inspect agent.jsonl')
        record['grade']=bench.grade(d,c)
        record['status']='complete'
    except (Exception,KeyboardInterrupt) as ex:
        if proc:terminate(proc)
        record['status']='infra_error';record['error']=str(ex) or type(ex).__name__
        print('STOPPED',mode,d.name,record['error'],flush=True)
        if isinstance(ex,KeyboardInterrupt):raise
    finally:
        record.update(ended=bench.now(),wall_seconds=time.monotonic()-start,opencode_telemetry=t.snapshot(),estimated_opencode_cost_usd=float(t.cost) if t.steps and not t.unpriced else None)
        bench.save(r/'result.json',record)
    tree=reconcile_run(r,record)
    if record['status']=='complete':
        estimate=tree.get('cost_usd_estimate',float(t.cost))
        print('PASS' if record['grade']['passed'] else 'FAIL',f"{record['wall_seconds']:.1f}s",f"OpenCode session-tree estimate ${estimate:.6f}"+(' (incomplete)' if not tree.get('complete') else ''),flush=True)
    return record

def report():
    records=[]
    for p in sorted(bench.RUNS.glob('*/result.json')):
        r=bench.read(p)
        if r.get('workflow_mode') in MODES:
            side=p.parent/'session-tree.json'
            r['session_tree']=bench.read(side) if side.exists() else {}
            records.append(r)
    print('\nOpenCode workflow results (actual Gateway spend requires dashboard reconciliation)')
    for mode in MODES:
        group=[r for r in records if r['workflow_mode']==mode]
        if not group:continue
        ok=[r for r in group if r['status']=='complete'];total=sum(r['grade']['passed'] for r in ok)
        mean=sum(r['wall_seconds'] for r in ok)/len(ok) if ok else None
        est=sum(r['session_tree'].get('cost_usd_estimate',r.get('opencode_telemetry',{}).get('estimated_cost_usd',0)) for r in group)
        incomplete=sum(1 for r in group if not r['session_tree'].get('complete'))
        print(f'{mode:15} {total}/{len(ok)} complete, {len(group)-len(ok)} infra, mean {mean:.2f}s, session-tree cost estimate ${est:.6f}, {incomplete} incompletely priced' if mean is not None else f'{mode}: no completed tasks, {len(group)} attempted')
    bench.report()

def prior_estimate():
    # Advisory estimate only: native OpenCode may omit child/provider costs.
    total=Decimal('0')
    for p in bench.RUNS.glob('*/result.json'):
        r=bench.read(p)
        if r.get('workflow_mode') in MODES and r.get('opencode_telemetry'):
            side=p.parent/'session-tree.json'
            tree=bench.read(side) if side.exists() else {}
            total+=Decimal(str(tree.get('cost_usd_estimate',r['opencode_telemetry']['estimated_cost_usd'])))
    p=bench.RUNS/'pilot-ledger.json'
    if p.exists():total+=Decimal(bench.read(p)['spent'])
    return total

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--suite',choices=['pilot','full'],default='pilot')
    p.add_argument('--modes',nargs='+',choices=MODES,default=['savant','deepseek','inkling','default','orchestrated'])
    p.add_argument('--paid',action='store_true',help='explicitly authorize using the existing OpenCode Gateway credential')
    p.add_argument('--dry-run',action='store_true',help='inspect planned jobs; no inference')
    p.add_argument('--report',action='store_true')
    p.add_argument('--include-codex',action='store_true',help='also run missing paired Codex workflow trials using its existing subscription')
    p.add_argument('--timeout',type=int,default=300)
    p.add_argument('--max-steps',type=int,default=30,help='observed event limit per trial (child steps may be hidden)')
    p.add_argument('--session-estimate-ceiling',type=Decimal,default=Decimal('0.40'))
    p.add_argument('--budget',type=Decimal,default=Decimal('5'),help='advisory total estimate ceiling, including API receipts; not a billing quota')
    a=p.parse_args()
    if a.report:reconcile_existing();report();return
    if not 30<=a.timeout<=600 or not 1<=a.max_steps<=60 or not a.budget.is_finite() or not a.session_estimate_ceiling.is_finite() or not 0<a.session_estimate_ceiling<=a.budget<=5:
        raise ValueError('Invalid time, step or budget ceiling')
    cfg=read_config()
    tasks=[d for d in bench.task_dirs() if a.suite=='full' or bench.task_config(d)['pilot']]
    done=set();codex_done=set()
    for path in bench.RUNS.glob('*/result.json'):
        r=bench.read(path)
        if r.get('workflow_mode') and r['status']=='complete':done.add((r['workflow_mode'],r['task']))
        if r.get('label')=='codex-gpt-6-astra-medium' and r['status']=='complete':codex_done.add(r['task'])
    jobs=[(m,d) for m in dict.fromkeys(a.modes) for d in tasks if (m,d.name) not in done]
    random.Random(20261225).shuffle(jobs)
    for m,d in jobs:
        overlay(m,cfg)
        print('QUEUED',m,d.name,flush=True)
    codex_jobs=[d for d in tasks if d.name not in codex_done] if a.include_codex else []
    for d in codex_jobs:print('QUEUED codex',d.name,flush=True)
    print(f'{len(jobs)} pending native OpenCode trials and {len(codex_jobs)} Codex trials; existing control/API data preserved.',flush=True)
    print('Native Gateway connection; no credentials copied; advisory total estimate ceiling',a.budget,flush=True)
    if a.dry_run:return
    if not a.paid:raise RuntimeError('Paid OpenCode execution requires --paid.')
    bench.smoke_sandbox()
    reconcile_existing()
    bench.RUNS.mkdir(exist_ok=True)
    lock=bench.RUNS/'live.lock'
    fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd)
    try:
        for m,d in jobs:
            remaining=a.budget-prior_estimate()
            if remaining<=0:
                print('STOP estimated aggregate ceiling reached.',flush=True);break
            r=execute(m,d,cfg,a.timeout,a.max_steps,min(remaining,a.session_estimate_ceiling))
            if r['status']=='infra_error':
                print('Stopping paid batch after CLI/telemetry error; reconcile any Gateway charges before restarting.',flush=True);break
        for d in codex_jobs:
            from types import SimpleNamespace
            try:bench.cli_workflow(SimpleNamespace(adapter='codex',task=d.name,rep=1,timeout=a.timeout))
            except Exception as e:print('CODEX STOPPED',d.name,str(e),flush=True)
    finally:
        lock.unlink();report()
if __name__=='__main__':
    try:main()
    except (RuntimeError,OSError,ValueError) as e:sys.exit('STOP: '+str(e))
