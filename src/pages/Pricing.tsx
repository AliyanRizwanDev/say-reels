import { useState } from 'react';
import { CONFIG } from '../config.ts';
import { activate, deactivate, useLicence } from '../lib/licence.ts';

const ROWS: [string, string, string][] = [
  ['Reels', 'Unlimited', 'Unlimited'],
  ['Length', 'Up to 90 seconds', 'Up to 90 seconds'],
  ['Export', '1080 x 1920 MP4', '1080 x 1920 MP4'],
  ['Record or upload your voice', 'Yes', 'Yes'],
  ['Word timing on your device', 'Yes', 'Yes'],
  ['Caption looks', 'Pop, Karaoke, Subtitle', 'All five, and new ones as they ship'],
  ['"Made with Say Reels" label', 'Small, at the top', 'None'],
  ['Account needed', 'No', 'No, just the key'],
];

const FAQ: [string, string][] = [
  [
    'Why is the free version free?',
    'Your browser does the work: recording, word timing and the video export all run on your own device. Say Reels has no servers to pay for per video, so there is no reason to limit how many you make.',
  ],
  [
    'Is Pro a subscription?',
    'No. You pay once and keep it, with the updates that come later. Most caption tools charge $15 to $30 every month.',
  ],
  [
    'Where do my files go?',
    'Nowhere. Scripts, voices, pictures and finished videos stay in this browser. The only thing sent anywhere is your licence key, to check it, and the speech model is downloaded once.',
  ],
  [
    'Can I use the videos commercially?',
    'Yes, on both plans. The videos are yours. Pictures and clips you add have their own licences; check them.',
  ],
  ['How many devices?', 'A licence key works in up to three browsers. You can move it by deactivating it on an old one.'],
  ['Refunds?', 'If Pro is not for you, ask within 14 days for a full refund.'],
];

export function Pricing() {
  const { licence, pro } = useLicence();
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await activate(key);
      setKey('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page pricing">
      <div className="page-head">
        <div>
          <p className="kicker">Pricing</p>
          <h1>
            Free to make. <span className="mark">Pay once</span> if you want more.
          </h1>
          <p className="muted lede">The free version has no limit on reels. Pro is a single payment that removes the label and adds two caption looks.</p>
        </div>
      </div>

      <div className="plan-table" role="table" aria-label="Free and Pro compared">
        <div className="plan-row plan-head" role="row">
          <span role="columnheader" />
          <div role="columnheader">
            <h2>Free</h2>
            <p className="plan-price">
              <span>{'\u20ac'}0</span> forever
            </p>
            <a className="btn" href="#/studio">
              Start making
            </a>
          </div>
          <div role="columnheader" className="plan-pro">
            <h2>Pro</h2>
            <p className="plan-price">
              <span>{CONFIG.price}</span> once
            </p>
            {pro ? (
              <span className="tag">Active on this browser</span>
            ) : CONFIG.checkoutUrl ? (
              <a className="btn btn-primary" href={CONFIG.checkoutUrl} target="_blank" rel="noreferrer">
                Get Pro
              </a>
            ) : (
              <span className="muted">On sale soon</span>
            )}
          </div>
        </div>
        {ROWS.map(([what, free, p]) => (
          <div className="plan-row" role="row" key={what}>
            <span role="rowheader">{what}</span>
            <span role="cell">{free}</span>
            <span role="cell" className="plan-pro">
              {p}
            </span>
          </div>
        ))}
      </div>

      <section className="licence panel" aria-labelledby="licence-title">
        <h2 id="licence-title">Licence key</h2>
        {pro && licence ? (
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <p>
              Pro is on in this browser{licence.email ? ` for ${licence.email}` : ''}. Key ending <span className="mono">{licence.key.slice(-6)}</span>.
            </p>
            <button
              className="btn"
              onClick={() => {
                if (confirm('Turn Pro off in this browser? You can use the key in another one after that.')) void deactivate();
              }}
            >
              Deactivate here
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="licence-form">
            <label className="visually-hidden" htmlFor="key">
              Licence key
            </label>
            <input
              id="key"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste the key from your receipt email"
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
            <button className="btn btn-primary" disabled={busy || !key.trim()}>
              {busy ? 'Checking' : 'Activate'}
            </button>
          </form>
        )}
        {error && <p className="error">{error}</p>}
      </section>

      <section className="faq" aria-label="Questions">
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}
