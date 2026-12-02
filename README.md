# Rehami: a focus timer that tells you to drink water

**Rehat sekejap, nanti sambung balik.** Take a short break, then get back to it.

My first fun project. Rehami is a small focus timer for Windows and Mac for people who sit at a computer all day and forget everything else. Pick a session and start working. Rehami reminds you to drink water, stand up and stretch, rest your eyes and go eat lunch, in English or Bahasa Melayu, and it calls you by the name you choose.

**[Download Rehami for Windows and Mac](https://github.com/yuix-ai/rehami-focus-timer/releases/latest)**

## See it in action

<table>
<tr>
<td width="34%" valign="top">
<a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/v2.0.0/Rehami-Promo-9x16-BM.mp4"><img src="media/rehami-vertical-preview.gif" alt="Rehami vertical promo preview" width="100%"></a>
<p align="center"><b>Vertical 9:16</b> (Bahasa Melayu)<br><a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/v2.0.0/Rehami-Promo-9x16-BM.mp4">Watch the full video</a></p>
</td>
<td width="66%" valign="top">
<a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Landscape-16x9-English.mp4"><img src="media/rehami-landscape-preview.gif" alt="Rehami landscape promo preview" width="100%"></a>
<p align="center"><b>Landscape 16:9</b> (English)<br><a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Landscape-16x9-English.mp4">Watch the full video</a> · <a href="https://github.com/yuix-ai/rehami-focus-timer/releases/download/videos/Rehami-Landscape-16x9-Malay.mp4">Bahasa Melayu version</a></p>
</td>
</tr>
</table>

## Download

Go to **[Releases](https://github.com/yuix-ai/rehami-focus-timer/releases/latest)** and download the file for your computer.

| Computer | File | What to do |
| --- | --- | --- |
| Windows 10 / 11 | `Rehami.exe` | Double-click it. Keep the file anywhere you like: Desktop, Downloads or a USB stick. |
| Mac | `Rehami-mac.zip` | Unzip it and move `Rehami.app` to Applications or your Desktop. |

No setup wizard and no admin password. The app is about 4 MB.

**The first time you open it:**
- **Windows** may show "Windows protected your PC" because the app is not signed yet. Click **More info**, then **Run anyway**. Rehami needs Microsoft Edge WebView2, which already comes with Windows 11 and updated Windows 10.
- **Mac** may say the app can't be checked. Right-click `Rehami.app`, choose **Open**, then **Open** again. After that a normal double-click works. If macOS still blocks it, run `xattr -cr /path/to/Rehami.app` in Terminal.

## What it does

- **Pick how you want to focus.** Light work (30 min with water reminders), Deep work (60 min with water and stretch reminders) or Selami (15 min with water). You can also set your own length and switch each reminder on or off. Switch them all off and you get a plain timer.
- **One calm clock.** A round timer with Pause and Reset, and a little 8-bit cat that runs and jumps over cactuses while you work.
- **Reminders that sound like a friend.** "Sayang. Minumlah air sikit." Small cards slide in at the bottom right of your screen and fade away by themselves. Nothing gets stuck in your notification centre.
- **Lunch alarm.** On weekdays at 12:30 Rehami pauses your session and tells you to go eat. You can change the days and the time.
- **Dark or light.** Tap the sun or moon button next to Settings to switch.
- **Call me.** Choose what Rehami calls you: Sayang, Cinta, Abangku, Broski, Walid, or your own name. It is used in every message and pop-up.
- **Your name, your photo, your colour.** Pick an accent colour and the language you like.
- **Stays out of the way.** Closing the window keeps Rehami running in the tray, and minimizing turns it into a small card in the corner. It opens by itself after you log in, so the first focus of the day is one click away.

## Where your information is saved

Only on your own computer, inside your own user folder. Nothing is sent anywhere.

| | Folder |
| --- | --- |
| Windows | `%APPDATA%\Rehami` (settings, plus `webview` with your name, photo and tasks) |
| Mac | `~/Library/Application Support/Rehami` and the app's WebKit storage in `~/Library/WebKit` |

Delete that folder to start fresh. Moving or renaming the app keeps your data.

## Starting with your computer

The first time it runs, Rehami turns on "open at login" for **your user only**, with no admin rights:
- Windows: a `Rehami` entry in `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`.
- Mac: a LaunchAgent in `~/Library/LaunchAgents`.

It updates its own location each time it opens, so it keeps working if you move the file. Turn it off from the tray icon (Launch with Windows / Launch at login).

## Build it yourself

Rehami is built with [Tauri](https://tauri.app). The app lives in `src` (HTML, CSS and JavaScript) and `src-tauri` (Rust).

```
npm install
npm run icons        # regenerate icons from src-tauri/icons/source.png
npm run build:win    # -> src-tauri/target/release/rehami.exe
```

Releases are built by GitHub Actions (`.github/workflows/build.yml`). Push a version tag and the workflow builds Windows and Mac, then attaches `Rehami.exe` and `Rehami-mac.zip` to a new release:

```
git tag v2.1.0
git push origin v2.1.0
```

You can also run the workflow by hand from the Actions tab (Build Rehami Lite > Run workflow). That only makes downloadable build artifacts, not a release.

Test switches (environment variables): `FOCUS_FAST=1` turns minutes into seconds, `FOCUS_NOW=2026-10-13T12:29:50` fakes the clock, `FOCUS_USER_DATA=<folder>` uses a separate data folder. Start-up mode: `Rehami.exe --boot`.

## The launch videos

The [`promo`](promo) folder holds every Rehami promo video and the files that made them.

| Folder | What is inside |
| --- | --- |
| [`promo/videos/vertical-9x16`](promo/videos/vertical-9x16) | Vertical videos for Shorts, Reels and TikTok, Bahasa Melayu. `Rehami_promo-9x16-bm-ui-v5_final.mp4` is the latest. |
| [`promo/videos/landscape-16x9`](promo/videos/landscape-16x9) | Landscape videos for YouTube, in English and Bahasa Melayu. |
| [`promo/videos/original-oct-2026`](promo/videos/original-oct-2026) | The first Rehami promo (October 2026). |
| [`promo/source`](promo/source) | The video sources: HTML canvas scenes, the Electron frame renderer and the audio mix script. |
| [`promo/previews`](promo/previews) | Contact sheets from earlier drafts. |
| [`media`](media) | Preview GIFs and stills used on this page. |

Each video is one HTML file with a `<canvas>` and a `render(t)` function that draws any moment of the video from its time alone, so every render comes out the same. The app screens are real screenshots of Rehami. `promo/source/render.js` saves every frame at 30 fps through Electron, `promo/source/mix_vo.py` mixes the voiceover, music and app sounds (speech at -17 LUFS, music ducked under the voice), and ffmpeg joins them into H.264 with AAC audio. The production assets (voiceover, music, fonts, logo and screenshots) are private and not part of this repository, so the video sources are here for reference.

## Credits

Made by **Yui Senpai. Dev** ([yuix-ai](https://github.com/yuix-ai)). Copyright (c) 2026 Yui Senpai. Dev. All rights reserved.

- Music in the videos: "Epoxy" by Mo Stacks, from Epidemic Sound
- Voiceover: ElevenLabs (Aisyah for Bahasa Melayu, Laura for English)
