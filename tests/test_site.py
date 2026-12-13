"""Checks for the small, dependency-free public build."""
import json
import unittest
from pathlib import Path
from xml.etree import ElementTree

import build


class SiteTests(unittest.TestCase):
    def setUp(self):
        self.files = build.assemble()

    def test_static_output(self):
        self.assertEqual(len(self.files), 15)
        for name, data in self.files.items():
            self.assertTrue(data)
            self.assertFalse(Path(name).is_absolute())
            self.assertNotIn("..", Path(name).parts)
            self.assertEqual((build.PUB / name).read_bytes(), data, name)

    def test_occupations(self):
        entries = json.loads((build.SRC / "inventory.json").read_bytes())
        self.assertEqual(len({r["id"] for r in entries}), 22)
        self.assertEqual(len({r["code"] for r in entries}), 22)

    def test_equal_prices_different_results(self):
        plans = build.orders()
        self.assertEqual(len(plans), 3)
        for plan in plans:
            self.assertEqual(sum(x["cost"] for x in plan["lines"]), plan["cost"])
        pair = [p for p in plans if p["cost"] == 2101]
        timely = [sum(x["units"] for x in p["lines"] if x["day"] <= 5) for p in pair]
        self.assertEqual(sorted(timely), [246, 284])

    def test_sitemap_and_navigation(self):
        root = ElementTree.fromstring(self.files["sitemap.xml"])
        pages = [item.text for item in root.findall(".//{*}loc")]
        self.assertEqual(len(pages), 4)
        for url in pages:
            self.assertTrue(url.startswith(build.SITE + "/"))
            page = url.removeprefix(build.SITE + "/") or "index.html"
            self.assertIn(page, self.files)
            self.assertIn(b"Agent Exams", self.files[page])


if __name__ == "__main__":
    unittest.main()
