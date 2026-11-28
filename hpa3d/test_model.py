"""Geometry consistency tests: run python3 -m unittest test_model.py."""
import math,unittest
from model import build_model,wing
from wing_planform import AREA

class ModelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.model=build_model()
    def test_portal_clears_pilot_head_and_torso(self):
        parts={p['id']:p for p in self.model['parts']}
        volumes=[item for item in parts['pilot']['items'] if item['kind']=='sphere'][:2]
        for body in volumes:
            for rod in parts['boom']['items']:
                if rod['kind']!='rod':continue
                radii=[v+max(rod['radius'],rod['radius2']) for v in body['scale']]
                a=[(v-c)/r for v,c,r in zip(rod['a'],body['center'],radii)]
                d=[(b-a)/r for a,b,r in zip(rod['a'],rod['b'],radii)]
                u=max(0,min(1,-sum(x*y for x,y in zip(a,d))/sum(x*x for x in d)))
                self.assertGreater(sum((x+u*y)**2 for x,y in zip(a,d)),1)
    def test_primary_dimensions(self):
        self.assertEqual(self.model['span'],24)
        self.assertAlmostEqual(AREA,self.model['area'])
        self.assertAlmostEqual(wing(12,.25,0)[0]-wing(-12,.25,0)[0],24)
    def test_meshes_and_explosion_vectors(self):
        ids=[p['id'] for p in self.model['parts']];self.assertEqual(len(ids),len(set(ids)))
        for part in self.model['parts']:
            self.assertEqual(len(part['explode']),3)
            self.assertTrue(any(abs(v)>0 for v in part['explode']))
            for item in part['items']:
                if item['kind']=='mesh':
                    verts=item['vertices'];indices=item['indices']
                    self.assertEqual(len(verts)%3,0);self.assertEqual(len(indices)%3,0)
                    self.assertTrue(all(math.isfinite(v) for v in verts))
                    self.assertLess(max(indices),len(verts)//3);self.assertGreaterEqual(min(indices),0)
    def test_symmetric_wing(self):
        for y in [0,1,4,8,12]:
            a,b=wing(y,.6,.03),wing(-y,.6,.03)
            self.assertAlmostEqual(a[0],-b[0]);self.assertEqual(a[1:],b[1:])
    def test_shared_panel_edges(self):
        # A common quarter-chord datum across panels prevents unintended offsets.
        for y in [0,4,8,12]:
            p=wing(y,.25,0)
            self.assertAlmostEqual(p[1],2)
            self.assertAlmostEqual(p[2],3.875-1.6)
if __name__=='__main__':unittest.main()
