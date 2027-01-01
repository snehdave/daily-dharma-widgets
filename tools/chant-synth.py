#!/usr/bin/env python3
"""Prosody-shaped chant synthesis: Piper pada-wise + pitch contour + tanpura + reverb.
Usage: chant-synth.py <ref> [sa|en]  -> ~/workspace/your_files/daily-dharma-widgets/sample-chant-<lang>-<ref>.mp3
"""
import json, os, subprocess, sys, math, wave, struct

ROOT = os.path.expanduser("~/workspace/gita-widgets")
OUT = os.path.expanduser("~/workspace/your_files/daily-dharma-widgets")
PIPER = "/tmp/piper-venv/bin/piper"
VOICES = {"sa": "/tmp/piper-voices/hi_IN-priyamvada-medium.onnx",
          "en": "/tmp/piper-voices/en_GB-alan-medium.onnx"}
TMP = "/tmp/chant"; os.makedirs(TMP, exist_ok=True)

def run(cmd, **kw): subprocess.run(cmd, check=True, capture_output=True, text=True, **kw)

def padas(text):
    words = text.replace("।", " ").replace("॥", " ").split()
    if len(words) < 4: return [text]
    # DP partition into 4 padas minimizing length variance (anustubh cadence)
    n = len(words); pre = [0]
    for w in words: pre.append(pre[-1] + len(w))
    target = pre[n] / 4
    INF = float("inf"); dp = [[INF] * (n + 1) for _ in range(5)]; cut = [[0] * (n + 1) for _ in range(5)]
    dp[0][0] = 0
    for k in range(1, 5):
        for i in range(k, n + 1):
            for j in range(k - 1, i):
                c = dp[k - 1][j] + (pre[i] - pre[j] - target) ** 2
                if c < dp[k][i]: dp[k][i] = c; cut[k][i] = j
    groups, i = [], n
    for k in range(4, 0, -1):
        j = cut[k][i]; groups.append(" ".join(words[j:i])); i = j
    return groups[::-1]

def synth(text, lang, path, length_scale):
    run([PIPER, "-m", VOICES[lang], "-f", path,
         "--length-scale", str(length_scale),
         "--noise-scale", "0.75", "--noise-w-scale", "0.9",
         "--sentence-silence", "0.35"], input=text)

def drone(path, seconds, base=196.0, sr=22050):
    # Tanpura-like Sa-Pa-Sa-Sa' pluck cycle, synthesized harmonics
    n = int(seconds * sr); samples = [0.0] * n
    notes = [base, base * 1.5, base * 2, base * 2]
    cycle = 2.4
    for i in range(n):
        t = i / sr; pos = (t % cycle) / cycle
        idx = int(pos * 4); lt = (pos * 4 - idx) * cycle / 4
        f = notes[idx]; env = math.exp(-lt * 2.2) * min(1.0, lt * 40)
        v = sum(math.sin(2 * math.pi * f * h * t) / (h * h) for h in (1, 2, 3, 4, 5))
        fade = min(1.0, t / 1.2, max(0.0, (seconds - t) / 1.5))
        samples[i] = v * env * fade * 0.16
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in samples))

def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", path], capture_output=True, text=True)
    return float(r.stdout.strip())

def chant(ref, lang):
    verses = json.load(open(f"{ROOT}/data/verses.json"))
    v = next(x for x in verses if x["ref"] == ref)
    if lang == "sa":
        segments = padas(v["sanskrit"])
        # pada pitch contour (semitones): rise, settle, rise, resolve low
        contour = [1.6, 0.2, 1.0, -1.6]; ls = 1.28; gap = 0.55
    else:
        segments = [s.strip() for s in v["english"].replace(";", ".").split(".") if s.strip()]
        contour = [0.8, 0.0, 0.5, -0.8][:len(segments)] or [0]
        ls = 1.12; gap = 0.45
    parts = []
    for i, seg in enumerate(segments):
        raw = f"{TMP}/{ref}-{lang}-{i}.wav"; shaped = f"{TMP}/{ref}-{lang}-{i}s.wav"
        synth(seg, lang, raw, ls)
        st = contour[min(i, len(contour) - 1)]
        pitch = 2 ** (st / 12)
        # split each pada in half for a descending glide within the pada
        d = duration(raw); half = d / 2
        run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-filter_complex",
             f"[0:a]atrim=0:{half},asetpts=PTS-STARTPTS,rubberband=pitch={pitch*1.03:.4f}:tempo=0.97[a];"
             f"[0:a]atrim={half},asetpts=PTS-STARTPTS,rubberband=pitch={pitch*0.97:.4f}:tempo=0.94[b];"
             f"[a][b]concat=n=2:v=0:a=1,apad=pad_dur={gap}[out]",
             "-map", "[out]", "-ar", "22050", shaped])
        parts.append(shaped)
    voice = f"{TMP}/{ref}-{lang}-voice.wav"
    lst = f"{TMP}/list.txt"
    open(lst, "w").write("\n".join(f"file '{p}'" for p in parts))
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", voice])
    total = duration(voice) + 1.0
    dr = f"{TMP}/{ref}-{lang}-drone.wav"; drone(dr, total, base=196.0 if lang == "sa" else 147.0)
    out = f"{OUT}/sample-chant-{lang}-{ref}.mp3"
    run(["ffmpeg", "-y", "-v", "error", "-i", voice, "-i", dr, "-filter_complex",
         "[0:a]adelay=700|700,highpass=f=70,acompressor=threshold=-18dB:ratio=3,"
         "aecho=0.8:0.55:90|170|290:0.22|0.14|0.08,volume=1.15[v];"
         "[1:a]volume=0.5[d];[v][d]amix=inputs=2:duration=longest:normalize=0,"
         "loudnorm=I=-16:TP=-1.5[out]",
         "-map", "[out]", "-codec:a", "libmp3lame", "-b:a", "64k", out])
    print(out, round(duration(out), 1), "s", os.path.getsize(out) // 1024, "KB", "| padas:", segments)

if __name__ == "__main__":
    for ref in ["2.47", "18.66", "11.32"]: chant(ref, "sa")
    chant("2.47", "en")
