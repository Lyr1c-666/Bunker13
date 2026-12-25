"""Original synth score + sound design for the Bunker 13 promo reel.
No external samples or copyrighted music are used.

Run: python promo/audio.py
Output: promo/promo-score.wav (48 kHz stereo, 16-bit)
"""

import math
import os
import wave

import numpy as np

SR = 48000
DURATION = 52.8
N = int(SR * DURATION)
T = np.arange(N) / SR
RNG = np.random.default_rng(1313)


def add(bus_l, bus_r, sig, start, gain=1.0, pan=0.0):
    """Mix a mono signal at `start` seconds with equal-power pan (-1..1)."""
    i = int(round(start * SR))
    if i >= N:
        return
    if i < 0:
        sig = sig[-i:]
        i = 0
    m = min(len(sig), N - i)
    if m <= 0:
        return
    p = max(-1.0, min(1.0, pan))
    gl = math.cos((p + 1) * math.pi / 4)
    gr = math.sin((p + 1) * math.pi / 4)
    bus_l[i:i + m] += sig[:m] * gain * gl
    bus_r[i:i + m] += sig[:m] * gain * gr


def envelope(length, attack=0.01, release=0.1, curve=1.0):
    env = np.ones(length, dtype=np.float64)
    a = min(int(attack * SR), length)
    r = min(int(release * SR), length)
    if a > 0:
        env[:a] = np.linspace(0, 1, a) ** curve
    if r > 0:
        env[-r:] *= np.linspace(1, 0, r) ** curve
    return env


def lowpass_noise(n, width=24):
    x = RNG.standard_normal(n)
    k = np.ones(width) / width
    return np.convolve(x, k, mode="same")


def highpass_noise(n, width=16):
    x = RNG.standard_normal(n)
    k = np.ones(width) / width
    return x - np.convolve(x, k, mode="same")


# ---------------------------------------------------------------------------
# Instruments
# ---------------------------------------------------------------------------
def kick(dur=0.45, f0=150.0, f1=44.0, decay=11.0, click=0.06):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    freq = f1 + (f0 - f1) * np.exp(-tt * 30.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-tt * decay)
    body += 0.22 * np.sin(phase * 2) * np.exp(-tt * (decay * 1.7))
    if click > 0:
        c = np.sin(2 * np.pi * 1250 * tt[:int(0.02 * SR)]) * np.exp(-np.arange(int(0.02 * SR)) / SR * 160)
        body[:len(c)] += c * click
    return body


def snare(dur=0.23, gain=0.55):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    noise = highpass_noise(n, 12)
    env = np.exp(-tt * 21.0) * (1 - np.exp(-tt * 900))
    body = np.sin(2 * np.pi * 185 * tt) * np.exp(-tt * 24.0) * 0.5
    return (noise * env * 0.8 + body) * gain


def hat(dur=0.075, open_=False, gain=0.18):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    noise = highpass_noise(n, 4)
    decay = 12 if open_ else 55
    return noise * np.exp(-tt * decay) * gain


def tick(freq=2200.0, dur=0.035, gain=0.2):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * tt) + 0.35 * np.sin(2 * np.pi * freq * 1.5 * tt)) * np.exp(-tt * 150) * gain


def pluck(freq, dur=0.32, level=0.14, bright=1.0):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = (1 - np.exp(-tt * 220.0)) * np.exp(-tt * 9.5)
    sig = (
        np.sin(2 * np.pi * freq * tt)
        + 0.28 * bright * np.sin(2 * np.pi * freq * 2 * tt)
        + 0.12 * bright * np.sin(2 * np.pi * freq * 3 * tt)
    )
    return sig * env * level


def bell(freq, dur=2.2, level=0.12):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = (1 - np.exp(-tt * 120.0)) * np.exp(-tt * 1.9)
    sig = (
        np.sin(2 * np.pi * freq * tt)
        + 0.22 * np.sin(2 * np.pi * freq * 2.01 * tt + 0.4)
        + 0.09 * np.sin(2 * np.pi * freq * 3.03 * tt + 1.1)
    )
    return sig * env * level


