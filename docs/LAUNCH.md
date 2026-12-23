# Launch and money plan

Notes for the owner, written 23 Dec 2026. Prices and competitor numbers come from public pages and review sites in December 2026; check them again before quoting them anywhere.

## Position

Caption and faceless-video tools (Submagic, Captions, Opus Clip, CapCut Pro, SendShort, HeyGen) sell monthly plans, roughly $15 to $30 a month, with credits or minute limits. Most of them upload your files and push AI voices.

Say Reels is different in three ways a creator notices on day one:

1. **Free with no limit**, because the user's device does the work. There is no per-video server cost to recover.
2. **Your own voice** is the default, with a teleprompter built for reading to camera-less video.
3. **Private**: nothing is uploaded, and no account is needed.

The one-line pitch: *"Captioned reels from your own voice. Free, in your browser, nothing uploaded."*

## Money

### Now: one-time Pro (€24)

- Free: everything needed to make and post a reel, with a small "Made with Say Reels" label and three caption looks.
- Pro, paid once: no label, all caption looks, and new ones as they ship.
- Sold through Lemon Squeezy as merchant of record, about 5% plus 50 cents a sale. They handle EU VAT and invoices, so no company is needed to start. Registering as a sole trader (Gewerbe) is still worth doing once sales are regular; ask a tax adviser.
- Why one-time: it is the clearest contrast with monthly competitors, and buyers of indie tools convert better on it. The free label is also marketing: every free reel posted is an ad.

### Later, once people use it

| Idea | Why it might work | Cost to you |
|---|---|---|
| Template packs (€5 to €9) | Creators pay for looks that stand out. Each pack is a few new caption styles. | Design time only |
| Pro+ with cloud voice (monthly) | Some users want an AI voice. Proxy ElevenLabs through a small server and charge above cost. | Server and API cost per use; only worth it with demand |
| Brand kit | Saved colours, logo and handle on every reel, for small businesses. | Low |
| Affiliate links | Recommend a mic, ElevenLabs and stock sites. | None |

Do not add a subscription until people ask for something that costs money every month to run.

## Setting up the shop (about an hour)

1. Create a Lemon Squeezy store, then a product "Say Reels Pro" at €24 with **license keys enabled**, an activation limit of 3, and no expiry.
2. Copy the checkout link, the store ID and the product ID.
3. In the GitHub repository, under Settings, Secrets and variables, Actions, Variables, add `CHECKOUT_URL`, `LS_STORE_ID` and `LS_PRODUCT_ID`.
4. Push a new tag. The Pricing page now shows Get Pro.
5. Buy it yourself once in test mode and activate the key on the Pricing page.

## Launch order

1. **Your own channel first.** Make the next iTalkAnime short with Say Reels and post it. Real use finds the rough edges.
2. **LinkedIn** (draft below), with a 20-second screen recording: script, record, export, the finished reel.
3. **Reddit**: r/NewTubers, r/SideProject, r/InstagramMarketing. Lead with "free and nothing is uploaded", answer every comment.
4. **Product Hunt** on a Tuesday or Wednesday, once a few real users have made reels.
5. **Short videos about making short videos.** Each Say Reels reel you post shows the label; that is the loop.

## LinkedIn post (draft)

> I built Say Reels: you write a few lines, read them out, and it turns your voice into a captioned vertical video for Reels, TikTok and Shorts.
>
> Everything runs in the browser. Speech recognition (Whisper) runs on your device, the video is encoded with WebCodecs, and your files are never uploaded. That is why it can be free with no limit: there is no server bill per video.
>
> A few things I learned building it:
> - Transcribing is not the hard part. Aligning what the model heard to what you wrote is. Captions always show your script, even when the model mishears a word.
> - An 8-bit speech model looked fine on paper and looped on a single phrase in practice. Testing with a real voice caught it.
> - One renderer for both the preview and the export means what you see is what you get.
>
> It started as the tool I use for my own YouTube channel. Try it, break it, and tell me what is missing: [link]
>
> #buildinpublic #webdev #react #typescript

Post the link in the first comment if LinkedIn's reach on link posts is still low.

## What to measure

- Reels exported per week, and how many come from Pro users (count in Lemon Squeezy, nothing tracked in the app).
- Free-to-Pro conversion. One to three percent is a reasonable target for a tool like this.
- Which caption looks get exported most. Make more like those.
