import unittest,math
from layouts import build_layout
from model import pos,POD_STATIONS
class RevisionJTests(unittest.TestCase):
 def test_ground_gear_and_mass(self):
  for layout in ['tractor','pusher']:
   m=build_layout(layout);p={o['id']:o for o in m['parts']};w=m['wheel_drive'];cg=m['mass_properties']['known_cg'][0]
   self.assertEqual(w['driven_axle'],'rear');self.assertEqual(w['radius'],.14)
   self.assertAlmostEqual(w['normal_fraction'],(cg-1.1)/1.1)
   self.assertEqual(p['wheel-freewheel']['pivot'],pos(2.2,-.36,.14))
   self.assertEqual(p['wheel-front']['pivot'],pos(1.1,0,.18));self.assertTrue(p['wheel-front']['steerable']);self.assertTrue(p['nose-fork']['steerable'])
   self.assertEqual(p['wheel-rear']['cg'],[2.2,-.65,.14]);self.assertEqual(p['wheel-rear-right']['cg'],[2.2,.65,.14])
   self.assertAlmostEqual(p['wheel-rear-right']['cg'][1]-p['wheel-rear']['cg'][1],w['track'])
   self.assertAlmostEqual(p['canopy']['mass'],m['body_design']['area']*.05+.5)
   self.assertEqual(m['body_design']['drag_credit'],0)
 def test_rudder_horn_and_hinge(self):
  p={o['id']:o for o in build_layout()['parts']}
  self.assertEqual(p['rudder']['pivot'],pos(6.85,0,1.8))
  self.assertEqual(sum(it.get('role')=='rudder_horn' for it in p['rudder']['items']),1)
  self.assertTrue(all(it['kind']!='rod' for it in p['rudder-linkage']['items']))
 def test_body_shape_has_no_radius_overshoot(self):
  self.assertEqual(POD_STATIONS[-1][0],3.4)
  self.assertTrue(all(0<s[2]<=.35 and 0<s[3]<=.55 for s in POD_STATIONS))
  self.assertTrue(all(b[0]>a[0] for a,b in zip(POD_STATIONS,POD_STATIONS[1:])))
if __name__=='__main__':unittest.main()
