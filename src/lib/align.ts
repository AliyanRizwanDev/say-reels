// Timing for every script word.
//
// The transcript is only used for *when* words were said; the captions always show the script as written.
// So recognition mistakes ("two" for "too", a misheard name) do not matter as long as most words line up.
import { normalize, type ParsedScript } from './script.ts';
import type { WordTime } from './reel.ts';

export interface HeardWord {
  text: string;
  start: number;
  end: number;
}

/** How alike two normalized words are, 0 to 1. Numbers written as digits still match their spoken form loosely. */
function similar(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  if (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))) return 0.8;
  // shared letters in order, as a share of the longer word
  const m = a.length, n = b.length;
  let prev = new Array(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    const row = [0];
    for (let j = 1; j <= n; j++) row[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1]);
    prev = row;
  }
  const score = prev[n] / Math.max(m, n);
  return score >= 0.6 ? score * 0.8 : 0;
}

/**
 * Aligns heard words to script words (global alignment, gaps allowed on both sides), then fills the words that
 * were not matched by spreading them between their matched neighbours.
 */
export function alignTranscript(parsed: ParsedScript, heard: HeardWord[], duration: number): { words: WordTime[]; matched: number } {
  const S = parsed.words.map((w) => w.norm);
  const H = heard
    .map((h) => ({ start: Math.min(h.start, duration), end: Math.min(h.end, duration), norm: normalize(h.text) }))
    .filter((h) => h.norm);
  const m = S.length, n = H.length;
  if (!m) return { words: [], matched: 0 };

  const GAP = -0.4;
  const score: Float32Array[] = Array.from({ length: m + 1 }, () => new Float32Array(n + 1));
  const move: Uint8Array[] = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1)); // 0 diag, 1 skip script, 2 skip heard
  for (let i = 1; i <= m; i++) (score[i][0] = i * GAP), (move[i][0] = 1);
  for (let j = 1; j <= n; j++) (score[0][j] = j * GAP), (move[0][j] = 2);
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const sim = similar(S[i - 1], H[j - 1].norm);
      const d = score[i - 1][j - 1] + (sim > 0 ? sim : -0.6);
      const u = score[i - 1][j] + GAP;
      const l = score[i][j - 1] + GAP;
      if (d >= u && d >= l) (score[i][j] = d), (move[i][j] = 0);
      else if (u >= l) (score[i][j] = u), (move[i][j] = 1);
      else (score[i][j] = l), (move[i][j] = 2);
    }

  const at: ({ start: number; end: number } | null)[] = new Array(m).fill(null);
  let matched = 0;
  for (let i = m, j = n; i > 0 || j > 0; ) {
    const mv = move[i][j];
    if (i > 0 && j > 0 && mv === 0) {
      if (similar(S[i - 1], H[j - 1].norm) > 0) {
        at[i - 1] = { start: H[j - 1].start, end: H[j - 1].end };
        matched++;
      }
      i--, j--;
    } else if (i > 0 && (mv === 1 || j === 0)) i--;
    else j--;
  }

  return { words: fillGaps(parsed, at, duration), matched: matched / m };
}

/** Gives unmatched words times between their matched neighbours, weighted by word length. */
function fillGaps(parsed: ParsedScript, at: ({ start: number; end: number } | null)[], duration: number): WordTime[] {
  const out: WordTime[] = at.map((t, i) => ({ i, start: t?.start ?? -1, end: t?.end ?? -1 }));
  let i = 0;
  while (i < out.length) {
    if (out[i].start >= 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < out.length && out[j].start < 0) j++;
    const from = i > 0 ? out[i - 1].end : Math.min(0.15, duration);
    const to = j < out.length ? out[j].start : Math.max(from, duration - 0.2);
    spread(parsed, out, i, j, from, Math.max(from, to));
    i = j;
  }
  // words must not overlap or run backwards
  for (let k = 1; k < out.length; k++) {
    if (out[k].start < out[k - 1].end) out[k].start = out[k - 1].end;
    if (out[k].end < out[k].start) out[k].end = out[k].start;
  }
  return out;
}

function spread(parsed: ParsedScript, out: WordTime[], a: number, b: number, from: number, to: number) {
  const weights = parsed.words.slice(a, b).map((w) => 1 + w.norm.length);
  const total = weights.reduce((x, y) => x + y, 0);
  let t = from;
  for (let k = a; k < b; k++) {
    const d = ((to - from) * weights[k - a]) / total;
    out[k] = { i: k, start: t, end: t + d * 0.92 };
    t += d;
  }
}

/**
 * Timing without recognition: from the line marks taken while recording, or across the whole voice.
 * Good enough for one picture per line; captions may drift inside a line.
 */
export function spreadTiming(parsed: ParsedScript, duration: number, marks?: number[]): WordTime[] {
  const out: WordTime[] = parsed.words.map((_, i) => ({ i, start: 0, end: 0 }));
  if (marks && marks.length === parsed.beats.length) {
    let k = 0;
    parsed.beats.forEach((b, bi) => {
      const from = Math.max(marks[bi], bi === 0 ? 0.15 : marks[bi]);
      const to = bi + 1 < marks.length ? marks[bi + 1] - 0.1 : duration - 0.2;
      spread(parsed, out, k, k + b.words.length, from, Math.max(from + 0.2, to));
      k += b.words.length;
    });
    return out;
  }
  spread(parsed, out, 0, out.length, Math.min(0.15, duration), Math.max(0.2, duration - 0.2));
  return out;
}

/** Start and end of each beat, from its words. The first beat starts at 0, the last ends with the voice. */
export function beatTimes(parsed: ParsedScript, words: WordTime[], duration: number): { start: number; end: number }[] {
  let k = 0;
  const raw = parsed.beats.map((b) => {
    const first = words[k], last = words[k + b.words.length - 1];
    k += b.words.length;
    return { start: first?.start ?? 0, end: last?.end ?? 0 };
  });
  return raw.map((r, i) => ({
    start: i === 0 ? 0 : r.start,
    end: i + 1 < raw.length ? raw[i + 1].start : Math.max(duration, r.end),
  }));
}