def pad_note(freq, dur, level=0.055, attack=0.8, release=0.9, pan=0.0, detune=0.0035):
    n = int((dur + release) * SR)
    tt = np.arange(n) / SR
    env = envelope(n, attack, release, 0.8)
    phase = RNG.random() * 2 * np.pi
    sig = np.zeros(n)
    for k, amp in [(-detune, 0.45), (0.0, 0.7), (detune, 0.45)]:
        sig += amp * np.sin(2 * np.pi * freq * (1 + k) * tt + phase * (1 + k))
    sig += 0.22 * np.sin(2 * np.pi * freq * 2 * tt + phase)
    sig += 0.10 * np.sin(2 * np.pi * freq * 3 * tt + phase * 2)
    lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * tt + phase)
    return sig * env * lfo * level


def sub_drone(freq, dur, level=0.15):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = envelope(n, 0.6, 1.2)
    sig = np.sin(2 * np.pi * freq * tt) + 0.16 * np.sin(2 * np.pi * freq * 2 * tt)
    return sig * env * level


def riser(dur, f0=180.0, f1=1400.0, level=0.15):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = (tt / dur) ** 2.2
    freq = f0 * (f1 / f0) ** (tt / dur)
    tone = np.sin(2 * np.pi * np.cumsum(freq) / SR) * 0.45
    air = lowpass_noise(n, 7) * 0.9
    air *= (tt / dur) ** 3
    return (tone + air) * env * level


def whoosh(dur, level=0.10, high=True):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = np.sin(np.pi * (tt / dur)) ** 2
    noise = highpass_noise(n, 6) if high else lowpass_noise(n, 20)
    return noise * env * level


def impact(level=0.45, dur=2.2):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    freq = 36 + 65 * np.exp(-tt * 9.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    low = np.sin(phase) * np.exp(-tt * 2.8)
    rumble = lowpass_noise(n, 40) * np.exp(-tt * 7.0) * 0.5
    return (low + rumble) * level


def shimmer(dur, level=0.025):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = envelope(n, 0.8, 1.5)
    sig = np.zeros(n)
    for f in [1174.7, 1760.0, 2349.3, 3520.0]:
        sig += np.sin(2 * np.pi * f * tt + RNG.random() * 6.28) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.13 + f * 0.00007) * tt + RNG.random() * 6))
    return sig * env * level


# ---------------------------------------------------------------------------
# Buses
# ---------------------------------------------------------------------------
pad_l = np.zeros(N)
pad_r = np.zeros(N)
bass_l = np.zeros(N)
bass_r = np.zeros(N)
drum_l = np.zeros(N)
drum_r = np.zeros(N)
arp_l = np.zeros(N)
arp_r = np.zeros(N)
fx_l = np.zeros(N)
fx_r = np.zeros(N)
lead_l = np.zeros(N)
lead_r = np.zeros(N)


def add_st(bus_l, bus_r, sig_l, sig_r, start, gain=1.0):
    i = int(round(start * SR))
    if i >= N:
        return
    m = min(len(sig_l), N - i)
    if m <= 0:
        return
    bus_l[i:i + m] += sig_l[:m] * gain
    bus_r[i:i + m] += sig_r[:m] * gain


# ---------------------------------------------------------------------------
# Harmony and bass
# ---------------------------------------------------------------------------
CHORDS = {
    "Dm": [146.83, 174.61, 220.00, 293.66],
    "Bb": [116.54, 146.83, 174.61, 233.08],
    "F": [174.61, 220.00, 261.63, 349.23],
    "C": [130.81, 164.81, 196.00, 261.63],
}
ROOTS = {"Dm": 73.42, "Bb": 58.27, "F": 87.31, "C": 65.41}
PROGRESSIONS = [
    (0.0, 4.8, "Dm"),
    (4.8, 9.6, "Bb"),
    (9.6, 14.4, "F"),
    (14.4, 19.2, "C"),
    (19.2, 24.0, "Dm"),
    (24.0, 28.8, "Bb"),
    (28.8, 33.6, "F"),
    (33.6, 38.4, "C"),
    (38.4, 43.2, "Dm"),
    (43.2, 48.0, "Bb"),
    (48.0, 52.8, "Dm"),
]

# Wide breathing pad
for start, end, chord in PROGRESSIONS:
    dur = end - start
    notes = CHORDS[chord]
    for i, f in enumerate(notes):
        sig = pad_note(f, dur, level=0.048 if i < 3 else 0.034, attack=0.8, release=1.1, pan=(-0.45 if i % 2 == 0 else 0.45))
        add(pad_l, pad_r, sig, start, gain=1.0, pan=(-0.45 if i % 2 == 0 else 0.45))
    # high, quiet air layer
    hi = pad_note(notes[-1] * 2, dur, level=0.018, attack=1.0, release=1.2, pan=0.2, detune=0.002)
    add(pad_l, pad_r, hi, start, gain=1.0, pan=0.2)

