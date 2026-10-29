"""Focus backgrounds for Focuswell, synthesized from scratch (no samples), as seamless 30 second loops.
Usage: python3 tools/sound/ambient.py <outDir> [name ...]   then convert each .wav to .m4a with afconvert.
"""
import math, random, struct, wave, sys, os

SR = 22050
SECONDS = 30
FADE = int(1.5 * SR)
OUT = sys.argv[1]


def loop(buf):
    """Cross-fades the extra tail into the head so the sound repeats without a seam"""
    n = len(buf) - FADE
    out = buf[:n]
    for i in range(FADE):
        t = i / FADE
        out[i] = out[i] * math.sqrt(t) + buf[n + i] * math.sqrt(1 - t)
    return out


def length():
    return SECONDS * SR + FADE


def white(seed):
    rnd = random.Random(seed)
    return [rnd.uniform(-1, 1) for _ in range(length())]


def lowpass(buf, k):
    out = []; y = 0.0
    for x in buf:
        y += k * (x - y); out.append(y)
    return out


def highpass(buf, k):
    out = []; y = 0.0; prev = 0.0
    for x in buf:
        y = k * (y + x - prev); prev = x; out.append(y)
    return out


def pink(seed):
    """Paul Kellet's economy pink noise filter"""
    b0 = b1 = b2 = 0.0; out = []
    for x in white(seed):
        b0 = 0.99765 * b0 + x * 0.0990460
        b1 = 0.96300 * b1 + x * 0.2965164
        b2 = 0.57000 * b2 + x * 1.0526913
        out.append(b0 + b1 + b2 + x * 0.1848)
    return out


def brown(seed):
    out = []; y = 0.0
    for x in white(seed):
        y = (y + 0.02 * x) / 1.02; out.append(y)
    return out


def mix(*parts):
    return [sum(p[i] * g for p, g in parts) for i in range(length())]


def rain():
    bed = lowpass(pink(1), 0.35)
    rnd = random.Random(2); drops = [0.0] * length()
    for _ in range(SECONDS * 60):
        at = rnd.randrange(length() - 400); amp = rnd.uniform(0.2, 1.0); f = rnd.uniform(1800, 4200)
        for i in range(300):
            drops[at + i] += amp * math.sin(2 * math.pi * f * i / SR) * math.exp(-i / 40)
    return mix((bed, 1.0), (highpass(drops, 0.9), 0.25))


def ocean():
    base = lowpass(brown(3), 0.6); hiss = lowpass(pink(4), 0.2)
    out = []
    for i in range(length()):
        t = i / SR
        # four waves per loop so the swell lines up with the seam
        swell = 0.5 - 0.5 * math.cos(2 * math.pi * t * 4 / SECONDS)
        out.append(base[i] * (0.35 + 0.65 * swell) + hiss[i] * 0.6 * swell ** 3)
    return out


def white_noise():
    return lowpass(white(5), 0.5)


def brown_noise():
    return brown(6)


def fan():
    air = lowpass(pink(7), 0.25)
    return [air[i] + 0.04 * math.sin(2 * math.pi * 100 * i / SR) for i in range(length())]



def cafe():
    """A busy room: low murmur that swells and fades, with the odd cup or spoon"""
    rnd = random.Random(7)
    murmur = lowpass(pink(11), 0.08)
    n = length()
    out = []
    for i, x in enumerate(murmur):
        swell = 0.75 + 0.25 * math.sin(i / SR * 0.9) * math.sin(i / SR * 0.37 + 1)
        out.append(x * swell * 1.6)
    t = 0
    while t < n - SR:
        t += int(rnd.uniform(0.9, 3.2) * SR)
        freq = rnd.choice([2350, 2900, 3400, 4100])
        amp = rnd.uniform(0.05, 0.12)
        for j in range(int(0.18 * SR)):
            if t + j >= n: break
            out[t + j] += amp * math.sin(2 * math.pi * freq * j / SR) * math.exp(-j / (0.03 * SR))
    return out


def fire():
    """A campfire: a soft roar under random crackles and pops"""
    rnd = random.Random(5)
    out = [x * 1.4 for x in lowpass(brown(3), 0.2)]
    n = length()
    t = 0
    while t < n - 2000:
        t += int(rnd.expovariate(9) * SR) + 40
        amp = rnd.uniform(0.08, 0.5) if rnd.random() < 0.15 else rnd.uniform(0.02, 0.1)
        decay = rnd.uniform(0.0015, 0.006) * SR
        for j in range(int(decay * 6)):
            if t + j >= n: break
            out[t + j] += amp * rnd.uniform(-1, 1) * math.exp(-j / decay)
    return out


def finish(buf, name, peak=0.6):
    looped = loop(buf)
    m = max(1e-9, max(abs(s) for s in looped))
    path = os.path.join(OUT, f'ambient-{name}.wav')
    with wave.open(path, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(s / m * peak * 32767)) for s in looped))
    print('wrote', name)


jobs = dict(rain=rain, ocean=ocean, white=white_noise, brown=brown_noise, cafe=cafe, fire=fire)
for name in sys.argv[2:] or list(jobs): finish(jobs[name](), name)
