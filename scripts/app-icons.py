#!/usr/bin/env python3
"""Draws every app icon from assets/source/app-icon-source.png (needs Pillow). Run from the app folder.
Same geometry as deilar-mobile-new/scripts/app-icons.py, so the launcher mask never cuts the lettering."""
import math
from PIL import Image, ImageDraw

src = Image.open('assets/source/app-icon-source.png').convert('RGBA')
W = src.width                               # 1254
CX, CY = 627, 622                           # centre of the rounded square in the source
X0, Y0, X1, Y1, R = 70, 75, 1186, 1170, 245 # inside its bevelled rim
CANVAS, IOS_SIDE = 1888, 1240               # CANVAS = the 108dp adaptive layer; lettering stays in the 66dp safe circle

# Full-bleed square: outside the shape each pixel repeats the nearest edge pixel.
px = src.load()
full = Image.new('RGB', (CANVAS, CANVAS))
out = full.load()
for j in range(CANVAS):
    y = j + CY - CANVAS // 2
    for k in range(CANVAS):
        x = k + CX - CANVAS // 2
        ax, ay = min(max(x, X0 + R), X1 - R), min(max(y, Y0 + R), Y1 - R)
        d = math.hypot(x - ax, y - ay)
        sx, sy = (round(ax + (x - ax) * R / d), round(ay + (y - ay) * R / d)) if d > R else (x, y)
        out[k, j] = px[sx, sy][:3]

off = (CANVAS - IOS_SIDE) // 2
square = full.crop((off, off, off + IOS_SIDE, off + IOS_SIDE))
square.resize((1024, 1024), Image.LANCZOS).save('assets/icon.png')              # opaque: Apple refuses transparency
full.resize((1024, 1024), Image.LANCZOS).save('assets/adaptive-icon.png')
square.resize((512, 512), Image.LANCZOS).save('store/play-icon-512.png')
square.resize((48, 48), Image.LANCZOS).save('assets/favicon.png')
mask = Image.new('L', (W, W), 0)
ImageDraw.Draw(mask).rounded_rectangle((43, 48, 1213, 1197), 270, fill=255)
shaped = src.copy(); shaped.putalpha(mask)
shaped.crop((37, 32, 1217, 1212)).resize((1024, 1024), Image.LANCZOS).save('assets/splash-icon.png')
print('icons written')
