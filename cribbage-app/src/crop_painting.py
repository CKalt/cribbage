#!/usr/bin/env python3
"""
Auto-crop painting card back images.

Removes the white background from ChatGPT-generated painting PNGs,
preserving the cream card body, ornate frame, and artwork.

Usage:
    python src/crop_painting.py originals/skyscraper-paiting-okeeffe.png
    python src/crop_painting.py --all
"""

import argparse
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# Directories relative to project root
ORIGINALS_DIR = Path("originals")
OUTPUT_DIR = Path("public/card-backs")

# Near-white canvas can have compression noise. The cream card is warmer.
WHITE_THRESHOLD = 235


def find_white_boundary(img_array, edge):
    """Find the outer card edge by consensus across the middle 60% of each line."""
    lines = img_array.transpose(1, 0, 2) if edge in ("left", "right") else img_array
    if edge in ("bottom", "right"):
        lines = lines[::-1]
    width = lines.shape[1]
    samples = lines[:, width // 5:width * 4 // 5]
    coverage = (samples.min(axis=2) < WHITE_THRESHOLD).mean(axis=1)
    # A stray dot or thin line in the background must not end the scan.
    solid = coverage > 0.5
    hits = np.flatnonzero(solid[:-2] & solid[1:-1] & solid[2:])
    if not hits.size:
        raise ValueError(f"No reliable {edge} edge")
    return int(hits[0])


def painting_bounds(pixels):
    h, w = pixels.shape[:2]
    left, right, top, bottom = (
        find_white_boundary(pixels, side) for side in ("left", "right", "top", "bottom")
    )
    width, height = w - left - right, h - top - bottom
    if width <= 0 or height <= 0:
        raise ValueError("Invalid painting bounds")
    return dict(x=left, y=top, width=width, height=height, sourceWidth=w, sourceHeight=h)


def display_bounds():
    """Measure the existing WebPs without re-encoding the paintings."""
    result = {}
    for path in sorted(OUTPUT_DIR.glob("*.webp")):
        with Image.open(path) as image:
            box = painting_bounds(np.asarray(image.convert("RGB")))
        if box["width"] != box["sourceWidth"] or box["height"] != box["sourceHeight"]:
            result["/card-backs/" + path.name] = box
    return result


def crop_painting(input_path, output_path):
    """
    Auto-crop a painting PNG, removing white background.
    Preserves cream border, ornate frame, and artwork.
    """
    img = Image.open(input_path).convert("RGB")
    img_array = np.array(img)
    h, w, _ = img_array.shape

    print(f"\nProcessing: {input_path}")
    print(f"  Original size: {w}x{h}")

    box = painting_bounds(img_array)
    left, top = box["x"], box["y"]
    right, bottom = w - left - box["width"], h - top - box["height"]

    # Crop
    crop_box = (left, top, w - right, h - bottom)
    cropped = img.crop(crop_box)

    new_w, new_h = cropped.size
    print(f"  Cropped size: {new_w}x{new_h}")
    print(f"  Removed: left={left}px ({left*100/w:.1f}%), right={right}px ({right*100/w:.1f}%), "
          f"top={top}px ({top*100/h:.1f}%), bottom={bottom}px ({bottom*100/h:.1f}%)")

    # Save
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    cropped.save(output_path, "PNG", optimize=True)
    print(f"  Saved to: {output_path}")

    return True


def main():
    parser = argparse.ArgumentParser(description="Auto-crop painting card back images")
    parser.add_argument("input", nargs="?", help="Path to a single original PNG")
    parser.add_argument("--all", action="store_true", help="Process all PNGs in originals/")
    parser.add_argument("--display-bounds", action="store_true",
                        help="Print WebP display bounds for lib/paintingBounds.json")
    args = parser.parse_args()
    if args.display_bounds:
        print(json.dumps(display_bounds(), indent=2))
        return

    if not args.all and not args.input:
        parser.print_help()
        sys.exit(1)

    if args.all:
        if not ORIGINALS_DIR.exists():
            print(f"Error: {ORIGINALS_DIR} directory not found")
            sys.exit(1)

        pngs = sorted(ORIGINALS_DIR.glob("*.png"))
        if not pngs:
            print(f"No PNG files found in {ORIGINALS_DIR}")
            sys.exit(1)

        print(f"Processing {len(pngs)} paintings from {ORIGINALS_DIR}/")
        success = 0
        for png in pngs:
            output = OUTPUT_DIR / png.name
            try:
                crop_painting(str(png), str(output))
                success += 1
            except Exception as e:
                print(f"  ERROR: {e}")

        print(f"\nDone: {success}/{len(pngs)} paintings processed successfully")
    else:
        input_path = Path(args.input)
        if not input_path.exists():
            print(f"Error: {input_path} not found")
            sys.exit(1)

        output = OUTPUT_DIR / input_path.name
        crop_painting(str(input_path), str(output))
        print("\nDone!")


if __name__ == "__main__":
    main()
