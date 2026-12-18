"""Make the cassette art from Anthony's cassette design picture.

    python3 art/room/tapes.py

Reads docs/redesign/room/cassettes-reference.png (three cassettes lying on a desk), straightens each one, erases
its printed name, and writes to src/assets/room/tapes/:
  {label}.png          the cassette, with a blank space where the name was
  {label}-reel-l.png   the left and right reel hubs, which spin while the tape plays
  {label}-reel-r.png
plus src/components/room/tape-labels.json: where the name and reels go on each label, and the widths of the
lettering font's characters, so a name of any length can be fitted to the space.
The names themselves are drawn by the browser (Cassette.tsx), so they come from the project data.
"""
import json
import os

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
from skimage.transform import ProjectiveTransform, warp

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "docs", "redesign", "room", "cassettes-reference.png")
OUT = os.path.join(ROOT, "src", "assets", "room", "tapes")
MANIFEST = os.path.join(ROOT, "src", "components", "room", "tape-labels.json")
FONT = os.path.join(ROOT, "node_modules", "@fontsource", "patrick-hand-sc", "files", "patrick-hand-sc-latin-400-normal.woff")

# Each cassette is straightened by mapping its four corner screws onto a rectangle (in a 1080x730 working canvas),
# which also undoes the camera's tilt. Then, in that canvas:
#   erase: the box holding the printed name (and, on "sunset", the lines either side of it)
#   name:  the space a new name may use
#   ink:   "dark" letters on a light label, or "light" letters on a dark one
#   reels: rough centres of the two reel hubs (found exactly below)
M, SW, SH = 100, 880, 530
DESIGNS = {
    "midnight": {"screws": [(198, 193), (737, 95), (827, 356), (266, 461)], "erase": (292, 132, 808, 232),
                 "name": (255, 128, 848, 236), "ink": "dark", "reels": [(352, 344), (771, 344)]},
    "sunset": {"screws": [(978, 109), (1530, 220), (1488, 494), (908, 378)], "erase": (138, 132, 846, 232),
               "name": (150, 128, 838, 236), "ink": "dark", "reels": [(330, 345), (764, 345)]},
    "clouds": {"screws": [(541, 536), (1144, 472), (1233, 748), (610, 822)], "erase": (292, 132, 772, 230),
               "name": (262, 128, 828, 236), "ink": "light", "reels": [(348, 346), (764, 346)]},
}
SHELL = (58, 58, 1016, 672)  # the cassette's outline in the working canvas
RADIUS = 30  # its rounded corners
REEL_R = 72  # a reel hub, with its dark rim
WIDTH = 640  # final width in pixels
k = WIDTH / (SHELL[2] - SHELL[0])

img = np.array(Image.open(SRC).convert("RGB")).astype(np.float64) / 255
os.makedirs(OUT, exist_ok=True)
manifest = {"width": WIDTH, "height": round((SHELL[3] - SHELL[1]) * k), "labels": {}}


def lum(a):
    return a[..., 0] * 0.3 + a[..., 1] * 0.59 + a[..., 2] * 0.11


def rounded_rect(w, h, r, feather=1.2):
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    dx = np.maximum(np.maximum(r - xx, xx - (w - r)), 0)
    dy = np.maximum(np.maximum(r - yy, yy - (h - r)), 0)
    edge = np.minimum(np.minimum(xx, w - xx), np.minimum(yy, h - yy))
    dist = np.where((dx > 0) & (dy > 0), r - np.hypot(dx, dy), edge)  # distance inside the outline
    return np.clip(dist / feather, 0, 1)


def to_final(x, y):
    return (x - SHELL[0]) * k, (y - SHELL[1]) * k


