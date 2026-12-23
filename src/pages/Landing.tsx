import { DemoReel } from '../components/DemoReel.tsx';
import { CONFIG } from '../config.ts';

const STEPS: [string, string][] = [
  ['Write', 'A few lines, one idea each. Say Reels tells you when the hook runs long or the reel goes past a minute.'],
  ['Read', 'Record with the built-in teleprompter, or drop in a voice you already have, from ElevenLabs or a voice memo.'],
  ['Pick', 'A picture or clip for each line, or one gameplay clip under the whole thing. Colours if you have nothing.'],
  ['Export', 'Captions timed to every word, a hook card on the first frame, an MP4 ready for Reels, TikTok and Shorts.'],
];

const COMPARE: [string, string, string][] = [
  ['Price', 'Free, or one payment for Pro', '$15 to $30 a month'],
  ['Sign-up', 'None', 'Email, often a card'],
  ['Your files', 'Stay on your device', 'Uploaded to their servers'],
  ['Limits', 'Make as many as you like', 'Minutes or credits per month'],
  ['Voice', 'Yours, recorded or uploaded', 'Often an AI voice by default'],
];

export function Landing() {
  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker">For faceless creators</p>
          <h1>
            Say it.
            <br />
            Get a <span className="mark">reel</span>.
          </h1>
          <p className="lede">
            Write a few lines, read them out, and Say Reels turns your voice into a captioned vertical video. It runs in your browser,
            so your recordings stay on your computer and there is nothing to sign up for.
          </p>
          <div className="row">
            <a className="btn btn-primary btn-lg" href="#/studio">
              Make a reel
            </a>
            <a className="btn btn-quiet btn-lg" href="#how">
              How it works
            </a>
          </div>
          <ul className="hero-facts mono">
            <li>1080 x 1920 MP4</li>
            <li>Word-timed captions</li>
            <li>Works offline after the first visit</li>
          </ul>
        </div>
        <DemoReel />
      </section>

      <section className="band" id="how">
        <header className="band-head">
          <span className="band-num mono">01</span>
          <h2>Four steps, about ten minutes</h2>
        </header>
        <ol className="how">
          {STEPS.map(([name, text], i) => (
            <li key={name}>
              <span className="mono how-num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{name}</h3>
              <p className="muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="band band-split">
        <header className="band-head">
          <span className="band-num mono">02</span>
          <h2>Viewers stay for a real voice</h2>
        </header>
        <div className="split">
          <p className="lede">
            The teleprompter shows your script line by line with cues like <code>[whisper]</code> or{' '}
            <code>[excited]</code>, so you remember how to say it. Tap Space as you move to the next line and every picture lands on its
            sentence.
          </p>
          <div className="prompter-sample" aria-hidden="true">
            <p className="ps-past">Octopuses have three hearts.</p>
            <p className="ps-cue mono">serious</p>
            <p className="ps-now">
              The third one <span>stops</span> when they swim.
            </p>
            <p className="ps-next">That is why they would rather crawl.</p>
          </div>
        </div>
      </section>

      <section className="band">
        <header className="band-head">
          <span className="band-num mono">03</span>
          <h2>What you do not have to put up with</h2>
        </header>
        <div className="compare" role="table" aria-label="Say Reels compared with typical caption apps">
          <div className="compare-row compare-head" role="row">
            <span role="columnheader" />
            <span role="columnheader">Say Reels</span>
            <span role="columnheader">Typical caption app</span>
          </div>
          {COMPARE.map(([what, us, them]) => (
            <div className="compare-row" role="row" key={what}>
              <span role="rowheader">{what}</span>
              <span role="cell">{us}</span>
              <span role="cell" className="muted">
                {them}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="closing">
        <h2>
          Your next reel is
          <br />
          one read-through away.
        </h2>
        <a className="btn btn-primary btn-lg" href="#/studio">
          Make a reel
        </a>
      </section>

      <footer className="footer">
        <span>Say Reels, made by Mohammad Aliyan</span>
        <a href="#/pricing">Pricing</a>
        <a href={CONFIG.repoUrl} target="_blank" rel="noreferrer">
          Source on GitHub
        </a>
        <span>Your files never leave your device.</span>
      </footer>
    </div>
  );
}
