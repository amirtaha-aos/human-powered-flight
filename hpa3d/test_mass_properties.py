import copy
import unittest
from model import build_model
from mass_properties import summarize

class MassLedgerTests(unittest.TestCase):
    def setUp(self):self.model=build_model()
    def test_each_selectable_part_has_mass_and_provenance(self):
        for p in self.model['parts']:
            self.assertGreater(p['mass'],0,p['id'])
            self.assertEqual(len(p['cg']),3)
            self.assertTrue(p['mass_basis'])
            self.assertTrue(p['mass_status'])
    def test_subsystems_are_partitioned_not_double_counted(self):
        parts=self.model['parts']
        self.assertAlmostEqual(sum(p['mass'] for p in parts if p['id'] in ['cockpit-controls','rudder-linkage']),.8)
        self.assertAlmostEqual(sum(p['mass'] for p in parts if p['id'].startswith(('wing-','aileron-'))),12)
        self.assertAlmostEqual(sum(p['mass'] for p in parts if p['id'] in ['tail-h','elevator']),1.6)
        self.assertAlmostEqual(sum(p['mass'] for p in parts if p['id'] in ['tail-v','rudder']),1.2)
        m=self.model['mass_properties']
        self.assertAlmostEqual(m['allocated_empty']+m['reserve_unallocated'],30)
        self.assertAlmostEqual(m['known_mass']+m['reserve_unallocated']+m['equipment_unlocated'],m['total_target'])
        self.assertGreater(m['drive_mass'],m['previous_drive_budget'])
    def test_cg_obeys_translation_and_remains_in_uncertainty_interval(self):
        parts=copy.deepcopy(self.model['parts']);before=summarize(parts)
        for p in parts:p['cg'][0]+=1.25
        after=summarize(parts)
        self.assertAlmostEqual(after['known_cg'][0]-before['known_cg'][0],1.25)
        self.assertLess(before['cg_x_bounds'][0],before['known_cg'][0])
        self.assertGreater(before['cg_x_bounds'][1],before['known_cg'][0])
        self.assertIsNone(before['approved_cg_limits'])
    def test_shaft_estimate_excludes_separately_budgeted_couplings(self):
        p={p['id']:p for p in self.model['parts']}
        self.assertAlmostEqual(p['shaft-2']['mass']/p['shaft-1']['mass'],1.9/1.835)
        self.assertEqual(p['shaft-1']['mass_status'],'برآورد هندسی')
        self.assertGreater(p['coupling-1']['mass'],0)
if __name__=='__main__':unittest.main()
