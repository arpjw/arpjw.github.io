import unittest, math, random
from score import summarize
class Hidden(unittest.TestCase):
    def test_reference(self):
        rng=random.Random(731)
        rows=[(rng.random(),rng.randrange(2),rng.random()*4) for _ in range(41)]
        s=sum(w for p,y,w in rows)
        for rs in [rows, reversed(rows), iter(rows)]:
            got=summarize(rs)
            self.assertEqual(got['count'],41)
            self.assertAlmostEqual(got['weight'],s)
            self.assertAlmostEqual(got['brier'],sum(w*(p-y)**2 for p,y,w in rows)/s)
            self.assertAlmostEqual(got['bias'],sum(w*(p-y) for p,y,w in rows)/s)
    def test_zero_weights(self):
        self.assertEqual(summarize([(1,0,0),(0,1,0)]),dict(count=2,weight=0.0,brier=None,bias=None))
    def test_invalid(self):
        for row in [(float('nan'),1,1),(1,0,float('inf')),(-.1,0,1),(1.1,0,1),(.5,2,1),(.5,0,-1),(.5,float('nan'),1)]:
            with self.subTest(row=row),self.assertRaises(ValueError):summarize([row])
if __name__=='__main__':unittest.main()
