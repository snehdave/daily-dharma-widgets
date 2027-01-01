#!/usr/bin/env python3
"""Generate Sanskrit chant audio for all 700 verses (chant-synth.py v1 model:
pada contour + tanpura drone + reverb). Output site/audio/sa/<ch>-<v>.mp3
64kbps mono. Parallel, resumable (skips existing non-empty files).
Usage: generate-audio.py [workers] [ref ...]"""
import json, os, subprocess, sys, math, wave, struct, tempfile, shutil
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("ONNXRUNTIME_NUM_THREADS", "1")
sys.path.insert(0, os.environ.get("PIPER_SITE_PACKAGES","/tmp/piper-venv/lib/python3.12/site-packages"))
from concurrent.futures import ProcessPoolExecutor, as_completed

ROOT = os.environ.get("GITA_ROOT", os.path.expanduser("~/workspace/gita-widgets"))
OUTDIR = f"{ROOT}/site/audio/sa"
PIPER = os.environ.get("PIPER_BIN","/tmp/piper-venv/bin/piper")
VOICE = os.environ.get("PIPER_VOICE","/tmp/piper-voices/hi_IN-priyamvada-medium.onnx")
VERSES = {v["ref"]: v for v in json.load(open(f"{ROOT}/data/verses.json"))}

def run(cmd, **kw): subprocess.run(cmd, check=True, capture_output=True, text=True, **kw)

def padas(text):
    words = text.replace("।", " ").replace("॥", " ").split()
    # strip verse-number markers like ॥२-४७॥ remnants (digits/dashes)
    words = [w for w in words if not all(c in "०१२३४५६७८९0123456789-–" for c in w)]
    if len(words) < 4: return [" ".join(words)]
    n = len(words); pre = [0]
    for w in words: pre.append(pre[-1] + len(w))
    target = pre[n] / 4
    INF = float("inf"); dp = [[INF]*(n+1) for _ in range(5)]; cut = [[0]*(n+1) for _ in range(5)]
    dp[0][0] = 0
    for k in range(1, 5):
        for i in range(k, n+1):
            for j in range(k-1, i):
                c = dp[k-1][j] + (pre[i]-pre[j]-target)**2
                if c < dp[k][i]: dp[k][i] = c; cut[k][i] = j
    groups, i = [], n
    for k in range(4, 0, -1):
        j = cut[k][i]; groups.append(" ".join(words[j:i])); i = j
    return groups[::-1]

def drone(path, seconds, base=196.0, sr=22050):
    import numpy as np
    n = int(seconds*sr); t = np.arange(n)/sr
    notes = np.array([base, base*1.5, base*2, base*2]); cycle = 2.4
    pos = (t % cycle)/cycle; idx = (pos*4).astype(int); lt = (pos*4-idx)*cycle/4
    f = notes[idx]; env = np.exp(-lt*2.2)*np.minimum(1.0, lt*40)
    v = sum(np.sin(2*np.pi*f*h*t)/(h*h) for h in (1,2,3,4,5))
    fade = np.minimum(1.0, np.minimum(t/1.2, np.maximum(0.0,(seconds-t)/1.5)))
    samples = (v*env*fade*0.16*32767).clip(-32767,32767).astype("<i2")
    with wave.open(path,"wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(samples.tobytes())

def duration(path):
    r = subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",path],
                       capture_output=True, text=True)
    return float(r.stdout.strip())

_VOICE = None
def synth_pada(text, path):
    global _VOICE
    if _VOICE is None:
        from piper_tts import PiperVoice
        from piper_tts.config import SynthesisConfig
        _VOICE = (PiperVoice.load(VOICE),
                  SynthesisConfig(length_scale=1.28, noise_scale=0.75,
                                  noise_w_scale=0.9, sentence_silence=0.35))
    voice, cfg = _VOICE
    with wave.open(path, "wb") as w:
        voice.synthesize_wav(text, w, syn_config=cfg)

def chant(ref):
    v = VERSES[ref]
    out = f"{OUTDIR}/{v['chapter']}-{v['verse']}.mp3"
    if os.path.exists(out) and os.path.getsize(out) > 10000:
        return ref, "skip", round(duration(out),1), os.path.getsize(out)
    tmp = tempfile.mkdtemp(prefix="chant-")
    try:
        segments = padas(v["sanskrit"])
        contour = [1.6, 0.2, 1.0, -1.6]; ls = 1.28; gap = 0.55
        parts = []
        for i, seg in enumerate(segments):
            raw = f"{tmp}/{i}.wav"; shaped = f"{tmp}/{i}s.wav"
            synth_pada(seg, raw)
            pitch = 2 ** (contour[min(i, 3)]/12)
            d = duration(raw); half = d/2
            run(["ffmpeg","-y","-v","error","-i",raw,"-filter_complex",
                 f"[0:a]atrim=0:{half},asetpts=PTS-STARTPTS,rubberband=pitch={pitch*1.03:.4f}:tempo=0.97[a];"
                 f"[0:a]atrim={half},asetpts=PTS-STARTPTS,rubberband=pitch={pitch*0.97:.4f}:tempo=0.94[b];"
                 f"[a][b]concat=n=2:v=0:a=1,apad=pad_dur={gap}[out]",
                 "-map","[out]","-ar","22050",shaped])
            parts.append(shaped)
        voice = f"{tmp}/voice.wav"; lst = f"{tmp}/list.txt"
        open(lst,"w").write("\n".join(f"file '{p}'" for p in parts))
        run(["ffmpeg","-y","-v","error","-f","concat","-safe","0","-i",lst,"-c","copy",voice])
        dr = f"{tmp}/drone.wav"; drone(dr, duration(voice)+1.0)
        tmpout = f"{tmp}/out.mp3"
        run(["ffmpeg","-y","-v","error","-i",voice,"-i",dr,"-filter_complex",
             "[0:a]adelay=700|700,highpass=f=70,acompressor=threshold=-18dB:ratio=3,"
             "aecho=0.8:0.55:90|170|290:0.22|0.14|0.08,volume=1.15[v];"
             "[1:a]volume=0.5[d];[v][d]amix=inputs=2:duration=longest:normalize=0,"
             "volume=2.6,alimiter=limit=0.84[out]",
             "-map","[out]","-ac","1","-codec:a","libmp3lame","-b:a","64k",tmpout])
        os.makedirs(OUTDIR, exist_ok=True)
        shutil.move(tmpout, out)
        return ref, "done", round(duration(out),1), os.path.getsize(out)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

if __name__ == "__main__":
    args = sys.argv[1:]
    workers = 4
    if args and args[0].isdigit(): workers = int(args.pop(0))
    refs = args or sorted(VERSES, key=lambda r: (int(r.split(".")[0]), int(r.split(".")[1])))
    done = fail = 0
    with ProcessPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(chant, r): r for r in refs}
        for f in as_completed(futs):
            try:
                ref, status, dur, size = f.result(); done += 1
                if done % 50 == 0 or len(refs) <= 5:
                    print(f"{done}/{len(refs)} {ref} {status} {dur}s {size//1024}KB", flush=True)
            except Exception as e:
                fail += 1; print("FAIL", futs[f], e, flush=True)
    print(f"finished ok={done} fail={fail}")
