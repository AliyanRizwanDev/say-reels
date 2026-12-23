import { useEffect, useMemo, useRef, useState } from 'react';
import { voiceBuffer } from '../lib/audio.ts';
import { scriptKey } from '../lib/reel.ts';
import { buildScene } from '../render/build.ts';
import type { ExportProgress } from '../render/export.ts';

// Mediabunny is only loaded on this step
const exporter = () => import('../render/export.ts');
import { TEMPLATES } from '../render/scene.ts';
import { timingIsCurrent } from './TimingStep.tsx';
import type { StepProps } from '../pages/Editor.tsx';
import { PostDetails } from '../components/PostDetails.tsx';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'reel';

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export function ExportStep({ reel, parsed, pro, update }: StepProps) {
  const [support, setSupport] = useState<string | null | undefined>(undefined);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; sec: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const started = useRef(0);

  useEffect(() => {
    void exporter().then((m) => m.exportSupport()).then(setSupport);
    return () => abort.current?.abort();
  }, []);
  useEffect(() => () => void (result && URL.revokeObjectURL(result.url)), [result]);

  const key = useMemo(() => scriptKey(parsed.words.map((w) => w.norm)), [parsed]);
  const template = TEMPLATES.find((t) => t.id === reel.style.template)!;
  const blocked = template.pro && !pro;
  const missing = reel.background ? 0 : parsed.beats.filter((b) => !reel.visuals[b.index]).length;

  const checks: { ok: boolean; text: string }[] = [
    { ok: !!reel.voice, text: reel.voice ? 'Voice added' : 'Add your voice in step 2' },
    { ok: timingIsCurrent(reel, key), text: timingIsCurrent(reel, key) ? 'Words timed to the voice' : 'Run step 3 again: the script or voice changed' },
    { ok: true, text: missing ? `${missing} line(s) without a picture will use a plain colour` : 'Every line has a picture' },
    { ok: !blocked, text: blocked ? `${template.name} captions need Pro. Pick another look or get a licence.` : `${template.name} captions` },
  ];
  const ready = checks.every((c) => c.ok) && support === null;

  const run = async () => {
    setError(null);
    setResult(null);
    const scene = buildScene(reel, parsed, { watermark: !pro });
    if (!scene || !reel.voice) return;
    abort.current = new AbortController();
    started.current = performance.now();
    setProgress({ frame: 0, frames: 1 });
    try {
      const voice = await voiceBuffer(reel.voice.blob);
      const { exportReel } = await exporter();
      const blob = await exportReel(scene, voice, setProgress, abort.current.signal);
      setResult({ blob, url: URL.createObjectURL(blob), sec: (performance.now() - started.current) / 1000 });
    } catch (e) {
      if (!abort.current.signal.aborted) setError((e as Error).message);
    } finally {
      setProgress(null);
    }
  };

  const pct = progress ? Math.round((progress.frame / progress.frames) * 100) : 0;
  const elapsed = progress ? (performance.now() - started.current) / 1000 : 0;
  const eta = progress && progress.frame > 10 ? Math.max(0, Math.round((elapsed / progress.frame) * (progress.frames - progress.frame))) : null;

  return (
    <section className="step">
      <div className="step-head">
        <h2>Export</h2>
      </div>
      <p className="muted">
        A 1080 by 1920 MP4 at 30 frames a second, H.264 with AAC sound: the format Reels, TikTok and Shorts take. It is made on this
        device; nothing is uploaded.
      </p>

      <ul className="checks">
        {checks.map((c, i) => (
          <li key={i} className={c.ok ? 'is-ok' : 'is-bad'}>
            <span aria-hidden="true">{c.ok ? '\u2713' : '\u2715'}</span> {c.text}
          </li>
        ))}
      </ul>
      {support && <p className="note note-error">{support}</p>}
      {!pro && (
        <p className="muted">
          Free exports carry a small "Made with Say Reels" label at the top. <a href="#/pricing">Pro removes it</a>.
        </p>
      )}

      {progress ? (
        <div className="panel progress-panel" aria-live="polite">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>Rendering frame {progress.frame} of {progress.frames}</strong>
            <span className="mono muted">{eta !== null ? `about ${eta}s left` : `${pct}%`}</span>
          </div>
          <div className="track">
            <span style={{ width: `${pct}%` }} />
          </div>
          <div>
            <button className="btn" onClick={() => abort.current?.abort()}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="row">
          <button className="btn btn-primary btn-lg" disabled={!ready} onClick={() => void run()}>
            {result ? 'Export again' : 'Export MP4'}
          </button>
        </div>
      )}

      {error && <p className="note note-error">{error}</p>}

      {result && (
        <div className="panel export-result">
          <video src={result.url} controls playsInline className="export-video" />
          <div className="export-meta">
            <h3>Your reel is ready</h3>
            <p className="mono muted">
              {(result.blob.size / 1024 / 1024).toFixed(1)} MB, made in {Math.round(result.sec)}s
            </p>
            <button className="btn btn-primary" onClick={() => download(result.blob, `${slug(reel.title)}.mp4`)}>
              Download MP4
            </button>
            <button
              className="btn"
              onClick={() => {
                const scene = buildScene(reel, parsed, { watermark: false });
                if (scene) void exporter().then((m) => download(new Blob([m.toSrt(scene)], { type: 'text/plain' }), `${slug(reel.title)}.srt`));
              }}
            >
              Captions file (SRT)
            </button>
          </div>
        </div>
      )}
      <PostDetails reel={reel} hook={parsed.beats[0]?.text ?? ''} update={update} />
    </section>
  );
}
