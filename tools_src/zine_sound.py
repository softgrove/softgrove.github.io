"""Paper sounds for the zine video, made from filtered noise. Usage: zine_sound.py cues.json out.wav"""
import json, sys, wave
import numpy as np
R = 48000; rng = np.random.default_rng(7)
d = json.load(open(sys.argv[1])); mix = np.zeros((int(d["total"] * R), 2))
def band(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n)); q = np.fft.rfftfreq(n, 1 / R)
    f *= np.exp(-((np.log(np.maximum(q, 1)) - np.log((lo * hi) ** .5)) / np.log(hi / lo) * 1.7) ** 2)
    x = np.fft.irfft(f, n); return x / np.abs(x).max()
def put(at, x, vol, pan=.15):
    i = int(at * R); x = x[:max(0, len(mix) - i)] * vol
    mix[i:i + len(x), 0] += x * (1 - pan); mix[i:i + len(x), 1] += x * (1 + pan)
def swish(at, dur, vol=.10):
    n = int(dur * R); u = np.linspace(0, 1, n); grain = np.interp(np.arange(n), np.arange(0, n + 900, 900), rng.uniform(.45, 1, n // 900 + 2)[:len(np.arange(0, n + 900, 900))])
    put(at, band(n, 700, 5200) * np.sin(np.pi * u) ** 1.6 * grain, vol)
def crease(at, vol=.13):
    n = int(.38 * R); u = np.linspace(0, 1, n); put(at, band(n, 1800, 9000) * np.minimum(1, u * 14) * (1 - u) ** 1.4, vol)
def snip(at):
    n = int(.13 * R); u = np.linspace(0, 1, n); put(at, band(n, 2600, 11000) * np.exp(-u * 9), .16); put(at + .15, band(n, 1500, 6000) * np.exp(-u * 16), .13)
for c in d["cues"]:
    s, a, L = c["step"], c["from"], c["dur"]
    if s in (1, 3): swish(a, L / 3); crease(a + L / 3 + .1); crease(a + L / 3 + .6, .09); swish(a + 2 * L / 3, L / 3)
    elif s == 2: swish(a, L); crease(a + L)
    elif s == 4: [snip(a + i * L / 2 / 4) for i in range(4)]
    elif s == 5: swish(a, L / 2); swish(a + L / 2, L / 2)
    elif s in (6, 7): swish(a, L, .09)
    elif s == 8: [swish(a + i * L / 3, L / 3, .11) for i in range(3)]
mix = np.clip(mix, -.9, .9)
with wave.open(sys.argv[2], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((mix * 32767).astype("<i2").tobytes())
