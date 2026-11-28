import json, unittest
from pathlib import Path
from export_aero_geometry import geometry
from wing_planform import AREA

class AeroGeometryTests(unittest.TestCase):
    def test_export_is_current(self):
        # Different Python/libm builds vary in their final floating-point bit.
        # Require identical schema and strings while allowing only round-off in numbers.
        def compare(actual, expected):
            if isinstance(expected, dict):
                self.assertEqual(actual.keys(), expected.keys())
                for key in expected: compare(actual[key], expected[key])
            elif isinstance(expected, list):
                self.assertEqual(len(actual), len(expected))
                for a, b in zip(actual, expected): compare(a, b)
            elif isinstance(expected, float):
                self.assertAlmostEqual(actual, expected, delta=1e-12 * max(1, abs(expected)))
            else:
                self.assertEqual(actual, expected)
        compare(json.loads((Path(__file__).parent/'static/aero-geometry.json').read_text()), geometry())

    def test_planform_and_propeller_dimensions(self):
        g=geometry()
        for key,area in [('wing',AREA),('tail',2.0)]:
            s=g[key];actual=sum((b['y']-a['y'])*(a['c']+b['c'])/2 for a,b in zip(s,s[1:]))
            self.assertAlmostEqual(actual,area,delta=0.0001)
        for layout in g['layouts'].values():self.assertAlmostEqual(layout['diameter'],2.72)

    def test_geometry_symmetry(self):
        for key in ['wing','tail']:
            rows=geometry()[key]
            for a,b in zip(rows,reversed(rows)):
                self.assertAlmostEqual(a['y'],-b['y'])
                self.assertAlmostEqual(a['c'],b['c'])

if __name__=='__main__':unittest.main()
