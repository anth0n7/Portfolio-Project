"""Make the room's animated and hoverable pieces from the reference pictures.

    python3 art/room/layers.py

There are two pictures of the same room: docs/redesign/room/reference.png for wide screens (1672x941) and
reference-tall.png for phones and other tall screens (941x1672). For each, this writes PNG layers to
src/assets/room/layers/<scene>/ and an entry in src/components/room/layers.json saying where each layer sits,
in pixels of that picture. Nothing is cut out of the background: the bunny moves by bending the picture
around it, and Anthony's blink is a small patch laid over his eyes.

Posters can be swapped without regenerating the pictures: each scene's "posters" list takes a poster from another
picture (its four corners there) and fits it over one in this picture (its four corners here), behind anything
listed as in front of it.
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
from skimage.measure import approximate_polygon, find_contours
from skimage.restoration import inpaint_biharmonic
from skimage.transform import ProjectiveTransform, warp

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REFS = os.path.join(ROOT, "docs", "redesign", "room")
ASSETS = os.path.join(ROOT, "src", "assets", "room", "layers")
MANIFEST = os.path.join(ROOT, "src", "components", "room", "layers.json")

# Acid Rap replaces Graduation (Anthony's choice). The poster comes from his sample picture, acid-rap-sample.png.
ACID_RAP = ("acid-rap-sample.png", [(240, 216.7), (391, 241.7), (377.7, 482.3), (225, 461.7)])

# Everything hand-placed, per picture, in that picture's pixels.
SCENES = {
    "wide": {
        "file": "reference.png",
        "posters": [{"from": ACID_RAP, "to": [(377.5, 101), (563, 136), (522.5, 479), (319, 450)], "in_front": []}],
        "bunny": {
            "area": (1040, 660, 1540, 850),  # x0, y0, x1, y1 that the bunny lies inside
            "inside": [(1250, 730), (1120, 800), (1460, 790), (1180, 815), (1340, 815), (1460, 770)],  # points on it
            "floor": 836, "top": 686, "mid": 1272,  # where it meets the floor, the top of its head, its middle
            "ears": {  # pivot, tip, and the area that may move
                "bunny-ear-r": ((1350, 712), (1518, 815), [(1350, 698), (1380, 722), (1400, 739), (1420, 754), (1440, 768),
                                                           (1465, 782), (1490, 789), (1512, 797), (1532, 806), (1544, 820),
                                                           (1544, 838), (1530, 848), (1450, 849), (1395, 843), (1378, 826),
                                                           (1366, 796), (1356, 760), (1348, 728)]),
                "bunny-ear-l": ((1205, 712), (1056, 806), [(1222, 696), (1182, 712), (1150, 738), (1110, 764), (1070, 782),
                                                           (1042, 795), (1034, 812), (1036, 836), (1058, 848), (1146, 848),
                                                           (1150, 806), (1172, 792), (1186, 762), (1198, 730), (1214, 712)]),
            },
            # Awake face: the box to redraw, each closed eye's box (lashes in, mouth out), the open eyes' centres and size.
            "face": (1186, 776, 1340, 810), "closed": [(1190, 782, 1236, 803), (1280, 782, 1334, 803)],
            "eyes": [(1212, 794), (1306, 794)], "eye_size": 1.0,
        },
        "anthony": {  # each eye's open outline, then the closed lid's line, and the patch around both eyes
            "eyes": [
                ([(697, 365), (698, 360), (705, 356), (712, 352), (720, 349), (729, 349), (732, 352), (726, 359), (716, 364), (708, 366), (700, 366)],
                 [(698, 362.5), (704, 364.2), (710, 364.3), (716, 362.4), (722, 359.2), (727, 355.6), (730, 352.6)]),
                ([(755, 344), (756, 339), (762, 335), (768, 331), (776, 330), (789, 330), (790, 333), (784, 337), (776, 341), (768, 344), (760, 345)],
                 [(756, 343.2), (761, 343.6), (767, 342.8), (773, 340.8), (779, 338.2), (784, 335.4), (788.5, 332.6)]),
            ],
            "patch": (690, 322, 797, 374),
            # Roughly around him (head, hoodie and crossed legs), for clicking him.
            "body": [(660, 260), (740, 240), (820, 260), (840, 330), (830, 400), (900, 440), (940, 560), (1000, 620),
                     (1060, 700), (1050, 800), (980, 835), (640, 835), (560, 740), (580, 640), (610, 560), (620, 440),
                     (670, 400), (650, 330)],
        },
        "player": [(140, 497), (160, 489), (268, 487), (270, 481), (420, 481), (423, 505), (428, 511), (470, 512), (476, 522),
                   (491, 530), (495, 672), (140, 672)],
        "lamp": [(138, 207), (152, 208), (172, 217), (210, 262), (242, 298), (262, 332), (212, 362), (150, 377), (125, 377),
                 (120, 330), (118, 280), (128, 240), (132, 220)],
        "shelf": [(1430, 425), (1436, 415), (1636, 370), (1672, 366), (1672, 840), (1430, 840)],
        "speakers": {"speaker-l": (262, 595, 41, 41), "speaker-r": (454, 609, 30, 30)},  # centre and radii
        "sky": (880, 325, 1238, 505),  # where the skyline's lit windows are
    },
    "tall": {
        "file": "reference-tall.png",
        # The bottom-left of this poster is behind the lamp (its corner there is worked out from the edges).
        "posters": [{"from": ACID_RAP, "to": [(177.5, 377.5), (310, 417.5), (292.5, 735), (152, 693)],
                     "in_front": ["lamp"]}],
        "bunny": {
            "area": (600, 1150, 941, 1320),
            "inside": [(800, 1230), (660, 1285), (733, 1295), (875, 1295), (925, 1240)],
            "floor": 1306, "top": 1173, "mid": 805,
            "ears": {  # its right ear runs off the edge of the picture, so only the left one flicks
                "bunny-ear-l": ((752, 1196), (634, 1290), [(762, 1180), (735, 1186), (700, 1220), (660, 1248), (628, 1266),
                                                           (612, 1284), (614, 1306), (640, 1316), (708, 1316), (712, 1283),
                                                           (737, 1268), (745, 1240), (752, 1208)]),
            },
            # Anthony's leg and shoe, just above and left of its ear: he moves there in his own video (look.py).
            "clear": [(560, 1120), (780, 1120), (780, 1180), (640, 1320), (560, 1320)],
            "face": (742, 1259, 868, 1290), "closed": [(745, 1262, 783, 1284), (819, 1265, 865, 1286)],
            "eyes": [(764, 1275), (842, 1277)], "eye_size": 0.78,
        },
        "anthony": {
            "eyes": [
                ([(371, 815), (374, 810), (380, 806), (388, 802), (396, 800), (401, 801), (400, 806), (394, 810), (386, 814), (378, 816), (372, 816)],
                 [(373, 814.3), (378, 815.2), (384, 814.6), (390, 812.4), (395, 809.6), (399.5, 806.2)]),
                ([(424, 795), (427, 789), (434, 785), (442, 783), (450, 782), (457, 782), (458, 785), (453, 790), (445, 794), (437, 796), (429, 796)],
                 [(426, 794), (432, 795.3), (439, 795.2), (446, 793.2), (451, 790.2), (455.5, 786.5)]),
            ],
            "patch": (362, 774, 466, 824),
            "grow": 3,  # this picture's lids are drawn thicker than the outlines: take in dark ink this close to them
            "body": [(330, 710), (380, 690), (430, 710), (450, 780), (440, 840), (560, 850), (620, 900), (640, 1000),
                     (650, 1080), (710, 1150), (700, 1250), (640, 1285), (300, 1285), (240, 1220), (250, 1120),
                     (280, 1060), (290, 900), (320, 850), (320, 780)],
        },
        "player": [(84, 796), (98, 788), (125, 789), (225, 812), (232, 821), (279, 836), (283, 966), (84, 966)],
        "lamp": [(78, 541), (95, 540), (112, 550), (125, 572), (140, 590), (165, 612), (185, 638), (192, 660), (180, 668),
                 (140, 682), (100, 695), (78, 698), (68, 690), (66, 650), (68, 600), (72, 560)],
        "shelf": [(722, 868), (730, 860), (800, 840), (900, 818), (941, 812), (941, 1215), (722, 1215)],
        "speakers": {"speaker-l": (120.5, 895, 29, 47), "speaker-r": (255, 914, 24, 42)},
        "sky": (430, 600, 725, 830),
    },
}


def smoothstep(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hover_glow(mask):
    """Anthony's and the bunny's hover glow, as RGBA (0-255 colour, 0-1 alpha): a faint lavender halo just outside
    their outline, with a thin light rim on it. Fainter than the objects' highlights: a brighter one looked like a
    sticker on them."""
    m = mask.astype(np.float64)
    halo = np.clip(ndi.gaussian_filter(m, 6) * 2, 0, 1) * ~mask
    white = np.clip((ndi.gaussian_filter(m, 1) - m) * 2.2, 0, 1) * ~mask * 0.32
    glow = np.zeros(mask.shape + (4,))
    glow[..., :3] = (196, 160, 255)
    glow[..., :3] = glow[..., :3] * (1 - white[..., None]) + 255 * white[..., None]
    glow[..., 3] = np.maximum(halo * 0.5, white)
    return glow


def hang_posters(img, spec):
    """Fit each replacement poster over the old one, keeping whatever stands in front of it."""
    pic = np.array(img).astype(np.float64) / 255
    H, W = pic.shape[:2]
    for poster in spec.get("posters", []):
        source, corners = poster["from"]
        src = np.array(Image.open(os.path.join(REFS, source)).convert("RGB")).astype(np.float64) / 255
        t = ProjectiveTransform()
        t.estimate(np.array(poster["to"], float), np.array(corners, float))  # maps this picture onto the source
        new = warp(src, t, output_shape=(H, W), order=3)
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).polygon(poster["to"], fill=255)
        for name in poster["in_front"]:
            ImageDraw.Draw(mask).polygon(spec[name], fill=0)
        alpha = np.array(mask.filter(ImageFilter.GaussianBlur(0.7))).astype(np.float64)[..., None] / 255
        # Light it like the poster it replaces: most of the way to that poster's average colour and contrast.
        inside = alpha[..., 0] > 0.99
        was, now = pic[inside], new[inside]
        matched = (new - now.mean(0)) / now.std(0) * was.std(0) + was.mean(0)
        new = (0.3 * new + 0.7 * matched).clip(0, 1)
        # The source picture is smaller, so the poster is enlarged: sharpen it back a little.
        sharp = np.array(Image.fromarray((new * 255).clip(0, 255).astype(np.uint8)).filter(
            ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))).astype(np.float64) / 255
        pic = pic * (1 - alpha) + sharp * alpha
    return Image.fromarray((pic * 255).round().clip(0, 255).astype(np.uint8))


def build(scene, spec):
    out = os.path.join(ASSETS, scene)
    os.makedirs(out, exist_ok=True)
    img = hang_posters(Image.open(os.path.join(REFS, spec["file"])).convert("RGB"), spec)
    W, H = img.size
    pic = np.array(img)
    px = pic.astype(np.int32)
    R, G, B = px[..., 0], px[..., 1], px[..., 2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    manifest = {"width": W, "height": H, "layers": {}, "lights": []}

    def poly_mask(points):
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).polygon(points, fill=255)
        return np.array(m) > 0

    def save_layer(name, mask, source=None, feather=0.6, keep=True):
        """Crop `source` (default: the picture) to the mask's bounding box and save it with the mask as alpha."""
        ys, xs = np.nonzero(mask)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        if keep:
            alpha = Image.fromarray((mask * 255).astype(np.uint8))
            if feather:
                alpha = alpha.filter(ImageFilter.GaussianBlur(feather))
            rgba = Image.fromarray((pic if source is None else source).astype(np.uint8)).convert("RGBA")
            rgba.putalpha(alpha)
            rgba.crop((x0, y0, x1, y1)).save(os.path.join(out, f"{name}.png"), optimize=True)
        # The outline, so clicks land on the object itself rather than its bounding box.
        crop = np.pad(mask[y0:y1, x0:x1], 1)
        edge = approximate_polygon(max(find_contours(crop.astype(float), 0.5), key=len), tolerance=1.5)
        hit = " ".join(f"{c - 1:.0f},{r - 1:.0f}" for r, c in edge)
        manifest["layers"][name] = {"x": int(x0), "y": int(y0), "w": int(x1 - x0), "h": int(y1 - y0), "hit": hit}

    # The background is the picture itself.
    img.save(os.path.join(out, "plate.png"), optimize=True)
    manifest["layers"]["plate"] = {"x": 0, "y": 0, "w": W, "h": H}

    # --- The bunny ---------------------------------------------------------------------------------
    # Its dark ink outline is unbroken, so the bunny is the set of areas that outline encloses.
    b = spec["bunny"]
    ink = (B < 80) & (R < 70)
    area = np.zeros((H, W), bool)
    bx0, by0, bx1, by1 = b["area"]
    area[by0:by1, bx0:bx1] = True
    lab, _ = ndi.label(~ink & area)
    bunny = np.isin(lab, [lab[y, x] for x, y in b["inside"]])
    bunny = ndi.binary_closing(bunny, np.ones((3, 3)), iterations=4)
    bunny = ndi.binary_fill_holes(bunny)
    bunny = ndi.binary_dilation(bunny, iterations=3) & area
    save_layer("bunny", bunny, keep=False)  # only its outline is used, for the click area

    # It moves by gently bending the picture around it (an SVG displacement filter in the browser). Its art is that
    # part of the picture, fading out at the edges, plus one "bend map" per movement whose red and green say how far
    # each pixel moves sideways and up at full strength. Every movement only covers things, never uncovers them.
    out_dist = ndi.distance_transform_edt(~bunny)
    art_alpha = np.clip((34 - out_dist) / 6, 0, 1)
    ys, xs = np.nonzero(art_alpha)
    ax0, ay0, ax1, ay1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

    def save_map(name, dx, dy):
        m = np.full((ay1 - ay0, ax1 - ax0, 3), 128, np.uint8)  # 128 means "stays put"
        # The filter reads each pixel from (here + offset), so content moves the opposite way: store the negative.
        m[..., 0] = np.clip(np.round(128 - 127 * dx[ay0:ay1, ax0:ax1]), 0, 255)
        m[..., 1] = np.clip(np.round(128 - 127 * dy[ay0:ay1, ax0:ax1]), 0, 255)
        Image.fromarray(m).save(os.path.join(out, f"{name}.png"), optimize=True)

    near = 1 - smoothstep(0, 28, out_dist)  # 1 on the bunny, fading to 0 just outside it
    # Lift: the head and back rise (breathing, waking up) while the floor line stays put.
    lift = np.clip((b["floor"] - yy) / (b["floor"] - b["top"]), 0, 1) * near
    lift *= 1 - 0.75 * smoothstep(90, 230, np.abs(xx - b["mid"]))
    save_map("bunny-lift", np.zeros_like(lift), -lift)
    # Ear flicks: the outer half of an ear slides out along its own length.
    for name, ((cx, cy), (tx, ty), zone) in b["ears"].items():
        ux, uy = tx - cx, ty - cy
        length = np.hypot(ux, uy)
        ux, uy = ux / length, uy / length
        along = ((xx - cx) * ux + (yy - cy) * uy) / length
        w = smoothstep(0.28, 0.95, along) * ndi.gaussian_filter(poly_mask(zone).astype(np.float64), 3) * near
        save_map(name, w * ux, w * uy)
    manifest["bends"] = ["lift"] + [{"bunny-ear-r": "earR", "bunny-ear-l": "earL"}[n] for n in b["ears"]]

    # Its art leaves out anything "clear" near it (up to its outline), so a video playing underneath shows there.
    shown = art_alpha
    if b.get("clear"):
        clear = poly_mask(b["clear"]) & ~bunny
        shown = art_alpha * (1 - ndi.gaussian_filter(clear.astype(np.float64), 1))
    art = np.dstack([pic, (shown * 255).astype(np.uint8)])
    Image.fromarray(art[ay0:ay1, ax0:ax1]).save(os.path.join(out, "bunny-art.png"), optimize=True)
    manifest["layers"]["bunny-art"] = {"x": int(ax0), "y": int(ay0), "w": int(ax1 - ax0), "h": int(ay1 - ay0)}

    # Hover: the same faint glow as Anthony's, along its outline (inside its art, so it bends with it).
    glow = hover_glow(bunny)
    glow[..., 3] *= art_alpha
    glow8 = np.dstack([glow[..., :3], glow[..., 3:] * 255]).round().clip(0, 255).astype(np.uint8)
    Image.fromarray(glow8[ay0:ay1, ax0:ax1]).save(os.path.join(out, "bunny-glow.png"), optimize=True)

    # Awake face: erase the closed-eye lines, then draw open, sleepy eyes in the same ink.
    fx0, fy0, fx1, fy1 = b["face"]
    face = pic.astype(np.float64)[fy0:fy1, fx0:fx1] / 255
    lines = np.zeros(face.shape[:2], bool)
    for ex0, ey0, ex1, ey1 in b["closed"]:
        lines[ey0 - fy0:ey1 - fy0, ex0 - fx0:ex1 - fx0] = True
    face = inpaint_biharmonic(face, lines, channel_axis=-1)
    S, k = 4, b["eye_size"] * 4  # draw at 4x and shrink, for smooth edges
    big = Image.fromarray((face * 255).astype(np.uint8)).resize(((fx1 - fx0) * S, (fy1 - fy0) * S), Image.LANCZOS)
    d = ImageDraw.Draw(big)
    INK = (14, 8, 34)
    for cx, cy in b["eyes"]:
        ex, ey = (cx - fx0) * S, (cy - fy0) * S
        rw, rh = 11 * k, 12 * k
        lid_colour = tuple(int(v) for v in np.array(big)[int(ey - rh - 3 * k), int(ex)])
        d.ellipse((ex - rw, ey - rh, ex + rw, ey + rh), fill=INK)
        d.rectangle((ex - rw - 2 * k, ey - rh - 2 * k, ex + rw + 2 * k, ey - 4 * k), fill=lid_colour)  # heavy lid
        d.line((ex - rw - 2 * k, ey - 4 * k, ex + rw + 2 * k, ey - 4 * k), fill=INK, width=int(3 * k))
        d.ellipse((ex + 2 * k, ey - 2 * k, ex + 6 * k, ey + 2 * k), fill=(236, 226, 255))  # shine
    canvas = pic.copy()
    canvas[fy0:fy1, fx0:fx1] = np.array(big.resize((fx1 - fx0, fy1 - fy0), Image.LANCZOS))
    face_mask = np.zeros((H, W), bool)
    face_mask[fy0:fy1, fx0:fx1] = True
    save_layer("bunny-awake", face_mask & bunny, source=canvas, feather=1.2)

    # --- Anthony blinks ------------------------------------------------------------------------------
    # Closed eyes: fill each eye with the skin around it, then draw the closed lid along where the lower lid was.
    a = spec["anthony"]
    px0, py0, px1, py1 = a["patch"]
    patch = pic.astype(np.float64)[py0:py1, px0:px1] / 255
    opening = np.zeros((H, W), bool)
    for outline, _ in a["eyes"]:
        opening |= poly_mask(outline)
    if a.get("grow"):  # anything near the eye that isn't skin: the lid's ink, lashes, the white of the eye
        border = np.concatenate([px[py0, px0:px1], px[py1 - 1, px0:px1], px[py0:py1, px0], px[py0:py1, px1 - 1]])
        skin = np.median(border, axis=0)
        not_skin = np.abs(px - skin).sum(axis=-1) > 45
        opening |= ndi.binary_dilation(opening, iterations=a["grow"]) & ndi.binary_dilation(not_skin, iterations=1)
    opening = ndi.binary_dilation(opening, iterations=1)
    hole = opening[py0:py1, px0:px1]
    if a.get("grow"):
        # Fill from nearby skin only (an average weighted by distance), so the dark crease above the eye can't
        # pull the fill darker or push it lighter.
        ok = (~hole & ~not_skin[py0:py1, px0:px1]).astype(np.float64)
        weight = ndi.gaussian_filter(ok, 4)
        fill = np.dstack([ndi.gaussian_filter(patch[..., i] * ok, 4) for i in range(3)]) / weight[..., None]
        patch = np.where(hole[..., None], fill, patch)
    else:
        patch = inpaint_biharmonic(patch, hole, channel_axis=-1)
    S = 8
    big = Image.fromarray((patch * 255).astype(np.uint8)).resize(((px1 - px0) * S, (py1 - py0) * S), Image.LANCZOS)
    d = ImageDraw.Draw(big)
    for _, lid in a["eyes"]:  # a lash line, thickest in the middle and tapering at both corners
        pts = [((x - px0) * S, (y - py0) * S) for x, y in lid]
        for i, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
            wid = (1.5 + 1.7 * np.sin(np.pi * (i + 0.5) / (len(pts) - 1))) * S
            d.line((x0, y0, x1, y1), fill=(12, 6, 10), width=int(wid))
            d.ellipse((x1 - wid / 2, y1 - wid / 2, x1 + wid / 2, y1 + wid / 2), fill=(12, 6, 10))
    canvas = pic.copy()
    canvas[py0:py1, px0:px1] = np.array(big.resize((px1 - px0, py1 - py0), Image.LANCZOS))
    save_layer("anthony-blink", ndi.binary_dilation(opening, iterations=3), source=canvas, feather=1.2)

    save_layer("anthony", poly_mask(a["body"]), keep=False)  # only its outline is used, for the click area

    # Hover: a faint glow just outside his outline (traced by outline.py).
    him = np.asarray(Image.open(os.path.join(ROOT, "art", "room", "outlines", f"anthony-{scene}.png"))) > 127
    glow = hover_glow(him)
    ys, xs = np.nonzero(glow[..., 3] > 1 / 255)
    gx0, gy0, gx1, gy1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    glow8 = np.dstack([glow[..., :3], glow[..., 3:] * 255]).round().clip(0, 255).astype(np.uint8)
    Image.fromarray(glow8[gy0:gy1, gx0:gx1]).save(os.path.join(out, "anthony-glow.png"), optimize=True)
    manifest["layers"]["anthony-glow"] = {"x": int(gx0), "y": int(gy0), "w": int(gx1 - gx0), "h": int(gy1 - gy0)}

    # --- Objects that light up on hover --------------------------------------------------------------
    save_layer("player", poly_mask(spec["player"]))
    save_layer("lamp", poly_mask(spec["lamp"]))
    save_layer("shelf", poly_mask(spec["shelf"]) & ~bunny)
    # Speaker cones, which pump while a tape plays.
    for name, (cx, cy, rx, ry) in spec["speakers"].items():
        save_layer(name, ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1, feather=1.0)

    # --- Lit windows in the skyline, which go dark now and then -----------------------------------------
    sx0, sy0, sx1, sy1 = spec["sky"]
    sky = np.zeros((H, W), bool)
    sky[sy0:sy1, sx0:sx1] = True
    lab, _ = ndi.label(sky & (R > 98) & (G > 52) & (R - B > -42))
    for sl in ndi.find_objects(lab):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        ring = px[max(sl[0].start - 3, 0):sl[0].stop + 3, max(sl[1].start - 3, 0):sl[1].stop + 3]
        if 4 <= h <= 22 and 3 <= w <= 16 and np.median(ring[..., 0]) < 75:  # a window, with dark building around it
            dark = px[min(sl[0].stop + 3, H - 1), sl[1].start:sl[1].stop].mean(axis=0)  # the building just below
            manifest["lights"].append({"x": int(sl[1].start) - 1, "y": int(sl[0].start) - 1, "w": int(w) + 2, "h": int(h) + 2,
                                       "off": "#%02x%02x%02x" % tuple(int(v) for v in dark)})
    return manifest


manifest = {scene: build(scene, spec) for scene, spec in SCENES.items()}
with open(MANIFEST, "w") as f:
    json.dump(manifest, f, indent=1)
for scene, m in manifest.items():
    print(scene, "| layers:", ", ".join(m["layers"]), "| bends:", m["bends"], "| lights:", len(m["lights"]))
