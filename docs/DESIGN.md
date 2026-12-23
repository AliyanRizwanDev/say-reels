# Say Reels design

## What it is

A small studio for people who make short vertical videos without showing their face. They write a few lines, read them into the mic (or drop in a voice file), add pictures or clips, pick a look and export. One reel takes ten to twenty minutes, often on a laptop in the evening, often by someone who has never edited video.

The tool should feel like a well-made zine crossed with a mixing desk: printed, warm, a little loud where it counts, and exact where numbers matter.

## Principles

1. **The reel is the hero.** The 9:16 preview is the biggest thing on every editing screen. Chrome stays out of its way.
2. **One loud thing per screen.** Flare marks the next action. Everything else is ink on paper.
3. **Say what is happening.** "Listening to your voice, 40%" instead of a spinner. Errors say what to do next.
4. **Free means free.** No sign-up wall, no countdowns, no fake scarcity. Pro is offered once, plainly, where it helps.
5. **Your files stay yours.** Nothing is uploaded. The interface says so where it matters (recording, transcribing, export).

## Colours

| Name | Value | Job |
|---|---|---|
| Paper | `#F4EFE6` | Page background. Warm, like uncoated stock. |
| Card | `#FBF8F2` | Raised surfaces: panels, inputs. |
| Ink | `#141210` | Text, rules, the reel frame. |
| Graphite | `#5C5650` | Secondary text, hints. 6.6:1 on Paper. |
| Flare | `#FF5A1F` | The one accent: primary action, current step, recording. |
| Highlight | `#FFD23F` | Only for the spoken word in captions and the marker under one word in a headline. |
| Fault | `#C2321B` | Errors. 5.4:1 on Paper. |

Rules are Ink at 14%. No gradients, no glass, no glows.

## Type

- **Bricolage Grotesque** (variable) for display: headlines, step titles, the wordmark. Set tight (-0.03em) and heavy (750 to 800). It has a hand-cut quality that keeps big type from looking like a template.
- **Instrument Sans** for interface and body text, 15 px base.
- **JetBrains Mono** for anything counted: timecodes, durations, word counts, file sizes.

All three are bundled (no font CDN), so the app works offline after the first visit.

## Shape and depth

- Radius 6 px on controls, 14 px on panels, 22 px on the reel frame (a phone, not a card).
- Depth is a hard offset shadow, `3px 3px 0 Ink`, on primary buttons and the reel only. Pressing a button moves it into its shadow. No blurred shadows.
- Borders 1.5 px Ink on interactive things, 1 px rule elsewhere.

## Motion

Short and physical: presses, snaps, a caption word popping in. 120 to 200 ms, ease-out. Nothing loops on its own except the live recording dot. Everything respects `prefers-reduced-motion`.

## Layout

- Landing: asymmetric. Headline left, a real reel playing on the right. Sections are separated by rules and numbered, not boxed into identical cards.
- Editor: steps across the top as a numbered strip (Script, Voice, Timing, Visuals, Style, Export). Left: the step's controls. Right: the reel, sticky.
- Works from 360 px wide. On a phone the reel sits on top and the controls scroll under it.

## Words

Plain, second person, short. No emoji, no exclamation marks in the interface, no em dashes. Avoid the filler words checked by `npm run copycheck` (scripts/copycheck.mjs).

## What we avoid

Checked against the common tells of generated interfaces: purple or blue gradients, gradient text, glass panels, glowing borders, three identical icon cards, a centred hero with two pill buttons, stock 3D blobs, testimonials from people who do not exist, and copy that could describe any product.
