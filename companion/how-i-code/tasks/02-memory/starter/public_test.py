import unittest
from memory import retrieve
def event(i,s,t,ts,d=False):return dict(id=i,scope=s,text=t,ts=ts,deleted=d)
class Public(unittest.TestCase):
    def test_scope(self):
        a=event('x','a','NOTE',2); b=event('x','b','note',3)
        self.assertEqual(retrieve([a,b],'a','note',5),[a])
    def test_delete(self):
        self.assertEqual(retrieve([event('x','a','a',1),event('x','a','a',2,True)],'a','a',5),[])
if __name__=='__main__':unittest.main()
