import { useEffect, useMemo, useState } from 'react';
import { PAINTS, type PaintId, type Visual } from '../lib/reel.ts';
import { blobUrl, deleteBlob, putBlob } from '../lib/store.ts';
import { choose } from '../media/pick.ts';
import { queryFor, topicOf } from '../media/query.ts';
import { searchAll, SOURCE_NAMES, type Candidate, type MediaKind, type SourceResult } from '../media/sources.ts';
import { mediaSize } from '../render/media.ts';
import type { StepProps } from '../pages/Editor.tsx';

const MAX_MB = 250;
const ACCEPT = 'image/*,video/mp4,video/webm,video/quicktime';
type Want = 'image' | 'video' | 'any';
const KINDS: Record<Want, MediaKind[]> = { image: ['image'], video: ['video'], any: ['image', 'video'] };
const WANT_LABEL: Record<Want, string> = { image: 'Photos', video: 'Videos', any: 'Both' };

async function fileToVisual(file: Blob, name: string, extra: Partial<Extract<Visual, { kind: 'media' }>> = {}): Promise<Visual> {
  const type = file.type || (/\.(webm)$/i.test(name) ? 'video/webm' : /\.(mp4)$/i.test(name) ? 'video/mp4' : 'image/jpeg');
  if (!type.startsWith('image/') && !type.startsWith('video/')) throw new Error(`${name} is not a picture or a video.`);
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`${name} is over ${MAX_MB} MB. Trim or compress it first.`);
  const typed = file.type ? file : new Blob([file], { type });
  const { width, height } = await mediaSize(typed);
  const blob = await putBlob(typed);
  return { kind: 'media', blob, mime: type, name, width, height, ...extra };
}

/** Downloads a search result into this browser. Falls back to the preview size if the full file will not load. */
async function candidateToVisual(c: Candidate): Promise<Visual> {
  let res = await fetch(c.full).catch(() => null);
  if ((!res || !res.ok) && c.kind === 'image') res = await fetch(c.thumb).catch(() => null);
  if (!res || !res.ok) throw new Error(`Could not download "${c.title}". Pick another one.`);
  const blob = await res.blob();
  return fileToVisual(blob, c.title, { credit: c.credit, page: c.page, candidate: c.id });
}

const dropBlob = (v: Visual | null | undefined) => {
  if (v?.kind === 'media') void deleteBlob(v.blob);
};

const fmtDur = (s?: number) => (s === undefined ? '' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);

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
    <video className="thumb" src={url} muted playsInline autoPlay loop preload="metadata" />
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

interface Found {
  query: string;
  items: Candidate[];
  results: SourceResult[];
}

function sourceProblems(results: SourceResult[]): string | null {
  const bad = results.filter((r) => r.error);
  const seen = new Set<string>();
  const msgs = bad
    .filter((r) => !seen.has(r.source) && seen.add(r.source))
    .map((r) => `${SOURCE_NAMES[r.source]}: ${r.error}`);
  return msgs.length ? msgs.join('. ') : null;
}

