"""Run from the project root with python -m unittest discover -s test-bin."""
import json
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from src.crop_painting import ORIGINALS_DIR, display_bounds, painting_bounds


class PaintingBoundsTest(unittest.TestCase):
    def test_noisy_canvas_and_cream_margin(self):
        canvas = np.full((200, 150, 3), [249, 252, 251], dtype=np.uint8)
        canvas[190] = 180
        canvas[15:175, 10:130] = [253, 228, 184]
        canvas[25:165, 20:120] = [80, 32, 8]
        self.assertEqual(painting_bounds(canvas), dict(
            x=10, y=15, width=120, height=160, sourceWidth=150, sourceHeight=200))

    def test_originals_keep_the_cream_margin(self):
        originals = list(ORIGINALS_DIR.glob("*.png"))
        self.assertTrue(originals)
        for path in originals:
            with self.subTest(name=path.name), Image.open(path) as image:
                pixels = np.asarray(image.convert("RGB"))
                box = painting_bounds(pixels)
                x, y, w, h = (box[key] for key in ("x", "y", "width", "height"))
                card = pixels[y:y+h, x:x+w]
                # Sample inside the thin outer shadow, before the gold frame.
                for edge in (card[10], card[-11], card[:, 10], card[:, -11]):
                    red, green, blue = np.median(edge, axis=0)
                    self.assertGreater(red, 200)
                    self.assertGreater(red - blue, 15)
                    self.assertGreater(green, 160)

    def test_display_bounds_match_all_webps(self):
        expected = json.loads(Path("lib/paintingBounds.json").read_text())
        self.assertEqual(display_bounds(), expected,
                         "Regenerate with python src/crop_painting.py --display-bounds > lib/paintingBounds.json")
