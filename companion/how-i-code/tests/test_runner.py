import json, tempfile, unittest
from pathlib import Path
from decimal import Decimal
from unittest.mock import patch
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import bench

class RunnerTests(unittest.TestCase):
    def test_apply_whitelist_and_format(self):
        d=bench.task_dirs()[0]
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            bench.apply(d,root,'{"score.py":"# fixed"}')
            self.assertEqual((root/'score.py').read_text(),'# fixed')
            for data in ['{"../escape":"bad"}','{"score.py":"ok","public_test.py":"bad"}','[]','{"score.py":42}']:
                with self.assertRaises(ValueError):bench.apply(d,root,data)
    def test_budget_stop_before_inference(self):
        model='test/model'
        catalog={model:{'pricing':{'prompt':'0.0001','completion':'0.0001'}}}
        with tempfile.TemporaryDirectory() as td, patch.object(bench,'RUNS',Path(td)), patch.object(bench,'req') as req:
            with self.assertRaises(RuntimeError):bench.paid_call(model,{},catalog,'fake',Decimal('0.01'))
            req.assert_not_called()
    def test_paid_reconcile_success(self):
        model='test/model';cat={model:{'pricing':{'prompt':'0.000001','completion':'0.000001'}}}
        response={'id':'g1','choices':[{'message':{'content':'{}','provider_metadata':{'gateway':{'gatewayCost':'0.042'}}}}]}
        with tempfile.TemporaryDirectory() as td, patch.object(bench,'RUNS',Path(td)),patch.object(bench,'req',return_value=response):
            _,cost=bench.paid_call(model,{},cat,'fake',Decimal('5'))
            self.assertEqual(cost,.042)
            ledger=bench.read(Path(td)/'pilot-ledger.json')
            self.assertEqual(ledger['spent'],'0.042')
            self.assertEqual(ledger['calls'][0]['status'],'complete')
    def test_missing_cost_locks_future_calls(self):
        model='test/model';cat={model:{'pricing':{'prompt':'0.000001','completion':'0.000001'}}}
        response={'choices':[{'message':{'content':'{}'}}]}
        with tempfile.TemporaryDirectory() as td,patch.object(bench,'RUNS',Path(td)),patch.object(bench,'req',return_value=response) as req:
            with self.assertRaises(RuntimeError):bench.paid_call(model,{},cat,'fake',Decimal('5'))
            with self.assertRaises(RuntimeError):bench.paid_call(model,{},cat,'fake',Decimal('5'))
            self.assertEqual(req.call_count,1)
    def test_current_gateway_catalog_pricing(self):
        # Current Gateway REST catalog reports USD/token in input/output.
        body={'messages':[]}
        pricing={'input':'0.000000375','output':'0.0000015','input_cache_read':'0.0000000075'}
        cat={'test/model':{'pricing':pricing}}
        expected=2*(Decimal(len(json.dumps(body).encode())+2048)*Decimal(pricing['input'])+Decimal(bench.MAX_OUT)*Decimal(pricing['output']))
        self.assertEqual(bench.reservation('test/model',cat,body),expected)
    def test_current_gateway_budget_stops_before_inference(self):
        model='test/model'
        cat={model:{'pricing':{'input':'0.0001','output':'0.0001'}}}
        with tempfile.TemporaryDirectory() as td, patch.object(bench,'RUNS',Path(td)), patch.object(bench,'req') as req:
            with self.assertRaisesRegex(RuntimeError,'Budget stop'):bench.paid_call(model,{},cat,'fake',Decimal('0.01'))
            req.assert_not_called()
    def test_invalid_current_pricing_fails_closed(self):
        for pricing in ({'input':'0.0001'},{'input':'NaN','output':'0.0001'},{'input':'-1','output':'0.0001'},{'input':'0.0001','output':'Infinity'}):
            with self.subTest(pricing=pricing),self.assertRaisesRegex(RuntimeError,'Cannot verify token pricing'):
                bench.reservation('test/model',{'test/model':{'pricing':pricing}}, {})
    def test_reservation_uses_requested_token_ceiling(self):
        model='test/model'; cat={model:{'pricing':{'input':'0.000001','output':'0.00001'}}}
        body={'messages':[],'max_tokens':12288}
        expected=2*(Decimal(len(json.dumps(body).encode())+2048)*Decimal('0.000001')+Decimal(12288)*Decimal('0.00001'))
        self.assertEqual(bench.reservation(model,cat,body),expected)
        with tempfile.TemporaryDirectory() as td, patch.object(bench,'RUNS',Path(td)), patch.object(bench,'req') as req:
            with self.assertRaisesRegex(RuntimeError,'Budget stop'):
                bench.paid_call(model,body,cat,'fake',Decimal('0.10'))
            req.assert_not_called()
    def test_invalid_output_ceiling_fails_closed(self):
        model='test/model'; cat={model:{'pricing':{'input':'0.000001','output':'0.00001'}}}
        for n in (0,-1,True,1.5,'12288',65536):
            with self.subTest(n=n), self.assertRaises(ValueError):
                bench.reservation(model,cat,{'max_tokens':n})
    def test_higher_budget_track_and_request(self):
        d=bench.task_by_id('01-brier')
        content=json.dumps({'score.py':(d/'reference'/'score.py').read_text()})
        response={'id':'mock-generation','choices':[{'message':{'content':content},'finish_reason':'stop'}],'usage':{}}
        with tempfile.TemporaryDirectory() as td, patch.object(bench,'RUNS',Path(td)), patch.object(bench,'paid_call',return_value=(response,0.001)) as paid, patch.object(bench,'grade',return_value={'passed':True}):
            bench.execute('savant',d,1,{},'fake',Decimal('5'),max_out=12288,request_timeout=240)
            r=bench.read(next(Path(td).glob('*/result.json')))
            self.assertEqual(r['track'],'controlled-12288tok-240s')
            self.assertEqual(r['max_output_tokens'],12288)
            self.assertEqual(paid.call_args.args[1]['max_tokens'],12288)
            self.assertEqual(paid.call_args.kwargs['request_timeout'],240)
            self.assertEqual(r['status'],'complete')
    def test_no_price_no_spend(self):
        with self.assertRaises(RuntimeError):bench.reservation('missing',{}, {})
    def test_local_is_loopback(self):
        self.assertEqual(bench.LOCAL,'http://127.0.0.1:11435/v1')
if __name__=='__main__':unittest.main()
