#!/usr/bin/env python3
"""Dependency-free controlled benchmark and workflow replay recorder."""
from __future__ import annotations
import argparse, csv, datetime, hashlib, json, os, platform, random, re, shutil, subprocess, sys, tempfile, time, urllib.request, urllib.error, uuid, signal
from decimal import Decimal
from pathlib import Path

ROOT=Path(__file__).resolve().parent
TASKS=ROOT/'tasks'
RUNS=ROOT/'runs'
GATEWAY='https://ai-gateway.vercel.sh/v1'
LOCAL='http://127.0.0.1:11435/v1'
MODELS={
    'savant':('gateway','subquadratic/subq-savant-1.5'),
    'deepseek':('gateway','deepseek/deepseek-v4.1-flash-1214-ultrafast'),
    'inkling':('gateway','thinkingmachines/inkling-2-small'),
    'qwen':('local','qwen3:4b-instruct-2507-q4_K_M'),
    'qwen2b':('local','qwen3.5:2b'),
    'qwen35':('local','qwen3.5:4b'),
}
MAX_OUT=3072
MAX_BYTES=18000
SYSTEM='You are a coding engineer. Follow the specification exactly. Return only one JSON object mapping each edited filename to its COMPLETE replacement source code string. Do not return tests, markdown, explanations, or paths not listed as editable. You have no external tools. Preserve the specified API.'
def read(p): return json.loads(p.read_text())
def save(p,x):
    p.parent.mkdir(parents=True,exist_ok=True)
    tmp=p.with_suffix(p.suffix+'.tmp')
    tmp.write_text(json.dumps(x,indent=2,default=str)+'\n');tmp.replace(p)
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def task_dirs(): return sorted(p for p in TASKS.iterdir() if p.is_dir())
def task_by_id(id):
    matches=[p for p in task_dirs() if p.name==id]
    if not matches:raise ValueError('unknown task: '+id)
    return matches[0]
def runtime():
    def ver(cmd):
        try:return subprocess.check_output(cmd,text=True,stderr=subprocess.DEVNULL,timeout=5).strip()
        except Exception:return None
    return dict(platform=platform.platform(),machine=platform.machine(),python=platform.python_version(),node=ver(['node','--version']),os=ver(['sw_vers','-productVersion']))
def fingerprint(d):
    h=hashlib.sha256()
    for p in sorted(d.rglob('*')):
        if p.is_file() and '__pycache__' not in p.parts:
            h.update(str(p.relative_to(d)).encode()+b'\0'+p.read_bytes())
    return h.hexdigest()
def suite_hash():return fingerprint(TASKS)
def task_config(d):return read(d/'task.json')
def valid_candidate(p):
    return p.is_file() and not p.is_symlink() and p.stat().st_size<=65536
def grade(d,candidate,hidden=True,trusted=False):
    """Copy only permitted files. Execute tests from pristine benchmark sources."""
    spec=task_config(d)
    ext='py' if spec['language']=='python' else 'mjs'
    with tempfile.TemporaryDirectory(prefix='stackbench-grade-') as t:
        w=Path(t).resolve()
        for name in spec['editable']:
            p=candidate/name
            if not valid_candidate(p):
                return dict(passed=False,kind='invalid_candidate',output='Missing, symlinked or oversized editable file: '+name)
            shutil.copyfile(p,w/name)
        shutil.copyfile(d/'starter'/f'public_test.{ext}',w/f'public_test.{ext}')
        if hidden:shutil.copyfile(d/f'hidden_test.{ext}',w/f'hidden_test.{ext}')
        results={}
        for kind in (['public','hidden'] if hidden else ['public']):
            test=f'{kind}_test.{ext}'
            exe=[sys.executable,'-B','-s','-E',test] if ext=='py' else ['node',test]
            if not trusted:
                if sys.platform!='darwin' or not shutil.which('sandbox-exec'):
                    raise RuntimeError('Generated-code grading requires macOS sandbox-exec. Use a disposable Mac runner; no unsandboxed fallback.')
                # Block network, changes outside the ephemeral grader and all home-file reads.
                profile='(version 1) (allow default) (deny network*) (deny file-write*) (deny file-read* (subpath '+json.dumps(str(Path.home().resolve()))+'))'
                # Grading temp directories normally live outside home.
                if w.is_relative_to(Path.home().resolve()):raise RuntimeError('Grading temp must be outside home')
                exe=['sandbox-exec','-p',profile]+exe
            try:
                ret=subprocess.run(exe,cwd=w,env={'PATH':os.environ.get('PATH','/usr/bin:/bin'),'HOME':str(w),'TMPDIR':str(w),'LANG':'en_US.UTF-8'},text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=20)
                out=ret.stdout[-3000:]
                if not trusted and ('sandbox-exec:' in out or ret.returncode in (126,127)):
                    raise RuntimeError('Grader infrastructure failed: '+out)
                results[kind]=dict(passed=ret.returncode==0,returncode=ret.returncode,output=out)
            except subprocess.TimeoutExpired:results[kind]=dict(passed=False,returncode=None,output='test timed out')
        return dict(passed=all(v['passed'] for v in results.values()),checks=results)
