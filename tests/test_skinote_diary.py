import json
import unittest
from pathlib import Path

import build
import i18n_skinote


DOCS = Path(__file__).resolve().parents[1] / "docs"
PATHS = {"de": "/de/neurodermitis-tagebuch-vorlage/", "ja": "/ja/atopy-kiroku-sheet/"}


class SkinoteDiaryTest(unittest.TestCase):
    def test_pages(self):
        pages = i18n_skinote.pages(build)
        self.assertEqual(set(pages), set(PATHS.values()))
        for lang, path in PATHS.items():
            with self.subTest(lang=lang):
                html = (DOCS / path[1:] / "index.html").read_text()
                self.assertEqual(html, pages[path])
                self.assertIn(f'<html lang="{lang}">', html)
                self.assertIn(f'<link rel="canonical" href="{build.ORIGIN}{path}">', html)
                for code, url in PATHS.items():
                    self.assertIn(f'rel="alternate" hreflang="{code}" href="{build.ORIGIN}{url}"', html)
                og = "og/" + path.strip("/").replace("/", "-") + ".png"
                self.assertIn(f'property="og:image" content="{build.ORIGIN}/{og}"', html)
                self.assertTrue((DOCS / og).is_file())
                self.assertNotIn("fonts.googleapis.com", html)
                self.assertEqual(html.count("apps.apple.com/app/"), 1)
                self.assertIn(f'id6782466803?pt=129050699&ct=site_sk_diary_{lang}&mt=8', html)
                graph = json.loads(html.split('type="application/ld+json">')[1].split("</script>")[0])["@graph"]
                how, faq = graph
                self.assertEqual(how["inLanguage"], lang)
                self.assertEqual(how["url"], build.ORIGIN + path)
                for step in how["step"]:
                    self.assertIn(f'<li>{step["text"]}</li>', html)
                self.assertEqual(faq["@type"], "FAQPage")
                self.assertIn(len(faq["mainEntity"]), (3, 4))
                for question in faq["mainEntity"]:
                    self.assertIn(f'<summary>{question["name"]}</summary>', html)
                    self.assertIn(f'<p>{question["acceptedAnswer"]["text"]}</p>', html)

    def test_discovery(self):
        for path in PATHS.values():
            for file in ("sitemap.xml", "sitemap.txt", "llms.txt"):
                self.assertEqual((DOCS / file).read_text().count(build.ORIGIN + path), 1)
            for source in ("apps/skinote", "templates/eczema-itch-diary",
                           "templates/dermatologist-visit-summary-sheet"):
                html = (DOCS / source / "index.html").read_text()
                self.assertEqual(html.count(f'href="{path}"'), 1)
