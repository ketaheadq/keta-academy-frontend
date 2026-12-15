# Veliler için 15 sn reklam (Aralık 2026)

15 seconds, 30 fps, silent audio track. For parents ("siz"), never aimed at students (see
`docs/pazarlama/marketing-brief.md`).

| Cut | Use | Output |
| --- | --- | --- |
| 1080×1920 | Reels, Stories, Shorts | `renders/veli-15sn-1080x1920.mp4` |
| 1080×1080 | Feed | `renders/veli-15sn-1080x1080.mp4` |

The first frame is nearly empty: pick a later frame as the cover when uploading.

## Edit

`ad.html` is the whole ad. Open it in a browser to watch it loop; add `?format=square` for the
1:1 cut and `?t=8.5` to hold one moment. Every frame is a pure function of time, so what you see
is what renders. Fonts, logos and backgrounds come from `../../brand-kit/`.

## Render

Needs, outside the repo: a folder where `npm i puppeteer-core` was run, Chrome or Edge, and
ffmpeg.

```powershell
$env:PUPPETEER_DIR = "C:\path\to\folder-with-puppeteer-core"
$env:FFMPEG = "C:\path\to\ffmpeg.exe"
node render.mjs
node render.mjs --square
```

`renders/` is git-ignored: share the MP4s through Drive or Canva, and render again when needed.
