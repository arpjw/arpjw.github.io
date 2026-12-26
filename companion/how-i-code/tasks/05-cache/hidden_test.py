import unittest
from cache import Cache
class Hidden(unittest.TestCase):
    def test_purge_and_replace(self):
        t=[0];c=Cache(2,lambda:t[0]);c.put('a',0,10);c.put('b',2,1);t[0]=1
        c.put('c',3,10);self.assertEqual(c.get('a'),0);self.assertEqual(c.get('c'),3)
        c.put('a',4,10);self.assertEqual(c.get('c'),3);self.assertEqual(c.get('a'),4)
        c.put('a',5,0);self.assertIsNone(c.get('a'))
    def test_no_renewal(self):
        t=[0];c=Cache(1,lambda:t[0]);c.put('a',42,5);t[0]=4;self.assertEqual(c.get('a'),42)
        t[0]=5;self.assertIsNone(c.get('a'))
    def test_validation(self):
        for v in (0,-1,True,2.5):
            with self.assertRaises(ValueError):Cache(v,lambda:0)
if __name__=='__main__':unittest.main()