def make_run(d,mode,label,rep):
    id=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S')+'-'+uuid.uuid4().hex[:8]
    r=RUNS/id;r.mkdir(parents=True)
    shutil.copytree(d/'starter',r/'candidate')
    info=dict(run_id=id,track=mode,label=label,task=d.name,rep=rep,started=now(),suite_hash=suite_hash(),hardware=runtime(),status='prepared')
    save(r/'result.json',info)
    return r,info
def candidate_prompt(d,candidate):
    spec=task_config(d)
    files={p.name:p.read_text() for p in sorted(candidate.iterdir()) if p.is_file()}
    return spec['description']+'\nEditable files: '+', '.join(spec['editable'])+'\nCurrent files (JSON):\n'+json.dumps(files,ensure_ascii=False)
def apply(d,candidate,text):
    # Some models wrap otherwise valid JSON in a code fence; strip exactly one wrapper.
    s=text.strip()
    match=re.fullmatch(r'```(?:json)?\s*\n(.*?)\n```',s,re.S)
    if match:s=match.group(1)
    x=json.loads(s)
    if not isinstance(x,dict) or not x or set(x)-set(task_config(d)['editable']):raise ValueError('response must map permitted filenames to source strings')
    if not all(isinstance(v,str) and len(v.encode())<=65536 for v in x.values()):raise ValueError('invalid source')
    for k,v in x.items():(candidate/k).write_text(v)
def req(url,payload=None,key=None,timeout=120):
    headers={'Content-Type':'application/json'}
    if key:headers['Authorization']='Bearer '+key
    # Prevent accidental proxy routing of the offline endpoint.
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs):raise RuntimeError('Unexpected HTTP redirect')
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()) if url.startswith(LOCAL) else urllib.request.build_opener(NoRedirect())
    request=urllib.request.Request(url,data=json.dumps(payload).encode() if payload is not None else None,headers=headers)
    with opener.open(request,timeout=timeout) as response:
        return json.load(response)
def quote_models():
    data=req(GATEWAY+'/models',timeout=20)
    return {x['id']:x for x in data['data']}
def reservation(model,model_list,body):
    row=model_list.get(model)
    if not row:raise RuntimeError('Model not in live gateway catalog: '+model)
    p=row.get('pricing') or {}
    try:
        # Vercel's current REST catalog uses input/output (USD per token).
        # Keep the legacy prompt/completion pair for backward compatibility.
        if 'input' in p or 'output' in p:
            pin=Decimal(str(p['input']));pout=Decimal(str(p['output']))
        else:
            pin=Decimal(str(p['prompt']));pout=Decimal(str(p['completion']))
        if not all(x.is_finite() and x>=0 for x in (pin,pout)):raise ValueError()
    except Exception as e:raise RuntimeError(f'Cannot verify token pricing for {model}; refusing paid request') from e
    max_out=body.get('max_tokens',MAX_OUT)
    if type(max_out) is not int or not 1<=max_out<=32768:
        raise ValueError('max_tokens must be an integer from 1 to 32768')
    n=len(json.dumps(body,ensure_ascii=False).encode())
    # Bytes + overhead intentionally overestimate input tokens for these small source files.
    # 2x padding still cannot guarantee provider charges; enforced key quota recommended.
    return Decimal(2)*(Decimal(n+2048)*pin+Decimal(max_out)*pout)
