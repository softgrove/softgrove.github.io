import math, pathlib, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
import heart_string_art as h


class HeartPattern(unittest.TestCase):
    def test_one_closed_thread_over_every_chord(self):
        walked = [tuple(sorted(p)) for p in zip(h.PATH, h.PATH[1:])]
        self.assertEqual((h.PATH[0], h.PATH[-1]), (0, 0))
        self.assertTrue(all(a != b for a, b in walked))
        self.assertTrue(h.chords() <= set(walked))
        self.assertEqual(h.PATH[-h.PINS - 1:], [i % h.PINS for i in range(h.PINS + 1)])

    def test_strings_are_mirror_symmetric_and_long(self):
        c = h.chords()
        self.assertEqual(c, {tuple(sorted(((-a) % h.PINS, (-b) % h.PINS))) for a, b in c})

    def test_every_nail_is_used_and_evenly_spaced(self):
        self.assertEqual(set(h.PATH), set(range(h.PINS)))
        self.assertAlmostEqual(h.POINTS[24][0], h.WIDTH_MM / 2, places=1)  # nail 25 is the tip
        gaps = [math.dist(h.POINTS[i], h.POINTS[(i + 1) % h.PINS]) for i in range(h.PINS)]
        self.assertGreater(min(gaps), 9)

    def test_page_and_pdf_carry_the_same_order(self):
        text = " → ".join(str(p + 1) for p in h.PATH[:10])
        self.assertIn(text, h.step_list())
        self.assertEqual(h.pdf_html().count("<td>"), len(h.PATH))


if __name__ == "__main__":
    unittest.main()
