import { useState } from 'react';
import { ChatbotHelper } from '../components/ChatbotHelper.tsx';
import { Teleprompter } from '../components/Teleprompter.tsx';
import { SCRIPT_RULES } from '../lib/prompts.ts';
import type { Reel } from '../lib/reel.ts';
import { CUES, parseScript, type ParsedScript } from '../lib/script.ts';

export function ScriptStep({ reel, parsed, update, next }: { reel: Reel; parsed: ParsedScript; update: (c: Partial<Reel>) => void; next: () => void }) {
  const [rehearse, setRehearse] = useState(false);
  const [line, setLine] = useState(0);
  const [helper, setHelper] = useState<'idea' | 'script' | null>(null);

  const addCue = (cue: string) => {
    const el = document.getElementById('script') as HTMLTextAreaElement | null;
    if (!el) return;
    const at = el.value.lastIndexOf('\n', el.selectionStart - 1) + 1;
    const text = `${el.value.slice(0, at)}[${cue}] ${el.value.slice(at).replace(/^\[[^\]]*\]\s*/, '')}`;
    update({ script: text });
    requestAnimationFrame(() => el.focus());
  };

  if (rehearse)
    return (
      <section className="step">
        <div className="step-head">
          <h2>Rehearse</h2>
          <button className="btn" onClick={() => setRehearse(false)}>
            Back to writing
          </button>
        </div>
        <p className="muted">Read it out loud once or twice before recording. Click a line or use the arrow keys.</p>
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === ' ') setLine((l) => Math.min(parsed.beats.length - 1, l + 1));
            if (e.key === 'ArrowUp') setLine((l) => Math.max(0, l - 1));
          }}
        >
          <Teleprompter beats={parsed.beats} current={line} onPick={setLine} />
        </div>
      </section>
    );

  return (
    <section className="step">
      <div className="step-head">
        <h2>Write what you will say</h2>
        <div className="row">
          <button className="btn" aria-expanded={helper === 'idea'} onClick={() => setHelper(helper === 'idea' ? null : 'idea')}>
            Need an idea?
          </button>
          <button className="btn" aria-expanded={helper === 'script'} onClick={() => setHelper(helper === 'script' ? null : 'script')}>
            Write it with a chatbot
          </button>
          <button className="btn" disabled={!parsed.beats.length} onClick={() => setRehearse(true)}>
            Rehearse
          </button>
        </div>
      </div>
      {helper && (
        <ChatbotHelper
          key={helper}
          initial={helper}
          hasScript={!!reel.script.trim()}
          onAnswer={({ script, post, visuals }) => {
            const first = parseScript(script).beats[0]?.text.slice(0, 48);
            const title = post?.title || (reel.title === 'Untitled reel' ? first : undefined);
            const queries = visuals.length ? Object.fromEntries(visuals.map((q, i) => [i, q])) : undefined;
            update({ script, ...(title ? { title } : {}), ...(post ? { post } : {}), ...(queries ? { queries } : {}) });
            setHelper(null);
          }}
        />
      )}
      <p className="muted">
        One sentence per line. Each line gets its own picture. Put a cue like <code>[excited]</code> in front of a line to remind
        yourself how to say it, and wrap a word in <code>*asterisks*</code> to make it pop in the captions.
      </p>

      <div className="field">
        <label className="label" htmlFor="title">
          Title
        </label>
        <input id="title" type="text" value={reel.title} onChange={(e) => update({ title: e.target.value })} />
        {reel.post && (reel.post.caption || reel.post.hashtags) && (
          <span className="muted post-hint">The caption and hashtags from the chatbot are saved. You will find them at the end of the Export step.</span>
        )}
      </div>

      <div className="field">
        <label className="label" htmlFor="script">
          Script
        </label>
        <textarea
          id="script"
          rows={12}
          spellCheck
          className="script-input"
          placeholder={'[excited] The hook goes on the first line.\nThen one idea per line.'}
          value={reel.script}
          onChange={(e) => update({ script: e.target.value })}
        />
      </div>

      <div className="cue-bar" aria-label="Add a cue to the current line">
        {CUES.map((c) => (
          <button key={c} type="button" className="tag" onClick={() => addCue(c)}>
            {c}
          </button>
        ))}
      </div>

      <div className="figures">
        <div>
          <span className="label">Lines</span>
          <span className="mono">{parsed.beats.length}</span>
        </div>
        <div>
          <span className="label">Words</span>
          <span className="mono">{parsed.wordCount}</span>
        </div>
        <div>
          <span className="label">About</span>
          <span className="mono">{parsed.estimatedSec}s</span>
        </div>
      </div>

      {parsed.notes.length > 0 && (
        <ul className="notes">
          {parsed.notes.map((n, i) => (
            <li key={i} className={`note note-${n.level}`}>
              {n.line && <span className="mono">Line {n.line}</span>} {n.text}
            </li>
          ))}
        </ul>
      )}

      <details className="rules" open={!reel.script.trim()}>
        <summary>Script rules</summary>
        <ol>
          {SCRIPT_RULES.map((r) => (
            <li key={r.title}>
              <strong>{r.title}.</strong> {r.detail}
            </li>
          ))}
        </ol>
        <p className="muted">The checks above test the first three as you type. The chatbot prompt includes the same list.</p>
      </details>

      <div className="step-foot">
        <button className="btn btn-primary" disabled={!parsed.beats.length || parsed.notes.some((n) => n.level === 'error')} onClick={next}>
          Next: voice
        </button>
      </div>
    </section>
  );
}
