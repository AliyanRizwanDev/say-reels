# Changelog

Each version is one tagged commit. Newest first.

## 1.4.0

- The landing page demo now plays three sample reels from real faceless niches (animal facts, space, history) over real photos, each in a different caption look. Buttons under the phone switch between them, and each one moves on to the next when it ends.
- Around the canvas sits a feed-style overlay drawn in HTML: account name, post caption, like, comment and share counts, and a progress bar. It is never part of an export.
- The 15 photos are CC0 or public domain, most of them NASA's, cropped to 720x1280 at about 60 KB each. Only the playing reel's photos load, plus the next one's while it plays. Sources are in public/demo/CREDITS.md.
- The demo canvas draws at the screen's pixel density, so it is sharp on Retina displays.
- Story captions get a soft dark band behind them. Thin serif type was hard to read over bright pictures such as the Moon's surface. This applies to exports too.

## 1.3.0

- Visuals step: Auto-pick finds a picture or clip for every line. It searches Openverse and Wikimedia Commons (no key needed), about 30 results per line, scores them on search rank, how close they are to 9:16 and how sharp they are, and picks one of the top three. Pictures you uploaded yourself are kept.
- Choose on a line opens everything that line found, with Tall and Video badges, and a click swaps it in. Each line has its own search words, filled in from its strongest words and the reel's subject.
- Credits that a licence asks for are saved with the picture and shown under the line.
- The script prompt can return search words for each line (@@VISUALS), which auto-pick uses first.
- Openverse gives a visitor about ten searches a day, so results are kept for the visit, Commons gets two more tries when it is busy, and a line that finds nothing falls back to the subject alone.
- Pexels is ready behind `VITE_MEDIA_PROXY` for when a proxy with a key is set up.
- An Admin and Viewer switch in the top bar, shown only when the app runs on your own computer. Admin has everything Pro has, for testing exports; the public site never shows it.

## 1.2.0

- The script prompt now asks for a title, a post caption and 3 to 5 hashtags. They come back inside the same code block as the script, each under its own @@ marker, the way iTalkStudio reads its answers.
- Pasting the answer fills the script and the reel title, and saves the caption and hashtags with the reel.
- Export step ends with "Post it": the title (with a 60 character count), the caption and the hashtags, each editable with its own copy button, plus Copy all. Without a chatbot answer you can type them there.
- An answer without markers still works: all of it is read as the script.

## 1.1.0

- Script step: "Need an idea?" copies a prompt that asks any chatbot (ChatGPT, Claude, Gemini, Perplexity) to look up what is being talked about in your niche in the last 30 days and suggest ten reels, each with a hook, a reason to post it now and a source link. No API key; the same copy and paste flow as iTalkStudio.
- "Write it with a chatbot" copies a script prompt with your idea, length (15 to 60 seconds, turned into a word range), tone and platform. Paste the whole answer back and the script is taken from its last code block; line numbers and bullets are removed. A new reel takes its title from the hook.
- Script rules under the script box: seven rules, the same list the script prompt sends, so you and the chatbot write to one standard.
- Tests for the prompts and for pulling a script out of a pasted answer.

## 1.0.1

- Copy rewritten against Wikipedia's "Signs of AI writing": no bold-label lists in the docs, no "X, not Y" contrasts, and no repeated three-part slogans. The README now explains each part in plain paragraphs.
- `npm run copycheck` checks those patterns: the page's vocabulary list, contrast patterns, "no X, no Y" slogans, bold-label list items, Title Case headings, curly quotes and em dashes. It now also covers index.html and the changelog.
- LinkedIn draft in docs/LAUNCH.md rewritten to sound like one person talking.

## 1.0.0

- GitHub Actions: CI on every push (typecheck, unit tests, copy check, build) and a GitHub Pages deploy on every version tag. Pro settings come from repository variables.
- `npm run e2e`: the whole flow in Chrome, from the sample script to an MP4 checked with ffprobe. Last run: 98% of words matched, H.264 1080x1920 with AAC.
- The editor loads on demand and the encoder only on the Export step: the landing page went from 239 KB to 81 KB gzipped.
- README with how it works, docs/LAUNCH.md with pricing, the shop setup and a launch plan.

