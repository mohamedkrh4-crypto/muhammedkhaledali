"""The glyph field: the portrait drawn as a grid of tiny typographic characters.

The reference portrait is not made of round dots. At 1:1 its marks are letterforms, so the
figure reads as a mass of type with light inside it. This renders the same idea from a
graded portrait: one cell per mark, the character chosen by how much light lands there, and
the mark's alpha carrying the tone.

  dark   cream glyphs on a near-black ground, the field thinning out at the silhouette
  paper  the figure printed as a dark mass with cream glyphs standing on it, which is what
         the reference's pale page shows: a dark mass with light marks, not dark marks on a
         pale field

Two dark frames with different jitter make the resting drift; nothing else differs between
them, so the crossfade reads as the marks moving.
"""
import math
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC_DARK = sys.argv[1]
SRC_PAPER = sys.argv[2] if len(sys.argv) > 2 else SRC_DARK

STEP = 8                      # 150 marks across a 1200px plate
RAMP = ".,:;ilrtfxnzuoeamwBRMW@"
FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
INK = (255, 246, 234)         # the cream of the reference's marks
MASS = (17, 16, 15)           # the dark mass the pale page prints the figure as

KNEE = 0.02                   # below this luminance a cell carries almost no type
SPAN = 0.55
GAMMA = 0.72
ALPHA_FLOOR = 0.30            # every cell in the figure prints something, so it reads as a mass
EDGE_IN = 1.0                 # how the field lets go at the silhouette
EDGE_OUT = 22.0
EDGE_POWER = 0.85
PAPER_EDGE_OUT = 46.0
PAPER_EDGE_POWER = 1.45
PAPER_VFADE = (0.60, 0.98)    # the pale state lets go at the bottom over a long run


