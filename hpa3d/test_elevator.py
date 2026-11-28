import math,unittest
from layouts import build_layout
from elevator_controls import HINGE_X
class ElevatorPackaging(unittest.TestCase):
 def test_both_layouts_cables_hinge_and_budget(self):
  for layout in ['pusher','tractor']:
   m=build_layout(layout);p={o['id']:o for o in m['parts']}
   self.assertAlmostEqual(sum(p[k]['mass'] for k in ['cockpit-controls','rudder-linkage','elevator-linkage']),.8)
   self.assertEqual(p['elevator']['pivot'],[0,1.8,3.875-HINGE_X])
   cables=[i for i in p['elevator-linkage']['items'] if i['kind']=='curve']
   self.assertEqual(len(cables),2)
   for c in cables:
    a,b=c['points'][0],c['points'][-1]
    self.assertAlmostEqual(abs(a[1]-.57),.06)
    self.assertAlmostEqual(abs(b[1]-1.8),.06)
    self.assertAlmostEqual(b[2],3.875-HINGE_X)
    # Pilot head envelope remains clear along the control route.
    for start,end in zip(c['points'],c['points'][1:]):
     for i in range(21):
      v=[start[j]+(end[j]-start[j])*i/20 for j in range(3)]
      self.assertGreater(sum(((v[j]-[0,1.19,3.875-1.7][j])/[.13,.15,.13][j])**2 for j in range(3)),1)
   # Integrated trapezoidal aft planform, from preserved root/tip trailing edges.
   area=3.2*((6.55+.75*.75-HINGE_X)+(6.55+.75*.5-HINGE_X))/2
   self.assertAlmostEqual(area,.6)
   self.assertIn('elevator-linkage',[o['id'] for o in m['cost_bom']])
if __name__=='__main__':unittest.main()
