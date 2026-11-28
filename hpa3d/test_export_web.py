import re
import tempfile
import unittest
from pathlib import Path
from export_web import version_assets


class AssetVersionTests(unittest.TestCase):
    def test_entries_worker_and_module_graph_use_one_build(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'index.html').write_text('<script src="app.js?v=old"></script><link href="style.css">')
            (root / 'app.js').write_text("import {x} from './physics.mjs';new Worker('worker.mjs',{type:'module'});import('https://example.com/external.js');")
            (root / 'worker.mjs').write_text("import {x} from './physics.mjs';")
            (root / 'physics.mjs').write_text('export const x=1;')
            (root / 'style.css').write_text('body{color:black}')
            build = version_assets(root)
            for name, expected in [('index.html', 2), ('app.js', 2), ('worker.mjs', 1)]:
                text = (root / name).read_text()
                self.assertEqual(text.count('?build=' + build), expected)
                self.assertNotIn('?v=old', text)
            self.assertIn('https://example.com/external.js', (root / 'app.js').read_text())


if __name__ == '__main__':
    unittest.main()