## 0.9.0

- Landing page: the hero plays a real reel drawn live by the renderer and changes caption look each loop. Numbered bands separated by rules: how it works, recording your own voice, and Say Reels against a typical caption app.
- Top bar fits phones: buttons do not wrap, Pricing moves to the footer under 520 px.

## 0.8.0

- Free and Pro. Free: unlimited reels, three caption looks, a small "Made with Say Reels" label. Pro, one payment: no label, all looks.
- Licence keys through the Lemon Squeezy License API, called straight from the browser (it allows CORS and needs no secret). Activate once per browser, recheck weekly, 30 days of offline grace, deactivate to move a key. Keys from another store or product are refused.
- Pricing page: one comparison table, licence form, questions and answers.
- Checkout link, store and product IDs and price come from VITE_ variables (.env.example).

## 0.7.0

- Step 6, Export: renders every frame with the same code as the preview and encodes H.264 1080x1920 at 30 fps with AAC sound through WebCodecs and Mediabunny. A 15 second reel takes about 5 seconds on an M-series Mac.
- Clips are decoded frame by frame at the exact times needed, so the export never drifts from the voice.
- Checks before export, progress with time left, cancel, a player for the result, MP4 download and an SRT captions file.
- Step 5, Style: caption template picker drawn by the real renderer, word colour presets and a custom colour, caption height, hook card and slow zoom toggles.

## 0.6.0

- One renderer draws every 1080x1920 frame, shared by the preview and the export.
- Five caption looks: Pop, Karaoke, Sticker, Story and Subtitle. Captions also break at pauses and punctuation, besides the word limit.
- Hook card: the first line as a tilted sticker, fully drawn on frame one so it works as the cover.
- Step 4, Visuals: a picture, clip or paint per line, bulk add in order, and a background that runs under the whole reel. Tall media fills the frame; wide media sits over a blurred copy. Slow push-in on each picture.
- Live preview in a phone frame, synced to the voice, with play, pause and scrub.
- Fix: the speech model used an 8-bit encoder that looped on one phrase (18% of words matched in a test). A full-size encoder with an 8-bit decoder matches 98%.

## 0.5.0

- Step 3, Timing: Whisper (tiny, multilingual, 8-bit) runs in a web worker and finds when each word is said. The model downloads once, about 65 MB, and is cached.
- The transcript is aligned to the script word by word, so captions always show what you wrote; misheard words get times between their neighbours.
- Without recognition: use the line taps from recording, or spread the words evenly.
- Play from any line or word; the spoken word is highlighted while the voice plays. A warning when less than 60% of the script is heard.

## 0.4.0

- Step 2, Voice: record in the browser with a countdown and the teleprompter. Space moves to the next line and saves where each line started.
- Or upload a voice file (MP3, WAV, M4A, OGG), such as one made in ElevenLabs. No API keys.
- Waveform with playhead and line marks; click to seek. Recordings stop at 90 seconds.

## 0.3.0

- Reels and their media are saved in the browser with IndexedDB and saved again half a second after each edit.
- Your reels: list, new reel, the octopus sample, delete with its files.
- Editor with numbered steps. Step 1, Script: live counts and checks, a cue bar that adds [cues] to the current line, and a teleprompter to rehearse.

## 0.2.0

- Script format: one line per beat, [cues] for how to read a line, *asterisks* for emphasised caption words.
- Checks while you write: hook over 12 words, a greeting as the opening, over 60 seconds, unclosed asterisks, lines too long for one picture.
- Unit tests with Vitest.

## 0.1.0

- Vite, React 19 and TypeScript project that builds to a static site.
- Design system in docs/DESIGN.md: Paper, Ink and one Flare accent; Bricolage Grotesque, Instrument Sans and JetBrains Mono, bundled.
- Hash routes, so the site runs on GitHub Pages with no server.
- `npm run copycheck` flags filler words, emoji and em dashes in interface text.
