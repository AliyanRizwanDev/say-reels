import { useEffect, useState } from 'react';
import { PAINTS, type PaintId, type Visual } from '../lib/reel.ts';
import { blobUrl, deleteBlob, putBlob } from '../lib/store.ts';
import { mediaSize } from '../render/media.ts';
import type { StepProps } from '../pages/Editor.tsx';

const MAX_MB = 250;
const ACCEPT = 'image/*,video/mp4,video/webm,video/quicktime';

async function toVisual(file: File): Promise<Visual> {
  if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) throw new Error(`${file.name} is not a picture or a video.`);
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`${file.name} is over ${MAX_MB} MB. Trim or compress it first.`);
  const { width, height } = await mediaSize(file);
  const blob = await putBlob(file);
  return { kind: 'media', blob, mime: file.type, name: file.name, width, height };
}

const dropBlob = (v: Visual | null | undefined) => {
  if (v?.kind === 'media') void deleteBlob(v.blob);
};

function Thumb({ v }: { v: Visual | null | undefined }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    setUrl(null);
    if (v?.kind === 'media') blobUrl(v.blob).then(setUrl);
  }, [v]);
  if (!v) return <span className="thumb thumb-empty">None</span>;
  if (v.kind === 'paint') return <span className={`thumb paint-${v.paint}`} />;
  if (!url) return <span className="thumb" />;
  return v.mime.startsWith('video/') ? (
    <video className="thumb" src={url} muted playsInline preload="metadata" />
  ) : (
    <img className="thumb" src={url} alt="" />
  );
}

function Paints({ value, onPick }: { value?: PaintId; onPick: (p: PaintId) => void }) {
  return (
    <div className="paints" role="group" aria-label="Paint">
      {PAINTS.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`swatch paint-${p.id}`}
          aria-label={p.name}
          aria-pressed={value === p.id}
          title={p.name}
          onClick={() => onPick(p.id)}
        />
      ))}
    </div>
  );
}

export function VisualsStep({ reel, parsed, update, next }: StepProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setBeat = (i: number, v: Visual | null) =>
    update((r) => {
      dropBlob(r.visuals[i]);
      const visuals = { ...r.visuals };
      if (v) visuals[i] = v;
      else delete visuals[i];
      return { visuals };
    });

  const addFiles = async (files: FileList | null, start: number | 'empty') => {
    if (!files?.length) return;
    setError(null);
    setBusy(true);
    try {
      const list = [...files];
      const targets =
        start === 'empty'
          ? parsed.beats.map((b) => b.index).filter((i) => !reel.visuals[i])
          : parsed.beats.map((b) => b.index).slice(start);
      const made: [number, Visual][] = [];
      for (let k = 0; k < list.length && k < targets.length; k++) made.push([targets[k], await toVisual(list[k])]);
      update((r) => {
        const visuals = { ...r.visuals };
        for (const [i, v] of made) {
          dropBlob(visuals[i]);
          visuals[i] = v;
        }
        return { visuals };
      });
      if (list.length > targets.length) setError(`${list.length - targets.length} file(s) were left over: there are only ${targets.length} lines to fill.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const setBackground = async (f: File | undefined | PaintId | null) => {
    setError(null);
    try {
      const v: Visual | null = f == null ? null : typeof f === 'string' ? { kind: 'paint', paint: f } : await toVisual(f);
      update((r) => {
        dropBlob(r.background);
        return { background: v };
      });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const filled = parsed.beats.filter((b) => reel.visuals[b.index]).length;

  return (
    <section className="step">
      <div className="step-head">
        <h2>Pick what is on screen</h2>
        <label className={`btn${busy ? ' is-busy' : ''}`}>
          Add several files
          <input type="file" multiple accept={ACCEPT} className="visually-hidden" onChange={(e) => void addFiles(e.target.files, 'empty')} />
        </label>
      </div>
      <p className="muted">
        One picture or clip per line, in order. Tall pictures fill the screen; wide ones sit in the middle over a blurred copy.
        Free footage you can use: <a href="https://www.pexels.com/videos/" target="_blank" rel="noreferrer">Pexels</a>,{' '}
        <a href="https://pixabay.com/videos/" target="_blank" rel="noreferrer">Pixabay</a> and{' '}
        <a href="https://coverr.co" target="_blank" rel="noreferrer">Coverr</a>. Check each licence.
      </p>

      {error && <p className="error">{error}</p>}

      <div className="panel bg-panel">
        <div>
          <h3>Background</h3>
          <p className="muted">Under every line without its own picture. A video here plays on through the whole reel, like gameplay or a walk.</p>
        </div>
        <div className="visual-row-controls">
          <Thumb v={reel.background} />
          <label className="btn">
            {reel.background?.kind === 'media' ? 'Replace' : 'Upload'}
            <input type="file" accept={ACCEPT} className="visually-hidden" onChange={(e) => void setBackground(e.target.files?.[0])} />
          </label>
          <Paints value={reel.background?.kind === 'paint' ? reel.background.paint : undefined} onPick={(p) => void setBackground(p)} />
          {reel.background && (
            <button className="btn btn-quiet" onClick={() => void setBackground(null)}>
              Remove
            </button>
          )}
        </div>
      </div>

      <ol className="visual-list">
        {parsed.beats.map((b) => {
          const v = reel.visuals[b.index];
          return (
            <li key={b.index} className="visual-row">
              <span className="mono muted">{String(b.index + 1).padStart(2, '0')}</span>
              <p className="visual-line">{b.text}</p>
              <div className="visual-row-controls">
                <Thumb v={v ?? (reel.background ? null : undefined)} />
                <label className="btn">
                  {v?.kind === 'media' ? 'Replace' : 'Add'}
                  <input type="file" accept={ACCEPT} multiple className="visually-hidden" onChange={(e) => void addFiles(e.target.files, b.index)} />
                </label>
                <Paints value={v?.kind === 'paint' ? v.paint : undefined} onPick={(p) => setBeat(b.index, { kind: 'paint', paint: p })} />
                {v && (
                  <button className="btn btn-quiet" onClick={() => setBeat(b.index, null)}>
                    Clear
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="step-foot">
        <span className="muted" style={{ marginRight: 'auto' }}>
          {filled} of {parsed.beats.length} lines have their own picture
        </span>
        <button className="btn btn-primary" onClick={next}>
          Next: style
        </button>
      </div>
    </section>
  );
}