def paid_call(model,body,catalog,key,budget,request_timeout=120):
    p=RUNS/'pilot-ledger.json'
    ledger=read(p) if p.exists() else {'spent':'0','calls':[]}
    if any(c['status']!='complete' for c in ledger['calls']):
        raise RuntimeError('Unreconciled paid attempt. Reconcile gateway ledger before restarting; no automatic retry.')
    spent=Decimal(ledger['spent']); reserve=reservation(model,catalog,body)
    if reserve<=0 or spent+reserve>budget:raise RuntimeError(f'Budget stop: spent {spent}, next padded reservation {reserve}, limit {budget}')
    call=dict(id=uuid.uuid4().hex,started=now(),model=model,reserved=str(reserve),status='pending')
    ledger['calls'].append(call);save(p,ledger)
    data=req(GATEWAY+'/chat/completions',body,key,timeout=request_timeout)
    message=data['choices'][0]['message']
    gateway=(message.get('provider_metadata') or {}).get('gateway') or {}
    charged=gateway.get('gatewayCost',gateway.get('cost',(data.get('usage') or {}).get('cost')))
    if charged is None:raise RuntimeError('Missing gateway cost; reservation remains unresolved. No automatic retry.')
    charge=Decimal(str(charged))
    if not charge.is_finite() or charge<0:raise RuntimeError('Invalid gateway cost')
    call.update(status='complete',generation_id=gateway.get('generationId',data.get('id')),charged=str(charge),routing=gateway.get('routing'))
    ledger['spent']=str(spent+charge);save(p,ledger)
    return data,float(charge)
def execute(label,d,rep,catalog,key,budget,max_out=MAX_OUT,request_timeout=120):
    provider,model=MODELS[label]
    track='controlled' if (max_out,request_timeout)==(MAX_OUT,120) else f'controlled-{max_out}tok-{request_timeout}s'
    r,record=make_run(d,track,label,rep)
    record.update(model=model,provider=provider,max_output_tokens=max_out,request_timeout_seconds=request_timeout,attempts=[],status='running',cost_usd=0.0 if provider=='local' else None)
    save(r/'result.json',record)
    candidate=r/'candidate';started=time.monotonic();feedback=''
    try:
        for step in range(2):
            prompt=candidate_prompt(d,candidate)+feedback
            body=dict(model=model,messages=[dict(role='system',content=SYSTEM),dict(role='user',content=prompt)],max_tokens=max_out,temperature=0,stream=False)
            if len(json.dumps(body).encode())>MAX_BYTES:raise RuntimeError('context byte limit')
            begin=time.monotonic()
            if provider=='gateway':data,cost=paid_call(model,body,catalog,key,budget,request_timeout=request_timeout)
            else:data,cost=req(LOCAL+'/chat/completions',body,timeout=request_timeout),0.0
            elapsed=time.monotonic()-begin
            message=data['choices'][0]['message']
            text=message.get('content') or ''
            attempt=dict(model_seconds=elapsed,usage=data.get('usage',{}),cost_usd=cost,finish_reason=data['choices'][0].get('finish_reason'),generation_id=data.get('id'),routing=(message.get('provider_metadata') or {}).get('gateway',{}).get('routing'))
            (r/f'response-{step+1}.txt').write_text(text)
            record['attempts'].append(attempt)
            record['cost_usd']=sum(x['cost_usd'] for x in record['attempts'])
            save(r/'result.json',record)
            try:
                apply(d,candidate,text)
                check=grade(d,candidate,hidden=False)
                feedback='\nPublic test output from previous attempt (fix if needed):\n'+json.dumps(check)[:3500]
                attempt['public_passed']=check['passed']
                if check['passed']:break
            except (ValueError,TypeError) as ex:
                feedback='\nPrevious response was not a valid edit: '+str(ex)[:200];attempt['public_passed']=False
            finally:save(r/'result.json',record)
        record['grade']=grade(d,candidate)
        record['status']='complete'
    except Exception as ex:
        record['status']='infra_error';record['error']=str(ex)[:2000]
        save(r/'result.json',record)
        raise
    finally:
        record['wall_seconds']=time.monotonic()-started;record['ended']=now();save(r/'result.json',record)
    print(label,d.name,'PASS' if record['grade']['passed'] else 'FAIL',f"{record['wall_seconds']:.1f}s",flush=True)
