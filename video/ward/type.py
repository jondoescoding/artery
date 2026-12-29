"""Draw the type and graphics that cut.blood animates, and the letter positions it needs. usage: type.py <out dir>
Each line gives three images: 3n the letters, 3n+1 their glow, 3n+2 a hot version (numbers only)."""
import sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
here = pathlib.Path(__file__).parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
for p in out.glob('[0-9]*.png'): p.unlink()
W, H, GLOW = 1920, 1080, 110
RED, PALE, WINE, INK, MINT = '#f5173a', '#ffd9d2', '#2a040b', '#050102', '#6fffd2'
def serif(s):
    f = ImageFont.truetype(str(here / 'fonts/NotoSerif.ttf'), s); f.set_variation_by_axes([75, 700] if f.get_variation_axes()[0]['name'] == b'Width' else [700, 75]); return f
def mono(s):
    f = ImageFont.truetype(str(here / 'fonts/JetBrainsMono.ttf'), s); f.set_variation_by_axes([600]); return f
slots, table = [], []
def save(im, n): im.save(out / f'{n}.png'); slots.append(n)
def tint(mask, c): im = Image.new('RGBA', mask.size, c); im.putalpha(mask); return im
def halo(mask):
    """Three blurs of the same letters: a tight bloom, a wide one, and the air around it."""
    big = Image.new('L', (mask.width + 2 * GLOW, mask.height + 2 * GLOW)); big.paste(mask, (GLOW, GLOW))
    a = sum(np.asarray(big.filter(ImageFilter.GaussianBlur(r)), np.float32) * k for r, k in ((5, .45), (18, .50), (42, .60)))
    return tint(Image.fromarray(np.uint8(np.clip(a, 0, 225))), '#e00526')

def line(n, text, x, y, size, font=serif, c=RED, track=.012, right=False, number=False, glow=True):
    """One line of type with its cap tops at y. Letters are set one by one, so each can move alone."""
    f = font(size); cap = -f.getbbox('H', anchor='ls')[1]; pad = round(.16 * size) if number else round(.10 * size)
    drop = pad if number else round(.30 * size); xs, q = [], 0.0
    for i, ch in enumerate(text):
        xs.append(q); q += f.getlength(text[i:i + 2]) - f.getlength(text[i + 1:i + 2]) + track * size
    w, h, m = round(q) + 2 * pad, cap + pad + drop, None
    m = Image.new('L', (w, h)); d = ImageDraw.Draw(m); ink = []
    for ch, p in zip(text, xs):
        d.text((pad + p, pad + cap), ch, 255, font=f, anchor='ls'); b = f.getbbox(ch, anchor='ls'); ink.append((pad + p + b[0], pad + p + b[2]))
    if right: x -= q
    cuts = [0.0] + [(a[1] + b[0]) / 2 for a, b in zip(ink, ink[1:])] + [w] if not number else [pad + p for p in xs] + [w]
    save(tint(m, c), 3 * n)
    if glow: save(halo(m), 3 * n + 1)
    if number: save(tint(m, PALE), 3 * n + 2)
    digits = [int(ch) if ch.isdigit() else 10 for ch in text]
    fl = lambda v: ', '.join(f'{k / 2:.2f}' for k in v)
    table.append(f'        {n} => Line {{ r: ui.Rect.new({fl((x - pad, y - pad, w, h))}), cuts: [{fl(cuts)}], digits: [{", ".join(map(str, digits)) if number else ""}], glow: {str(glow).lower()} }}')
    return x + q

# The name, and the same name on the end card.
line(1, 'INTRODUCING', 116, 236, 92); line(2, 'ARTERY', 108, 372, 372, track=.004)
line(3, 'AN HTTP FRAMEWORK', 116, 724, 92); line(4, 'WRITTEN IN BLOOD', 116, 834, 92)
# Three features: a headline of two lines, then the real code.
for i, (a, b, c1, c2) in enumerate([('TYPED', 'ROUTES', '@http.get(path: "/items/{id}")', 'fn item(id: u64) -> Item'),
        ('VALIDATED', 'REQUESTS', 'type Count = u64', '    where self > 0 && self <= 99'), ('OPENAPI', 'AND LIVE DOCS', 'GET /openapi.json', 'GET /docs')]):
    k = 5 + 4 * i; line(k, a, 110, 236, 226); line(k + 1, b, 110, 456, 226)
    line(k + 2, c1, 116, 740, 50, mono, PALE, 0, glow=False); line(k + 3, c2, 116, 812, 50, mono, PALE, 0, glow=False)
