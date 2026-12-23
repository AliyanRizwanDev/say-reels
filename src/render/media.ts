// Pictures and clips for the live preview: images as bitmaps, videos as muted <video> elements kept in step
// with the playhead.
import { blobUrl, getBlob } from '../lib/store.ts';
import type { Scene, Source, SourceFor } from './scene.ts';

const images = new Map<string, ImageBitmap | 'loading' | 'failed'>();
const videos = new Map<string, HTMLVideoElement>();

function image(key: string): Source | null {
  const v = images.get(key);
  if (v && v !== 'loading' && v !== 'failed') return { image: v, w: v.width, h: v.height };
  if (!v) {
    images.set(key, 'loading');
    getBlob(key)
      .then((b) => (b ? createImageBitmap(b) : Promise.reject()))
      .then((bmp) => images.set(key, bmp), () => images.set(key, 'failed'));
  }
  return null;
}

function video(key: string): HTMLVideoElement | null {
  let el = videos.get(key);
  if (!el) {
    el = document.createElement('video');
    el.muted = true;
    el.playsInline = true;
    el.preload = 'auto';
    el.loop = true;
    videos.set(key, el);
    blobUrl(key).then((u) => u && (el!.src = u));
  }
  return el;
}

/**
 * A SourceFor for the preview. `playing` tells whether the voice is playing; videos play along with it and are
 * nudged back when they drift, and are seeked frame by frame when paused.
 */
export function previewSources(scene: Scene, playing: () => boolean): SourceFor {
  return (beat, localT) => {
    const v = scene.beats[beat]?.visual;
    if (!v || v.kind !== 'media') return null;
    if (!v.video) return image(v.key);
    const el = video(v.key);
    if (!el || el.readyState < 2) return null;
    const want = el.duration ? localT % el.duration : localT;
    for (const [k, other] of videos) if (k !== v.key && !other.paused) other.pause();
    if (playing()) {
      if (el.paused) void el.play().catch(() => undefined);
      if (Math.abs(el.currentTime - want) > 0.3) el.currentTime = want;
    } else {
      if (!el.paused) el.pause();
      if (Math.abs(el.currentTime - want) > 0.04) el.currentTime = want;
    }
    return { image: el, w: el.videoWidth, h: el.videoHeight };
  };
}

export function pauseAllVideos() {
  for (const el of videos.values()) el.pause();
}

/** Reads a dropped file's size, so the scene can choose between filling the frame and the blurred fit. */
export async function mediaSize(file: Blob): Promise<{ width: number; height: number }> {
  if (file.type.startsWith('image/')) {
    const b = await createImageBitmap(file);
    const s = { width: b.width, height: b.height };
    b.close();
    return s;
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const el = document.createElement('video');
      el.preload = 'metadata';
      el.muted = true;
      el.onloadedmetadata = () => resolve({ width: el.videoWidth, height: el.videoHeight });
      el.onerror = () => reject(new Error('This browser cannot play that video. Try an MP4 (H.264) or WebM file.'));
      el.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