export function VisualsStep({ reel, parsed, update, next }: StepProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [want, setWant] = useState<Want>('image');
  const [found, setFound] = useState<Record<number, Found>>({});
  const [open, setOpen] = useState<number | null>(null);
  const [searching, setSearching] = useState<number | null>(null);
  const [taking, setTaking] = useState<string | null>(null);
  const [auto, setAuto] = useState<{ done: number; total: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const topic = useMemo(() => topicOf(parsed), [parsed]);
  const queryOf = (i: number) => reel.queries?.[i]?.trim() || queryFor(parsed, i, topic);

  const setBeat = (i: number, v: Visual | null) =>
    update((r) => {
      dropBlob(r.visuals[i]);
      const visuals = { ...r.visuals };
      if (v) visuals[i] = v;
      else delete visuals[i];
      return { visuals };
    });

  const search = async (i: number, force = false): Promise<Found> => {
    const q = queryOf(i);
    const have = found[i];
    if (have && have.query === `${q}|${want}` && !force) return have;
    setSearching(i);
    try {
      const r = await searchAll(q, KINDS[want], 30, force);
      const f = { query: `${q}|${want}`, ...r };
      setFound((m) => ({ ...m, [i]: f }));
      return f;
    } finally {
      setSearching(null);
    }
  };

  const toggleChoose = async (i: number) => {
    if (open === i) return setOpen(null);
    setOpen(i);
    setError(null);
    await search(i);
  };

  const take = async (i: number, c: Candidate) => {
    setTaking(c.id);
    setError(null);
    try {
      setBeat(i, await candidateToVisual(c));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTaking(null);
    }
  };

  /** Searches every line that has no picture of your own, picks the best fit and downloads it. */
  const autoPick = async () => {
    setError(null);
    setNote(null);
    const lines = parsed.beats.map((b) => b.index).filter((i) => {
      const v = reel.visuals[i];
      return !(v?.kind === 'media' && !v.candidate);
    });
    if (!lines.length) return setNote('Every line has a picture you uploaded. Clear one to let auto-pick fill it.');
    const used = new Set(Object.values(reel.visuals).flatMap((v) => (v.kind === 'media' && v.candidate ? [v.candidate] : [])));
    for (const i of lines) {
      const v = reel.visuals[i];
      if (v?.kind === 'media' && v.candidate) used.delete(v.candidate);
    }
    setAuto({ done: 0, total: lines.length });
    let missed = 0;
    const problems = new Set<string>();
    for (const [k, i] of lines.entries()) {
      try {
        const f = await search(i);
        const p = sourceProblems(f.results);
        if (p) problems.add(p);
        let pick = choose(f.items, want, used);
        // a narrow line can find nothing; the reel's topic on its own nearly always finds something
        if (!pick && topic && queryOf(i) !== topic) {
          const wide = await searchAll(topic, KINDS[want], 30);
          pick = choose(wide.items, want, used);
          if (pick) setFound((m) => ({ ...m, [i]: { query: `${queryOf(i)}|${want}`, ...wide } }));
        }
        if (pick) {
          used.add(pick.id);
          setBeat(i, await candidateToVisual(pick));
        } else missed++;
      } catch {
        missed++;
      }
      setAuto({ done: k + 1, total: lines.length });
    }
    setAuto(null);
    const picked = lines.length - missed;
    const parts = [];
    if (picked) parts.push(`Picked ${picked} ${picked === 1 ? 'picture' : 'pictures'}. Press Choose on any line to swap it.`);
    if (missed) parts.push(`${missed} ${missed === 1 ? 'line' : 'lines'} found nothing. Change the search words and press Choose.`);
    if (problems.size) parts.push(`(${[...problems].join('. ')}.)`);
    setNote(parts.join(' '));
  };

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
      for (let k = 0; k < list.length && k < targets.length; k++) made.push([targets[k], await fileToVisual(list[k], list[k].name)]);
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
      const v: Visual | null = f == null ? null : typeof f === 'string' ? { kind: 'paint', paint: f } : await fileToVisual(f, f.name);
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
          Upload several
          <input type="file" multiple accept={ACCEPT} className="visually-hidden" onChange={(e) => void addFiles(e.target.files, 'empty')} />
        </label>
      </div>

      <div className="autopick panel">
        <div className="autopick-copy">
          <h3>Find free pictures for every line</h3>
          <p className="muted">
            Searches openly licensed photos and clips for each line, about 30 per line, and picks the best fit for a tall screen. Your own
            uploads are kept. Press Choose on a line to see everything it found and swap.
          </p>
        </div>
        <div className="row">
          <div className="segmented" role="radiogroup" aria-label="Look for">
            {(Object.keys(WANT_LABEL) as Want[]).map((w) => (
              <button key={w} type="button" role="radio" aria-checked={want === w} onClick={() => setWant(w)}>
                {WANT_LABEL[w]}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" disabled={!!auto} onClick={() => void autoPick()}>
            {auto ? `Searching line ${Math.min(auto.done + 1, auto.total)} of ${auto.total}` : 'Auto-pick'}
          </button>
        </div>
        {auto && (
          <div className="track" aria-hidden="true">
            <span style={{ width: `${(auto.done / auto.total) * 100}%` }} />
          </div>
        )}
        {want !== 'image' && !auto && <p className="muted autopick-hint">Free video is scarce without Pexels, which is coming soon. Photos give the best results for now.</p>}
        {note && <p className="autopick-note">{note}</p>}
      </div>

      {error && <p className="error">{error}</p>}

      <ol className="visual-list">
        {parsed.beats.map((b) => {
          const v = reel.visuals[b.index];
          const f = found[b.index];
          const isOpen = open === b.index;
          return (
            <li key={b.index} className={`visual-row${isOpen ? ' is-open' : ''}`}>
              <span className="mono muted">{String(b.index + 1).padStart(2, '0')}</span>
              <p className="visual-line">{b.text}</p>
              <div className="visual-row-controls">
                <Thumb v={v ?? (reel.background ? null : undefined)} />
                <div className="visual-search">
                  <label className="visually-hidden" htmlFor={`q-${b.index}`}>
                    Search words for line {b.index + 1}
                  </label>
                  <input
                    id={`q-${b.index}`}
                    type="text"
                    value={reel.queries?.[b.index] ?? ''}
                    placeholder={queryFor(parsed, b.index, topic)}
                    onChange={(e) => update((r) => ({ queries: { ...r.queries, [b.index]: e.target.value } }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setOpen(b.index);
                        void search(b.index, true);
                      }
                    }}
                  />
                  <button className={`btn${isOpen ? ' btn-dark' : ''}`} onClick={() => void toggleChoose(b.index)} aria-expanded={isOpen}>
                    {isOpen ? 'Close' : 'Choose'}
                  </button>
                </div>
                <div className="visual-more">
                  <label className="btn btn-quiet">
                    Upload
                    <input type="file" accept={ACCEPT} multiple className="visually-hidden" onChange={(e) => void addFiles(e.target.files, b.index)} />
                  </label>
                  <Paints value={v?.kind === 'paint' ? v.paint : undefined} onPick={(p) => setBeat(b.index, { kind: 'paint', paint: p })} />
                  {v && (
                    <button className="btn btn-quiet" onClick={() => setBeat(b.index, null)}>
                      Clear
                    </button>
                  )}
                </div>
              </div>
              {v?.kind === 'media' && v.credit && <p className="visual-credit muted">Credit: {v.credit}</p>}

              {isOpen && (
                <div className="candidates">
                  {searching === b.index && <p className="muted">Searching for "{queryOf(b.index)}"</p>}
                  {f && searching !== b.index && (
                    <>
                      <div className="candidates-head">
                        <span className="muted">
                          {f.items.length} found for "{f.query.split('|')[0]}"
                        </span>
                        <button className="btn btn-quiet" onClick={() => void search(b.index, true)}>
                          Search again
                        </button>
                      </div>
                      {sourceProblems(f.results) && <p className="muted candidates-warn">{sourceProblems(f.results)}</p>}
                      {!f.items.length && <p className="muted">Nothing found. Try fewer or plainer words, like the name of a thing you can see.</p>}
                      <div className="candidate-grid">
                        {f.items.map((c) => {
                          const picked = v?.kind === 'media' && v.candidate === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              className={`candidate${picked ? ' is-picked' : ''}${taking === c.id ? ' is-taking' : ''}`}
                              onClick={() => void take(b.index, c)}
                              disabled={!!taking}
                              title={`${c.title} (${c.licence}, ${SOURCE_NAMES[c.source]})`}
                            >
                              <img src={c.thumb} alt={c.title} loading="lazy" />
                              {c.kind === 'video' && <span className="candidate-badge mono">{fmtDur(c.duration) || 'Video'}</span>}
                              {c.width > 0 && c.width / c.height <= 0.8 && <span className="candidate-fit mono">Tall</span>}
                              {picked && <span className="candidate-check" aria-label="Picked">{'\u2713'}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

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
