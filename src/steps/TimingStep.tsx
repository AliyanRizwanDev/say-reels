import { useEffect, useMemo, useRef, useState } from 'react';
import { alignTranscript, beatTimes, spreadTiming } from '../lib/align.ts';
import { fmtTime, toMono16k, voiceBuffer } from '../lib/audio.ts';
import { scriptKey } from '../lib/reel.ts';
import { blobUrl } from '../lib/store.ts';
import { transcribe, type TranscribeProgress } from '../lib/transcribe.ts';
import type { StepProps } from '../pages/Editor.tsx';

type Status = { phase: 'idle' } | { phase: 'preparing' } | TranscribeProgress | { phase: 'error'; message: string };

export const timingIsCurrent = (r: StepProps['reel'], key: string) => !!r.timing && r.timing.scriptKey === key && r.timing.voiceBlob === r.voice?.blob;

export function TimingStep({ reel, parsed, update, next }: StepProps) {
  const [status, setStatus] = useState<Status>({ phase: 'idle' });
  const [url, setUrl] = useState<string | null>(null);
  const [time, setTime] = useState(-1);
  const audio = useRef<HTMLAudioElement>(null);
  const key = useMemo(() => scriptKey(parsed.words.map((w) => w.norm)), [parsed]);
  const current = timingIsCurrent(reel, key);
  const voice = reel.voice!;

  useEffect(() => {
    blobUrl(voice.blob).then(setUrl);
  }, [voice.blob]);

  const run = async () => {
    setStatus({ phase: 'preparing' });
    try {
      const buf = await voiceBuffer(voice.blob);
      const samples = await toMono16k(buf);
      const heard = await transcribe(samples, setStatus);
      const { words, matched } = alignTranscript(parsed, heard.words, buf.duration);
      update({ timing: { scriptKey: key, voiceBlob: voice.blob, method: 'transcribed', words, matched } });
      setStatus({ phase: 'idle' });
    } catch (e) {
      setStatus({ phase: 'error', message: (e as Error).message });
    }
  };

  const useMarks = () => {
    const words = spreadTiming(parsed, voice.durationSec, voice.marks);
    update({ timing: { scriptKey: key, voiceBlob: voice.blob, method: 'spread', words, matched: 0 } });
    setStatus({ phase: 'idle' });
  };

  const beats = current ? beatTimes(parsed, reel.timing!.words, voice.durationSec) : [];
  const busy = status.phase === 'preparing' || status.phase === 'download' || status.phase === 'listening';
  const pct = status.phase === 'download' && status.total ? Math.round((status.loaded / status.total) * 100) : null;

  const playFrom = (sec: number) => {
    if (!audio.current) return;
    audio.current.currentTime = sec;
    void audio.current.play();
  };

  return (
    <section className="step">
      <div className="step-head">
        <h2>Match the voice to the script</h2>
      </div>
      <p className="muted">
        Say Reels listens to your voice on this device to find when each word is said. Captions always show your script as you wrote
        it, so a misheard word here and there does not matter.
      </p>

      {!current && !busy && (
        <div className="row">
          <button className="btn btn-primary" onClick={() => void run()}>
            Find the word timings
          </button>
          <button className="btn" onClick={useMarks}>
            {voice.marks ? 'Use my line taps instead' : 'Spread evenly instead'}
          </button>
        </div>
      )}
      {!current && !busy && status.phase === 'idle' && (
        <p className="muted">The first time, the browser downloads a 65 MB speech model. After that it works offline.</p>
      )}

      {busy && (
        <div className="panel progress-panel" aria-live="polite">
          <strong>
            {status.phase === 'preparing' && 'Preparing the audio'}
            {status.phase === 'download' && `Downloading the speech model${pct !== null ? `, ${pct}%` : ''}`}
            {status.phase === 'listening' && 'Listening to your voice'}
          </strong>
          <div className="track">
            <span style={{ width: `${pct ?? (status.phase === 'listening' ? 70 : 10)}%` }} />
          </div>
        </div>
      )}

      {status.phase === 'error' && (
        <div className="note note-error">
          Speech recognition did not finish: {status.message}. You can still use {voice.marks ? 'your line taps' : 'even spacing'}.
        </div>
      )}

      {current && reel.timing && (
        <>
          {reel.timing.method === 'transcribed' && reel.timing.matched < 0.6 && (
            <div className="note note-warn">
              Only {Math.round(reel.timing.matched * 100)}% of the script was heard in the voice. Check that the voice reads this script,
              or edit the script to match what was said.
            </div>
          )}
          <div className="figures">
            <div>
              <span className="label">Method</span>
              <span className="mono">{reel.timing.method === 'transcribed' ? 'Listened' : 'Line taps'}</span>
            </div>
            {reel.timing.method === 'transcribed' && (
              <div>
                <span className="label">Words matched</span>
                <span className="mono">{Math.round(reel.timing.matched * 100)}%</span>
              </div>
            )}
            <div>
              <span className="label">Length</span>
              <span className="mono">{fmtTime(voice.durationSec)}</span>
            </div>
          </div>

          {url && <audio ref={audio} src={url} controls onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} style={{ width: '100%' }} />}

          <ol className="beat-times">
            {parsed.beats.map((b, bi) => {
              const first = parsed.words.indexOf(b.words[0]);
              return (
                <li key={bi}>
                  <button className="mono beat-time" onClick={() => playFrom(beats[bi].start)} aria-label={`Play line ${bi + 1}`}>
                    {fmtTime(beats[bi].start)}
                  </button>
                  <p>
                    {b.words.map((w, wi) => {
                      const t = reel.timing!.words[first + wi];
                      const on = time >= t.start && time < t.end + 0.05;
                      return (
                        <span key={wi} className={on ? 'word-on' : undefined} onClick={() => playFrom(t.start)}>
                          {w.text}{' '}
                        </span>
                      );
                    })}
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="row">
            <button className="btn btn-quiet" onClick={() => void run()}>
              Listen again
            </button>
            <button className="btn btn-quiet" onClick={useMarks}>
              {voice.marks ? 'Use line taps' : 'Spread evenly'}
            </button>
          </div>
        </>
      )}

      <div className="step-foot">
        <button className="btn btn-primary" disabled={!current} onClick={next}>
          Next: visuals
        </button>
      </div>
    </section>
  );
}
