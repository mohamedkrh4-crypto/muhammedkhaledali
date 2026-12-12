"""The glyph field: the portrait drawn as a grid of tiny typographic characters.

At 1:1 the reference's marks are letterforms, so the figure reads as a mass of type with
light inside it. This draws the same idea from a graded portrait: one cell per mark, the
character picked by how much light lands there, the mark's alpha carrying the tone.

The field is drawn on a transparent ground, so the page's own black is what sits between the
marks and there is no plate edge to see. The silhouette lets go twice over: the marks thin
out with distance from the edge, and their alpha falls to nothing there, so a shoulder or an
arm leaves the frame instead of being cut by it. Hair keeps its curls because the ink map is
spread across the figure's own range with its shadows lifted, not crushed to black.

  dark   cream glyphs, nothing else: the photograph belongs to the reveal, not to the rest
  paper  the figure printed as a dark mass with cream glyphs standing on it, which is what
         the reference's pale page shows
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

INK_MAP = "/tmp/p3-ink.png"
INK_MAP_PAPER = "/tmp/p3-ink-paper.png"
ALPHA_MAP = "/tmp/p3-alpha.npy"
PHOTO = "/tmp/p3-photo.png"

STEP = 8                      # 150 marks across a 1200px plate
RAMP = ".,:;ilrtfxnzuoeamwBRMW@"
FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
INK = (255, 246, 234)         # the cream of the reference's marks
MASS = (15, 14, 13)           # the dark mass the pale page prints the figure as

ALPHA_FLOOR = 0.34            # every cell in the figure prints something, so it reads as a mass
EDGE_IN = 1.0                 # how the field lets go at the silhouette
EDGE_OUT = 34.0
EDGE_POWER = 1.05
PAPER_EDGE_OUT = 40.0
PAPER_EDGE_POWER = 1.15
PAPER_VFADE = (0.62, 0.98)
# the source frame cuts both arms at the sides and the sweater at the bottom; those edges
# dissolve over a run so the figure leaves the frame rather than being chopped by it
FRAME = {"left": (0.070, 1.45), "right": (0.150, 1.25), "bottom": (0.055, 1.30)}
FRAME_PAPER = {"left": (0.045, 1.60), "right": (0.095, 1.60), "bottom": (0.050, 1.30)}


def frame_alpha(x, y, W, H):
    a = 1.0
    for side, (w, p) in FRAME.items():
        if side == "left":
            t = np.clip((w - x / W) / w, 0, 1)
        elif side == "right":
            t = np.clip((x / W - (1.0 - w)) / w, 0, 1)
        else:
            t = np.clip((y / H - (1.0 - w)) / w, 0, 1)
        a *= 1.0 - t ** p
    return float(a)


def cells(ink, alpha, step):
    from scipy import ndimage
    H, W = ink.shape
    dist = ndimage.distance_transform_edt(alpha > 0.1)
    out = []
    for j in range(H // step):
        for i in range(W // step):
            y0, x0 = j * step, i * step
            al = alpha[y0:y0 + step, x0:x0 + step]
            cov = float(al.mean())
            if cov < 0.05:
                continue
            v = float(ink[y0:y0 + step, x0:x0 + step].mean())
            out.append((i, j, x0, y0, cov, v, float(dist[y0:y0 + step, x0:x0 + step].max())))
    return (W, H), out


def jitter(i, j, seed):
    h1 = ((i * 2654435761 + seed) ^ (j * 40503 + seed)) % 997 / 997.0
    h2 = ((i * 2246822519 + seed) ^ (j * 3266489917 + seed)) % 991 / 991.0
    return h1, h2


def draw_field(size, grid, mode, step, seed=0, alpha_map=None):
    W, H = size
    if mode == "paper":
        solid = np.clip((alpha_map - 0.30) / 0.32, 0, 1)
        yy = np.linspace(0, 1, H)[:, None]
        xx = np.linspace(0, 1, W)[None, :]
        vfade = np.clip(1.0 - (yy - PAPER_VFADE[0]) / (PAPER_VFADE[1] - PAPER_VFADE[0]), 0, 1)
        m = np.ones((H, W), np.float32)
        for side, (w, p) in FRAME_PAPER.items():
            if side == "left":
                t = np.clip((w - xx) / w, 0, 1)
            elif side == "right":
                t = np.clip((xx - (1.0 - w)) / w, 0, 1)
            else:
                t = np.clip((yy - (1.0 - w)) / w, 0, 1)
            m = m * (1.0 - t ** p)
        mass = np.zeros((H, W, 4), np.uint8)
        mass[:, :, 0], mass[:, :, 1], mass[:, :, 2] = MASS
        mass[:, :, 3] = (solid * vfade * m * 255).astype(np.uint8)
        out = Image.fromarray(mass, "RGBA")
    else:
        out = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    font = ImageFont.truetype(FONT_PATH, max(7, int(step * 1.34)))
    edge_out = EDGE_OUT if mode == "dark" else PAPER_EDGE_OUT
    power = EDGE_POWER if mode == "dark" else PAPER_EDGE_POWER
    for i, j, x0, y0, cov, v, dist in grid:
        ramp = max(0.0, min(1.0, (dist - EDGE_IN) / (edge_out - EDGE_IN))) ** power
        fa = frame_alpha(x0 + step / 2, y0 + step / 2, W, H)
        h1, h2 = jitter(i, j, seed)
        # marks thin out to single characters as the figure lets go of the ground
        if h1 > (ramp * (0.30 + 0.70 * v)) * (0.35 + 0.65 * fa):
            continue
        if mode == "paper" and v < 0.24:
            continue
        ch = RAMP[min(len(RAMP) - 1, int(v * (len(RAMP) - 1) + 0.35))]
        base = ALPHA_FLOOR + (1 - ALPHA_FLOOR) * v if mode == "dark" else 0.16 + 0.84 * v ** 1.25
        a = base * ramp * fa * cov ** 0.35
        if a < 0.012:
            continue
        x = x0 + step * (0.02 + 0.06 * h1)
        y = y0 + step * (-0.06 + 0.08 * h2)
        d.text((x, y), ch, font=font, fill=INK + (int(round(255 * min(1.0, a))),))
    return out


def main():
    ink = np.array(Image.open(INK_MAP).convert("L")).astype(np.float32) / 255.0
    ink_paper = np.array(Image.open(INK_MAP_PAPER).convert("L")).astype(np.float32) / 255.0
    alpha = np.load(ALPHA_MAP)
    size, grid = cells(ink, alpha, STEP)
    _, grid_paper = cells(ink_paper, alpha, STEP)
    print("glyph grid", len(grid), "cells across", size[0] // STEP, file=sys.stderr)
    outs = {
        "dark": draw_field(size, grid, "dark", STEP, 0),
        "dark-b": draw_field(size, grid, "dark", STEP, 7717),
        "paper": draw_field(size, grid_paper, "paper", STEP, 0, alpha_map=alpha),
    }
    names = {"dark": "dotsb", "dark-b": "dotsb2", "paper": "dotsb-paper"}
    for key, im in outs.items():
        im.save(f"/tmp/glyph-{key}.png")
        for px in (1200, 800):
            r = im if px == 1200 else im.resize((800, int(800 * im.height / im.width)), Image.LANCZOS)
            r.save(f"public/images/portrait-{names[key]}-{px}.webp", "WEBP", quality=90, method=6)
            r.save(f"public/images/portrait-{names[key]}-{px}.png", "PNG", optimize=True)
    photo = Image.open(PHOTO).convert("RGBA")
    for px in (1200, 800):
        r = photo if px == 1200 else photo.resize((800, int(800 * photo.height / photo.width)), Image.LANCZOS)
        r.save(f"public/images/portrait-photo-{px}.webp", "WEBP", quality=92, method=6)
        r.save(f"public/images/portrait-photo-{px}.png", "PNG", optimize=True)
    for key, ground, name in (("dark", (10, 10, 11), "glyph-dark"), ("paper", (233, 235, 228), "glyph-paper")):
        plate = outs[key].resize((422, 528), Image.LANCZOS)
        bg = Image.new("RGBA", plate.size, ground + (255,))
        bg.alpha_composite(plate)
        bg.convert("RGB").save(f"/downloads/{name}-422.png")
    print("written", file=sys.stderr)


if __name__ == "__main__":
    main()
