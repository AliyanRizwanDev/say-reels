// Decoding voice files and drawing them. Works for recordings (WebM or MP4) and uploads (MP3, WAV, M4A, OGG).
import { getBlob } from './store.ts';

let ctx: AudioContext | null = null;
export const audioContext = () => (ctx ??= new AudioContext());

const decoded = new Map<string, Promise<AudioBuffer>>();

export async function decodeBlob(blob: Blob): Promise<AudioBuffer> {
  const data = await blob.arrayBuffer();
  try {
    return await audioContext().decodeAudioData(data);
  } catch {
    throw new Error('This browser cannot read that audio file. Try MP3, WAV or M4A.');
  }
}

/** Decoded voice by blob key, cached for the session. */
export function voiceBuffer(key: string): Promise<AudioBuffer> {
  let p = decoded.get(key);
  if (!p) {
    p = getBlob(key).then((b) => {
      if (!b) throw new Error('The voice file is missing from this browser. Add it again in the Voice step.');
      return decodeBlob(b);
    });
    decoded.set(key, p);
    p.catch(() => decoded.delete(key));
  }
  return p;
}

/** Loudest sample in each of n slices, 0 to 1, for drawing a waveform. */
export function peaks(buf: AudioBuffer, n: number): number[] {
  const ch = buf.getChannelData(0);
  const size = Math.max(1, Math.floor(ch.length / n));
  const out: number[] = [];
  let top = 0;
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (let j = i * size, end = Math.min(ch.length, j + size); j < end; j += 4) m = Math.max(m, Math.abs(ch[j]));
    out.push(m);
    top = Math.max(top, m);
  }
  return out.map((v) => (top ? v / top : 0));
}

/** Mono 16 kHz samples, what speech recognition expects. */
export async function toMono16k(buf: AudioBuffer): Promise<Float32Array> {
  const rate = 16000;
  const off = new OfflineAudioContext(1, Math.ceil(buf.duration * rate), rate);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start();
  const r = await off.startRendering();
  return r.getChannelData(0);
}

export const fmtTime = (sec: number) => {
  const s = Math.max(0, sec);
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
};

/** The recording format this browser supports, best first. */
export function recordingMime(): string {
  for (const m of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'])
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  return '';
}
