// Draws one frame of a reel at 1080x1920. Used by the live preview and by the exporter, so what you see
// is what you get. Nothing here touches the DOM except the canvas it is given.
import type { PaintId, Style, TemplateId } from '../lib/reel.ts';
import type { CapGroup } from './captions.ts';

export const W = 1080;
export const H = 1920;

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Source {
  image: CanvasImageSource;
  w: number;
  h: number;
}

export interface SceneBeat {
  start: number;
  end: number;
  visual:
    | { kind: 'paint'; paint: PaintId }
    /** continuous: one clip under the whole reel, played on from beat to beat instead of restarting */
    | { kind: 'media'; key: string; w: number; h: number; video: boolean; continuous: boolean };
}

export interface Scene {
  duration: number;
  beats: SceneBeat[];
  groups: CapGroup[];
  hook: string | null;
  style: Style;
  watermark: boolean;
}

/** Gives the picture for a media beat at a time inside that beat, or null while it is loading. */
export type SourceFor = (beat: number, localT: number) => Source | null;

const FONT = {
  display: '"Bricolage Grotesque Variable", "Arial Black", sans-serif',
  sans: '"Instrument Sans", system-ui, sans-serif',
  serif: '"Instrument Serif", Georgia, serif',
};

const INK = '#141210';
const PAPER = '#F4EFE6';

export interface Template {
  id: TemplateId;
  name: string;
  /** what it is good for, shown in the Style step */
  blurb: string;
  maxWords: number;
  pro: boolean;
}

export const TEMPLATES: Template[] = [
  { id: 'pop', name: 'Pop', blurb: 'Three words at a time, the spoken one pops. The classic for facts and lists.', maxWords: 3, pro: false },
  { id: 'karaoke', name: 'Karaoke', blurb: 'A full phrase that fills in as you speak. Good for stories.', maxWords: 6, pro: false },
  { id: 'boxed', name: 'Sticker', blurb: 'One word on a tilted sticker. Loud, fast, built for hooks.', maxWords: 1, pro: true },
  { id: 'serif', name: 'Story', blurb: 'Italic serif that fades in. Quiet, for quotes and essays.', maxWords: 5, pro: true },
  { id: 'minimal', name: 'Subtitle', blurb: 'Plain sentence on a dark strip. For tutorials and long lines.', maxWords: 7, pro: false },
];

export const ensureFonts = () =>
  Promise.all([
    document.fonts.load(`800 100px ${FONT.display}`),
    document.fonts.load(`700 100px ${FONT.display}`),
    document.fonts.load(`600 60px ${FONT.sans}`),
    document.fonts.load(`italic 400 90px ${FONT.serif}`),
  ]).catch(() => undefined);

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x: number) => 1 - (1 - x) ** 3;

export function drawFrame(g: Ctx, scene: Scene, t: number, sourceFor: SourceFor) {
  g.save();
  g.clearRect(0, 0, W, H);
  const bi = scene.beats.findIndex((b) => t >= b.start && t < b.end);
  const beatIndex = bi >= 0 ? bi : scene.beats.length - 1;
  const beat = scene.beats[beatIndex];

  if (beat) drawVisual(g, scene, beatIndex, beat, t, sourceFor);
  else paint(g, 'ink');

  const hookOn = !!scene.hook && scene.style.hookCard && scene.beats[0] && t < Math.min(scene.beats[0].end, 2.6);
  if (hookOn) drawHook(g, scene.hook!, t);

  const group = scene.groups.find((x) => t >= x.start && t < x.end);
  if (group && !(hookOn && group.beat === 0)) drawCaption(g, scene.style, group, t);

  if (scene.watermark) drawWatermark(g);
  g.restore();
}

// ---------- pictures ----------

function drawVisual(g: Ctx, scene: Scene, index: number, beat: SceneBeat, t: number, sourceFor: SourceFor) {
  const v = beat.visual;
  if (v.kind === 'paint') return paint(g, v.paint);
  const src = sourceFor(index, v.continuous ? t : t - beat.start);
  if (!src) return paint(g, 'ink');
  const p = clamp((t - beat.start) / Math.max(0.1, beat.end - beat.start));
  const zoom = scene.style.motion && !v.continuous ? 1 + 0.08 * easeOut(p) : 1;
  const tall = src.w / src.h <= 0.8;

  if (tall) {
    cover(g, src, zoom, index % 2 ? 0.45 : 0.55);
  } else {
    // a wide picture: blurred copy behind, the whole picture across the middle
    blurFill(g, src);
    const w = W * zoom;
    const h = (w * src.h) / src.w;
    g.drawImage(src.image, (W - w) / 2, (H - h) / 2 - 120, w, h);
  }
  // keep captions readable on bright pictures
  const shade = g.createLinearGradient(0, H * 0.5, 0, H);
  shade.addColorStop(0, 'rgba(20,18,16,0)');
  shade.addColorStop(1, 'rgba(20,18,16,0.5)');
  g.fillStyle = shade;
  g.fillRect(0, H * 0.5, W, H * 0.5);
}