# Sub drone in the opening / finale.
for start, dur in [(0.0, 4.8), (43.2, 8.0)]:
    s = sub_drone(ROOTS["Dm"], dur, 0.15)
    add(bass_l, bass_r, s, start, 1.0, pan=0.0)


def section_root(time):
    for start, end, chord in PROGRESSIONS:
        if start <= time < end:
            return ROOTS[chord], chord
    return ROOTS["Dm"], "Dm"


# Driving bass, 4.8–43.2
for start, end, chord in PROGRESSIONS:
    if end <= 4.8 or start >= 43.2:
        continue
    root = ROOTS[chord]
    step = 0.3 if start < 36.0 else 0.15
    # 8th notes become 16ths in the dossier montage for a lift.
    tcur = start
    k = 0
    while tcur < end - 0.02:
        freq = root
        if start >= 36.0 and k % 4 == 2:
            freq = root * 2
        if start >= 21.6 and start < 28.8 and k % 8 == 6:
            freq = root * 1.5
        length = step * 0.82
        n = int(length * SR)
        tt = np.arange(n) / SR
        env = (1 - np.exp(-tt * 140.0)) * np.exp(-tt * 4.2)
        sig = (
            0.76 * np.sin(2 * np.pi * freq * tt)
            + 0.20 * np.sin(2 * np.pi * freq * 2 * tt)
            + 0.09 * np.sin(2 * np.pi * freq * 3 * tt)
        ) * env
        add(bass_l, bass_r, sig, tcur, gain=0.26, pan=0.0)
        tcur += step
        k += 1

# Finale: long, warm root notes.
for st, freq in [(43.2, ROOTS["Bb"]), (45.6, ROOTS["Bb"] * 1.5), (48.0, ROOTS["Dm"])]:
    n = int(2.0 * SR)
    tt = np.arange(n) / SR
    env = envelope(n, 0.06, 1.2)
    sig = (np.sin(2 * np.pi * freq * tt) + 0.2 * np.sin(2 * np.pi * freq * 2 * tt)) * env
    add(bass_l, bass_r, sig, st, gain=0.24, pan=0.0)


# ---------------------------------------------------------------------------
# Drums
# ---------------------------------------------------------------------------
def add_kick(time, gain=0.50, dur=0.44, f0=150, f1=43):
    add(drum_l, drum_r, kick(dur=dur, f0=f0, f1=f1), time, gain, 0.0)


def add_snare(time, gain=0.40):
    add(drum_l, drum_r, snare(gain=0.55), time, gain, 0.0)


def add_hat(time, gain=0.17, open_=False):
    add(drum_l, drum_r, hat(open_=open_, gain=0.2), time, gain, 0.0)


# Intro heartbeat.
for tm in [2.4, 3.0, 3.6, 4.2]:
    add_kick(tm, gain=0.18, f0=90, f1=38, dur=0.55)

# Half-time groove under the brand scene.
for bar in [4.8, 7.2]:
    add_kick(bar, 0.48)
    add_kick(bar + 1.2, 0.34)
    add_snare(bar + 0.6)
    add_snare(bar + 1.8)
    for x in [0.3, 0.9, 1.5, 2.1]:
        add_hat(bar + x, 0.13)

# Full groove: arsenal, roulette, consequence, share.
for bar in np.arange(9.6, 36.0, 2.4):
    for beat in [0.0, 0.6, 1.2, 1.8]:
        add_kick(bar + beat, 0.46 if beat in (0.0, 1.2) else 0.38)
    add_snare(bar + 0.6)
    add_snare(bar + 1.8)
    for x in [0.3, 0.9, 1.5, 2.1]:
        add_hat(bar + x, 0.14)
    if bar >= 28.8:
        for x in [0.15, 0.45, 0.75, 1.05, 1.35, 1.65, 1.95, 2.25]:
            add_hat(bar + x, 0.075)
    if 14.4 <= bar < 21.6:
        add_hat(bar + 1.2, 0.17, open_=True)