# The race.
line(17, 'FASTAPI', 96, 58, 128); line(18, '4,241', 1824, 42, 158, right=True, number=True); line(19, 'REQUESTS A SECOND', 1824, 200, 40, right=True)
line(20, 'ARTERY', 96, 880, 128); line(21, '54,535', 1824, 856, 158, right=True, number=True); line(22, 'REQUESTS A SECOND', 1824, 1014, 40, right=True)
line(23, '13.3×', 100, 262, 520, number=True); line(24, 'THE THROUGHPUT OF FASTAPI', 116, 716, 104)
line(25, 'GET /health. 1 core each. 30 paired runs. Flow speed to scale.', 116, 884, 34, mono, PALE, 0, glow=False)
# Four routes.
line(26, 'TIMES THE THROUGHPUT OF FASTAPI', 96, 84, 88)
for i, (r, g) in enumerate([('HEALTH CHECK', '13.3×'), ('READ ONE ITEM', '14.4×'), ('LIST 20 ITEMS', '13.0×'), ('POST AN ORDER', '16.5×')]):
    y = 270 + 158 * i; line(27 + 2 * i, r, 96, y + 26, 62); line(28 + 2 * i, g, 1510, y - 2, 138, number=True)
line(35, 'Pale = FastAPI. 37 lines each. With 1 ms of your own CPU work per request, the gain is 1.3×.', 96, 902, 32, mono, PALE, 0, glow=False)
# The X-ray and the address.
line(36, 'PUT IT IN', 110, 742, 150); line(37, 'YOUR APP’S VEINS', 110, 892, 150)
line(38, 'TYPED HTTP APIS IN BLOOD', 116, 724, 92); line(39, 'github.com/jondoescoding/artery', 116, 862, 56, mono, PALE, 0)

# 200 ward tag; 201, 202 the monitor trace (mint, red); 203-206 solids; 207-210 shades; 211, 212 the number drum, still and fast.
im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im); d.text((96, 84), 'OR 01', PALE, font=mono(34)); d.ellipse((222, 92, 244, 114), fill=RED); save(im, 200)
P = [(0, 0), (.10, 0), (.156, -6), (.19, 0), (.29, 0), (.32, 12), (.37, -48), (.41, 22), (.47, 0), (.61, 0), (.70, -10), (.78, 0), (1, 0)]
for n, c in ((201, MINT), (202, RED)):
    im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
    for i in range(8): d.line([(240 * (i + u) - 88.8, 1018 + v) for u, v in P], c, 5, joint='curve')
    save(Image.alpha_composite(im.filter(ImageFilter.GaussianBlur(9)), im), n)
for n, c in ((203, RED), (204, WINE), (205, INK), (206, PALE)): save(Image.new('RGBA', (16, 16), c), n)
def shade(n, a): im = Image.new('RGBA', (W, H), INK); im.putalpha(Image.fromarray(np.uint8(np.clip(np.broadcast_to(a, (H, W)), 0, 1) * 255))); save(im, n)
X, Y = np.arange(W)[None, :] / W, np.arange(H)[:, None] / H; ease = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
shade(207, .97 - .72 * ease((X - .60) / .38))                       # dark on the left, open on the right
shade(208, .97 * np.maximum(1 - ease((Y - .17) / .16), ease((Y - .68) / .13)))  # above and below the race
shade(209, .93 * ease((Y - .42) / .30))                            # the foot of the frame
shade(210, .95 - .35 * ease((X - .66) / .34))                      # behind the gain
f = serif(520); cap = -f.getbbox('H', anchor='ls')[1]; pad = round(.16 * 520); cell = cap + 2 * pad; w = round(f.getlength('0') + .012 * 520)
m = Image.new('L', (w, cell * 11)); d = ImageDraw.Draw(m)
for i in range(11): d.text((0, cell * i + pad + cap), str(i % 10), 255, font=f, anchor='ls')
save(tint(m, RED), 211); a = np.asarray(m, np.float32); k = 150; c = np.cumsum(np.vstack([a[-k:], a, a[:k]]), 0); a = (c[k:] - c[:-k])[k // 2:k // 2 + a.shape[0]] / k
save(tint(Image.fromarray(np.uint8(np.clip(a * 1.25, 0, 255))), RED), 212)

(out / 'type.blood').write_text(f'''
// Written by type.py: where each line sits, and where one letter ends and the next begins.
pub struct Line {{ pub r: ui.Rect, pub cuts: Vec<f32>, pub digits: Vec<u32>, pub glow: bool }}
priv fn line_at(n: u32) -> Line {{
    match n {{
{chr(10).join(table)}
        _ => Line {{ r: ui.Rect.new(0.0, 0.0, 1.0, 1.0), cuts: [], digits: [], glow: false }}
    }}
}}
priv fn slots() -> Vec<u32> {{ [{", ".join(map(str, slots))}] }}
''')
