"""Anthony looking around, or the bunny waking up, from a video made from the room picture itself.

The videos (docs/redesign/room/videos/<who>-<picture>.mp4) were made with Hailuo's image-to-video tool, starting
from the room picture (reference.png or reference-tall.png), so every frame is the same art with only one of them
moving. Anthony's whole body sways a little as he turns his head, so a cut-out of just his head would leave seams
where it meets the still picture (it did, across his arm). This script lines each frame up with the picture and
keeps all of whoever moves plus a margin of the still room around them, so the soft edge falls on wall and floor
that don't move. It matches the frames' colours to the picture, crops them, and encodes them as a small MP4, with a
mask image that softens its edge on the page.

Usage: python3 art/room/look.py <folder of the video's frames as PNGs> <anthony|bunny> <wide|tall>
The video must have been made from that picture. Extract its frames at the subject's rate (FPS below: 12, or 24
for the bunny) with ffmpeg (ffmpeg -i video.mp4 -vf fps=12 frames/%03d.png) or, without ffmpeg, with Blender:
Blender -b --factory-startup -P art/room/video_frames.py -- video.mp4 frames 12
Encoding uses Blender too (art/room/encode_video.py).

Writes src/assets/room/look/<who>-<picture>.mp4 and <who>-<picture>-mask.png, and their entry in
src/components/room/look.json.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from glob import glob

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
from skimage.feature import ORB, match_descriptors
from skimage.measure import ransac
from skimage.registration import optical_flow_tvl1
from skimage.transform import AffineTransform, SimilarityTransform, warp

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"
# Per subject and picture: a point on their face (to pick out the moving part) and where they can be (x0, y0, x1,
# y1). The video must be made from that picture: they're drawn a little differently in each, and so is the room.
WHERE = {
    "anthony": {"wide": {"face": (745, 350), "near": (480, 170, 1130, 905)},
                "tall": {"face": (415, 800), "near": (159, 622, 784, 1345)}},
    # Awake, the bunny sits up with its ears raised, in front of the bed and the shelf.
    "bunny": {"wide": {"face": (1263, 793), "near": (985, 420, 1610, 905)},
              # In the tall picture it's at the right edge, its left ear next to Anthony's shoe (not in near).
              "tall": {"face": (800, 1250), "near": (598, 880, 941, 1372)}},
}
# Frames per second in the folder. The bunny's ears shoot up when it's startled, which looks choppy at 12.
FRAME_RATE = {"anthony": 12, "bunny": 24}
WHO, SCENE = sys.argv[2], sys.argv[3]
NAME = f"{WHO}-{SCENE}"
FACE, NEAR = WHERE[WHO][SCENE]["face"], WHERE[WHO][SCENE]["near"]
FPS = FRAME_RATE[WHO]
per12 = lambda n: round(n * FPS / 12)  # a number of frames at 12 fps, at this rate
MARGIN = 14  # picture pixels of still room kept around them, for the soft edge to fade over
DETAIL = 1.25  # most video pixels per picture pixel to keep
SMOOTH = per12(4)  # frames over which the camera's drift is averaged (more is steadier but follows it more loosely)
IN, OUT = per12(4), per12(9)  # frames spent gliding from the picture at the start and back into it at the end

frames = sorted(glob(os.path.join(sys.argv[1], "*.png")))
pic = np.asarray(Image.open(os.path.join(ROOT, "src/assets/room/layers", SCENE, "plate.png")).convert("RGB")) / 255
H, W = pic.shape[:2]
load = lambda f: np.asarray(Image.open(f).convert("RGB")) / 255
first = load(frames[0])

# Line the video up with the picture, using the room (which doesn't move).
gray = lambda a: a @ [0.299, 0.587, 0.114]
a, b = ORB(n_keypoints=3000), ORB(n_keypoints=3000)
a.detect_and_extract(gray(first))
b.detect_and_extract(gray(pic))
m = match_descriptors(a.descriptors, b.descriptors, cross_check=True)
T, _ = ransac((a.keypoints[m[:, 0]][:, ::-1], b.keypoints[m[:, 1]][:, ::-1]), SimilarityTransform,
              min_samples=3, residual_threshold=2, max_trials=4000, rng=0)
place = lambda f: warp(load(f), T.inverse, output_shape=(H, W), order=3)

# What moves: the biggest change from the first frame, anywhere in the video, joined up with their face.
change = np.zeros(first.shape[:2])
for f in frames[1:]:
    change = np.maximum(change, np.abs(load(f) - first).mean(axis=-1))
change = ndi.gaussian_filter(warp(change, T.inverse, output_shape=(H, W), order=1), 2)
near = np.zeros((H, W), bool)
near[NEAR[1]:NEAR[3], NEAR[0]:NEAR[2]] = True
moving = ndi.binary_closing((change > 0.05) & near, iterations=8)
lab, _ = ndi.label(moving)
# Flat areas (Anthony's trousers) barely change, so close the outline up firmly: no holes inside.
moving = ndi.binary_closing(np.pad(lab == lab[FACE[1], FACE[0]], 30), iterations=30)[30:-30, 30:-30]
moving = ndi.binary_fill_holes(moving)
moving = ndi.binary_dilation(moving, iterations=MARGIN)
alpha = ndi.gaussian_filter(moving.astype(np.float64), MARGIN / 2.5)

# The video's camera isn't quite still: it zooms in a few pixels while Anthony turns, so the room around him (the
# window frame and sill) would shift against the picture's. Line up every frame on its own, using only the still room
# close around whoever moves (it warps a little unevenly, so the far room would pull them off).
bg = ~ndi.binary_dilation(moving, iterations=20)
my, mx = np.nonzero(moving)
bg[: max(my.min() - 150, 0)], bg[my.max() + 150:] = False, False
bg[:, : max(mx.min() - 150, 0)], bg[:, mx.max() + 150:] = False, False


def watermark(pts):
    """Points (x, y) on Hailuo's watermark, in the video's bottom right corner: it isn't in the picture."""
    vh, vw = first.shape[:2]
    return (pts[:, 0] > vw * 0.8) & (pts[:, 1] > vh * 0.92)


