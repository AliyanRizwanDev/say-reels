import { useEffect, useRef, useState } from 'react';
import { Teleprompter } from '../components/Teleprompter.tsx';
import { Waveform } from '../components/Waveform.tsx';
import { decodeBlob, fmtTime, peaks, recordingMime, voiceBuffer } from '../lib/audio.ts';
import { blobUrl, deleteBlob, putBlob } from '../lib/store.ts';
import type { StepProps } from '../pages/Editor.tsx';

type Mode = 'idle' | 'countdown' | 'recording';

const MAX_SEC = 90;

export function VoiceStep({ reel, parsed, update, next }: StepProps) {
  const [mode, setMode] = useState<Mode>('idle');
  const [count, setCount] = useState(3);
  const [line, setLine] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [wave, setWave] = useState<number[] | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [time, setTime] = useState(0);

  const rec = useRef<{ mr: MediaRecorder; stream: MediaStream; chunks: Blob[]; t0: number; marks: number[] } | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const tick = useRef<number | undefined>(undefined);

  // waveform and player for the saved voice
  useEffect(() => {
    setWave(null);
    setUrl(null);
    if (!reel.voice) return;
    let live = true;
    voiceBuffer(reel.voice.blob).then(
      (b) => live && setWave(peaks(b, 160)),
      (e) => live && setError(e.message),
    );
    blobUrl(reel.voice.blob).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [reel.voice]);

  useEffect(() => () => stopTracks(), []);

  const stopTracks = () => {
    window.clearInterval(tick.current);
    rec.current?.stream.getTracks().forEach((t) => t.stop());
  };

  const replaceVoice = async (blob: Blob, name: string, source: 'recorded' | 'uploaded', marks?: number[]) => {
    const buf = await decodeBlob(blob);
    if (buf.duration > MAX_SEC + 5) throw new Error(`The file is ${Math.round(buf.duration)} seconds. Reels here go up to ${MAX_SEC}; trim it first.`);
    const key = await putBlob(blob);
    const old = reel.voice?.blob;
    update({
      voice: { blob: key, name, mime: blob.type, durationSec: buf.duration, source, marks },
      timing: null,
    });
    if (old) void deleteBlob(old);
  };

  const start = async () => {
    setError(null);
    const mime = recordingMime();
    if (!mime) return setError('This browser cannot record audio. Use Chrome, Edge, Firefox or Safari, or upload a file instead.');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch {
      return setError('The microphone is blocked. Allow it in the address bar, then try again.');
    }
    setLine(0);
    setMode('countdown');
    for (let i = 3; i > 0; i--) {
      setCount(i);
      await new Promise((r) => setTimeout(r, 700));
    }
    const mr = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 128000 });
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.current = { mr, stream, chunks, t0: performance.now(), marks: [0] };
    mr.start(250);
    setMode('recording');
    setElapsed(0);
    tick.current = window.setInterval(() => {
      const s = (performance.now() - (rec.current?.t0 ?? 0)) / 1000;
      setElapsed(s);
      if (s >= MAX_SEC) void stop();
    }, 100);
  };

  const advance = () => {
    const r = rec.current;
    if (!r || mode !== 'recording') return;
    setLine((l) => {
      if (l >= parsed.beats.length - 1) return l;
      r.marks.push((performance.now() - r.t0) / 1000);
      return l + 1;
    });
  };

  const stop = async () => {
    const r = rec.current;
    if (!r) return;
    await new Promise<void>((done) => {
      r.mr.onstop = () => done();
      r.mr.stop();
    });
    stopTracks();
    rec.current = null;
    setMode('idle');
    const blob = new Blob(r.chunks, { type: r.mr.mimeType });
    try {
      await replaceVoice(blob, 'Recording', 'recorded', r.marks.length === parsed.beats.length ? r.marks : undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const cancel = () => {
    rec.current?.mr.stop();
    stopTracks();
    rec.current = null;
    setMode('idle');
  };

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    if (!f.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|aac|flac|webm)$/i.test(f.name))
      return setError('That is not an audio file. Use MP3, WAV, M4A or OGG.');
    try {
      await replaceVoice(f, f.name, 'uploaded');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    if (mode !== 'recording') return;
    const on = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        advance();
      }
      if (e.key === 'Escape') cancel();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  if (mode !== 'idle')
    return (
      <section className="step">
        <div className="step-head">
          <h2>{mode === 'countdown' ? `Recording in ${count}` : 'Recording'}</h2>
          <span className="rec mono">
            <span className="rec-dot" aria-hidden="true" /> {fmtTime(elapsed)} / {fmtTime(MAX_SEC)}
          </span>
        </div>
        <p className="muted">
          Read the bright line. Press <kbd>Space</kbd> when you move to the next one, so each picture lands on its line.{' '}
          <kbd>Esc</kbd> cancels.
        </p>
        <Teleprompter beats={parsed.beats} current={line} onPick={() => advance()} />
        <div className="step-foot">
          <button className="btn" onClick={cancel}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={() => void stop()} disabled={mode !== 'recording'}>
            Stop and keep
          </button>
        </div>
      </section>
    );

  return (
    <section className="step">
      <div className="step-head">
        <h2>Add your voice</h2>
      </div>
      <p className="muted">
        Record yourself reading the script, or upload a voice you already have, such as an MP3 from ElevenLabs or a voice memo.
        The audio stays in this browser.
      </p>

      <div className="choice-grid">
        <div className="choice">
          <h3>Record</h3>
          <p className="muted">The teleprompter scrolls with you. A quiet room and a phone headset mic beat a laptop mic.</p>
          <button className="btn btn-primary" onClick={() => void start()} disabled={!parsed.beats.length}>
            {reel.voice ? 'Record again' : 'Start recording'}
          </button>
        </div>
        <div className="choice">
          <h3>Upload</h3>
          <p className="muted">MP3, WAV, M4A or OGG, up to {MAX_SEC} seconds. It should read the script as written.</p>
          <label className="btn">
            Choose a file
            <input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg" className="visually-hidden" onChange={(e) => void upload(e.target.files?.[0])} />
          </label>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {reel.voice && (
        <div className="panel voice-panel">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>{reel.voice.name}</strong>
            <span className="mono muted">
              {fmtTime(time)} / {fmtTime(reel.voice.durationSec)}
            </span>
          </div>
          {wave && (
            <Waveform
              data={wave}
              duration={reel.voice.durationSec}
              time={time}
              marks={reel.voice.marks}
              onSeek={(s) => {
                if (audio.current) audio.current.currentTime = s;
              }}
            />
          )}
          {url && <audio ref={audio} src={url} controls onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} />}
        </div>
      )}

      <div className="step-foot">
        <button className="btn btn-primary" disabled={!reel.voice} onClick={next}>
          Next: timing
        </button>
      </div>
    </section>
  );
}
