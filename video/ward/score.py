"""Ward, needle, blood and heart, all synthesised. usage: score.py <out.wav>
Beats fall at 0.222 s + 0.6 s * k; event times come from animate.js (frame / 30)."""
import sys, wave
import numpy as np
SR, LEN = 48000, 47.622
rng = np.random.default_rng(16)
N = round(SR * LEN); T = np.arange(N) / SR
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))

def band(x, lo, hi):
    """Band-pass with soft edges, in the frequency domain."""
    f = np.fft.rfftfreq(len(x), 1 / SR); X = np.fft.rfft(x)
    return np.fft.irfft(X / (1 + (f / hi) ** 6) * (f / lo) ** 3 / (1 + (f / lo) ** 3), len(x))
def noise(n, lo, hi):
    y = band(rng.normal(size=n), lo, hi); return y / (np.abs(y).max() + 1e-9)
def add(at, y, gain, pan=0.0, send=0.0):
    i = round(at * SR)
    if i < 0: y, i = y[-i:], 0
    y = y[:N - i]; s = np.outer(y * gain, [np.sqrt((1 - pan) / 2) * 1.414, np.sqrt((1 + pan) / 2) * 1.414])
    dry[i:i + len(y)] += s; wet[i:i + len(y)] += s * send
def env(d, a=.003, r=.02): t = np.arange(round(d * SR)) / SR; return t, np.minimum(1, t / a) * np.clip((d - t) / r, 0, 1)
def tone(f, d, k, a=.002): t, e = env(d, a); return np.sin(2 * np.pi * f * t) * e * np.exp(-k * t)
def sweep(f0, f1, d, a=.01):
    t, e = env(d, a, .03); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR) * e
def lerp(*pts): return np.interp(T, [p[0] for p in pts], [p[1] for p in pts])

beats = [.222 + .6 * k for k in range(79)]
# Monitor: close in the ward, far away inside the vessel, back for the end.
for k, b in enumerate(beats):
    g = .20 if b < 8.2 else .035 if b < 24.2 else .05 if b < 42.8 else .16
    last = k == 78
    y = tone(988, .55 if last else .11, 1.5 if last else 7) + .25 * tone(1976, .55 if last else .11, 9)
    add(b, y, g, .25, .35 if b < 8.2 else .9)
# Heart: two valves; it fills the room once we are inside.
for b in beats:
    g = .34 if b < 8.2 else .85 if b < 13.4 else .62 if b < 42.8 else .8
    t, e = env(.34, .004); add(b, np.sin(2 * np.pi * (46 * t + 34 * (1 - np.exp(-t * 26)) / 26 * 2)) * e * np.exp(-11 * t), g, 0, .15)
    t, e = env(.24, .004); add(b + .17, np.sin(2 * np.pi * (58 * t + 1.6 * (1 - np.exp(-t * 30)))) * e * np.exp(-17 * t), g * .55, 0, .15)
# Ward air, mains hum, ventilator breathing.
room = noise(N, 60, 900); hum = np.sin(2 * np.pi * 60 * T) + .4 * np.sin(2 * np.pi * 120 * T); w = lerp((0, 0), (.4, 1), (7.9, 1), (8.4, 0))
add(0, (room * .05 + hum * .010) * w, 1, 0, .2)
for at, d, g in ((.9, 1.3, .06), (2.6, 1.0, .035), (4.5, 1.3, .055), (6.2, 1.0, .03)):
    t, _ = env(d); add(at, noise(len(t), 500, 3800) * np.sin(np.pi * t / d) ** 1.5, g, -.6, .4)
# Priming squirt (47), cloth as the clinician leans in (84 to 138), glove on skin (122).
t, e = env(.34, .004, .2); add(47 / 30, noise(len(t), 2600, 9000) * e * np.exp(-6 * t), .13, .3, .3)
for i in range(9): add(1.95 + .05 * i + rng.uniform(0, .04), tone(rng.uniform(1500, 3200), .05, 70), .035, .3, .6)
for at, d, g in ((2.85, .7, .055), (3.5, .8, .075), (4.25, .5, .05)):
    t, _ = env(d); add(at, noise(len(t), 300, 2600) * np.sin(np.pi * t / d) * (.6 + .4 * np.sin(t * 41)), g, .15, .15)