def line_up(f):
    o = ORB(n_keypoints=3000)
    o.detect_and_extract(gray(load(f)))
    mm = match_descriptors(o.descriptors, b.descriptors, cross_check=True)
    src, dst = o.keypoints[mm[:, 0]][:, ::-1], b.keypoints[mm[:, 1]][:, ::-1]
    keep = bg[dst[:, 1].astype(int).clip(0, H - 1), dst[:, 0].astype(int).clip(0, W - 1)] & ~watermark(src)
    t, _ = ransac((src[keep], dst[keep]), AffineTransform, min_samples=3, residual_threshold=2,
                  max_trials=4000, rng=0)
    return t


# Each fit is a little noisy, and that noise would make the room shake. The camera's drift is slow, so follow it
# smoothly: average each frame's fit with its neighbours'.
fits = ndi.gaussian_filter1d(np.array([line_up(f).params for f in frames]), SMOOTH, axis=0, mode="nearest")
aligned = {f: AffineTransform(matrix=m) for f, m in zip(frames, fits)}
place = lambda f: warp(load(f), aligned[f].inverse, output_shape=(H, W), order=3)
ys, xs = np.nonzero(alpha > 0.01)
x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

# Colours: the video's are a little off, and a straight fit on the room around Anthony leaves his skin a bit pale.
# First fit each channel on the room around them, just to find the frame closest to the picture; then map each
# channel's tones over all of them (and the room around them) from that frame onto the picture, matching their
# histograms. Tones are mapped, not pixels, so the small differences in pose don't matter.
ring = (alpha > 0.02) & (alpha < 0.6)
p0 = place(frames[0])
fit = [np.polyfit(p0[..., c][ring], pic[..., c][ring], 1) for c in range(3)]


def tone_map(src, dst, weight):
    """Per channel: a 256-step lookup taking src's tones onto dst's, matching weighted histograms."""
    maps = []
    for c in range(3):
        bins = np.linspace(0, 1, 257)
        hs, _ = np.histogram(src[..., c], bins, weights=weight)
        hd, _ = np.histogram(dst[..., c], bins, weights=weight)
        cs, cd = np.cumsum(hs) / hs.sum(), np.cumsum(hd) / hd.sum()
        maps.append(np.interp(cs, cd, bins[1:]))
    return maps


