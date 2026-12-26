import unittest
from cache import Cache
class Public(unittest.TestCase):
    def test_lru(self):
        c=Cache(2,lambda:0);c.put('a',1,10);c.put('b',2,10);c.get('a');c.put('c',3,10)
        self.assertIsNone(c.get('b'));self.assertEqual(c.get('a'),1)
    def test_expiry(self):
        t=[0];c=Cache(1,lambda:t[0]);c.put('a',1,2);t[0]=2;self.assertIsNone(c.get('a'))
if __name__=='__main__':unittest.main()
