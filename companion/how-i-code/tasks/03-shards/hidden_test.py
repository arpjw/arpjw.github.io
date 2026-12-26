import unittest,random
from shards import missing_shards
class Hidden(unittest.TestCase):
    def test_corrupt(self):
        m={'0':{'start':0,'end':4,'checksum':'x'},'1':None,'2':{'start':8,'end':10,'checksum':' '},'999':{}}
        self.assertEqual(missing_shards(11,4,m),[(1,4,8),(2,8,11)])
        self.assertEqual(missing_shards(3,9,{'0':{'start':False,'end':3,'checksum':'x'}}),[(0,0,3)])
    def test_dimensions(self):
        for total,size in [(-1,2),(1,0),(1,-2),(True,1),(4,False),(1.5,1)]:
            with self.subTest(total=total,size=size),self.assertRaises(ValueError):missing_shards(total,size,{})
    def test_properties(self):
        for n in range(20):
            for s in range(1,8):
                got=missing_shards(n,s,{})
                self.assertEqual([v for _,a,b in got for v in range(a,b)],list(range(n)))
                self.assertEqual([i for i,_,_ in got],list(range(len(got))))
if __name__=='__main__':unittest.main()
