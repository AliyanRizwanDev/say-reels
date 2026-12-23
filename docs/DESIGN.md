# Say Reels design

## What it is

A small studio for people who make short vertical videos without showing their face. They write a few lines, read them into the mic (or drop in a voice file), add pictures or clips, pick a look and export. One reel takes ten to twenty minutes, often on a laptop in the evening, often by someone who has never edited video.

It should look like something printed on warm paper, with one bright colour for the button you press next. Numbers are set in a monospaced face so they line up.

## Principles

The reel gets the most room. The 9:16 preview is the biggest thing on every editing screen, and the controls stay out of its way.

Each screen has one loud thing. Flare marks the next action, and everything else is ink on paper.

The interface says what it is doing: "Listening to your voice, 40%" in place of a spinner. An error says what to do next.

The free version never hides a feature behind a sign-up or a countdown. Pro is mentioned on the Style and Export steps, where its looks and the label come up, and on the Pricing page.

Nothing is uploaded, and the recording, timing and export screens say so.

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

Rules are Ink at 14%. Surfaces are flat colour; there are no gradients or glows.

## Type

| Face | Used for |
|---|---|
| Bricolage Grotesque (variable) | Headlines, step titles and the wordmark, set tight (-0.03em) and heavy (750 to 800). Its slightly irregular, hand-cut shapes keep big type from looking like a template. |
| Instrument Sans | Interface and body text, 15 px base. |
| JetBrains Mono | Anything counted: timecodes, durations, word counts, file sizes. |

All three are bundled (no font CDN), so the app works offline after the first visit.

## Shape and depth

- Radius 6 px on controls, 14 px on panels, 22 px on the reel frame, so it reads as a phone.
- Depth is a hard offset shadow, `3px 3px 0 Ink`, on primary buttons and the reel only. Pressing a button moves it into its shadow. No blurred shadows.
- Borders 1.5 px Ink on interactive things, 1 px rule elsewhere.

## Motion

Motion is short: a button press, a caption word popping in. Durations are 120 to 200 ms, ease-out. Nothing loops on its own except the live recording dot. Everything respects `prefers-reduced-motion`.

## Layout

- Landing: asymmetric. Headline left, a real reel playing on the right. Sections are numbered and separated by rules. There are no rows of matching cards.
- Editor: steps across the top as a numbered strip (Script, Voice, Timing, Visuals, Style, Export). Left: the step's controls. Right: the reel, sticky.
- Works from 360 px wide. On a phone the reel sits on top and the controls scroll under it.

## Words

Plain, second person, short. Say what a thing does and use the word for it: "Export MP4", "Find the word timings".

The copy avoids the patterns listed in Wikipedia's [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing). `npm run copycheck` (scripts/copycheck.mjs) checks most of them:

- the vocabulary that page lists, such as "additionally", "crucial", "delve", "enhance", "foster", "pivotal", "showcase", "testament" and "vibrant", and verbs like "serves as" or "boasts" used in place of "is" or "has";
- contrasts built as "not just X, but Y", "X, not Y" or "Y rather than X";
- a list of three short phrases used as a slogan, such as "free, no sign-up, nothing uploaded";
- list items that start with a bold label and a colon;
- emoji, exclamation marks in the interface, em dashes and curly quotes;
- wrap-ups such as "in summary" or "overall", and chatbot lines such as "I hope this helps".

Some of these need a reader. The checker cannot tell when three items are a real list and when they are filler, so read new copy aloud once before it ships.

## What we avoid

Checked against the common tells of generated interfaces: purple or blue gradients, gradient text, glass panels, glowing borders, three identical icon cards, a centred hero with two pill buttons, stock 3D blobs, testimonials from people who do not exist, and copy that could describe any product.
