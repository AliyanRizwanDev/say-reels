// Choosing one candidate per line.
//
// Each candidate gets a score from how high the search ranked it, how well its shape fits a 9:16 screen, and how
// sharp it will look at 1080 wide. Auto-pick takes one of the top three at random, weighted by score, so running
// it again gives a different but still good set, and never uses the same file on two lines.
import type { Candidate, MediaKind } from './sources.ts';

export function score(c: Candidate, rank: number, total: number, prefer: MediaKind | 'any'): number {
  // search order counts, but the first and the tenth result are often equally on topic
  const relevance = total > 1 ? 1 - (0.5 * rank) / (total - 1) : 1;
  const ratio = c.width && c.height ? c.width / c.height : 1;
  // 9:16 is 0.56. Tall fills the screen; square crops well; wide sits on a blurred copy and reads small.
  const shape = ratio <= 0.8 ? 1 : ratio <= 1.1 ? 0.7 : ratio <= 1.5 ? 0.45 : 0.3;
  const short = Math.min(c.width || 0, c.height || 0);
  const sharp = short >= 1080 ? 1 : short >= 720 ? 0.8 : short >= 480 ? 0.5 : 0.2;
  const kind = prefer === 'any' || prefer === c.kind ? 1 : 0.6;
  // very short clips loop visibly
  const length = c.kind === 'video' && c.duration !== undefined && c.duration < 3 ? 0.6 : 1;
  return (0.35 * relevance + 0.35 * shape + 0.3 * sharp) * kind * length;
}

export function rank(items: Candidate[], prefer: MediaKind | 'any'): { c: Candidate; s: number }[] {
  return items.map((c, i) => ({ c, s: score(c, i, items.length, prefer) })).sort((a, b) => b.s - a.s);
}

/** One candidate from the best three, weighted by score, skipping files already used. */
export function choose(items: Candidate[], prefer: MediaKind | 'any', used: Set<string>, random = Math.random): Candidate | null {
  const top = rank(items, prefer).filter((x) => !used.has(x.c.id)).slice(0, 3);
  if (!top.length) return null;
  const total = top.reduce((a, x) => a + x.s, 0);
  let r = random() * total;
  for (const x of top) if ((r -= x.s) <= 0) return x.c;
  return top[0].c;
}
