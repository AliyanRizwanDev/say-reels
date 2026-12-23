# Say Reels

Say Reels turns a short script and your own voice into a captioned 1080x1920 video for Instagram Reels, TikTok and YouTube Shorts.

It runs entirely in the browser. Recording, speech recognition, rendering and MP4 encoding all happen on your machine, so there is no account to create and your files are never uploaded.

Live: https://aliyanrizwandev.github.io/say-reels/

![Landing page](docs/images/landing.png)

## What it does

A reel goes through six steps in the editor.

1. Write the script, one line per shot. A cue such as `[excited]` reminds you how to read a line, and a word in `*asterisks*` pops in the captions. The editor warns when the hook is longer than 12 words, opens with a greeting, or the reel runs past 60 seconds.
2. Record yourself with a teleprompter that scrolls as you read (press Space at each new line), or upload a voice file you already have, such as an MP3 from ElevenLabs. No API keys are needed.
3. Whisper runs in a web worker and finds when each word was said. The result is matched to your script, so the captions show what you wrote even when a word is misheard.
4. Give each line a picture, a clip or a plain colour, or put one background clip under the whole reel. Auto-pick searches openly licensed photos and clips for every line and picks the best fit; Choose shows the 30 or so it found for a line so you can swap.
5. Pick one of five caption looks, a word colour and the caption height. The hook card and the slow zoom can be turned off.
6. Export an H.264 MP4 at 30 fps with AAC sound. A 15-second reel takes about 5 seconds on an M-series Mac. An SRT captions file is available too.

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

There is one renderer. [src/render/scene.ts](src/render/scene.ts) draws the frame for any time `t`. The live preview calls it on every animation frame while the voice plays, and the exporter calls it 30 times per second of video, so the file looks like the preview.

The hard part of the timing step is matching, since Whisper's transcript is used only for its timestamps. [src/lib/align.ts](src/lib/align.ts) lines up the heard words with the script words using global sequence alignment (Needleman-Wunsch). Near matches count, such as "3" for "three", and a word that was misheard gets a time between its neighbours. On the test voice, 98% of the script's words were matched.

Clips in the export are decoded at exact frame times. The exporter first lists every timestamp a clip will be asked for, then reads them in order through Mediabunny's `CanvasSink`, so the picture stays in step with the voice.

Auto-pick ([src/media](src/media)) needs no key. It searches [Openverse](https://openverse.org) and [Wikimedia Commons](https://commons.wikimedia.org) straight from the browser, and Pexels too when a small proxy holding a Pexels key is set in `VITE_MEDIA_PROXY`. A line's search words are its emphasised and longest words plus the reel's subject, which is taken from the hook. A chatbot answer can also suggest them. Results are scored on how high the source ranked them, how close they are to a tall 9:16 frame and how sharp they are, and one of the top three is picked at random so two reels on one topic do not look the same. Credits that a licence asks for are kept with the picture. Openverse allows a visitor about ten searches a day, so results are kept for the visit and a line that finds nothing falls back to a search for the subject alone.

Reels and their media are kept in IndexedDB ([src/lib/store.ts](src/lib/store.ts)). The speech model is `whisper-tiny_timestamped` with a full-precision encoder and an 8-bit decoder. It is about 65 MB, downloaded once and then cached. An 8-bit encoder was tried first and repeated one phrase over and over; it matched 18% of the words.

Pro licence keys are checked against the Lemon Squeezy License API from the browser ([src/lib/licence.ts](src/lib/licence.ts)). That API accepts requests from any site and needs no secret key. A key can be active in three browsers, is checked again each week, and is refused if it was sold by another store.

## Stack

React 19, TypeScript and Vite. [Mediabunny](https://mediabunny.dev) writes and reads MP4 files, and [Transformers.js](https://huggingface.co/docs/transformers.js) runs Whisper on ONNX Runtime Web. Tests use Vitest and Playwright. The CSS is hand-written against the rules in [docs/DESIGN.md](docs/DESIGN.md).

## Run it

```
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests: script parser, alignment, captions
npm run e2e          # the whole flow in Chrome, then ffprobe on the MP4 (macOS, needs ffmpeg)
npm run copycheck    # interface text and docs against the writing rules
```

Exporting needs WebCodecs with an H.264 encoder, which Chrome, Edge and Safari have. Firefox does not.

## Deploy

Pushing a version tag (`git tag v1.1.0 && git push --tags`) builds the site and publishes it to GitHub Pages ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)). To sell Pro, add the repository variables `CHECKOUT_URL`, `LS_STORE_ID` and `LS_PRODUCT_ID` under Settings > Secrets and variables > Actions. `PRO_PRICE` is optional. See [.env.example](.env.example).

## History

Each version is one tagged commit, and [CHANGELOG.md](CHANGELOG.md) lists what changed in it. Say Reels grew out of iTalkStudio, the private tool I use to make videos for my YouTube channel. The code here was written for Say Reels.

Made by Mohammad Aliyan.