# Dossier montage: more lift.
for bar in np.arange(36.0, 43.2, 2.4):
    for beat in [0.0, 0.6, 1.2, 1.8]:
        add_kick(bar + beat, 0.48)
    add_snare(bar + 0.6)
    add_snare(bar + 1.8)
    for x in np.arange(0.15, 2.4, 0.3):
        add_hat(bar + x, 0.085)
    add_hat(bar + 1.2, 0.13, open_=True)

# Finale half-time, then release.
for tm in [43.2, 44.4, 45.0, 46.2, 47.4]:
    add_kick(tm, 0.44 if tm in (43.2, 45.0, 47.4) else 0.28, dur=0.6, f0=120, f1=38)
add_snare(44.4, 0.34)
add_snare(46.8, 0.28)


# ---------------------------------------------------------------------------
# Arpeggio / plucks
# ---------------------------------------------------------------------------
ARP_PATTERN = [0, 2, 1, 3, 2, 1, 3, 2]
for start, end, chord in PROGRESSIONS:
    if end <= 9.6 or start >= 43.2:
        continue
    notes = CHORDS[chord]
    tcur = start
    step = 0.15
    idx = 0
    while tcur < end - 0.02:
        # occasional rests at the end of a bar
        if idx % 32 in (30, 31) and start < 36.0:
            tcur += step
            idx += 1
            continue
        note = notes[ARP_PATTERN[idx % len(ARP_PATTERN)] % len(notes)] * 2
        gain = 0.15
        if start < 14.4:
            gain = 0.10
        if start >= 21.6 and start < 28.8:
            gain = 0.10
        if start >= 36.0:
            gain = 0.16
        p = 0.34 if idx % 2 == 0 else -0.34
        add(arp_l, arp_r, pluck(note, dur=0.28, level=0.16, bright=0.75), tcur, gain=gain * 1.4, pan=p)
        tcur += step
        idx += 1

# Sparse high sparkle at the very beginning and final chord.
for st, f in [(0.7, 1174.7), (1.8, 1760.0), (3.1, 2349.3), (5.1, 1174.7), (6.3, 1760.0), (43.4, 1174.7), (46.1, 1760.0), (48.2, 2349.3)]:
    add(lead_l, lead_r, bell(f, dur=2.4, level=0.07), st, gain=0.9, pan=0.2 if f > 1500 else -0.2)

# A soft, slow bell motif in the finale.
for st, f in [(43.25, 587.33), (44.9, 698.46), (46.5, 880.0), (48.3, 698.46), (50.0, 587.33)]:
    add(lead_l, lead_r, bell(f, dur=3.0, level=0.055), st, gain=0.9, pan=0.0)


# ---------------------------------------------------------------------------
# Sound design / transitions
# ---------------------------------------------------------------------------
for st in [3.55, 13.2, 20.4, 27.55, 34.8, 42.0]:
    add(fx_l, fx_r, riser(1.25), st, gain=0.30, pan=0.0)

for st in [4.3, 9.2, 14.0, 21.2, 28.4, 35.6, 39.2, 42.8]:
    add(fx_l, fx_r, whoosh(0.55), st, gain=0.22, pan=-0.1 if st < 30 else 0.1)

for st, g in [(4.8, 0.55), (9.6, 0.38), (14.4, 0.32), (21.6, 0.42), (28.8, 0.30), (36.0, 0.36), (39.6, 0.24), (43.2, 0.55)]:
    add(fx_l, fx_r, impact(g), st, gain=0.55, pan=0.0)

# Starfield shimmer air in the intro and finale.
add(fx_l, fx_r, shimmer(4.8, 0.02), 0.0, 1.0, pan=0.0)
add(fx_l, fx_r, shimmer(9.0, 0.018), 43.2, 1.0, pan=0.0)

# Lever, roulette ticks, lock.
add(fx_l, fx_r, tick(800, 0.045, 0.16), 15.52, gain=0.7, pan=0.1)
for i, tm in enumerate(np.arange(15.58, 17.76, 0.14)):
    add(fx_l, fx_r, tick(1700 + (i % 5) * 100, 0.025, 0.12), tm, gain=0.62 if i % 2 else 0.42, pan=-0.3 if i % 2 else 0.3)
add(fx_l, fx_r, impact(0.28, 1.0), 17.8, gain=0.8, pan=0.0)
add(fx_l, fx_r, tick(520, 0.09, 0.2), 17.8, gain=0.7, pan=0.1)