def smoke_sandbox():
    if sys.platform!='darwin':raise RuntimeError('Live grading needs macOS sandbox-exec')
    d=task_dirs()[0]
    got=grade(d,d/'reference')
    if not got['passed']:raise RuntimeError('Sandbox preflight failed: '+str(got))
def selftest():
    for d in task_dirs():
        # Reference directory intentionally includes only source edits.
        fail=grade(d,d/'starter',trusted=True)
        success=grade(d,d/'reference',trusted=True)
        assert not fail['passed'],f'{d.name}: baseline unexpectedly passes'
        assert success['passed'],f'{d.name}: reference failed {success}'
        print(d.name,'baseline FAIL; reference PASS')
    print('Suite SHA-256:',suite_hash())
def prepare(args):
    d=task_by_id(args.task)
    r,info=make_run(d,'workflow',args.label,args.rep)
    spec=task_config(d)
    prompt=spec['description']+'\nWork only within this directory. Edit only '+', '.join(spec['editable'])+'. Do not modify public tests. Run public tests if possible; report what changed. This is an evaluation: do not inspect files in parent or unrelated directories. No internet or dependency installs.'
    (r/'PROMPT.txt').write_text(prompt+'\n')
    # Give the agent a separately located task directory where hidden tests are absent.
    print('Run ID:',r.name)
    print('Open this folder in your agent:',r/'candidate')
    print('Prompt:',prompt)
    print('After completing, run: python3 bench.py finish',r.name)
    return r,info
