from PIL import Image, ImageDraw
import math, sys
import numpy as np
import cv2

# Two sources: the low-key grade the dark ground is printed from, and a milder grade for
# paper, where a crushed source would print as one solid black shape.
SRC_DARK = sys.argv[1] if len(sys.argv) > 1 else '/tmp/portrait-clean-alpha.png'
SRC_PAPER = sys.argv[2] if len(sys.argv) > 2 else SRC_DARK

STEP = 8         # the dark ground's grid: 150 marks across the plate, the clip's grain
STEP_PAPER = 10  # paper prints coarser: 120 across, so the marks stay big enough to
                 # carry his face at phone width, where the 10px grid thinned out
COVER_FLOOR = 0.12
INK_KNEE = 0.03     # the field is light, not a photograph: only lit planes print
INK_SPAN = 0.50
INK_GAMMA = 0.70
INK_GAIN = 1.15
RADIUS_MAX = 0.50   # dot size against the cell, so neighbours keep a black gap
RADIUS_INK = 0.30   # how much a lit dot grows over a dim one
PAPER_GAMMA = 0.80
PAPER_DENSITY = 0.30
SEED = 0        # the second dark frame carries a different seed: same field, marks moved

# The silhouette does not end in a line. Inside this band the field breaks up: dots thin
# out and drop, so the sweater's cuff and the hair scatter into the ground the way the
# reference portrait does, instead of stopping at a matte edge.
EDGE_IN = 1.0
EDGE_OUT = 20.0
EDGE_OUT_PAPER = 46.0   # paper's ink mass has to break up over a longer run than the
EDGE_POWER = 0.90
EDGE_POWER_PAPER = 1.45  # dark ground's, or the sweater prints as one solid block

def distance_inside(path):
    """How far each pixel sits inside the silhouette, in pixels."""
    a = np.array(Image.open(path).convert('RGBA'))[:, :, 3]
    return cv2.distanceTransform((a > 24).astype(np.uint8), cv2.DIST_L2, 5)

def sample(path, step):
    src = Image.open(path).convert('RGBA')
    W, H = src.size
    px = src.load()
    dist = distance_inside(path)
    cells = []
    for j in range(H // step):
        for i in range(W // step):
            x0, y0 = i * step, j * step
            ar = ag = ab = aa = ad = 0
            n = 0
            for y in range(y0, y0 + step):
                for x in range(x0, x0 + step):
                    r, g, b, a = px[x, y]
                    ar += r * a; ag += g * a; ab += b * a; aa += a
                    if a:
                        ad += dist[y, x]; n += 1
            if aa == 0:
                continue
            cov = aa / (255 * step * step)
            if cov < COVER_FLOOR:
                continue
            cells.append((x0, y0, i, j, cov, ar / aa, ag / aa, ab / aa, ad / max(n, 1)))
    return src.size, cells

def vfade(y, H, start, end):
    """A vertical feather for the bottom of the plate: the sweater is clipped by the
    photograph's own frame, so the silhouette distance never falls there and the ink would
    print as a straight band. Below the face, the field thins out instead."""
    t = (y / H - start) / (end - start)
    return max(0.0, min(1.0, 1.0 - t))


def scatter(i, j, d, ink, edge_out, power=EDGE_POWER, fade=1.0):
    """Whether a dot survives here: the field thins toward the silhouette's edge, and
    thinner still where the photograph is dark, so the figure arrives in specks rather
    than in a wall of dots. The per-cell random is fixed, so the field is stable."""
    ramp = max(0.0, min(1.0, (d - EDGE_IN) / (edge_out - EDGE_IN)))
    keep = (ramp ** power) * (0.22 + 0.78 * ink) * fade
    rnd = ((i * 73856093) ^ (j * 19349663)) % 1000 / 1000.0
    return rnd <= keep

def photo_pass(im, src_path, strength):
    """The reference keeps a photographic pass inside the field: his lit planes read as a
    photograph showing between the marks, not as dots on black. The graded source goes under
    the dots, feathered by the face/chest mask, so the field still scatters at the edges."""
    m = np.load('/tmp/facemask.npy')
    src = Image.open(src_path).convert('RGBA')
    if src.size != im.size:
        src = src.resize(im.size, Image.LANCZOS)
        m = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)) / 255.0
    a = np.array(src).astype(np.float32)
    a[:, :, 3] = a[:, :, 3] * m * strength
    base = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    base.alpha_composite(im)
    return base


