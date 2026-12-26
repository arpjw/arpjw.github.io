import unittest
from shards import missing_shards
class Public(unittest.TestCase):
    def test_tail(self):self.assertEqual(missing_shards(5,2,{}),[(0,0,2),(1,2,4),(2,4,5)])
    def test_valid(self):self.assertEqual(missing_shards(2,2,{'0':{'start':0,'end':2,'checksum':'abc'}}),[])
if __name__=='__main__':unittest.main()
