import unittest,copy
from memory import retrieve
def e(i,s,t,ts,d=False):return dict(id=i,scope=s,text=t,ts=ts,deleted=d)
class Hidden(unittest.TestCase):
    def test_scope_and_latest(self):
        x=[e('a','s','old',100),e('b','s','MIX',4),e('a','s','mix',4),e('a','other','bad',999),e('z','s','mix',99,True)]
        before=copy.deepcopy(x)
        self.assertEqual(retrieve(x,'s',' MiX ',2),[x[2],x[1]])
        self.assertEqual(x,before)
    def test_tombstone_and_blank(self):
        x=[e('a','s','x',9),e('a','s','x',1,True),e('b','s','anything',2)]
        self.assertEqual(retrieve(x,'s','  ',9),[x[2]])
    def test_limit(self):
        self.assertEqual(retrieve([e('x','s','yes',4)],'s','y',-1),[])
        self.assertEqual(retrieve([e('x','s','yes',4)],'s','y',0),[])
        self.assertEqual(retrieve([e('x','s','yes',4)],'s','no',2),[])
if __name__=='__main__':unittest.main()
