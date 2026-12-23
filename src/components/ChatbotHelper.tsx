import { useState } from 'react';
import { CHATBOTS, ideaPrompt, LENGTHS, parseAnswer, PLATFORMS, scriptPrompt, type ParsedAnswer, type Platform } from '../lib/prompts.ts';

type Tab = 'idea' | 'script';

/**
 * Help from any chatbot without an API key: copy a prompt, paste it into ChatGPT, Claude, Gemini or Perplexity,
 * and paste the answer back here.
 */
export function ChatbotHelper({ initial, hasScript, onAnswer }: { initial: Tab; hasScript: boolean; onAnswer: (a: ParsedAnswer) => void }) {
  const [tab, setTab] = useState<Tab>(initial);
  const [niche, setNiche] = useState('');
  const [audience, setAudience] = useState('');
  const [platform, setPlatform] = useState<Platform>('Instagram Reels');
  const [idea, setIdea] = useState('');
  const [seconds, setSeconds] = useState<number>(30);
  const [tone, setTone] = useState('');
  const [answer, setAnswer] = useState('');
  const [copied, setCopied] = useState<Tab | null>(null);
  const [error, setError] = useState<string | null>(null);

  const copy = async (which: Tab) => {
    const text = which === 'idea' ? ideaPrompt({ niche, platform, audience }) : scriptPrompt({ idea, platform, seconds, tone });
    setError(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      setError('The browser did not allow copying. Select the prompt below and copy it by hand.');
    }
  };

  const useAnswer = () => {
    const parsed = parseAnswer(answer);
    if (!parsed.script) return setError('There is no script in that answer. Paste the whole reply, including the code block.');
    if (hasScript && !confirm('Replace the script you have with this one?')) return;
    onAnswer(parsed);
    setAnswer('');
  };

  const platformPicker = (
    <div className="field">
      <span className="label">Where it goes</span>
      <div className="segmented" role="radiogroup" aria-label="Platform">
        {PLATFORMS.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={platform === p} onClick={() => setPlatform(p)}>
            {p}
          </button>
        ))}
      </div>
    </div>
  );

  const bots = (
    <p className="muted helper-bots">
      Paste it into{' '}
      {CHATBOTS.map((b, i) => (
        <span key={b.name}>
          <a href={b.url} target="_blank" rel="noreferrer">
            {b.name}
          </a>
          {i < CHATBOTS.length - 2 ? ', ' : i === CHATBOTS.length - 2 ? ' or ' : ''}
        </span>
      ))}
      . One that can search the web gives better ideas.
    </p>
  );

  return (
    <div className="helper panel">
      <div className="helper-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'idea'} onClick={() => setTab('idea')}>
          <span className="mono">A</span> Find an idea
        </button>
        <button role="tab" aria-selected={tab === 'script'} onClick={() => setTab('script')}>
          <span className="mono">B</span> Write the script
        </button>
      </div>

      {tab === 'idea' && (
        <div className="helper-body" role="tabpanel">
          <p>The prompt asks the chatbot to look up what people in your niche are talking about this month and suggest ten reels, each with a hook and a source.</p>
          <div className="field">
            <label className="label" htmlFor="niche">
              Your niche
            </label>
            <input id="niche" type="text" placeholder="Animal facts, personal finance, anime news. Leave empty for suggestions" value={niche} onChange={(e) => setNiche(e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="audience">
              Who watches (optional)
            </label>
            <input id="audience" type="text" placeholder="Students who want quick money tips" value={audience} onChange={(e) => setAudience(e.target.value)} />
          </div>
          {platformPicker}
          <div className="row">
            <button className="btn btn-primary" onClick={() => void copy('idea')}>
              {copied === 'idea' ? 'Copied' : 'Copy the idea prompt'}
            </button>
            <button className="btn btn-quiet" onClick={() => setTab('script')}>
              I have an idea
            </button>
          </div>
          {bots}
          <details className="helper-preview">
            <summary>See the prompt</summary>
            <pre>{ideaPrompt({ niche, platform, audience })}</pre>
          </details>
        </div>
      )}

      {tab === 'script' && (
        <div className="helper-body" role="tabpanel">
          <p>The prompt includes the script rules below, so the answer comes back in the right format. It also asks for a title, a post caption and hashtags. Paste the whole answer here: the script goes into the editor, and the rest waits for you on the Export step.</p>
          <div className="field">
            <label className="label" htmlFor="idea">
              The idea
            </label>
            <textarea id="idea" rows={2} placeholder="Why you wake up at 3 am, and what it means" value={idea} onChange={(e) => setIdea(e.target.value)} />
          </div>
          <div className="row helper-row">
            <div className="field">
              <span className="label">Length</span>
              <div className="segmented" role="radiogroup" aria-label="Length">
                {LENGTHS.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={seconds === s} onClick={() => setSeconds(s)}>
                    {s}s
                  </button>
                ))}
              </div>
            </div>
            <div className="field helper-grow">
              <label className="label" htmlFor="tone">
                Tone (optional)
              </label>
              <input id="tone" type="text" placeholder="Calm and curious" value={tone} onChange={(e) => setTone(e.target.value)} />
            </div>
          </div>
          {platformPicker}
          <div className="row">
            <button className="btn btn-primary" onClick={() => void copy('script')}>
              {copied === 'script' ? 'Copied' : 'Copy the script prompt'}
            </button>
          </div>
          {bots}
          <details className="helper-preview">
            <summary>See the prompt</summary>
            <pre>{scriptPrompt({ idea, platform, seconds, tone })}</pre>
          </details>
          <div className="field">
            <label className="label" htmlFor="answer">
              The chatbot's answer
            </label>
            <textarea id="answer" rows={5} placeholder="Paste the whole reply here" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          </div>
          <div className="row">
            <button className="btn btn-primary" disabled={!answer.trim()} onClick={useAnswer}>
              Use this script
            </button>
          </div>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
