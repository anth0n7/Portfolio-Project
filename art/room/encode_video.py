"""Encode a folder of PNG frames as an H.264 MP4 for the web, using Blender's built-in FFmpeg (no ffmpeg needed).

Usage: /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/room/encode_video.py -- <frames folder> <out.mp4> <fps>
"""
import os
import sys
from glob import glob

import bpy

src, out, fps = os.path.abspath(sys.argv[-3]), os.path.abspath(sys.argv[-2]), int(sys.argv[-1])
frames = sorted(glob(os.path.join(src, "*.png")))
first = bpy.data.images.load(frames[0])
w, h = first.size
sc = bpy.context.scene
sc.sequence_editor_create()
strips = sc.sequence_editor.strips if hasattr(sc.sequence_editor, "strips") else sc.sequence_editor.sequences
strip = strips.new_image("frames", frames[0], channel=1, frame_start=1)
for f in frames[1:]:
    strip.elements.append(os.path.basename(f))
sc.frame_start, sc.frame_end = 1, len(frames)
sc.render.fps = fps
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
sc.view_settings.view_transform = "Standard"  # pass the colours through unchanged
sc.view_settings.look = "None"
st = sc.render.image_settings
if hasattr(st, "media_type"):
    st.media_type = "VIDEO"
st.file_format = "FFMPEG"
ff = sc.render.ffmpeg
ff.format = "MPEG4"
ff.codec = "H264"
ff.constant_rate_factor = "HIGH"
ff.ffmpeg_preset = "BEST"
ff.gopsize = 12
ff.audio_codec = "NONE"
sc.render.filepath = out
bpy.ops.render.render(animation=True)
print(f"encoded {len(frames)} frames, {w}x{h}, to {out}")