def cells(src_path, step):
    im = Image.open(src_path).convert("RGBA")
    W, H = im.size
    a = np.array(im).astype(np.float32)
    alpha = a[:, :, 3] / 255.0
    L = (0.2126 * a[:, :, 0] + 0.7152 * a[:, :, 1] + 0.0722 * a[:, :, 2]) / 255.0
    # distance inside the silhouette, for the edge falloff
    from scipy import ndimage
    dist = ndimage.distance_transform_edt(alpha > 0.1)
    out = []
    for j in range(H // step):
        for i in range(W // step):
            y0, x0 = j * step, i * step
            al = alpha[y0:y0 + step, x0:x0 + step]
            cov = float(al.mean())
            if cov < 0.06:
                continue
            w = al + 1e-6
            lum = float((L[y0:y0 + step, x0:x0 + step] * w).sum() / w.sum())
            out.append((i, j, x0, y0, cov, lum, float(dist[y0:y0 + step, x0:x0 + step].max())))
    return (W, H), out, alpha


def jitter(i, j, seed):
    h1 = ((i * 2654435761 + seed) ^ (j * 40503 + seed)) % 997 / 997.0
    h2 = ((i * 2246822519 + seed) ^ (j * 3266489917 + seed)) % 991 / 991.0
    return h1, h2


def keep_mark(i, j, d, ink, edge_out, power, seed):
    ramp = max(0.0, min(1.0, (d - EDGE_IN) / (edge_out - EDGE_IN)))
    h, _ = jitter(i, j, seed)
    return h <= (ramp ** power) * (0.34 + 0.66 * ink)


def draw_field(size, grid, mode, step, seed=0, paper_alpha=None):
    W, H = size
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(out)

    # the pale state prints the figure as a mass first: the reference's light page is a dark
    # body with light marks standing on it, not dark marks floating on paper
    if mode == "paper" and paper_alpha is not None:
        mass = np.zeros((H, W, 4), np.float32)
        solid = np.clip((paper_alpha - 0.30) / 0.32, 0, 1)
        yy = np.linspace(0, 1, H)[:, None]
        vfade = np.clip(1.0 - (yy - PAPER_VFADE[0]) / (PAPER_VFADE[1] - PAPER_VFADE[0]), 0, 1)
        mass[:, :, 0], mass[:, :, 1], mass[:, :, 2] = MASS
        mass[:, :, 3] = solid * vfade * 255
        out = Image.fromarray(mass.astype(np.uint8), "RGBA")
        d = ImageDraw.Draw(out)

    font = ImageFont.truetype(FONT_PATH, max(7, int(step * 1.34)))
    edge_out = EDGE_OUT if mode == "dark" else PAPER_EDGE_OUT
    power = EDGE_POWER if mode == "dark" else PAPER_EDGE_POWER
    for i, j, x0, y0, cov, lum, dist in grid:
        ink = max(0.0, min(1.0, (lum - KNEE) / SPAN)) ** GAMMA
        if mode == "dark":
            if not keep_mark(i, j, dist, ink, edge_out, power, seed):
                continue
            ch = RAMP[min(len(RAMP) - 1, int(ink * (len(RAMP) - 1) + 0.35))]
            a = ALPHA_FLOOR + (1 - ALPHA_FLOOR) * ink
            fill = INK + (int(round(255 * min(1.0, a * cov ** 0.35))),)
        else:
            # on paper the mass carries the figure; the type is the light on top of it
            if ink < 0.10:
                continue
            if not keep_mark(i, j, dist, ink, edge_out, power, seed):
                continue
            ch = RAMP[min(len(RAMP) - 1, int(ink * (len(RAMP) - 1) + 0.35))]
            a = 0.20 + 0.80 * ink
            fill = INK + (int(round(255 * min(1.0, a))),)
        h1, h2 = jitter(i, j, seed)
        x = x0 + step * (0.02 + 0.06 * h1)
        y = y0 + step * (-0.06 + 0.08 * h2)
        d.text((x, y), ch, font=font, fill=fill)
    return out


def photo_pass(im, src_path, strength):
    """The reference keeps a photographic face inside the field. The graded source goes under
    the type, feathered by the lit-plane mask, so the face reads as an image showing between
    the marks rather than as characters alone."""
    import os
    if not os.path.exists("/tmp/glyphmask.npy"):
        return im
    m = np.load("/tmp/glyphmask.npy")
    src = Image.open(src_path).convert("RGBA")
    if src.size != im.size:
        src = src.resize(im.size, Image.LANCZOS)
        m = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)) / 255.0
    a = np.array(src).astype(np.float32)
    a[:, :, 3] = a[:, :, 3] * m * strength
    base = Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")
    base.alpha_composite(im)
    return base


def main():
    size, grid_dark, alpha = cells(SRC_DARK, STEP)
    _, grid_paper, alpha_p = cells(SRC_PAPER, STEP)
    print("glyph grid", len(grid_dark), "cells across", size[0] // STEP, file=sys.stderr)
    outs = {
        "dark": photo_pass(draw_field(size, grid_dark, "dark", STEP, 0), SRC_DARK, 0.92),
        "dark-b": photo_pass(draw_field(size, grid_dark, "dark", STEP, 7717), SRC_DARK, 0.92),
        "paper": draw_field(size, grid_paper, "paper", STEP, 0, paper_alpha=alpha_p),
    }
    names = {"dark": "dotsb", "dark-b": "dotsb2", "paper": "dotsb-paper"}
    for key, im in outs.items():
        im.save(f"/tmp/glyph-{key}.png")
        for px in (1200, 800):
            r = im if px == 1200 else im.resize((800, int(800 * im.height / im.width)), Image.LANCZOS)
            r.save(f"public/images/portrait-{names[key]}-{px}.webp", "WEBP", quality=90, method=6)
            r.save(f"public/images/portrait-{names[key]}-{px}.png", "PNG", optimize=True)
    for key, ground, name in (("dark", (10, 10, 11), "glyph-dark"), ("paper", (233, 235, 228), "glyph-paper")):
        plate = outs[key].resize((422, 528), Image.LANCZOS)
        bg = Image.new("RGBA", plate.size, ground + (255,))
        bg.alpha_composite(plate)
        bg.convert("RGB").save(f"/downloads/{name}-422.png")
    print("written", file=sys.stderr)


if __name__ == "__main__":
    main()
