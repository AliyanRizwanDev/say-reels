# Say Reels

**Say it. Get a reel.** Write a few lines, read them out, and Say Reels turns your voice into a captioned 1080x1920 video for Instagram Reels, TikTok and YouTube Shorts.

Everything runs in the browser: recording, speech recognition, rendering and MP4 encoding. There is no server, no sign-up, and no file ever leaves the device.

![Landing page](docs/images/landing.png)

## What it does

1. **Script.** One line per shot. `[excited]` cues tell you how to read a line; `*asterisks*` make a word pop in the captions. It warns when the hook runs past 12 words, opens on a greeting, or the reel goes past 60 seconds.
2. **Voice.** Record with a teleprompter that scrolls with you (Space marks each new line), or upload a voice file, such as an MP3 from ElevenLabs. No API keys.
3. **Timing.** Whisper runs on the device in a web worker and finds when each word was said. The transcript is aligned to the script, so captions always show what you wrote.
4. **Visuals.** A picture, clip or paint per line, or one background clip under the whole reel.
5. **Style.** Five caption looks, word colour, caption height, a hook card and a slow zoom.
6. **Export.** H.264 1080x1920 at 30 fps with AAC sound, encoded with WebCodecs. A 15-second reel takes about 5 seconds on an M-series Mac. Also exports an SRT file.

| Script | Visuals | Export |
|---|---|---|
| ![Script step](docs/images/script.png) | ![Visuals step](docs/images/visuals.png) | ![Frames from an exported reel](docs/images/frames.png) |

## How it works

```
script ──parseScript──▶ beats + words
voice ──decode, 16 kHz mono──▶ Whisper (worker) ──▶ heard words + times
                                     │
                     alignTranscript (global alignment, fills misheard words)
                                     ▼
                     word times ──▶ groupWords ──▶ caption groups
                                     ▼
          drawFrame(scene, t)  ◀── one renderer, used by the preview and the export
                                     ▼
              CanvasSource (H.264) + AudioBufferSource (AAC) ──▶ MP4
```

- **One renderer.** [src/render/scene.ts](src/render/scene.ts) draws a frame at any time `t`. The live preview calls it on every animation frame against the playing voice. The exporter calls it for each of the 30 frames per second, so the preview matches the file.
- **Alignment, not transcription.** [src/lib/align.ts](src/lib/align.ts) aligns the words Whisper heard to the script with a Needleman-Wunsch style pass. Close matches count ("3" for "three"), and misheard words get times from their neighbours. In tests, 98% of script words matched on a synthetic voice.
- **Frame-exact clips.** The exporter works out every timestamp each clip will be asked for, then decodes them in order with Mediabunny's `CanvasSink`. The export never drifts from the voice.
- **Local first.** Reels and media live in IndexedDB ([src/lib/store.ts](src/lib/store.ts)). The speech model (`whisper-tiny_timestamped`, fp32 encoder with an 8-bit decoder, about 65 MB) downloads once and is cached.
- **Paid tier without a backend.** Pro licence keys are checked against the Lemon Squeezy License API straight from the browser ([src/lib/licence.ts](src/lib/licence.ts)). Activations are limited per device, rechecked weekly, and keys from other stores are refused.

## Stack

React 19, TypeScript, Vite. [Mediabunny](https://mediabunny.dev) for MP4 muxing and decoding, [Transformers.js](https://huggingface.co/docs/transformers.js) with ONNX Runtime Web for Whisper, Vitest and Playwright for tests. Plain CSS with a small design system ([docs/DESIGN.md](docs/DESIGN.md)).

## Run it

```
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests: script parser, alignment, captions
npm run e2e          # the whole flow in Chrome, then ffprobe on the MP4 (macOS, needs ffmpeg)
npm run copycheck    # interface text: no filler words, emoji or em dashes
```

Export needs a browser with WebCodecs and an H.264 encoder: Chrome, Edge or Safari.

## Deploy

Tagging a version (`git tag v1.0.0 && git push --tags`) builds and publishes the site to GitHub Pages ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)). To sell Pro, set these repository variables under Settings, Secrets and variables, Actions: `CHECKOUT_URL`, `LS_STORE_ID`, `LS_PRODUCT_ID`, and optionally `PRO_PRICE`. See [.env.example](.env.example).

## History

Each version is one tagged commit; [CHANGELOG.md](CHANGELOG.md) says what changed in each. Say Reels grew out of iTalkStudio, a private tool I built to produce videos for my YouTube channel. Say Reels is a separate, public product with its own code.

Made by Mohammad Aliyan.
