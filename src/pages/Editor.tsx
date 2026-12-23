import { useMemo, useState, type ReactNode } from 'react';
import type { Reel } from '../lib/reel.ts';
import { parseScript, type ParsedScript } from '../lib/script.ts';
import { useReel } from '../lib/useReel.ts';
import { useLicence } from '../lib/licence.ts';
import { ScriptStep } from '../steps/ScriptStep.tsx';
import { VoiceStep } from '../steps/VoiceStep.tsx';
import { TimingStep, timingIsCurrent } from '../steps/TimingStep.tsx';
import { scriptKey } from '../lib/reel.ts';
import { VisualsStep } from '../steps/VisualsStep.tsx';
import { Preview } from '../components/Preview.tsx';
import { StyleStep } from '../steps/StyleStep.tsx';
import { ExportStep } from '../steps/ExportStep.tsx';

export type StepId = 'script' | 'voice' | 'timing' | 'visuals' | 'style' | 'export';

export interface StepProps {
  reel: Reel;
  parsed: ParsedScript;
  update: (c: Partial<Reel> | ((r: Reel) => Partial<Reel>)) => void;
  next: () => void;
  /** has a Pro licence on this device */
  pro: boolean;
}

interface StepDef {
  id: StepId;
  name: string;
  /** why the step cannot be opened yet, or null */
  blocked: (r: Reel, p: ParsedScript) => string | null;
  done: (r: Reel, p: ParsedScript) => boolean;
  render: (p: StepProps) => ReactNode;
}

const STEPS: StepDef[] = [
  {
    id: 'script',
    name: 'Script',
    blocked: () => null,
    done: (_, p) => p.beats.length > 0 && !p.notes.some((n) => n.level === 'error'),
    render: (p) => <ScriptStep {...p} />,
  },
  {
    id: 'voice',
    name: 'Voice',
    blocked: (_, p) => (p.beats.length ? null : 'Write the script first'),
    done: (r) => !!r.voice,
    render: (p) => <VoiceStep {...p} />,
  },
  {
    id: 'timing',
    name: 'Timing',
    blocked: (r) => (r.voice ? null : 'Add your voice first'),
    done: (r, p) => timingIsCurrent(r, scriptKey(p.words.map((w) => w.norm))),
    render: (p) => <TimingStep {...p} />,
  },
  {
    id: 'visuals',
    name: 'Visuals',
    blocked: (_, p) => (p.beats.length ? null : 'Write the script first'),
    done: (r, p) => p.beats.length > 0 && (!!r.background || p.beats.every((b) => r.visuals[b.index])),
    render: (p) => <VisualsStep {...p} />,
  },
  {
    id: 'style',
    name: 'Style',
    blocked: (_, p) => (p.beats.length ? null : 'Write the script first'),
    done: () => false,
    render: (p) => <StyleStep {...p} />,
  },
  {
    id: 'export',
    name: 'Export',
    blocked: (r, p) => (timingIsCurrent(r, scriptKey(p.words.map((w) => w.norm))) ? null : 'Add your voice and time it first'),
    done: () => false,
    render: (p) => <ExportStep {...p} />,
  },
];

export function Editor({ id }: { id: string }) {
  const { reel, update, saved } = useReel(id);
  const { pro } = useLicence();
  const [step, setStep] = useState<StepId>('script');
  const parsed = useMemo(() => parseScript(reel?.script ?? ''), [reel?.script]);

  if (reel === undefined) return <p className="page muted">Opening the reel</p>;
  if (reel === null)
    return (
      <div className="page empty">
        <h2>This reel is not in this browser</h2>
        <p className="muted">Reels are saved in the browser they were made in. Open it there, or start a new one.</p>
        <a className="btn" href="#/studio">
          Your reels
        </a>
      </div>
    );

  const index = STEPS.findIndex((s) => s.id === step);
  const current = STEPS[index] ?? STEPS[0];
  const next = () => {
    const n = STEPS[index + 1];
    if (n && !n.blocked(reel, parsed)) setStep(n.id);
  };

  return (
    <div className="editor">
      <nav className="steps" aria-label="Steps">
        {STEPS.map((s, i) => {
          const why = s.blocked(reel, parsed);
          return (
            <button
              key={s.id}
              className={`step-tab${s.id === current.id ? ' is-current' : ''}`}
              disabled={!!why}
              title={why ?? undefined}
              aria-current={s.id === current.id ? 'step' : undefined}
              onClick={() => setStep(s.id)}
            >
              <span className="mono">{s.done(reel, parsed) ? '\u2713' : String(i + 1).padStart(2, '0')}</span>
              {s.name}
            </button>
          );
        })}
        <span className="save-state mono muted" aria-live="polite">
          {saved ? 'Saved' : 'Saving'}
        </span>
      </nav>
      <div className="editor-body">
        <div className="editor-controls">{current.render({ reel, parsed, update, next, pro })}</div>
        <aside className="editor-preview" aria-label="Preview">
          <Preview reel={reel} parsed={parsed} watermark={!pro} />
        </aside>
      </div>
    </div>
  );
}
