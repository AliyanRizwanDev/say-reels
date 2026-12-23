# Changelog

Each version is one tagged commit. Newest first.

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