function cover(g: Ctx, s: Source, zoom: number, focusX: number) {
  const scale = Math.max(W / s.w, H / s.h) * zoom;
  const w = s.w * scale, h = s.h * scale;
  g.drawImage(s.image, (W - w) * focusX, (H - h) / 2, w, h);
}

let small: OffscreenCanvas | null = null;
function blurFill(g: Ctx, s: Source) {
  // a cheap blur that works in every browser: draw tiny, then scale up with smoothing
  small ??= new OffscreenCanvas(27, 48);
  const sg = small.getContext('2d')!;
  const scale = Math.max(27 / s.w, 48 / s.h);
  sg.drawImage(s.image, (27 - s.w * scale) / 2, (48 - s.h * scale) / 2, s.w * scale, s.h * scale);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, -40, -40, W + 80, H + 80);
  g.fillStyle = 'rgba(20,18,16,0.35)';
  g.fillRect(0, 0, W, H);
}

const PAINT_COLOURS: Record<PaintId, string> = {
  ink: INK,
  flare: '#FF5A1F',
  sun: '#FFD23F',
  sea: '#12355B',
  paper: PAPER,
  grid: PAPER,
};

export function paint(g: Ctx, id: PaintId) {
  g.fillStyle = PAINT_COLOURS[id];
  g.fillRect(0, 0, W, H);
  if (id === 'grid') {
    g.strokeStyle = 'rgba(20,18,16,0.12)';
    g.lineWidth = 2;
    for (let x = 60; x < W; x += 120) line(g, x, 0, x, H);
    for (let y = 60; y < H; y += 120) line(g, 0, y, W, y);
  }
}

const line = (g: Ctx, a: number, b: number, c: number, d: number) => {
  g.beginPath();
  g.moveTo(a, b);
  g.lineTo(c, d);
  g.stroke();
};

// ---------- hook card ----------

function drawHook(g: Ctx, text: string, t: number) {
  // fully there on the first frame, which platforms often use as the cover; a small settle after that
  const k = 1 - 0.04 * Math.sin(Math.PI * clamp(t / 0.3));
  g.save();
  g.translate(W / 2, H * 0.24);
  g.rotate((-2.2 * Math.PI) / 180);
  g.scale(k, k);
  g.font = `800 92px ${FONT.display}`;
  const lines = wrap(g, text, 820);
  const lh = 96;
  const bw = Math.min(940, Math.max(...lines.map((l) => g.measureText(l).width)) + 96);
  const bh = lines.length * lh + 72;
  g.fillStyle = INK;
  roundRect(g, -bw / 2 + 10, -bh / 2 + 10, bw, bh, 28);
  g.fill();
  g.fillStyle = PAPER;
  roundRect(g, -bw / 2, -bh / 2, bw, bh, 28);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, 0, -((lines.length - 1) * lh) / 2 + i * lh + 4));
  g.restore();
}

// ---------- captions ----------

interface Placed {
  text: string;
  x: number;
  y: number;
  w: number;
  i: number;
}

/** Lays words out in centred lines no wider than maxW, returns their centres. */
function layout(g: Ctx, words: string[], maxW: number, lh: number, cy: number): Placed[] {
  const space = g.measureText(' ').width;
  const lines: { items: { text: string; w: number; i: number }[]; w: number }[] = [];
  let cur: { items: { text: string; w: number; i: number }[]; w: number } = { items: [], w: 0 };
  words.forEach((text, i) => {
    const w = g.measureText(text).width;
    const add = cur.items.length ? space + w : w;
    if (cur.items.length && cur.w + add > maxW) {
      lines.push(cur);
      cur = { items: [], w: 0 };
    }
    cur.w += cur.items.length ? space + w : w;
    cur.items.push({ text, w, i });
  });
  if (cur.items.length) lines.push(cur);
  const out: Placed[] = [];
  const top = cy - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, li) => {
    let x = (W - l.w) / 2;
    for (const it of l.items) {
      out.push({ text: it.text, x: x + it.w / 2, y: top + li * lh, w: it.w, i: it.i });
      x += it.w + space;
    }
  });
  return out;
}

