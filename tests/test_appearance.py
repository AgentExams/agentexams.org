"""Guard the five static entry points against theme regressions."""
from html.parser import HTMLParser
from pathlib import Path
import unittest


class Palette(HTMLParser):
    def __init__(self):
        super().__init__()
        self.choices = []
        self.groups = 0
        self.tokens = []

    def handle_starttag(self, tag, attrs):
        row = dict(attrs)
        if tag in ("style", "script"):
            self.tokens.append(tag)
        if row.get("role") == "radiogroup" and row.get("aria-label") == "Appearance":
            self.groups += 1
        if "data-ae-choice" in row:
            self.choices.append((tag, row["data-ae-choice"], row.get("role")))


class Appearance(unittest.TestCase):
    def test_all_pages(self):
        pages = list((Path(__file__).resolve().parents[1] / "public").glob("*.html"))
        self.assertEqual(len(pages), 5)
        for page in pages:
            with self.subTest(page=page.name):
                html = page.read_text(encoding="utf-8")
                parser = Palette()
                parser.feed(html)
                self.assertEqual(parser.tokens[0], "script")
                self.assertEqual(parser.groups, 1)
                self.assertEqual(parser.choices, [
                    ("button", mode, "radio") for mode in ("system", "light", "dark")
                ])
                self.assertNotIn("@@appearance@@", html)
