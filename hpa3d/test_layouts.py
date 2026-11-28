import unittest,math
from layouts import build_layout,build_base_layout
from model import pos
class LayoutTests(unittest.TestCase):
 def test_mass_reserve_and_cost_partition(self):
  for key in ['pusher','tractor']:
   m=build_layout(key);base=build_base_layout(key);l=m['mass_properties']
   self.assertAlmostEqual(l['reserve_unallocated'],base['mass_properties']['reserve_unallocated'])
   self.assertAlmostEqual(m['flight_mass'],sum(x['mass'] for x in m['parts'])+l['reserve_unallocated']+2)
   self.assertAlmostEqual(sum(x['mass'] for x in m['cost_bom']),m['flight_mass']-60)
   self.assertEqual(len({x['id'] for x in m['cost_bom']}),len(m['cost_bom']))
   self.assertTrue(all(x['unitPrice'] is None for x in m['cost_bom']))
   self.assertGreater(m['flight_mass'],base['flight_mass'])
 def test_front_bearing_races_and_balls_remain_on_shaft(self):
  parts={p['id']:p for p in build_layout('tractor')['parts']}
  for index,x in enumerate([-.3,.8,1.75],1):
   p=parts[f'bearing-front-{index}'];center=pos(x,0,1.85)
   rings=[it for it in p['items'] if it['kind']=='ring']
   self.assertEqual(len(rings),2)
   for ring in rings:
    self.assertLess(math.dist(ring['center'],center),1e-9)
   for ball in [it for it in p['items'] if it['kind']=='sphere']:
    self.assertAlmostEqual(ball['center'][2],center[2])
    self.assertAlmostEqual(math.hypot(ball['center'][0]-center[0],ball['center'][1]-center[1]),.032)
   self.assertNotIn('rotation_rate',p,'bearing housings must stay fixed')
 def test_bearing_feet_connect_to_supports(self):
  m=build_layout('tractor');p={v['id']:v for v in m['parts']};rods=p['front-support']['items']
  for i in range(1,4):
   for foot in [x['b'] for x in p[f'bearing-front-{i}']['items'] if x['kind']=='rod']:
    def on_segment(r):
     a,b=r['a'],r['b'];v=[y-x for x,y in zip(a,b)];u=sum((f-x)*d for f,x,d in zip(foot,a,v))/sum(x*x for x in v)
     return -.0001<=u<=1.0001 and math.dist(foot,[x+u*d for x,d in zip(a,v)])<1e-6
    self.assertTrue(any(on_segment(r) for r in rods),foot)
  self.assertGreater(abs(p['coupling-front']['cg'][0]-p['bearing-front-2']['cg'][0]),.1)
  self.assertAlmostEqual(p['front-support']['mass'],p['front-support']['tube_length']*1600*math.pi/4*(.016**2-.0148**2)+.18)
 def test_common_bearing_mounts_connect(self):
  for layout in ['pusher','tractor']:
   p={x['id']:x for x in build_layout(layout)['parts']};ends=[it['a'] for it in p['drive-bearing-mounts']['items']]
   for id in ['bearing-upper','bearing-jack']:
    for it in p[id]['items']:
     if it['kind']=='rod':self.assertTrue(any(math.dist(it['b'],end)<1e-8 for end in ends))
 def test_pitot_clear_of_disk_and_old_probe_removed(self):
  for key in ['pusher','tractor']:
   p={v['id']:v for v in build_layout(key)['parts']};tip=p['pitot-wing']['tip_report']
   self.assertGreater(math.hypot(tip[1],tip[2]-1.85),1.36+.5)
   self.assertFalse(any(x.get('a')==pos(-.22,-.16,.77) for x in p['instruments']['items']))
   self.assertEqual(p['instruments']['mass'],.22)
 def test_wheel_branch_same_both_layouts(self):
  a,b=build_layout(),build_layout('tractor');pa={v['id']:v for v in a['parts']};pb={v['id']:v for v in b['parts']}
  for id in ['wheel-clutch','wheel-driver','wheel-chain','wheel-freewheel','wheel-guard','wheel-mounts']:
   self.assertEqual(pa[id],pb[id]);self.assertGreater(pa[id]['mass'],0)
  self.assertEqual(a['wheel_drive']['ratio'],a['wheel_drive']['driver_teeth']/a['wheel_drive']['driven_teeth'])
  self.assertGreater(a['wheel_drive']['chain_length'],2)
 def test_front_supports_clear_of_prop(self):
  p={v['id']:v for v in build_layout('tractor')['parts']};plane=pos(-.4,0,1.85)[2]
  for it in p['front-support']['items']:
   for k in ['a','b']:self.assertLess(it[k][2]+it['radius'],plane-.05)
 def test_new_mounts_clear_head_torso(self):
  p={x['id']:x for x in build_layout('tractor')['parts']}
  bodies=[x for x in p['pilot']['items'] if x['kind']=='sphere'][:2]
  for id in ['front-support','drive-bearing-mounts','wheel-mounts']:
   for rod in p[id]['items']:
    if rod['kind']!='rod':continue
    for body in bodies:
     radii=[v+rod['radius'] for v in body['scale']]
     a=[(v-c)/r for v,c,r in zip(rod['a'],body['center'],radii)];d=[(b-a)/r for a,b,r in zip(rod['a'],rod['b'],radii)]
     u=max(0,min(1,-sum(x*y for x,y in zip(a,d))/sum(x*x for x in d)))
     self.assertGreater(sum((x+u*y)**2 for x,y in zip(a,d)),1,id)
 def test_shapes_finite_and_ids_unique(self):
  for key in ['pusher','tractor']:
   m=build_layout(key);ids=[p['id'] for p in m['parts']];self.assertEqual(len(ids),len(set(ids)))
   for p in m['parts']:
    self.assertGreater(p['mass'],0);self.assertEqual(len(p['cg']),3)
    for it in p['items']:
     for k in ['a','b','center','vertices']:
      if k in it:self.assertTrue(all(math.isfinite(x) for x in it[k]))
if __name__=='__main__':unittest.main()
