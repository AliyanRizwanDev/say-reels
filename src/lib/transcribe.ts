import type { HeardWord } from './align.ts';

export type TranscribeProgress =
  | { phase: 'download'; loaded: number; total: number }
  | { phase: 'listening' };

let worker: Worker | null = null;

/** Word timings for a voice, from Whisper running in a worker on this device. */
export function transcribe(audio: Float32Array, onProgress: (p: TranscribeProgress) => void): Promise<{ text: string; words: HeardWord[] }> {
  worker ??= new Worker(new URL('../workers/whisper.worker.ts', import.meta.url), { type: 'module' });
  const w = worker;
  return new Promise((resolve, reject) => {
    w.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'download') onProgress({ phase: 'download', loaded: m.loaded, total: m.total });
      if (m.type === 'listening') onProgress({ phase: 'listening' });
      if (m.type === 'done') resolve({ text: m.text, words: m.words });
      if (m.type === 'error') reject(new Error(m.message));
    };
    w.onerror = (e) => {
      reject(new Error(e.message || 'Speech recognition stopped. Reload the page and try again.'));
      worker = null;
    };
    w.postMessage({ audio }, [audio.buffer]);
  });
}