# Card / UI accents.
add(fx_l, fx_r, whoosh(0.45), 18.42, gain=0.14, pan=0.2)
add(fx_l, fx_r, whoosh(0.35), 22.9, gain=0.12, pan=-0.2)
add(fx_l, fx_r, tick(900, 0.04, 0.1), 23.0, gain=0.55, pan=0.25)
add(fx_l, fx_r, tick(1100, 0.04, 0.1), 23.32, gain=0.55, pan=0.4)
add(fx_l, fx_r, tick(1300, 0.03, 0.1), 29.15, gain=0.5, pan=-0.2)
add(fx_l, fx_r, whoosh(0.4), 30.0, gain=0.16, pan=0.3)
add(fx_l, fx_r, tick(1500, 0.03, 0.08), 31.2, gain=0.4, pan=0.0)

for i, tm in enumerate([40.0, 40.16, 40.32, 36.08, 36.12]):
    add(fx_l, fx_r, tick(1600 + i * 120, 0.025, 0.08), tm, gain=0.36, pan=(-0.35 + i * 0.17))


# ---------------------------------------------------------------------------
# Mix / master
# ---------------------------------------------------------------------------
def stereo_spread(bus_l, bus_r, drive=0.7, delay=0.45, feedback=0.28):
    """A small stereo echo for air; keeps the dry signal intact."""
    out_l = bus_l.copy()
    out_r = bus_r.copy()
    d = int(delay * SR)
    if d <= 0 or d >= N:
        return out_l, out_r
    # Cross-feed echoes, reduced after each round.
    g = feedback
    for r in range(3):
        shift = d * (r + 1)
        if shift >= N:
            break
        gl = g * (0.8 ** r)
        out_l[shift:] += (bus_r[:-shift] * gl) * drive
        out_r[shift:] += (bus_l[:-shift] * gl) * drive
    return out_l, out_r


arp_l_s, arp_r_s = stereo_spread(arp_l, arp_r, drive=0.45, delay=0.45, feedback=0.24)
lead_l_s, lead_r_s = stereo_spread(lead_l, lead_r, drive=0.6, delay=0.6, feedback=0.25)

mix_l = (
    pad_l * 0.90
    + bass_l * 0.95
    + drum_l * 0.88
    + arp_l_s * 0.80
    + fx_l * 0.95
    + lead_l_s * 0.80
)
mix_r = (
    pad_r * 0.90
    + bass_r * 0.95
    + drum_r * 0.88
    + arp_r_s * 0.80
    + fx_r * 0.95
    + lead_r_s * 0.80
)

# Gentle global fade in/out. The video fades to black at the same moments.
fade = np.ones(N)
fade_in = int(0.35 * SR)
fade_out = int(1.15 * SR)
fade[:fade_in] = np.linspace(0, 1, fade_in) ** 1.5
fade[-fade_out:] = np.linspace(1, 0, fade_out) ** 1.4
mix_l *= fade
mix_r *= fade

# Soft saturation, then normalize with a little headroom.
peak = max(np.max(np.abs(mix_l)), np.max(np.abs(mix_r)))
if peak > 0:
    drive = 1.0 / max(peak * 0.78, 1e-9)
    mix_l = np.tanh(mix_l * drive * 1.05)
    mix_r = np.tanh(mix_r * drive * 1.05)
peak = max(np.max(np.abs(mix_l)), np.max(np.abs(mix_r)))
if peak > 0:
    mix_l *= 0.88 / peak
    mix_r *= 0.88 / peak

# Write 16-bit PCM WAV.
out_dir = os.path.dirname(os.path.abspath(__file__))
out_path = os.path.join(out_dir, "promo-score.wav")
pcm = np.empty(N * 2, dtype=np.int16)
pcm[0::2] = np.clip(mix_l * 32767, -32768, 32767).astype(np.int16)
pcm[1::2] = np.clip(mix_r * 32767, -32768, 32767).astype(np.int16)
with wave.open(out_path, "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes(pcm.tobytes())

rms = math.sqrt(float(np.mean((mix_l ** 2 + mix_r ** 2) / 2)))
print(f"wrote {out_path}")
print(f"duration={N / SR:.3f}s peak={max(np.max(np.abs(mix_l)), np.max(np.abs(mix_r))):.3f} rms={rms:.4f}")
