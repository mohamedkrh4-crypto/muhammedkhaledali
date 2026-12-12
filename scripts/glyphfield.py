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

Both variants take their silhouette, and therefore their edge, from one decontaminated
source (/tmp/field-src.png): every see-through pixel on its rim carries the figure's own
colour rather than the bright room behind him, which is what the old asset's pale ring was.
The photograph the reveal brings up is /tmp/reveal-src.png, already eroded and feathered
inside that silhouette, so it is gone before it reaches the edge and a plain crossfade
gives the reference's behaviour: the glyphs keep the perimeter and the photograph only
ever appears in the interior.
"""
import sys
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

FIELD_SRC = "/tmp/field3.png"        # from /downloads/n_field-25929d65.png, 1200x1600
REVEAL_SRC = "/tmp/reveal3.png"      # from /downloads/n_reveal-0a5c8f95.png, same crop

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
# The cut is tight to him: the sweater runs to the left, right and bottom edge of the
# canvas, so the plate crops him there. Both layers leave through the same short run, so
# the photograph is never cut off square by the plate while the glyphs dissolve. Kept
# short, because the sweater's bottom is meant to stay whole.
FRAME = {"left": (0.045, 1.45), "right": (0.060, 1.30), "bottom": (0.030, 1.30)}
FRAME_PAPER = {"left": (0.040, 1.50), "right": (0.050, 1.40), "bottom": (0.028, 1.30)}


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


def frame_mask(W, H, spec):
    """The same frame run as a mask, so the photograph can leave with the glyphs."""
    yy = np.linspace(0, 1, H)[:, None]
    xx = np.linspace(0, 1, W)[None, :]
    m = np.ones((H, W), np.float32)
    for side, (w, p) in spec.items():
        if side == "left":
            t = np.clip((w - xx) / w, 0, 1)
        elif side == "right":
            t = np.clip((xx - (1.0 - w)) / w, 0, 1)
        else:
            t = np.clip((yy - (1.0 - w)) / w, 0, 1)
        m = m * (1.0 - t ** p)
    return m


def cells(ink, alpha, step):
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


def tone_maps(src):
    """The ink map and the silhouette, both read from the decontaminated source."""
    rgb = np.asarray(src.convert("RGB"), np.float32) / 255.0
    al = np.asarray(src.split()[-1], np.float32) / 255.0
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    fig = al > 0.5
    # spread the figure's own range, lift the shadows so hair keeps its curls, then a touch
    # of local contrast so strands separate instead of pooling into one dark hole
    lo, hi = np.percentile(L[fig], 1.0), np.percentile(L[fig], 97.0)
    ink = np.clip((L - lo) / (hi - lo), 0, 1) ** 0.62
    blur = cv2.GaussianBlur(ink, (0, 0), 9.0)
    ink = np.clip(ink + 0.75 * (ink - blur), 0, 1)
    H = ink.shape[0]
    hair = np.zeros_like(fig)
    hair[:int(H * 0.34)] = True
    hair &= fig
    ink_paper = ink.copy()          # the pale page prints the hair dark, so it keeps the plain tone
    ink = np.where(hair, np.clip(ink * 1.45 + 0.05, 0, 0.92), ink)
    ink = cv2.GaussianBlur(ink, (0, 0), 0.8)
    return ink, ink_paper, al, rgb


def report(field, reveal, ink):
    """What the numbers say about the edge, printed so the claim can be checked."""
    a = np.asarray(field.split()[-1], np.float32) / 255.0
    ra = np.asarray(reveal.split()[-1], np.float32) / 255.0
    frgb = np.asarray(field.convert("RGB"), np.float32) / 255.0
    print("field silhouette coverage", round(float((a > 0.5).mean()), 4))
    ai = np.asarray(field.split()[-1])
    part = (ai > 0) & (ai < 250)
    solid = ai >= 250
    idx = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    near = frgb[idx[0], idx[1]]
    print("field rim: %d see-through px, mean |rgb - nearest solid| = %.2f/255, "
          "rim mean rgb %s vs interior %s"
          % (int(part.sum()),
             float(np.abs(frgb[part] - near[part]).mean() * 255),
             np.round(frgb[part].mean(0) * 255, 1),
             np.round(frgb[solid].mean(0) * 255, 1)))
    d = ndimage.distance_transform_edt(a > 0.5)
    inside = d > 0
    print("reveal alpha: first touch at %.1fpx inside the edge, half at %.1fpx, full at %.1fpx"
          % (float(d[(ra > 0.01) & inside].min()),
             float(np.percentile(d[(ra > 0.49) & inside], 1)),
             float(np.percentile(d[(ra > 0.99) & inside], 1))))
    for lo, hi in ((0, 4), (4, 8), (8, 12), (12, 20), (20, 30), (30, 40), (40, 56), (56, 80), (80, 400)):
        m = (d > lo) & (d <= hi)
        print("   %3d-%3dpx inside: reveal alpha max %.3f mean %.3f"
              % (lo, hi, float(ra[m].max()), float(ra[m].mean())))
    rr = np.asarray(reveal.convert("RGB"), np.float32) / 255.0
    ra8 = np.asarray(reveal.split()[-1])
    rp = (ra8 > 0) & (ra8 < 250)
    rs = ra8 >= 250
    rl = 0.2126 * rr[..., 0] + 0.7152 * rr[..., 1] + 0.0722 * rr[..., 2]
    print("reveal feather band: mean rgb %s, max luma %.3f | interior mean rgb %s, max luma %.3f"
          % (np.round(rr[rp].mean(0) * 255, 1), float(rl[rp].max()),
             np.round(rr[rs].mean(0) * 255, 1), float(rl[rs].max())))
    print("ink on figure pct 5/50/95",
          [round(float(np.percentile(ink[a > 0.5], p)), 3) for p in (5, 50, 95)])


def main():
    field = Image.open(FIELD_SRC).convert("RGBA")
    reveal = Image.open(REVEAL_SRC).convert("RGBA")
    ink, ink_paper, alpha, _ = tone_maps(field)
    report(field, reveal, ink)
    size, grid = cells(ink, alpha, STEP)
    # The cut has a real gap between the forearm and the sleeve. On the dark page it stays
    # open, so the black shows through it and the elbow reads. The pale page prints the
    # figure as a dark mass on cream, and an open gap there is a bright triangle punched
    # through the print, so the mass closes over it and the glyph texture carries on.
    alpha_paper = np.maximum(alpha, ndimage.binary_fill_holes(alpha > 0.5).astype(np.float32))
    gap = alpha_paper > alpha + 0.02
    ink_paper = np.where(gap, ndimage.gaussian_filter(ink_paper, 16), ink_paper)
    _, grid_paper = cells(ink_paper, alpha_paper, STEP)
    print("glyph grid", len(grid), "cells across", size[0] // STEP, file=sys.stderr)
    outs = {
        "dark": draw_field(size, grid, "dark", STEP, 0),
        "dark-b": draw_field(size, grid, "dark", STEP, 7717),
        "paper": draw_field(size, grid_paper, "paper", STEP, 0, alpha_map=alpha_paper),
    }
    names = {"dark": "dotsb", "dark-b": "dotsb2", "paper": "dotsb-paper"}
    for key, im in outs.items():
        im.save(f"/tmp/glyph-{key}.png")
        for px in (1200, 800):
            r = im if px == 1200 else im.resize((800, int(800 * im.height / im.width)), Image.LANCZOS)
            r.save(f"public/images/portrait-{names[key]}-{px}.webp", "WEBP", quality=90, method=6)
            r.save(f"public/images/portrait-{names[key]}-{px}.png", "PNG", optimize=True)
    # the photograph leaves the plate through the same run the glyphs do
    ra = np.asarray(reveal, np.float32)
    ra[..., 3] = ra[..., 3] * frame_mask(reveal.width, reveal.height, FRAME)
    reveal = Image.fromarray(np.clip(ra, 0, 255).astype(np.uint8), "RGBA")
    for px in (1200, 800):
        r = reveal if px == 1200 else reveal.resize((800, int(800 * reveal.height / reveal.width)), Image.LANCZOS)
        r.save(f"public/images/portrait-photo-{px}.webp", "WEBP", quality=92, method=6)
        r.save(f"public/images/portrait-photo-{px}.png", "PNG", optimize=True)
    for key, ground, name in (("dark", (10, 10, 11), "glyph-dark"), ("paper", (233, 235, 228), "glyph-paper")):
        plate = outs[key].resize((422, 563), Image.LANCZOS)
        bg = Image.new("RGBA", plate.size, ground + (255,))
        bg.alpha_composite(plate)
        bg.convert("RGB").save(f"/downloads/{name}-422.png")
    # the reveal over the field, which is what the plate shows when it is open
    for key, ground, name in (("dark", (10, 10, 11), "rev-dark"), ("paper", (233, 235, 228), "rev-paper")):
        bg = Image.new("RGBA", outs[key].size, ground + (255,))
        bg.alpha_composite(outs[key])
        bg.alpha_composite(reveal)
        bg.convert("RGB").resize((422, 563), Image.LANCZOS).save(f"/downloads/{name}-422.png")
    print("written", file=sys.stderr)


if __name__ == "__main__":
    main()