t, e = env(.16, .002, .1); add(122 / 30, noise(len(t), 160, 1500) * e * np.exp(-20 * t), .22, .2, .15)
# Needle through skin (174 to 181): steel ring, a small pop, the tissue closing. Plunger (190 to 238).
P = 174 / 30
add(P, tone(5200, .5, 9) + .6 * tone(7130, .5, 12), .035, 0, .8); add(P + .02, tone(190, .10, 40), .42)
t, e = env(.22, .001, .1); add(P, noise(len(t), 900, 6000) * e * np.exp(-34 * t), .24); add(P + .05, noise(len(t), 120, 700) * e * np.exp(-14 * t), .28)
t, e = env(1.6, .1, .2); add(190 / 30, noise(len(t), 700, 2600) * e * (.5 + .5 * np.sin(2 * np.pi * 27 * t) ** 2), .06, .1, .2); add(190 / 30, noise(len(t), 90, 420) * e * (t / 1.6) ** 1.2, .16)
# Crash zoom (234 to 252), then the ring of the bore and the open vessel (8.87).
add(7.5, sweep(70, 1500, .9, .5) * np.linspace(0, 1, round(.9 * SR)) ** 2.4, .13, 0, .5)
t, _ = env(.95); add(7.45, noise(len(t), 250, 6500) * (t / .95) ** 3.5, .36, 0, .3)
for f, g in ((311, .10), (467, .07), (742, .05)): add(8.4, tone(f, .6, 4), g, 0, 1)
add(8.87, sweep(95, 27, 1.5) * np.exp(-2.2 * np.arange(round(1.5 * SR)) / SR), .75, 0, .4)
# Blood: a rushing bed that surges on every beat, with cells passing close by.
surge = np.zeros(N)
for b in beats: i = round(b * SR); n = min(round(.6 * SR), N - i); x = np.arange(n) / SR; surge[i:i + n] = np.minimum(1, x * 25) * np.exp(-5 * x)
flow = lerp((8.4, 0), (8.9, 1), (13.3, 1), (13.5, .5), (24.2, .5), (24.3, .35), (31.4, .35), (31.5, 0), (38.0, 0), (38.4, .5), (42.7, .4), (42.9, .9), (47.4, .8))
for pan, seed in ((-.8, 0), (.8, 1)): add(0, noise(N, 70, 620) * flow * (.30 + .70 * surge), .30, pan, .25)
for i in range(60):
    at = rng.uniform(8.9, 13.3) if i < 24 else rng.uniform(42.9, 46.8) if i < 36 else rng.uniform(13.5, 24.0); d = rng.uniform(.25, .5); t, _ = env(d)
    add(at, noise(len(t), 140, rng.uniform(700, 1900)) * np.sin(np.pi * t / d) ** 3, .11, rng.uniform(-.9, .9), .4)
# Score: A minor, 100 bpm. It enters with the name and climbs to the X-ray.
def saw(f, d, cut, k=0): t, e = env(d, .006, .05); return band(sum(((f * c * t) % 1 - .5) for c in (.996, 1, 1.004)), 30, cut) * e * np.exp(-k * t)
roots = [(9.822, 55), (13.422, 43.65), (17.022, 49), (20.622, 43.65), (24.222, 55), (28.422, 43.65), (31.422, 49), (34.722, 43.65), (38.022, 55), (40.422, 43.65), (42.822, 55)]
root = lambda x: [f for at, f in roots if at <= x + 1e-3][-1]
at = 9.822
while at < 46.4:
    s = round((at - 9.822) / .15); f = root(at); on = s % 4 == 0
    if not (40.4 < at < 42.75 or at < 13.4 and s % 2): add(at, saw(f * (2 if s % 8 in (3, 6) else 1), .14, 260 if at < 24.2 else 520, 6), .30 if on else .20)
    if at >= 13.422 and not 38.0 < at < 42.8: tk, e = env(.05, .001, .02); add(at, noise(len(tk), 5000, 12000) * e * np.exp(-90 * tk), .055 if on else .028, .4 if s % 2 else -.4)
    at += .15
