import hashlib
import json
import unittest
from pathlib import Path

import build


class VisitSummaryTest(unittest.TestCase):
    slug = "dermatologist-visit-summary-sheet"
    folder = Path(__file__).resolve().parents[1] / "docs" / "templates" / slug

    def test_only_visit_sheet_has_editor(self):
        for slug in build.DATA["templates"]:
            with self.subTest(slug=slug):
                html = build.template_page(slug)
                self.assertEqual('id="visit-tool"' in html, slug == self.slug)
                self.assertEqual("sk1825_visit_summary" in html, slug == self.slug)

    def test_published_page_matches_generator(self):
        page = (self.folder / "index.html").read_text()
        self.assertEqual(page, build.template_page(self.slug))
        self.assertIn("<title>Dermatologist Visit Summary — Fill In &amp; Print Free</title>", page)
        self.assertIn('<h1 class="serif">Prepare your dermatology visit</h1>', page)
        self.assertIn("Skinote Premium builds a PDF report", page)
        self.assertLess(page.index("disappear when you reload"), page.index("<textarea"))
        self.assertLess(page.index("Preview summary"), page.index("<details>"))
        self.assertNotIn("fonts.googleapis.com", page)
        graph = json.loads(page.split('type="application/ld+json">')[1].split("</script>")[0])
        self.assertEqual([step["name"] for step in graph["@graph"][0]["step"]],
                         ["Add your notes", "Preview your summary", "Print or save as PDF"])

    def test_blank_pdf_unchanged(self):
        # Preserve the original handout independently of the new browser print view.
        pdf = (self.folder / "dermatologist-visit-summary-sheet.pdf").read_bytes()
        self.assertEqual(hashlib.sha256(pdf).hexdigest(),
                         "b0fc5803d3cbdfd6b7966669d933b314b01fc319e801cb27a4f7ecbb751a4fbe")
