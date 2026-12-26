import json, sqlite3, tempfile, unittest, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import opencode_bench as oc
import bench
from decimal import Decimal

class OpenCodeWorkflowTests(unittest.TestCase):
    def setUp(self):
        self.cfg={'mcp':{'servers':{'exa':{'type':'remote','url':'https://example.invalid/?secret=not-to-be-copied','headers':{'Authorization':'example-secret'}}}}}
    def test_solo_uses_native_vercel_and_denies_delegation(self):
        x=oc.overlay('deepseek',self.cfg)
        self.assertEqual(x['model'],'vercel/'+bench.MODELS['deepseek'][1])
        self.assertEqual(x['agents']['build']['permissions'],[oc.rule('subagent','*','deny')])
        self.assertNotIn('providers',x)
        self.assertTrue(x['mcp']['servers']['exa']['disabled'])
        self.assertNotIn('not-to-be-copied',json.dumps(x))
        self.assertNotIn('example-secret',json.dumps(x))
    def test_native_default_and_explicit_orchestration_differ(self):
        default=oc.overlay('default',self.cfg);forced=oc.overlay('orchestrated',self.cfg)
        self.assertEqual(default['model'],forced['model'])
        self.assertNotIn('permissions',default['agents']['build'])
        self.assertIn(oc.rule('subagent','fast-engineer','allow'),forced['agents']['build']['permissions'])
        self.assertIn(oc.rule('subagent','deep-reviewer','allow'),forced['agents']['build']['permissions'])
        d=bench.task_by_id('01-brier')
        self.assertNotIn('Use the configured fast-engineer subagent',oc.task_prompt(d,'default'))
        self.assertIn('Use the configured fast-engineer subagent',oc.task_prompt(d,'orchestrated'))
    def test_parse_step_finish_dedupe_and_cost(self):
        t=oc.Telemetry()
        event={'type':'step_finish','sessionID':'session1','part':{'id':'p1','type':'step-finish','cost':0.0123,'tokens':{'input':100,'output':20,'reasoning':10,'cache':{'read':50,'write':7}}}}
        t.feed(json.dumps(event));t.feed(json.dumps(event))
        self.assertEqual(t.steps,1)
        self.assertEqual(t.cost,Decimal('0.0123'))
        self.assertEqual(t.snapshot()['cache_read_tokens'],50)
        event['part']['id']='p2';event['part']['cost']=0
        t.feed(json.dumps(event))
        self.assertEqual(t.steps,2)
        self.assertEqual(t.unpriced,1)
    def test_delegate_observation_is_not_completion_claim(self):
        t=oc.Telemetry()
        t.feed(json.dumps({'type':'tool_use','part':{'tool':'task','state':{'status':'completed','input':{'subagent_type':'fast-engineer'}}}}))
        self.assertEqual(t.snapshot()['observed_delegate_requests'],['fast-engineer'])
        self.assertEqual(t.snapshot()['tool_calls'],{'task':1})
    def test_session_tree_deduplicates_and_includes_children(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'fake.db'
            c=sqlite3.connect(p)
            c.execute('''CREATE TABLE session_v2 (id TEXT,parent_id TEXT,agent TEXT,model TEXT,cost REAL,tokens_input INT,tokens_output INT,tokens_reasoning INT,tokens_cache_read INT,tokens_cache_write INT,idle_outcome TEXT)''')
            c.executemany('INSERT INTO session_v2 VALUES (?,?,?,?,?,?,?,?,?,?,?)',[
                ('root',None,'build','savant',.001,100,20,0,0,0,'succeeded'),
                ('child1','root','fast-engineer','deepseek',.005,100,20,0,0,0,'succeeded'),
                ('child2','root','deep-reviewer','inkling',.006,100,20,0,0,0,'succeeded'),
                ('unrelated',None,'build','other',99,100,20,0,0,0,'succeeded')])
            c.commit();c.close()
            r=oc.session_tree(['root','child1'],['fast-engineer','deep-reviewer'],db_path=p)
            self.assertTrue(r['complete']);self.assertTrue(r['all_requested_children_succeeded'])
            self.assertAlmostEqual(r['cost_usd_estimate'],.012)
            self.assertEqual(len(r['sessions']),3)
            missing=oc.session_tree(['root'],['missing-agent'],db_path=p)
            self.assertFalse(missing['complete'])
if __name__=='__main__':unittest.main()
