import { useEffect, useState } from 'react';
import { go } from '../lib/route.ts';
import { newReel, type Reel } from '../lib/reel.ts';
import { SAMPLE_SCRIPT, parseScript } from '../lib/script.ts';
import { deleteReel, listReels, saveReel } from '../lib/store.ts';

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

function stage(r: Reel): string {
  if (!r.script.trim()) return 'No script yet';
  if (!r.voice) return 'Script written';
  if (!r.timing) return 'Voice added';
  return 'Ready to export';
}

export function Studio() {
  const [reels, setReels] = useState<Reel[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listReels().then(setReels, () => setError('This browser blocked local storage. Private windows in some browsers do that; try a normal window.'));
  }, []);

  const create = async (script = '') => {
    const r = newReel(script);
    if (script) r.title = parseScript(script).beats[0]?.text.slice(0, 48) ?? r.title;
    await saveReel(r);
    go({ page: 'reel', id: r.id });
  };

  const remove = async (r: Reel) => {
    if (!confirm(`Delete "${r.title}" and its voice and media from this browser? This cannot be undone.`)) return;
    await deleteReel(r);
    setReels((rs) => rs?.filter((x) => x.id !== r.id) ?? null);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="kicker">Studio</p>
          <h1>Your reels</h1>
          <p className="muted">Saved in this browser only. Nothing is uploaded.</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => create(SAMPLE_SCRIPT)}>
            Try the sample
          </button>
          <button className="btn btn-primary" onClick={() => create()}>
            New reel
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {reels && !reels.length && (
        <div className="empty">
          <h2>Nothing here yet</h2>
          <p className="muted">Start with a blank script, or open the sample to see how a finished reel is put together.</p>
        </div>
      )}
      {reels && reels.length > 0 && (
        <ul className="reel-list">
          {reels.map((r) => (
            <li key={r.id}>
              <a href={`#/reel/${r.id}`} className="reel-item">
                <span className="reel-item-title">{r.title}</span>
                <span className="muted">{stage(r)}</span>
                <span className="mono muted">{ago(r.updatedAt)}</span>
              </a>
              <button className="btn btn-quiet" onClick={() => remove(r)} aria-label={`Delete ${r.title}`}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
