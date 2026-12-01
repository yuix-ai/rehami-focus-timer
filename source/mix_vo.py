# mix_vo.py <ms|en>: VO (ElevenLabs: Aisyah BM / Laura EN) + fun BGM (Epidemic Sound "Epoxy" by Mo Stacks, 34.6 s edit)
# + light Rehami app SFX -> assets/promo16x9_audio_<lang>.wav. Speech about -17 LUFS, peaks held at -6 dBFS.
import subprocess, pathlib, sys
lang = "msv4" if "v4" in sys.argv[1:] else "msv3" if "v3" in sys.argv[1:] else "msv2" if "v2" in sys.argv[1:] else ("en" if "en" in sys.argv[1:] else "ms")
here = pathlib.Path(__file__).parent
SND = here.parent / "focus-app" / "app" / "sounds"
CFG = {
    "ms": dict(vo="vo_ms_aisyah.mp3", dur=33.6, presets=(8.85, 9.35, 10.3), cards=(14.9, 16.55, 17.75), tap=23.05, end=30.15),
    # 9:16 UI version: a click on every finger tap, a pop for every card, the lunch beep
    "msv2": dict(vo="vo_ms_aisyah.mp3", dur=33.6, presets=(7.05, 8.85, 9.35, 10.3, 20.6, 25.75, 26.95, 27.95), cards=(0.7, 14.9, 16.55, 17.75, 28.6), tap=23.05, end=30.2, beep=19.0),
    # v3: 1.0 s desk intro added in front (typing ticks + a whoosh on the zoom into the monitor); VO and all v2 cues shift by off
    "msv3": dict(vo="vo_ms_aisyah.mp3", dur=34.6, off=1.0, presets=(7.05, 8.85, 9.35, 10.3, 20.6, 25.75, 26.95, 27.95), cards=(0.7, 14.9, 16.55, 17.75, 28.6), tap=23.05, end=30.2, beep=19.0,
                 abs_cues=[("click2.mp3", x, .12) for x in (0.45, 0.78, 1.12, 1.55, 1.9, 2.3)] + [("open.mp3", 3.65, .3)]),
    # v4: fast start, VO from frame 0; intro card pops at 0.3 s; typing ticks; whoosh into the monitor at 1.95 s; pops on the greeting and bursts
    "msv4": dict(vo="vo_ms_aisyah.mp3", dur=33.6, presets=(7.05, 8.85, 9.35, 10.3, 20.6, 25.75, 26.95, 27.95), cards=(0.3, 14.9, 16.55, 17.75, 28.6), tap=23.05, end=30.2, beep=19.0,
                 abs_cues=[("click2.mp3", x, .12) for x in (0.08, 0.3, 0.52, 0.74, 0.96, 1.18, 1.4)] + [("open.mp3", 1.95, .3), ("click4.mp3", 3.1, .25), ("press.mp3", 30.3, .3)]),
    "en": dict(vo="vo_en_laura.mp3", dur=32.4, presets=(9.85, 10.9, 11.66), cards=(15.4, 17.1, 18.3), tap=22.85, end=28.95),
}[lang]
DUR = CFG["dur"]
OFF = CFG.get("off", 0.0)
cues = [("click3.mp3", t, .35) for t in CFG["presets"]] + [("press.mp3", t, .4) for t in CFG["cards"]]
cues += [("click1.mp3", CFG["tap"], .5), ("open.mp3", CFG["end"], .45)]
if "beep" in CFG: cues.append(("beep.mp3", CFG["beep"], .25))
cues = [(f, t + OFF, v) for f, t, v in cues] + CFG.get("abs_cues", [])
args = ["ffmpeg", "-v", "error", "-y", "-i", str(here / "vo" / CFG["vo"]), "-i", str(here / "assets" / "bgm_epoxy_34s.wav")]
for f, *_ in cues: args += ["-i", str(SND / f)]
# the VO lead-in is real silence concatenated in front (adelay here made the output start at pts OFF and the wav lost OFF s)
vo_in = ("[0:a]loudnorm=I=-17:TP=-6:LRA=11,aresample=48000,aformat=channel_layouts=stereo[v0];"
         f"anullsrc=r=48000:cl=stereo,atrim=0:{OFF}[sil];[sil][v0]concat=n=2:v=0:a=1,asplit=2[vo][key]") if OFF else         "[0:a]loudnorm=I=-17:TP=-6:LRA=11,aresample=48000,asplit=2[vo][key]"
fl = [vo_in,
      # music sits under the voice, ducks while she talks, comes back up in the gaps and on the end card, fades out
      f"[1:a]aresample=48000,volume=-13dB,afade=t=in:st=0:d=0.4,afade=t=out:st={DUR - 1.4}:d=1.4[bgm0]",
      "[bgm0][key]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=350[bgm]"]
for i, (f, t, v) in enumerate(cues, 2):
    trim = "atrim=0:2.6,afade=t=out:st=2.0:d=0.6," if f == "beep.mp3" else ""
    d = int(t * 1000); fl.append(f"[{i}:a]{trim}volume={v},aresample=48000,adelay={d}|{d}[s{i}]")
fl.append("[vo][bgm]" + "".join(f"[s{i}]" for i in range(2, len(cues) + 2)) +
          f"amix=inputs={len(cues) + 2}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=0:{DUR},volume=2dB,alimiter=limit=0.5:level=0[o]")
args += ["-filter_complex", ";".join(fl), "-map", "[o]", "-ac", "2", "-t", str(DUR), str(here / "assets" / f"promo16x9_audio_{lang}.wav")]
subprocess.run(args, check=True)
print(lang, len(cues), "sfx cues + bgm -> assets/promo16x9_audio_%s.wav" % lang)
