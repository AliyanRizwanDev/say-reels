// A reel as it is saved on the device. Media files are kept separately as blobs and referenced by key.

export type TemplateId = 'pop' | 'karaoke' | 'boxed' | 'serif' | 'minimal';

export interface VoiceRef {
  blob: string;
  name: string;
  mime: string;
  durationSec: number;
  source: 'recorded' | 'uploaded';
  /** seconds at which the reader moved to each line while recording; a fallback for timing */
  marks?: number[];
}

export interface WordTime {
  /** index into parseScript(script).words */
  i: number;
  start: number;
  end: number;
}

export interface Timing {
  /** script key the timing was made for; a changed script needs new timing */
  scriptKey: string;
  voiceBlob: string;
  method: 'transcribed' | 'spread';
  words: WordTime[];
  /** how many script words the transcript matched, 0 to 1 */
  matched: number;
}

export type Visual =
  | { kind: 'paint'; paint: PaintId }
  | {
      kind: 'media';
      blob: string;
      mime: string;
      name: string;
      width: number;
      height: number;
      /** for media found by search: the credit its licence asks for (empty when none), and where it came from */
      credit?: string;
      page?: string;
      candidate?: string;
    };

export type PaintId = 'ink' | 'flare' | 'paper' | 'sun' | 'sea' | 'grid';

export interface Style {
  template: TemplateId;
  /** caption colour for the spoken word */
  accent: string;
  /** the first line is shown large as a title card for the first beat */
  hookCard: boolean;
  /** slow push-in on pictures */
  motion: boolean;
  /** 0 to 1, where the caption block sits vertically */
  captionY: number;
}

export interface Reel {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  script: string;
  voice: VoiceRef | null;
  timing: Timing | null;
  /** by beat index */
  visuals: Record<number, Visual>;
  /** under every line that has no picture of its own; a video plays on through the whole reel */
  background?: Visual | null;
  /** title, caption and hashtags for posting, from the chatbot answer or typed in the Export step */
  post?: { title: string; caption: string; hashtags: string };
  /** search words per line for finding pictures; a line without one uses words from the line */
  queries?: Record<number, string>;
  style: Style;
}

export const DEFAULT_STYLE: Style = { template: 'pop', accent: '#FFD23F', hookCard: true, motion: true, captionY: 0.68 };

export function newReel(script = ''): Reel {
  const now = Date.now();
  return {
    id: crypto.randomUUID().slice(0, 8),
    title: 'Untitled reel',
    createdAt: now,
    updatedAt: now,
    script,
    voice: null,
    timing: null,
    visuals: {},
    background: null,
    style: { ...DEFAULT_STYLE },
  };
}

/** A short hash of the spoken words, so timing can tell when the script changed under it. */
export function scriptKey(norms: string[]): string {
  let h = 2166136261;
  const s = norms.join(' ');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16).padStart(8, '0');
}

export const PAINTS: { id: PaintId; name: string }[] = [
  { id: 'ink', name: 'Ink' },
  { id: 'flare', name: 'Flare' },
  { id: 'sun', name: 'Sun' },
  { id: 'sea', name: 'Sea' },
  { id: 'paper', name: 'Paper' },
  { id: 'grid', name: 'Grid' },
];
