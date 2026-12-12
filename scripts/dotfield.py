from PIL import Image, ImageDraw
import math, sys

SRC = '/tmp/portrait-clean-alpha.png'
STEP = 10
RADIUS = 0.72
COVER_FLOOR = 0.12
LUM_FLOOR = 0.10   # where the darkest dot sits
LUM_KNEE = 0.38    # only shadows are lifted; mid and high tones are left alone
CHROMA_KEEP = 1/3

def sample():
    src = Image.open(SRC).convert('RGBA')
    W, H = src.size
    px = src.load()
    cells = []
    for j in range(H // STEP):
        for i in range(W // STEP):
            x0, y0 = i * STEP, j * STEP
            ar = ag = ab = aa = 0
            for y in range(y0, y0 + STEP):
                for x in range(x0, x0 + STEP):
                    r, g, b, a = px[x, y]
                    ar += r * a; ag += g * a; ab += b * a; aa += a
            if aa == 0:
                continue
            cov = aa / (255 * STEP * STEP)
            if cov < COVER_FLOOR:
                continue
            cells.append((x0, y0, cov, ar / aa, ag / aa, ab / aa))
    return src.size, cells

def lift(r, g, b):
    """A knee, not a global lift: below the knee the shadow is remapped into
    [floor, knee] so the shape survives, above it the photograph is untouched, so
    contrast in the face and the sweater is not flattened."""
    L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    if L >= LUM_KNEE:
        return L, L
    return L, LUM_FLOOR + (LUM_KNEE - LUM_FLOOR) * (L / LUM_KNEE)

def render(size, cells, mode):
    """mode 'a'  colour kept, chroma pulled to a third
       mode 'b'  one ink, white dots whose alpha carries the photograph, for the dark ground
       mode 'bp' the same field as ink coverage for paper: black dots, alpha is 1 - luminance,
                 so his dark hair prints dense and his lit face prints sparse"""
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    for x0, y0, cov, r, g, b in cells:
        rad = STEP * 0.5 * RADIUS * math.sqrt(cov)
        if rad < 0.8:
            continue
        L, L2 = lift(r, g, b)
        if mode == 'a':
            c = [max(0, min(255, int(round((L2 + (v / 255 - L) * CHROMA_KEEP) * 255)))) for v in (r, g, b)]
            fill = (c[0], c[1], c[2], 255)
        elif mode == 'b':
            fill = (255, 255, 255, max(0, min(255, int(round(L2 * 255)))))
        else:
            fill = (0, 0, 0, max(0, min(255, int(round((1 - L2) * 255)))))
        cx, cy = x0 + STEP / 2, y0 + STEP / 2
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=fill)
    return out

if __name__ == '__main__':
    size, cells = sample()
    print('cells', len(cells), 'across', size[0] // STEP, file=sys.stderr)
    for mode, name in (('a', 'a'), ('b', 'b'), ('bp', 'b-paper')):
        im = render(size, cells, mode)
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
