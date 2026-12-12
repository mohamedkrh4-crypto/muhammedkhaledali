"""AVIF siblings for the portrait. The halftone is a flat ground plus one ink, which AVIF
codes far better than webp: the field drops from 495-537 kB at 800w to about 220 kB at
1200w with the marks intact, and the photograph from 286 kB to 80 kB at 800w.

The fields ship one width only. A downscaled field loses the marks it is made of, and the
800w encode came out larger than the 1200w one because a resampled halftone is harder to
code than a crisp one, so the plate takes the 1200 and the browser scales it."""
import sys
import os
import pillow_avif  # noqa: F401  registers the AVIF plugin
from PIL import Image

JOBS = [
    ("portrait-dotsb-1200.png", "portrait-dotsb-1200.avif", 45, None),
    ("portrait-dotsb-paper-1200.png", "portrait-dotsb-paper-1200.avif", 45, None),
    ("portrait-dotsb2-1200.webp", "portrait-dotsb2-1200.avif", 45, None),
    ("portrait-photo-1200.png", "portrait-photo-1200.avif", 52, None),
    ("portrait-photo-1200.png", "portrait-photo-800.avif", 52, 800),
]
for src, out, q, width in JOBS:
    im = Image.open(f"public/images/{src}").convert("RGBA")
    if width:
        im = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS)
    path = f"public/images/{out}"
    im.save(path, "AVIF", quality=q, speed=6)
    print(f"{path} {os.path.getsize(path) // 1024} kB", file=sys.stderr)
