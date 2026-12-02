# mix.py: BGM (Epidemic Sound, BLUESKIES Instrumental 62.85-94.35 s) + SFX app Rehami -> assets/soundtrack.mp3
# Masa cue = masa timeline index.html (B = satu ketukan 108 BPM, DROP = 6.95 s).
import subprocess, pathlib
here = pathlib.Path(__file__).parent
SND = r"D:\Claude System\yui senpai work @ claude\rehami-lite\src\sounds"
B = 60 / 108; DROP = 6.95
at = lambda n: DROP + n * B

cues = []  # (fail, masa, volum, potong)
k, t = 0, 0.3
while t < 2.45:  # bunyi menaip
    cues.append((f"click{2 + k % 3}.mp3", round(t, 3), 0.22, None)); t += 0.12 + 0.05 * ((k * 7) % 3); k += 1
cues += [("press.mp3", 2.55, 1.0, None), ("open.mp3", 6.3, 0.7, None)]
cues += [("click3.mp3", at(i), 0.4, None) for i in (1, 2, 3)]
cues += [("click1.mp3", at(6), 0.9, None), ("press.mp3", at(8) - 0.4, 0.6, None)]
cues += [("meow1.mp3", at(10), 0.8, None), ("duck.mp3", at(14), 0.7, None), ("goat.mp3", at(17.5), 0.8, None)]
cues += [("beep.mp3", at(21), 0.5, 2.7), ("click1.mp3", at(31), 0.9, None), ("click1.mp3", at(31) + 0.24, 0.9, None),
         ("meow3.mp3", 29.3, 0.6, None)]

args = ["ffmpeg", "-v", "error", "-y", "-ss", "62.85", "-t", "31.5", "-i", str(here / "assets/bgm_full.mp3")]
for f, *_ in cues: args += ["-i", SND + "\\" + f]
fl = ["[0:a]volume=0.62,afade=t=in:st=0:d=0.3,afade=t=out:st=30.6:d=0.9,aresample=44100[m]"]
for i, (f, t, v, tr) in enumerate(cues, 1):
    trim = f"atrim=0:{tr},afade=t=out:st={tr - 0.5}:d=0.5," if tr else ""
    d = int(t * 1000); fl.append(f"[{i}:a]{trim}volume={v},aresample=44100,adelay={d}|{d}[s{i}]")
fl.append("[m]" + "".join(f"[s{i}]" for i in range(1, len(cues) + 1)) +
          f"amix=inputs={len(cues) + 1}:normalize=0:duration=first,alimiter=limit=0.8[o]")
args += ["-filter_complex", ";".join(fl), "-map", "[o]", "-map_metadata", "-1", "-map_chapters", "-1", "-c:a", "libmp3lame", "-b:a", "192k", str(here / "assets/soundtrack.mp3")]
subprocess.run(args, check=True)
print(len(cues), "cues -> assets/soundtrack.mp3")
