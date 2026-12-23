// Turns a saved reel into the Scene the renderer draws.
import { beatTimes } from '../lib/align.ts';
import type { PaintId, Reel, Visual } from '../lib/reel.ts';
import type { ParsedScript } from '../lib/script.ts';
import { groupWords } from './captions.ts';
import { TEMPLATES, type Scene, type SceneBeat } from './scene.ts';

const FALLBACK: PaintId[] = ['ink', 'sea', 'ink', 'flare'];

export function buildScene(reel: Reel, parsed: ParsedScript, opts: { watermark: boolean; previewDuration?: number }): Scene | null {
  if (!parsed.beats.length) return null;
  const duration = reel.voice?.durationSec ?? opts.previewDuration ?? parsed.estimatedSec;
  const timed = reel.timing?.words.length === parsed.words.length ? reel.timing.words : null;
  const words = timed ?? evenTimes(parsed, duration);
  const times = beatTimes(parsed, words, duration);
  const template = TEMPLATES.find((t) => t.id === reel.style.template) ?? TEMPLATES[0];

  const beats: SceneBeat[] = parsed.beats.map((_, i) => {
    const own = reel.visuals[i];
    const bg = reel.background;
    return { ...times[i], visual: toSceneVisual(own ?? bg ?? null, !own && !!bg, FALLBACK[i % FALLBACK.length]) };
  });

  return {
    duration,
    beats,
    groups: groupWords(parsed, words, template.maxWords),
    hook: parsed.beats[0].text,
    style: reel.style,
    watermark: opts.watermark,
  };
}

function toSceneVisual(v: Visual | null, continuous: boolean, fallback: PaintId): SceneBeat['visual'] {
  if (!v) return { kind: 'paint', paint: fallback };
  if (v.kind === 'paint') return v;
  return { kind: 'media', key: v.blob, w: v.width, h: v.height, video: v.mime.startsWith('video/'), continuous };
}

/** Before there is any timing: words spread across the estimated length, for the preview only. */
function evenTimes(parsed: ParsedScript, duration: number) {
  const per = duration / Math.max(1, parsed.words.length);
  return parsed.words.map((_, i) => ({ i, start: i * per, end: (i + 1) * per - 0.02 }));
}
