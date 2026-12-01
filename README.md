# Rehami: a focus timer that tells you to drink water

**Rehat sekejap, nanti sambung balik.** Take a short break, then get back to it.

Rehami is a small desktop focus timer for people who sit at a computer all day and forget everything else. Pick a session, start working, and Rehami reminds you to drink water, stretch, rest your eyes and go eat lunch. It even calls you by the name you choose.

**[Download Rehami for Windows and Mac](https://github.com/yuix-ai/rehami-lite/releases/latest)**

## See it in action

<table>
<tr>
<td width="34%" valign="top">
<a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Vertical-9x16-Malay.mp4"><img src="media/rehami-vertical-preview.gif" alt="Rehami vertical promo preview" width="100%"></a>
<p align="center"><b>Vertical 9:16</b> (Bahasa Melayu)<br><a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Vertical-9x16-Malay.mp4">Watch the full video</a></p>
</td>
<td width="66%" valign="top">
<a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Landscape-16x9-English.mp4"><img src="media/rehami-landscape-preview.gif" alt="Rehami landscape promo preview" width="100%"></a>
<p align="center"><b>Landscape 16:9</b> (English)<br><a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Landscape-16x9-English.mp4">Watch the full video</a> · <a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Landscape-16x9-Malay.mp4">Bahasa Melayu version</a></p>
</td>
</tr>
</table>

All videos are on the [Videos release](https://github.com/yuix-ai/rehami-focus-timer/releases/tag/videos), and every version is in the [`videos`](videos) folder.

## What Rehami does

- **Quick start.** Light work, Deep work or Selami: one tap and the timer runs.
- **Gentle reminders.** Water, stretch, eye and meal reminders show up as small cards and fade away by themselves.
- **Lunch alarm.** On weekdays at 12:30 Rehami tells you to stop and eat.
- **Day and night.** One button next to Settings switches the theme.
- **Call me.** Sayang, Cinta, Abangku, Broski, Walid or your own name. Every reminder uses it.
- **Two languages.** English and Bahasa Melayu.

## Get it

| Computer | File |
| --- | --- |
| Windows 10 / 11 | `Rehami.exe`. Double-click to run, no setup needed. |
| Mac | `Rehami-mac.zip`. Unzip, then right-click `Rehami.app` and choose Open the first time. |

Download both from the [Rehami app release](https://github.com/yuix-ai/rehami-lite/releases/latest). The app is not signed yet, so Windows may show "Windows protected your PC": click **More info**, then **Run anyway**.

## Inside this repository

This repository holds the launch videos for Rehami and everything used to make them.

| Folder | What is inside |
| --- | --- |
| [`videos/vertical-9x16`](videos/vertical-9x16) | Vertical videos for Shorts, Reels and TikTok, Bahasa Melayu. `Rehami_promo-9x16-bm-ui-v5_final.mp4` is the latest. |
| [`videos/landscape-16x9`](videos/landscape-16x9) | Landscape videos for YouTube, in English and Bahasa Melayu. |
| [`videos/original-oct-2026`](videos/original-oct-2026) | The first Rehami promo (October 2026). |
| [`source`](source) | The video sources: HTML canvas scenes, the Electron frame renderer and the audio mix script. |
| [`media`](media) | Preview GIFs and stills used on this page. |
| [`previews`](previews) | Contact sheets from earlier drafts. |

### How the videos are made

Each video is one HTML file with a `<canvas>` and a `render(t)` function that draws any moment of the video from its time alone, so every render comes out the same. The app screens are real screenshots of Rehami, taken through the Chrome DevTools Protocol. The production assets (voiceover, music, fonts, logo and screenshots) are private and not part of this repository, so the sources here are for reference.

1. `source/render.js` opens the HTML in Electron and saves every frame at 30 fps. Run it from a folder that has `electron` in `node_modules`:
   `electron render.js ms v5` renders the latest vertical video. Add seconds, for example `electron render.js ms v5 1.5 10 30`, to save only those stills.
2. `source/mix_vo.py` mixes the voiceover, music and app sound effects. Speech is set to -17 LUFS with peaks around -6 dB, and the music ducks under the voice.
3. ffmpeg joins frames and audio into H.264 (bt709) with AAC audio.

## Credits

- App, design and videos: **Yui Senpai** ([yuix-ai](https://github.com/yuix-ai))
- Music: "Epoxy" by Mo Stacks, from Epidemic Sound
- Voiceover: ElevenLabs (Aisyah for Bahasa Melayu, Laura for English)
