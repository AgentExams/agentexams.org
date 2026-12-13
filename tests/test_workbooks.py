"""Keep the public handouts aligned with the files tested by the reviewers."""
import base64
import hashlib
import json
from pathlib import Path
import unittest


class WorkbookTests(unittest.TestCase):
    def test_original_downloads(self):
        base = Path(__file__).resolve().parent
        expected = json.loads((base / "workbook-checksums.json").read_bytes())
        page = (base.parent / "public/workbooks.html").read_text(encoding="utf-8")
        batch = page.split('id="samples" type="application/json">', 1)[1].split('</script>', 1)[0]
        items = json.loads(batch)
        self.assertEqual(len(items), 72)
        self.assertEqual(len(expected), 72)
        self.assertEqual({r["id"] for r in items}, set(expected))
        self.assertEqual(sum(r["cells"] for r in items), 1525)
        for item in items:
            for ext in ("csv", "xlsx"):
                with self.subTest(worksheet=item["id"], format=ext):
                    raw = base64.b64decode(item[ext], validate=True)
                    self.assertEqual(hashlib.sha256(raw).hexdigest(), expected[item["id"]][ext])
