import unittest
from score import summarize
class Public(unittest.TestCase):
    def test_weighted(self):
        r=summarize([(0,1,3),(1,1,1)])
        self.assertAlmostEqual(r['brier'], .75)
        self.assertAlmostEqual(r['bias'], -.75)
    def test_empty(self):
        self.assertIsNone(summarize([])['brier'])
if __name__=='__main__':unittest.main()