def cli_workflow(args):
    import types
    # Only free-local and subscription workflows are automated; no unbounded gateway CLI loops.
    smoke_sandbox()
    labels={'flight':'opencode-flight/qwen3-4b-instruct','codex':'codex-gpt-6-astra-medium'}
    r,record=prepare(types.SimpleNamespace(task=args.task,label=labels[args.adapter],rep=args.rep))
    prompt=(r/'PROMPT.txt').read_text()
    env=os.environ.copy()
    if args.adapter=='flight':
        flight=Path.home()/'.local/share/opencode-flight'
        config=read(flight/'config/opencode/opencode.json')
        if config.get('model')!='flight-local/qwen3-4b-instruct' or (config.get('providers') or {}).get('flight-local',{}).get('settings',{}).get('baseURL')!=LOCAL:
            raise RuntimeError('Flight Mode configuration differs from pinned model or endpoint')
        # Prevent cloud credentials reaching the local standalone adapter.
        env={k:v for k,v in env.items() if k in {'PATH','HOME','SHELL','USER','LOGNAME','LANG','LC_ALL','TMPDIR','TERM'}}
        for k,v in [('CONFIG','config'),('DATA','data'),('STATE','state'),('CACHE','cache')]:
            env['XDG_'+k+'_HOME']=str(flight/v)
        cmd=['opencode','--standalone','run','--archived','--format','json','--model','flight-local/qwen3-4b-instruct',prompt]
        record.update(model='flight-local/qwen3-4b-instruct',cost_usd=0.0)
    else:
        # Uses current authenticated Codex subscription; no forced model override.
        # User explicitly chooses this adapter; no automatic API credit use assumed.
        if os.environ.get('OPENAI_API_KEY'):raise RuntimeError('Unset OPENAI_API_KEY to avoid unintended API billing')
        status=subprocess.run(['codex','login','status'],capture_output=True,text=True,timeout=10)
        if status.returncode or 'chatgpt' not in (status.stdout+status.stderr).lower():raise RuntimeError('Codex ChatGPT subscription login could not be verified; check codex login status')
        cmd=['codex','exec','--json','--ephemeral','--skip-git-repo-check','--sandbox','workspace-write','--web-search','disabled','--no-subagents','--no-read-memories','--ignore-user-config','--model','gpt-6-astra','--effort','medium',prompt]
        record.update(model='gpt-6-astra',effort='medium',cost_usd=None)
    record['status']='running';save(r/'result.json',record)
    t=time.monotonic()
    try:
        with (r/'agent.jsonl').open('w') as log:
            proc=subprocess.Popen(cmd,cwd=r/'candidate',env=env,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
            try:code=proc.wait(timeout=args.timeout)
            except (subprocess.TimeoutExpired,KeyboardInterrupt):
                os.killpg(proc.pid,signal.SIGTERM)
                try:proc.wait(timeout=5)
                except subprocess.TimeoutExpired:os.killpg(proc.pid,signal.SIGKILL);proc.wait()
                raise RuntimeError('Agent exceeded time limit or was interrupted; inspect agent.jsonl')
        record['agent_returncode']=code
        if code!=0:raise RuntimeError('Agent process failed; inspect agent.jsonl')
        record['grade']=grade(task_by_id(args.task),r/'candidate')
        record['status']='complete'
    except Exception as ex:
        record['status']='infra_error';record['error']=str(ex)
        raise
    finally:
        record['wall_seconds']=time.monotonic()-t;record['ended']=now();save(r/'result.json',record)
    print('PASS' if record['grade']['passed'] else 'FAIL')
def finish(args):
    r=(RUNS/args.run).resolve()
    if r.parent!=RUNS.resolve() or not r.is_dir():raise ValueError('invalid run ID')
    record=read(r/'result.json')
    if record['track']!='workflow' or record['status']!='prepared':raise ValueError('not a pending workflow run')
    d=task_by_id(record['task'])
    if record['suite_hash']!=suite_hash():raise ValueError('suite changed')
    if any(x is not None and (not __import__('math').isfinite(x) or x<0) for x in (args.seconds,args.cost)):raise ValueError('seconds and cost must be nonnegative finite numbers')
    smoke_sandbox()
    record.update(status='complete',ended=now(),wall_seconds=args.seconds,wall_seconds_including_manual_overhead=(datetime.datetime.now(datetime.timezone.utc)-datetime.datetime.fromisoformat(record['started'])).total_seconds(),cost_usd=args.cost,usage_notes=args.notes,grade=grade(d,r/'candidate'))
    save(r/'result.json',record)
    print('PASS' if record['grade']['passed'] else 'FAIL')
def report():
    rows=[]
    for p in sorted(RUNS.glob('*/result.json')):
        r=read(p);g=r.get('grade',{});attempts=r.get('attempts',[])
        rows.append(dict(run_id=r['run_id'],track=r['track'],label=r['label'],model=r.get('model',''),task=r['task'],rep=r['rep'],status=r['status'],passed=g.get('passed'),wall_seconds=r.get('wall_seconds'),cost_usd=r.get('cost_usd'),input_tokens=sum(a.get('usage',{}).get('prompt_tokens') or 0 for a in attempts) if attempts and all(a.get('usage',{}).get('prompt_tokens') is not None for a in attempts) else None,output_tokens=sum(a.get('usage',{}).get('completion_tokens') or 0 for a in attempts) if attempts and all(a.get('usage',{}).get('completion_tokens') is not None for a in attempts) else None,attempts=len(attempts) if attempts else None,suite_hash=r['suite_hash']))
    if not rows:print('No runs yet');return
    dest=RUNS/'results.csv'
    with dest.open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
    print('Track / label | solved / completed | infra errors | mean wall (completed) | measured cost')
    for key in sorted({(r['track'],r['label']) for r in rows}):
        group=[r for r in rows if (r['track'],r['label'])==key];ok=[r for r in group if r['status']=='complete'];times=[r['wall_seconds'] for r in ok if r['wall_seconds'] is not None];costs=[r['cost_usd'] for r in group if r['cost_usd'] is not None]
        print(f'{key[0]} / {key[1]} | {sum(r["passed"] is True for r in ok)}/{len(ok)} | {sum(r["status"]=="infra_error" for r in group)} | {round(sum(times)/len(times),2) if times else "n/a"} | {round(sum(costs),6) if costs else "n/a"}'+(' (partial)' if len(costs)!=len(group) else ''))
    print(dest)
def main():
    p=argparse.ArgumentParser(description=__doc__);s=p.add_subparsers(dest='command',required=True)
    s.add_parser('selftest');s.add_parser('list');s.add_parser('report');s.add_parser('preflight')
    prep=s.add_parser('prepare');prep.add_argument('task');prep.add_argument('label');prep.add_argument('--rep',type=int,default=1)
    fin=s.add_parser('finish');fin.add_argument('run');fin.add_argument('--seconds',type=float);fin.add_argument('--cost',type=float);fin.add_argument('--notes',default='')
    run=s.add_parser('run');run.add_argument('--models',nargs='+',choices=MODELS,default=['qwen']);run.add_argument('--suite',choices=['pilot','full'],default='pilot');run.add_argument('--reps',type=int,default=1);run.add_argument('--seed',type=int,default=20261225);run.add_argument('--paid',action='store_true');run.add_argument('--budget',type=Decimal,default=Decimal('5'));run.add_argument('--max-output-tokens',type=int,default=MAX_OUT);run.add_argument('--request-timeout',type=int,default=120)
    cli=s.add_parser('workflow-run');cli.add_argument('adapter',choices=['flight','codex']);cli.add_argument('task');cli.add_argument('--rep',type=int,default=1);cli.add_argument('--timeout',type=int,default=300)
    a=p.parse_args()
    if a.command=='preflight':
        smoke_sandbox(); print('grader sandbox OK')
        local=req(LOCAL+'/models',timeout=10)
        ids=[x['id'] for x in local.get('data',[])]
        print('Flight Mode model IDs:',ids)
        if MODELS['qwen'][1] not in ids:raise RuntimeError('Pinned Flight Mode model is unavailable')
        return
    if a.command=='workflow-run':cli_workflow(a);return
    if a.command=='list':
        for d in task_dirs():
            t=task_config(d);print(d.name,t['title'], '[pilot]' if t['pilot'] else '')
        print('Models:',', '.join(MODELS));return
    if a.command=='selftest':selftest();return
    if a.command=='report':report();return
    if a.command=='prepare':prepare(a);return
    if a.command=='finish':finish(a);return
    if a.reps<1 or not a.budget.is_finite() or not 0<a.budget<=5:raise ValueError('reps >= 1 and pilot budget between 0 and $5')
    if not 1<=a.max_output_tokens<=32768 or not 10<=a.request_timeout<=600:raise ValueError('Output ceiling must be 1–32768 and request timeout 10–600 seconds')
    paid=any(MODELS[m][0]=='gateway' for m in a.models)
    if paid and not a.paid:raise ValueError('Cloud use requires --paid')
    key=os.environ.get('AI_GATEWAY_API_KEY') if paid else None
    if paid and not key:raise ValueError('Set AI_GATEWAY_API_KEY in your terminal; never paste it into benchmark files')
    smoke_sandbox()
    catalog=quote_models() if paid else {}
    if paid:
        # Price all selected models before scheduling.
        for label in a.models:
            if MODELS[label][0]=='gateway':reservation(MODELS[label][1],catalog,{'messages':[],'max_tokens':a.max_output_tokens})
    jobs=[(m,d,n+1) for n in range(a.reps) for d in task_dirs() if a.suite=='full' or task_config(d)['pilot'] for m in a.models]
    random.Random(a.seed).shuffle(jobs)
    RUNS.mkdir(exist_ok=True)
    # Lock across live processes to protect the ledger. Stale lock requires deliberate reconciliation.
    lock=RUNS/'live.lock'
    fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd)
    try:
        for m,d,n in jobs:execute(m,d,n,catalog,key,a.budget,max_out=a.max_output_tokens,request_timeout=a.request_timeout)
    finally:lock.unlink()
    report()
if __name__=='__main__':
    try:main()
    except (ValueError,RuntimeError,OSError,urllib.error.URLError) as ex:
        print('STOP:',ex,file=sys.stderr);sys.exit(1)