for label, d in DESIGNS.items():
    t = ProjectiveTransform()
    t.estimate(np.array([(M, M), (M + SW, M), (M + SW, M + SH), (M, M + SH)], float), np.array(d["screws"], float))
    flat = warp(img, t, output_shape=(SH + 2 * M, SW + 2 * M), order=3)

    # Erase the printed name. The strip it's printed on is a smooth wash of colour, so each column is repainted
    # as a blend from the colour just above the name to the colour just below it, with the label's grain added
    # back, and the edges are faded into the original.
    x0, y0, x1, y1 = d["erase"]
    box = flat[y0:y1, x0:x1].copy()
    background = ndi.median_filter(lum(box), size=41)
    diff = lum(box) - background
    letters = diff < -0.12 if d["ink"] == "dark" else diff > 0.1
    ink = np.median(box[ndi.binary_erosion(letters, iterations=2)], axis=0)  # the lettering's colour
    above = ndi.uniform_filter1d(flat[y0 - 5:y0 - 1, x0:x1].mean(axis=0), 15, axis=0)
    below = ndi.uniform_filter1d(flat[y1 + 1:y1 + 5, x0:x1].mean(axis=0), 15, axis=0)
    f = np.linspace(0, 1, y1 - y0)[:, None, None]
    fill = above[None] * (1 - f) + below[None] * f
    rng = np.random.default_rng(7)
    patch = flat[y0 - 8:y0 - 2, x0:x1]
    grain = (patch - ndi.uniform_filter(patch, size=(1, 9, 1))).reshape(-1, 3)
    fill += grain[rng.integers(0, len(grain), (y1 - y0) * (x1 - x0))].reshape(y1 - y0, x1 - x0, 3) * 0.7
    edge = np.clip(np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1]) / 8, 0, 1)[None, :, None]
    flat[y0:y1, x0:x1] = fill * edge + box * (1 - edge)

    # Find each reel hub's exact centre: the middle of the dark hole inside its light ring.
    reels = []
    yy, xx = np.mgrid[0:flat.shape[0], 0:flat.shape[1]]
    for cx, cy in d["reels"]:
        for _ in range(3):
            hole = (lum(flat) < 0.16) & ((xx - cx) ** 2 + (yy - cy) ** 2 < 48 ** 2)
            cy, cx = ndi.center_of_mass(hole)
        reels.append((cx, cy))

    sx0, sy0, sx1, sy1 = SHELL
    cassette = flat[sy0:sy1, sx0:sx1]
    alpha = rounded_rect(sx1 - sx0, sy1 - sy0, RADIUS)
    rgba = np.dstack([cassette, alpha])
    full = Image.fromarray((rgba * 255).clip(0, 255).astype(np.uint8))
    final = full.resize((WIDTH, manifest["height"]), Image.LANCZOS)
    final.save(os.path.join(OUT, f"{label}.png"), optimize=True)

    reel_info = []
    for side, (cx, cy) in zip("lr", reels):
        rx, ry = cx - sx0, cy - sy0
        crop = full.crop((round(rx - REEL_R), round(ry - REEL_R), round(rx + REEL_R), round(ry + REEL_R)))
        r = np.hypot(*(np.mgrid[0:2 * REEL_R, 0:2 * REEL_R] + 0.5 - REEL_R))
        a = np.clip((REEL_R - r) / 2, 0, 1)
        crop.putalpha(Image.fromarray((a * 255).astype(np.uint8)))
        size = round(2 * REEL_R * k)
        crop.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, f"{label}-reel-{side}.png"), optimize=True)
        fx, fy = to_final(cx, cy)
        reel_info.append({"x": round(fx, 1), "y": round(fy, 1), "r": round(REEL_R * k, 1)})

    nx0, ny0 = to_final(*d["name"][:2])
    nx1, ny1 = to_final(*d["name"][2:])
    manifest["labels"][label] = {
        "name": {"x": round(nx0, 1), "y": round(ny0, 1), "w": round(nx1 - nx0, 1), "h": round(ny1 - ny0, 1),
                 "color": "#%02x%02x%02x" % tuple(int(v * 255) for v in ink)},
        "reels": reel_info,
    }

# The lettering font's character widths, so Cassette.tsx can size a name to fit its space exactly.
font = TTFont(FONT)
upm = font["head"].unitsPerEm
cmap = font.getBestCmap()
hmtx = font["hmtx"]
widths = {chr(c): round(hmtx[cmap[c]][0] / upm, 3) for c in range(32, 0x180) if c in cmap}
manifest["font"] = {"family": "Patrick Hand SC", "capHeight": font["OS/2"].sCapHeight / upm,
                    "average": sum(widths.values()) / len(widths), "widths": widths}

with open(MANIFEST, "w") as f:
    json.dump(manifest, f, indent=1, ensure_ascii=False)
print("labels:", ", ".join(manifest["labels"]), "| size:", WIDTH, "x", manifest["height"])
for name, v in manifest["labels"].items():
    print(name, v["name"]["color"], [(r["x"], r["y"]) for r in v["reels"]])
