// Splits timed script words into the groups shown on screen together.
import type { ParsedScript } from '../lib/script.ts';
import type { WordTime } from '../lib/reel.ts';

export interface CapWord {
  text: string;
  start: number;
  end: number;
  emphasis: boolean;
  beat: number;
}

export interface CapGroup {
  words: CapWord[];
  start: number;
  end: number;
  beat: number;
}

/**
 * Groups of up to `max` words. A group ends at the end of a line, after punctuation that ends a phrase, or before
 * a pause longer than 0.35 s, so captions break where the speaker breaks. A group stays up until the next starts.
 */
export function groupWords(parsed: ParsedScript, timing: WordTime[], max: number): CapGroup[] {
  const words: CapWord[] = parsed.words.map((w, i) => ({
    text: w.text,
    emphasis: w.emphasis,
    beat: w.beat,
    start: timing[i]?.start ?? 0,
    end: timing[i]?.end ?? 0,
  }));
  const groups: CapGroup[] = [];
  let cur: CapWord[] = [];
  const close = () => {
    if (cur.length) groups.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end, beat: cur[0].beat });
    cur = [];
  };
  words.forEach((w, i) => {
    cur.push(w);
    const nx = words[i + 1];
    const phraseEnd = /[.,!?;:]["')\]]?$/.test(w.text);
    if (!nx || nx.beat !== w.beat || cur.length >= max || phraseEnd || nx.start - w.end > 0.35) close();
  });
  // hold each group until the next one starts (short gaps only), so text does not flicker off between phrases
  for (let i = 0; i < groups.length - 1; i++) if (groups[i + 1].start - groups[i].end < 0.6) groups[i].end = groups[i + 1].start;
  return groups;
}

export const groupAt = (groups: CapGroup[], t: number) => groups.find((g) => t >= g.start && t < g.end) ?? null;
