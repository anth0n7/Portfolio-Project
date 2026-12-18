"""Writes the tab icons in public/ from Anthony's icon picture, docs/redesign/room/icon-reference.png: the sleeping
bunny on its dark background.

The picture is cropped to a square around the bunny and its Zs (the art itself, with its own background), so it
stays readable at 16 and 32 pixels. After changing the icon, bump `?v=` in src/components/Head.astro so browsers
fetch the new one.
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
src = Image.open(ROOT / 'docs/redesign/room/icon-reference.png').convert('RGB')
px = np.asarray(src).astype(int)

# The bunny and Zs: everything clearly brighter than the background (its glow fades out around them).
ys, xs = np.where(np.abs(px - px[5, 5]).sum(2) > 150)
cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
side = min(max(xs.max() - xs.min(), ys.max() - ys.min()) * 1.06, *src.size)
cx = min(max(cx, side / 2), src.width - side / 2)
cy = min(max(cy, side / 2), src.height - side / 2)
icon = src.crop(tuple(int(round(v)) for v in (cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2)))


def size(n):
    return icon.resize((n, n), Image.LANCZOS)


pub = ROOT / 'public'
size(32).save(pub / 'favicon-32.png')
size(192).save(pub / 'icon-192.png')
size(180).save(pub / 'apple-touch-icon.png')
size(256).save(pub / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print('icon crop', icon.size)