# Frames at the video's own size, but no more than DETAIL times their size in the picture (even, for H.264).
k = min(1 / T.scale, DETAIL)
fw, fh = 2 * round((x1 - x0) * k / 2), 2 * round((y1 - y0) * k / 2)
tmp = tempfile.mkdtemp()
w = alpha[y0:y1, x0:x1, None]
still = pic[y0:y1, x0:x1]
placed = [place(f)[y0:y1, x0:x1] for f in frames]
far = [float((np.abs(np.dstack([np.polyval(fit[c], q[..., c]) for c in range(3)]) - still) * w).mean()) for q in placed]

# The ends. The video doesn't start in the picture's pose (Anthony's head is tilted down at first), so start at the
# last frame before they move that is close to the picture.
half = len(placed) // 2
start = max(i for i in range(half) if far[i] <= min(far[:half]) * 1.08)
maps = tone_map(placed[start], still, w[..., 0])
grade = lambda q: np.dstack([np.interp(q[..., c], np.linspace(0, 1, 257)[1:], maps[c]) for c in range(3)]).clip(0, 1)
clip = [grade(q) for q in placed]


def morph(a, b, t):
    """The in-between at t of a and b: each pushed part way along the optical flow between them, then mixed."""
    v, u = optical_flow_tvl1(gray(b), gray(a))  # b(r, c) ~ a(r + v, c + u)
    rr, cc = np.mgrid[: a.shape[0], : a.shape[1]].astype(np.float64)
    pull = lambda img, dr, dc: np.dstack([ndi.map_coordinates(img[..., k], [rr + dr, cc + dc], order=1, mode="nearest")
                                          for k in range(3)])
    return [(1 - x) * pull(a, x * v, x * u) + x * pull(b, -(1 - x) * v, -(1 - x) * u) for x in t]


# Glide in from the picture and back into it at the end, so the video starts and finishes exactly on the still
# image: fading it in and out on the page changes nothing, and nobody jumps.
ease = lambda n: [0.5 - 0.5 * np.cos(np.pi * (k + 1) / (n + 1)) for k in range(n)]
clip = morph(still, clip[start], ease(IN)) + clip[start:] + morph(clip[-1], still, ease(OUT)) + [still]

for i, rgb in enumerate(clip):
    im = Image.fromarray((rgb * 255).round().astype(np.uint8)).resize((fw, fh), Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(1.2, 60, 1)).save(os.path.join(tmp, f"{i:03d}.png"))

out = os.path.join(ROOT, "src/assets/room/look")
os.makedirs(out, exist_ok=True)
for old in (f"{NAME}.mp4", f"{NAME}-mask.png"):
    if os.path.exists(os.path.join(out, old)):
        os.remove(os.path.join(out, old))
enc = os.path.join(tmp, "enc")
subprocess.run([BLENDER, "-b", "--factory-startup", "-P", os.path.join(ROOT, "art/room/encode_video.py"), "--",
                tmp, os.path.join(enc, "look.mp4"), str(FPS)], check=True, capture_output=True)
shutil.move(glob(os.path.join(enc, "*.mp4"))[0], os.path.join(out, f"{NAME}.mp4"))
shutil.rmtree(tmp)

# The mask: white, with the soft edge in its alpha (what CSS mask-image reads).
a8 = (alpha[y0:y1, x0:x1] * 255).round().astype(np.uint8)
mask = Image.merge("RGBA", (*[Image.new("L", a8.shape[::-1], 255)] * 3, Image.fromarray(a8)))
mask.save(os.path.join(out, f"{NAME}-mask.png"), optimize=True)

data = os.path.join(ROOT, "src/components/room/look.json")
info = json.load(open(data)) if os.path.exists(data) else {}
info.setdefault(WHO, {})[SCENE] = {"x": int(x0), "y": int(y0), "w": int(x1 - x0), "h": int(y1 - y0), "frames": len(clip), "fps": FPS}
with open(data, "w") as f:
    json.dump(info, f, indent=1)
print(f"{len(clip)} frames (from video frame {start}), {fw}x{fh} each, scale {T.scale:.3f}, box {x0},{y0} {x1 - x0}x{y1 - y0}, "
      f"video {os.path.getsize(os.path.join(out, f'{NAME}.mp4')) // 1024} KB")
