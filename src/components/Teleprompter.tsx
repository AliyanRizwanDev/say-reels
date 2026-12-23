import { useEffect, useRef } from 'react';
import type { Beat } from '../lib/script.ts';

/**
 * The script, large, one line at a time, with its cues shown as stage directions.
 * Used on its own to rehearse and inside the voice step while recording.
 */
export function Teleprompter({ beats, current, onPick }: { beats: Beat[]; current: number; onPick?: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector(`[data-beat="${current}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [current]);

  return (
    <div className="prompter" ref={box}>
      {beats.map((b) => (
        <button
          key={b.index}
          type="button"
          data-beat={b.index}
          className={`prompter-line${b.index === current ? ' is-current' : ''}${b.index < current ? ' is-past' : ''}`}
          onClick={() => onPick?.(b.index)}
        >
          {b.cues.length > 0 && <span className="prompter-cue">{b.cues.join(', ')}</span>}
          <span>
            {b.words.map((w, i) => (
              <span key={i} className={w.emphasis ? 'prompter-em' : undefined}>
                {w.text}{' '}
              </span>
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
