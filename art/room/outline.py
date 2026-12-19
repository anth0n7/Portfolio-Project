"""Trace Anthony's outline in each room picture, for his hover glow (layers.py draws the glow from it).

    python3 art/room/outline.py

Writes art/room/outlines/anthony-<scene>.png: white where he is, black elsewhere, in that picture's pixels.

He's drawn with ink outlines, so the outline is found by flooding the picture's edges (a watershed) from inside his
click area and from outside it. That gets most of him; where it strayed onto the wall, the bed or the floor beside
him, or missed part of him, FIXES adds or cuts a little by hand. Then the outline is snapped again to the ink
within a few pixels of it, so the hand fixes don't have to be exact.
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.filters import sobel
from skimage.segmentation import watershed

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "art", "room", "outlines")
SEED = 30  # px: how far inside his click area the first pass starts from his side, and 20 outside it, from the room's
SNAP = 5  # px: how far the second pass may move the outline to the ink
# Per picture, in its pixels: parts of him the first pass missed ("add") and room it took for him ("cut").
FIXES = {
    "wide": {
        "add": [[(875, 445), (910, 447), (945, 470), (965, 497), (977, 535), (985, 575), (990, 612), (880, 612)]],  # right shoulder
        "cut": [[(630, 395), (674, 395), (676, 425), (666, 440), (655, 458), (643, 478), (630, 478)],  # wall by his hand
                [(1003, 775), (1035, 757), (1055, 742), (1068, 742), (1068, 845), (1003, 845)],  # under his right knee
                [(608, 768), (625, 778), (640, 790), (640, 845), (555, 845), (555, 768)]],  # under his left knee
    },
    "tall": {
        "add": [[(428, 700), (450, 708), (465, 722), (473, 740), (480, 760), (485, 778), (475, 778), (465, 745), (445, 742), (435, 725)],  # hair
                [(420, 738), (470, 740), (478, 765), (490, 782), (493, 820), (480, 840), (472, 850), (455, 858), (430, 862), (420, 820)],  # face
                [(645, 1090), (690, 1093), (708, 1115), (715, 1145), (700, 1160), (645, 1150)]],  # right knee
        "cut": [[(280, 840), (343, 840), (347, 875), (325, 918), (308, 932), (298, 950), (280, 950)],  # boombox by his shoulder
                [(325, 820), (341, 822), (344, 836), (345, 845), (325, 845)],  # wall by his hand
                [(297, 1202), (304, 1203), (312, 1210), (309, 1215), (297, 1215)],  # a sliver by his left shoe
                [(215, 1184), (272, 1187), (290, 1197), (303, 1207), (310, 1230), (310, 1295), (215, 1295)],  # under his left knee
                [(634, 1198), (660, 1192), (695, 1178), (712, 1165), (728, 1160), (728, 1300), (634, 1300)]],  # under his right knee
    },
}

manifest = json.load(open(os.path.join(ROOT, "src", "components", "room", "layers.json")))
os.makedirs(OUT, exist_ok=True)
for scene, fixes in FIXES.items():
    pic = np.asarray(Image.open(os.path.join(ROOT, "src", "assets", "room", "layers", scene, "plate.png")).convert("RGB")) / 255
    H, W = pic.shape[:2]

    def poly(points):
        im = Image.new("L", (W, H), 0)
        ImageDraw.Draw(im).polygon(points, fill=1)
        return np.asarray(im).astype(bool)

    def flood(inside, outside):
        markers = np.zeros((H, W), int)
        markers[inside], markers[outside] = 1, 2
        return ndi.binary_fill_holes(watershed(edges, markers) == 1)

    def largest(mask):
        lab, _ = ndi.label(mask)
        return lab == np.bincount(lab.ravel())[1:].argmax() + 1

    edges = np.max([sobel(ndi.gaussian_filter(pic[..., c], 0.8)) for c in range(3)], axis=0)
    a = manifest[scene]["layers"]["anthony"]
    click = poly([(float(x) + a["x"], float(y) + a["y"]) for x, y in (p.split(",") for p in a["hit"].split())])
    him = flood(ndi.binary_erosion(click, iterations=SEED), ~ndi.binary_dilation(click, iterations=20))
    for p in fixes["add"]:
        him |= poly(p)
    for p in fixes["cut"]:
        him &= ~poly(p)
    him = largest(him)
    him = flood(ndi.binary_erosion(him, iterations=SNAP), ~ndi.binary_dilation(him, iterations=SNAP))
    him = ndi.binary_fill_holes(largest(ndi.binary_opening(him, iterations=2)))
    Image.fromarray((him * 255).astype(np.uint8)).save(os.path.join(OUT, f"anthony-{scene}.png"), optimize=True)
    print(scene, int(him.sum()), "px")