for at, d, ch, g in ((9.822, 3.7, (220, 261.6, 329.6), .035), (13.422, 3.7, (174.6, 220, 261.6), .025), (17.022, 3.7, (196, 246.9, 293.7), .025), (20.622, 3.7, (174.6, 220, 261.6), .028), (24.222, 4.3, (220, 261.6, 329.6), .03), (28.422, 3.1, (174.6, 261.6, 349.2), .045), (31.422, 6.7, (196, 293.7, 392), .025), (38.022, 2.5, (220, 329.6, 440, 523.3), .055), (40.422, 2.5, (174.6, 261.6, 349.2, 523.3), .06), (42.822, 4.7, (220, 329.6, 440, 659.3), .065)):
    t, _ = env(d); sw = np.minimum(1, t / .5) * np.clip((d - t) / .5, 0, 1)
    for i, f in enumerate(ch): add(at, band(sum(((f * c * t) % 1 - .5) for c in (.994, 1.0, 1.007)), 100, 1500) * sw, g, (-.7, .7, -.3, .3)[i % 4], .8)
# The race: one slow drip per FastAPI cell, a rattle 13.25 times as fast for artery.
x = 24.4
while x < 31.2: add(x, tone(rng.uniform(620, 700), .09, 38), .10, -.55, .5); x += .53
x = 24.4
while x < 31.2: add(x, tone(rng.uniform(1700, 2300), .03, 120), .035, .55, .1); x += .53 / 13.25
# Four bars rise; the dose runs through the body.
for i, f in enumerate((440, 523.3, 587.3, 880)): add(32.422 + .3 * i, tone(f, .7, 5) + .4 * tone(f * 2, .7, 8), .13, -.4 + .27 * i, .6); add(32.422 + .3 * i, tone(70, .22, 16), .45)
for i in range(46): add(38.15 + 3.0 * (i / 46) ** .9, tone(880 * 2 ** (rng.choice([0, 3, 7, 10, 12, 15]) / 12), .35, 11), .022, rng.uniform(-.8, .8), 1)
# Type: each letter that rises gives a soft tick; each counter rattles, slows, and locks digit by digit.
def letters(at, n):
    st = min(.05, .9 / n)
    for i in range(n): add(at + st * i, tone(rng.uniform(1500, 2100), .04, 95), .030, -.45 + .5 * i / n, .35)
    t, _ = env(st * n + .4); add(at, noise(len(t), 350, 2400) * np.sin(np.pi * t / t[-1]) ** 2, .045, -.3, .5)
def counter(at, n, pan, g=1.0):
    q = np.linspace(0, 1, 1200); turn = 24 * (1 - (1 - q) ** 3); stop = 1.15 + .16 * (n - 1)
    for k in range(1, 24): add(at + stop * np.interp(k, turn, q), tone(rng.uniform(2300, 2700), .025, 150), .05 * g, pan, .15)
    for i in range(n): add(at + 1.15 + .16 * i, tone(196 * 2 ** (i * 3 / 12), .16, 26) + .5 * tone(1568, .16, 60), .10 * g, pan, .3)
for at, n in ((9.872, 11), (10.122, 6), (10.672, 17), (10.922, 16), (13.472, 5), (13.722, 6), (17.072, 9), (17.322, 8), (20.672, 7), (20.922, 13), (24.272, 7), (24.722, 6), (28.672, 25), (31.472, 31), (39.222, 9), (39.522, 16), (42.872, 6), (43.422, 24)): letters(at, n)
for at, n, pan, g in ((24.372, 5, .5, .7), (24.822, 6, .5, 1), (28.422, 5, -.2, 1.5), *((32.422 + .3 * i, 5, .55, .45) for i in range(4))): counter(at, n, pan, g)

# One room for everything, then a duck under each beat, and a soft limit.
m = round(1.9 * SR); ir = np.stack([band(rng.normal(size=m), 180, 5200) * np.exp(-3.4 * np.arange(m) / SR) for _ in range(2)], 1); ir /= np.sqrt((ir ** 2).sum(0))
size = N + m; rev = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], size) * np.fft.rfft(ir[:, c], size), size)[:N] for c in range(2)], 1)
mix = np.tanh((dry + .55 * rev) * 1.15) / 1.02; mix *= lerp((0, 0), (.02, 1), (47.44, 1), (LEN, 0))[:, None]
with wave.open(sys.argv[1], 'wb') as o:
    o.setparams((2, 2, SR, 0, 'NONE', '')); o.writeframes((np.clip(mix, -1, 1) * 32000).astype('<i2').tobytes())
