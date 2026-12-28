"""Draw the type and graphics that cut.blood animates. usage: type.py <out dir>"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
here = pathlib.Path(__file__).parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080
CREAM, RED, WINE, INK, MINT = '#ffe9dc', '#d3082c', '#3a0612', '#0b0306', '#6fffd2'
serif = lambda s, it=False: ImageFont.truetype(str(here / f'fonts/InstrumentSerif-{"Italic" if it else "Regular"}.ttf'), s)
def mono(s, w=700):
    f = ImageFont.truetype(str(here / 'fonts/JetBrainsMono.ttf'), s); f.set_variation_by_axes([w]); return f
def new(c=None): return Image.new('RGBA', (W, H), c or (0, 0, 0, 0))
def save(im, n): im.save(out / f'{n}.png')

def big(text, box, italic=False):
    """Mask of `text` scaled to fill the box (x, y, w, h), keeping its proportions."""
    f = serif(700, italic); l, t, r, b = f.getbbox(text)
    im = Image.new('L', (r - l, b - t)); ImageDraw.Draw(im).text((-l, -t), text, 255, font=f)
    k = min(box[2] / im.width, box[3] / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
    m = Image.new('L', (W, H)); m.paste(im, (box[0] + (box[2] - im.width) // 2, box[1] + (box[3] - im.height) // 2)); return m
def window(ground, *masks):
    """A plate of colour with the letters cut out: the footage shows through."""
    im = new(ground); a = Image.new('L', (W, H), 255)
    for m in masks: a = ImageChops.subtract(a, m)
    im.putalpha(a); return im
def put(im, xy, s, size, c, anchor='la', w=700): ImageDraw.Draw(im).text(xy, s, c, font=mono(size, w), anchor=anchor)

# 1 ward tag; 2, 3 ECG strips (mint, red).
im = new(); d = ImageDraw.Draw(im)
put(im, (96, 84), 'OR 01', 34, CREAM); d.ellipse((222, 92, 244, 114), fill=RED); save(im, 1)
P = [(0, 0), (.10, 0), (.156, -6), (.19, 0), (.29, 0), (.32, 12), (.37, -48), (.41, 22), (.47, 0), (.61, 0), (.70, -10), (.78, 0), (1, 0)]
for n, c in ((2, MINT), (3, RED)):
    im = new(); d = ImageDraw.Draw(im)
    for i in range(8): d.line([(240 * (i + u) - 88.8, 1018 + v) for u, v in P], c, 5, joint='curve')
    if n == 2: im = Image.alpha_composite(im.filter(ImageFilter.GaussianBlur(9)), im)
    save(im, n)
# 4 the name as a window, 5 its line.
save(window(INK, big('artery', (70, 120, 1780, 700))), 4)
im = new(); put(im, (960, 925), 'AN HTTP FRAMEWORK, WRITTEN IN BLOOD', 42, CREAM, 'mm'); save(im, 5)

# 6-8 feature plates.
def plate(n, ground, l1, l2, ink, code, hi, hole=True):
    m1, m2 = big(l1, (84, 70, 1752, 400)), big(l2, (84, 480, 1752, 300))
    im = window(ground, m1, m2) if hole else new(ground)
    if not hole:
        for m in (m1, m2): im.paste(hi, (0, 0), m)
    y = 838
    for s in code: put(im, (96, y), s, 44, ink); y += 62
    put(im, (1824, 838), f'{n - 5}/3', 44, ink, 'ra'); save(im, n)
plate(6, CREAM, 'Typed', 'routes', WINE, ['@http.get(path: "/items/{id}")', 'fn item(id: u64) -> Item'], RED)
plate(7, INK, 'Validated', 'requests', CREAM, ['type Count = u64', '    where self > 0 && self <= 99'], RED)
plate(8, RED, 'OpenAPI', 'and live docs', CREAM, ['/openapi.json', '/docs'], CREAM, hole=False)

# 9 race labels, 10 the gain.
im = new(); g = np.zeros((H, W), np.float32); y = np.arange(H)[:, None]
g += np.exp(-((y - 40) / 150) ** 2) * .62 + np.exp(-((y - 1050) / 190) ** 2) * .80
im = Image.fromarray(np.dstack([np.full((H, W), v, np.uint8) for v in (11, 2, 5)] + [np.uint8(np.clip(g, 0, 1) * 255)]), 'RGBA')
d = ImageDraw.Draw(im)
d.text((92, 34), 'FastAPI', CREAM, font=serif(150)); d.text((1828, 34), '4,241', CREAM, font=serif(150), anchor='ra'); put(im, (1828, 192), 'requests/s', 34, CREAM, 'ra')
d.text((92, 806), 'artery', CREAM, font=serif(150)); d.text((1828, 806), '54,535', CREAM, font=serif(150), anchor='ra'); put(im, (1828, 770), 'requests/s', 34, CREAM, 'ra')
save(im, 9)
im = new(); m = big('13.3×', (380, 300, 1160, 440)); sh = Image.new('RGBA', (W, H), (9, 0, 3, 255)); sh.putalpha(m.filter(ImageFilter.GaussianBlur(26)).point(lambda v: min(255, int(v * 1.5)))); im = Image.alpha_composite(im, sh); im.paste(CREAM, (0, 0), m); save(im, 10)
im = new(); d = ImageDraw.Draw(im); put(im, (955, 1036), 'GET /health, 1 core each, 30 paired runs. Flow speed to scale.', 26, CREAM, 'mm'); save(im, 11)

# 12 gains plate, 13-16 rows, 17-19 solids.
im = new(CREAM); put(im, (96, 80), 'TIMES FASTER THAN FASTAPI', 40, WINE); put(im, (1824, 80), 'artery', 40, WINE, 'ra'); put(im, (1560, 80), 'FastAPI', 40, WINE, 'ra'); d = ImageDraw.Draw(im); d.rectangle((1622, 88, 1658, 124), RED); d.rectangle((1334, 88, 1370, 124), INK)
ImageDraw.Draw(im).line((96, 156, 1824, 156), WINE, 4); put(im, (96, 940), '37 lines each. With 1 ms of your own CPU work per request, the gain is 1.3×.', 32, WINE, 'lm', 500); save(im, 12)
for i, (r, g) in enumerate([('Health check', '13.3×'), ('Read one item', '14.4×'), ('List 20 items', '13.0×'), ('Post an order', '16.5×')]):
    im = new(); d = ImageDraw.Draw(im); yy = 262 + 186 * i
    put(im, (96, yy), r, 44, WINE, 'lm'); d.text((1824, yy - 6), g, RED, font=serif(190), anchor='rm'); save(im, 13 + i)
for n, c in ((17, RED), (18, CREAM), (19, INK)): save(new(c), n)
# 20, 21 the closing line; 22 end card address.
for n, s, x in ((20, 'Put it in', 92), (21, 'your app’s veins.', 0)):
    im = new(); d = ImageDraw.Draw(im); f = serif(128, True); w0 = d.textlength('Put it in ', f); total = d.textlength('Put it in your app’s veins.', f); x0 = (W - total) / 2 + (0 if n == 20 else w0)
    d.text((x0, 988), s, CREAM, font=f, anchor='lm'); im = Image.alpha_composite(im.filter(ImageFilter.GaussianBlur(14)), im) if 0 else im; save(im, n)
im = new(); put(im, (960, 905), 'github.com/jondoescoding/artery', 44, CREAM, 'mm'); put(im, (960, 86), 'TYPED HTTP APIS IN BLOOD', 38, CREAM, 'mm'); save(im, 22)