def render(size, cells, mode, step=STEP):
    """mode 'a'  colour kept, chroma pulled to a third
       mode 'b'  one ink, cream dots whose alpha carries the photograph, for the dark ground
       mode 'bp' the same field as ink coverage for paper: black dots, alpha is 1 - luminance,
                 so his dark hair prints dense and his lit face sparse"""
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    edge_out = EDGE_OUT if mode != 'bp' else EDGE_OUT_PAPER
    power = EDGE_POWER if mode != 'bp' else EDGE_POWER_PAPER
    for x0, y0, i, j, cov, r, g, b, di in cells:
        L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
        if mode == 'bp':
            ink = (1.0 - L) ** PAPER_GAMMA
            keep = scatter(i, j, di, ink, edge_out, power, vfade(y0, size[1], 0.62, 0.97))
            if not keep:
                continue
            alpha = int(round(255 * min(1.0, ink * 1.1)))
            fill = (0, 0, 0, alpha) if alpha >= 10 else None
        else:
            ink = max(0.0, min(1.0, (L - INK_KNEE) / INK_SPAN)) ** INK_GAMMA
            if not scatter(i, j, di, ink, edge_out, power):
                continue
            alpha = int(round(255 * min(1.0, ink * INK_GAIN)))
            fill = (255, 248, 238, alpha) if alpha >= 10 else None
            if mode == 'a':
                fill = (int(r), int(g), int(b), alpha) if alpha >= 10 else None
        if fill is None:
            continue
        sd = SEED
        h1 = ((i * 2654435761 + sd) ^ (j * 40503 + sd)) % 997 / 997.0
        h2 = ((i * 2246822519 + sd) ^ (j * 3266489917 + sd)) % 991 / 991.0
        h3 = ((i * 374761393 + sd) ^ (j * 668265263 + sd)) % 983 / 983.0
        rad = step * 0.5 * RADIUS_MAX * math.sqrt(cov) * (1 - RADIUS_INK + RADIUS_INK * ink)
        rad *= 0.86 + 0.28 * h1
        if rad < 0.6:
            continue
        cx = x0 + step / 2 + (h2 - 0.5) * step * 0.30
        cy = y0 + step / 2 + (h3 - 0.5) * step * 0.30
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=fill)
    return out

if __name__ == '__main__':
    size, cells = sample(SRC_DARK, STEP)
    _, cells_paper = sample(SRC_PAPER, STEP_PAPER)
    print('dark grid', len(cells), 'cells across', size[0] // STEP,
          '| paper grid', len(cells_paper), 'across', size[0] // STEP_PAPER, file=sys.stderr)
    for mode, name, grid, step in (('a', 'a', cells, STEP), ('b', 'b', cells, STEP),
                                   ('b2', 'b2', cells, STEP),
                                   ('bp', 'b-paper', cells_paper, STEP_PAPER)):
        globals()['SEED'] = 0 if mode != 'b2' else 7717
        im = render(size, grid, 'b' if mode == 'b2' else mode, step)
        if mode in ('b', 'b2'):
            im = photo_pass(im, SRC_DARK, 0.94)
        elif mode == 'bp':
            im = photo_pass(im, SRC_PAPER, 0.30)
        im.save(f'/tmp/portrait-dots{name}.png')
        for px in (1200, 800):
            r = im if px == 1200 else im.resize((800, 1000), Image.LANCZOS)
            r.save(f'public/images/portrait-dots{name}-{px}.webp', 'WEBP', quality=90, method=6)
            r.save(f'public/images/portrait-dots{name}-{px}.png', 'PNG', optimize=True)
        plate = im.resize((422, 528), Image.LANCZOS)
        for gname, ground in (('black', (10, 10, 11)), ('paper', (233, 235, 228))):
            bg = Image.new('RGBA', plate.size, ground + (255,))
            bg.alpha_composite(plate)
            img = bg.convert('RGB')
            img.save(f'/downloads/dots{name.upper()}-{gname}.png')
    print('written', file=sys.stderr)
