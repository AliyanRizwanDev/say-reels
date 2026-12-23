// Renders a reel to an MP4 in the browser: frames from the shared renderer, encoded with WebCodecs through
// Mediabunny, the voice as AAC. Nothing is uploaded.
import {
  ALL_FORMATS,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  CanvasSink,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  canEncodeAudio,
  getFirstEncodableVideoCodec,
  type WrappedCanvas,
} from 'mediabunny';
import { getBlob } from '../lib/store.ts';
import { drawFrame, ensureFonts, H, W, type Scene, type Source } from './scene.ts';

export const FPS = 30;

export interface ExportProgress {
  frame: number;
  frames: number;
}

export class ExportError extends Error {}

/** Whether this browser can make the file at all. Null when it can, otherwise what to do. */
export async function exportSupport(): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined') return 'This browser cannot encode video. Use a recent Chrome, Edge or Safari.';
  const codec = await getFirstEncodableVideoCodec(['avc'], { width: W, height: H });
  if (!codec) return 'This browser cannot write H.264 video, the format Instagram and TikTok expect. Use Chrome, Edge or Safari.';
  return null;
}

/** Where a frame's picture comes from: which beat, and the time inside that beat's media. */
function frameSource(scene: Scene, t: number) {
  const bi = scene.beats.findIndex((b) => t >= b.start && t < b.end);
  const index = bi >= 0 ? bi : scene.beats.length - 1;
  const v = scene.beats[index].visual;
  if (v.kind !== 'media') return null;
  return { index, key: v.key, video: v.video, local: v.continuous ? t : t - scene.beats[index].start };
}

export async function exportReel(
  scene: Scene,
  voice: AudioBuffer,
  onProgress: (p: ExportProgress) => void,
  signal: AbortSignal,
): Promise<Blob> {
  const why = await exportSupport();
  if (why) throw new ExportError(why);
  await ensureFonts();

  const frames = Math.ceil(scene.duration * FPS);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d', { alpha: false })!;

  // ---- media: bitmaps for pictures, a decoder per clip fed the exact timestamps it will be asked for ----
  const images = new Map<string, ImageBitmap>();
  const clips = new Map<string, { iter: AsyncGenerator<WrappedCanvas | null>; input: Input }>();
  const wanted = new Map<string, number[]>();
  for (let f = 0; f < frames; f++) {
    const s = frameSource(scene, f / FPS);
    if (s?.video) wanted.set(s.key, [...(wanted.get(s.key) ?? []), s.local]);
  }
  for (const b of scene.beats) {
    const v = b.visual;
    if (v.kind !== 'media' || images.has(v.key) || clips.has(v.key)) continue;
    const blob = await getBlob(v.key);
    if (!blob) throw new ExportError('A picture or clip is missing from this browser. Add it again in the Visuals step.');
    if (!v.video) {
      images.set(v.key, await createImageBitmap(blob));
      continue;
    }
    const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new ExportError(`This browser cannot decode the clip on line ${scene.beats.indexOf(b) + 1}. Convert it to MP4 (H.264).`);
    const length = await track.computeDuration();
    const sink = new CanvasSink(track, { width: Math.min(1080, track.displayWidth), poolSize: 2 });
    const times = (wanted.get(v.key) ?? []).map((t) => (length > 0 ? t % length : 0));
    clips.set(v.key, { iter: sink.canvasesAtTimestamps(times), input });
  }

  // ---- output ----
  const audioCodec = (await canEncodeAudio('aac')) ? 'aac' : 'opus';
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH, keyFrameInterval: 2 });
  const audio = new AudioBufferSource({ codec: audioCodec, bitrate: 160_000 });
  output.addVideoTrack(video, { frameRate: FPS });
  output.addAudioTrack(audio);
  await output.start();

  const onAbort = () => void output.cancel();
  signal.addEventListener('abort', onAbort);
  try {
    await audio.add(voice);
    for (let f = 0; f < frames; f++) {
      if (signal.aborted) throw new ExportError('Export cancelled.');
      const t = f / FPS;
      const s = frameSource(scene, t);
      let current: Source | null = null;
      if (s && !s.video) {
        const b = images.get(s.key)!;
        current = { image: b, w: b.width, h: b.height };
      } else if (s) {
        const next = await clips.get(s.key)!.iter.next();
        const c = next.value?.canvas;
        if (c) current = { image: c, w: c.width, h: c.height };
      }
      drawFrame(g, scene, t, () => current);
      await video.add(t, 1 / FPS);
      if (f % 3 === 0 || f === frames - 1) onProgress({ frame: f + 1, frames });
    }
    video.close();
    audio.close();
    await output.finalize();
  } finally {
    signal.removeEventListener('abort', onAbort);
    for (const b of images.values()) b.close();
    for (const c of clips.values()) {
      await c.iter.return(undefined);
      c.input.dispose();
    }
  }
  const buf = (output.target as BufferTarget).buffer;
  if (!buf) throw new ExportError('The video file came out empty. Try again, or use a shorter clip.');
  return new Blob([buf], { type: 'video/mp4' });
}

/** Captions as an SRT file, for platforms that take a subtitle track. */
export function toSrt(scene: Scene): string {
  const ts = (s: number) => {
    const ms = Math.round(s * 1000);
    const p = (n: number, l = 2) => String(n).padStart(l, '0');
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
  };
  return scene.groups.map((g, i) => `${i + 1}\n${ts(g.start)} --> ${ts(g.end)}\n${g.words.map((w) => w.text).join(' ')}\n`).join('\n');
}