function drawCaption(g: Ctx, style: Style, group: CapGroup, t: number) {
  const cy = H * style.captionY;
  const accent = style.accent;
  const active = group.words.findIndex((w) => t >= w.start && t < w.end);
  const spoken = (i: number) => t >= group.words[i].start;
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';

  switch (style.template) {
    case 'pop': {
      g.font = `800 104px ${FONT.display}`;
      const placed = layout(g, group.words.map((w) => w.text.toUpperCase()), 920, 112, cy);
      for (const p of placed) {
        const w = group.words[p.i];
        const pop = p.i === active ? 1 + 0.14 * (1 - easeOut(clamp((t - w.start) / 0.14))) : 1;
        g.save();
        g.translate(p.x, p.y);
        g.scale(pop, pop);
        g.lineWidth = 16;
        g.strokeStyle = INK;
        g.strokeText(p.text, 0, 0);
        g.fillStyle = p.i === active || w.emphasis ? accent : '#FFFFFF';
        g.fillText(p.text, 0, 0);
        g.restore();
      }
      break;
    }
    case 'karaoke': {
      g.font = `700 80px ${FONT.display}`;
      const placed = layout(g, group.words.map((w) => w.text), 900, 92, cy);
      for (const p of placed) {
        g.lineWidth = 12;
        g.strokeStyle = INK;
        g.strokeText(p.text, p.x, p.y);
        g.fillStyle = spoken(p.i) ? accent : '#FFFFFF';
        g.fillText(p.text, p.x, p.y);
      }
      break;
    }
    case 'boxed': {
      const w = group.words[0];
      const k = easeOut(clamp((t - w.start) / 0.12));
      g.font = `800 150px ${FONT.display}`;
      const text = w.text.toUpperCase().replace(/[.,!?;:]+$/, '');
      const tw = Math.min(960, g.measureText(text).width);
      const n = group.words[0].start * 7;
      g.translate(W / 2, cy);
      g.rotate((((Math.floor(n) % 2) ? 2.5 : -2.5) * Math.PI) / 180);
      g.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
      g.fillStyle = INK;
      roundRect(g, -tw / 2 - 40 + 12, -100 + 12, tw + 80, 200, 26);
      g.fill();
      g.fillStyle = w.emphasis ? '#FFFFFF' : accent;
      roundRect(g, -tw / 2 - 40, -100, tw + 80, 200, 26);
      g.fill();
      g.lineWidth = 6;
      g.strokeStyle = INK;
      g.stroke();
      g.fillStyle = INK;
      g.fillText(text, 0, 8, 960);
      break;
    }
    case 'serif': {
      g.font = `italic 400 100px ${FONT.serif}`;
      g.globalAlpha = easeOut(clamp((t - group.start) / 0.2));
      const placed = layout(g, group.words.map((w) => w.text), 900, 108, cy);
      // a soft dark band behind the words: thin serif type gets lost on bright or busy pictures
      const top = Math.min(...placed.map((p) => p.y)) - 150;
      const bottom = Math.max(...placed.map((p) => p.y)) + 150;
      const band = g.createLinearGradient(0, top, 0, bottom);
      band.addColorStop(0, 'rgba(12,10,8,0)');
      band.addColorStop(0.5, 'rgba(12,10,8,0.5)');
      band.addColorStop(1, 'rgba(12,10,8,0)');
      g.fillStyle = band;
      g.fillRect(0, top, W, bottom - top);
      g.shadowColor = 'rgba(0,0,0,0.7)';
      g.shadowBlur = 28;
      for (const p of placed) {
        g.fillStyle = group.words[p.i].emphasis ? accent : '#FFFFFF';
        g.fillText(p.text, p.x, p.y);
      }
      break;
    }
    case 'minimal': {
      g.font = `600 56px ${FONT.sans}`;
      const placed = layout(g, group.words.map((w) => w.text), 880, 70, cy);
      const lines = new Set(placed.map((p) => p.y)).size;
      const width = Math.min(960, Math.max(...placed.map((p) => p.x + p.w / 2)) - Math.min(...placed.map((p) => p.x - p.w / 2)) + 64);
      g.fillStyle = 'rgba(20,18,16,0.84)';
      roundRect(g, (W - width) / 2, cy - (lines * 70) / 2 - 20, width, lines * 70 + 40, 18);
      g.fill();
      for (const p of placed) {
        g.fillStyle = '#FFFFFF';
        g.fillText(p.text, p.x, p.y + 2);
        if (p.i === active) {
          g.fillStyle = accent;
          g.fillRect(p.x - p.w / 2, p.y + 34, p.w, 6);
        }
      }
      break;
    }
  }
  g.restore();
}

function drawWatermark(g: Ctx) {
  g.save();
  g.font = `600 30px ${FONT.sans}`;
  const text = 'Made with Say Reels';
  const w = g.measureText(text).width + 40;
  g.globalAlpha = 0.85;
  g.fillStyle = INK;
  roundRect(g, (W - w) / 2, 96, w, 52, 26);
  g.fill();
  g.fillStyle = PAPER;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, W / 2, 123);
  g.restore();
}

// ---------- helpers ----------

function wrap(g: Ctx, text: string, maxW: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(/\s+/)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && g.measureText(next).width > maxW) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

function roundRect(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
