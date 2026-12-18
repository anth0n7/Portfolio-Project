"""Save a video's frames as PNGs at a chosen frame rate, using Blender's built-in video reader (no ffmpeg needed).

Usage: /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/room/video_frames.py -- <video> <out folder> <fps>
"""
import os
import sys

import bpy

src, out, fps = sys.argv[-3], sys.argv[-2], int(sys.argv[-1])
os.makedirs(out, exist_ok=True)
sc = bpy.context.scene
clip = bpy.data.movieclips.load(os.path.abspath(src))
w, h = clip.size
sc.sequence_editor_create()
strips = sc.sequence_editor.strips if hasattr(sc.sequence_editor, "strips") else sc.sequence_editor.sequences
strips.new_movie("video", os.path.abspath(src), channel=1, frame_start=1)
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
sc.render.image_settings.file_format = "PNG"
sc.view_settings.view_transform = "Standard"  # pass the colours through unchanged
sc.view_settings.look = "None"
n = int(clip.frame_duration * fps / clip.fps)
for i in range(n):
    sc.frame_set(1 + round(i * clip.fps / fps))
    sc.render.filepath = os.path.join(os.path.abspath(out), f"{i + 1:03d}.png")
    bpy.ops.render.render(write_still=True)
print(f"{n} frames, {w}x{h}, from {clip.fps:g} fps")
