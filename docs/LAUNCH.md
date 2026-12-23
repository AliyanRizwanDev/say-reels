# Launch and money plan

Notes for the owner, written 23 Dec 2026. Prices and competitor numbers come from public pages and review sites in December 2026; check them again before quoting them anywhere.

## Position

Caption and faceless-video tools (Submagic, Captions, Opus Clip, CapCut Pro, SendShort, HeyGen) sell monthly plans, roughly $15 to $30 a month, with credits or minute limits. Most of them upload your files and push AI voices.

Say Reels costs nothing to run per video, because the user's own browser does the rendering. That lets the free version have no limit. It also defaults to the creator's own voice, read from a teleprompter, and it never uploads their files or asks for an account.

The one-line pitch: *"Make captioned reels from your own voice, in your browser, for free."*

## Money

### Now: one-time Pro (€24)

The free version has everything needed to make and post a reel. It adds a small "Made with Say Reels" label and offers three of the five caption looks. Pro is paid once and removes the label, unlocks all the caption looks and includes new ones as they ship.

Pro is sold through Lemon Squeezy as merchant of record, about 5% plus 50 cents a sale. They handle EU VAT and invoices, so no company is needed to start. Registering as a sole trader (Gewerbe) is still worth doing once sales are regular; ask a tax adviser.

A single payment stands out against competitors that bill monthly. It is also the kind of price buyers of small independent tools are used to. The label on free exports does some of the marketing: every free reel that gets posted shows people where it was made.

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

1. Make the next iTalkAnime short with Say Reels and post it. Using it for real will show the rough edges before anyone else sees them.
2. Post on LinkedIn (draft below) with a 20-second screen recording that goes from the script to the finished reel.
3. Post in r/NewTubers, r/SideProject and r/InstagramMarketing. Open with the fact that it is free and runs in the browser, and answer every comment.
4. Launch on Product Hunt on a Tuesday or Wednesday, after a few people outside your circle have made reels with it.
5. Keep posting reels made with it. Free exports carry the small label, so each one points back to the tool.

## LinkedIn post (draft)

Rewrite this in your own words before posting. A post that sounds like you will do better than one that sounds polished.

> I made a tool for my own YouTube shorts and turned it into something anyone can use. It's called Say Reels.
>
> You write a few lines, read them into your mic, and it gives you a vertical video with captions that follow your voice word by word. It runs in the browser. Nothing gets uploaded, which is also why I can keep it free: there's no server bill for each video.
>
> The part that took longest was the timing. The speech model (Whisper, running on your laptop) tells you when words were said, but it mishears some of them. So the app lines up what it heard against what you wrote and fills in the gaps. The captions always show your script.
>
> One bug I'm glad I caught: the smaller, compressed version of the model looked fine in the docs and then repeated "the three options" thirty times on a real recording. Switching one part back to full precision fixed it, at the cost of a bigger download.
>
> If you make short videos, I'd like to hear what's missing: [link]

Put the link in the first comment if LinkedIn is still holding back posts with links.

## What to measure

- Reels exported per week, and how many come from Pro users (count in Lemon Squeezy, nothing tracked in the app).
- Free-to-Pro conversion. One to three percent is a reasonable target for a tool like this.
- Which caption looks get exported most. Make more like those.
