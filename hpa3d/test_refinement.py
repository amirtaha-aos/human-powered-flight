import math, unittest
from layouts import build_layout
from refinement import SPEC
from export_aero_geometry import geometry
class RefinementTests(unittest.TestCase):
 def test_mass_ledger_and_bom_both_layouts(self):
  for layout in ['pusher','tractor']:
   m=build_layout(layout,'refined'); s=m['refinement']; ledger=m['mass_properties']
   self.assertAlmostEqual(sum(p['mass'] for p in m['parts'] if p['id'].startswith(('wing-','aileron-'))),s['wingMass'])
   self.assertAlmostEqual(sum(p['mass'] for p in m['parts'] if p['id'].startswith('wire-')),s['wireMass'])
   self.assertAlmostEqual(sum(p['mass'] for p in m['parts'])+ledger['reserve_unallocated']+2,m['flight_mass'])
   self.assertEqual(ledger['reserve_unallocated'],ledger['reference_ledger']['reserve_unallocated'])
   for axis in range(3):self.assertAlmostEqual(sum(p['cg'][axis]*p['mass'] for p in m['parts'])/ledger['known_mass'],ledger['known_cg'][axis])
   byid={p['id']:p for p in m['parts']}
   for row in m['cost_bom']:
    if row['id'] in byid:self.assertEqual(row['mass'],byid[row['id']]['mass'])
 def test_mesh_scaling_and_wires(self):
  m=build_layout('pusher','refined'); parts={p['id']:p for p in m['parts']}
  xs=[it['vertices'][i] for p in m['parts'] if p['id'].startswith('wing-') for it in p['items'] if it['kind']=='mesh' for i in range(0,len(it['vertices']),3)]
  self.assertAlmostEqual(max(xs)-min(xs),32)
  for sign in [-1,1]:
   part=parts['wire-'+str(sign)];it=part['items'][0]
   self.assertAlmostEqual(it['b'][0],sign*10.4);self.assertAlmostEqual(it['radius'],.00175)
   self.assertAlmostEqual(math.dist(it['a'],it['b']),math.hypot(10.4,1.45))
  # Controls and drivetrain retain their clear pilot-space geometry.
  old={p['id']:p for p in build_layout('pusher')['parts']}
  for id in ['pilot','elevator-linkage','cockpit-controls','shaft-1','seat']:
   self.assertEqual(parts[id]['items'],old[id]['items'])
 def test_exported_aerodynamic_geometry(self):
  a=geometry('refined');b=geometry();self.assertEqual(a['span'],32);self.assertEqual(a['area'],28)
  self.assertAlmostEqual(max(v['y'] for v in a['wing'])-min(v['y'] for v in a['wing']),32)
  self.assertEqual(a['cmQuarter'],b['cmQuarter']);self.assertEqual(a['zeroLiftDeg'],b['zeroLiftDeg'])
  for x,y in zip(a['wing'],b['wing']):
   self.assertEqual(x['twist'],y['twist']);self.assertAlmostEqual(x['c'],y['c']*28/b['area']*24/32)
 def test_reference_not_mutated(self):
  b=build_layout('pusher');a=build_layout('pusher','refined');self.assertEqual(b['span'],24);self.assertNotIn('refinement',b)
  self.assertEqual(a['mass_properties']['reference_ledger'],b['mass_properties'])
if __name__=='__main__':unittest.main()
