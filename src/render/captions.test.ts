import { describe, expect, it } from 'vitest';
import { spreadTiming } from '../lib/align.ts';
import { parseScript } from '../lib/script.ts';
import { groupAt, groupWords } from './captions.ts';

describe('groupWords', () => {
  const s = parseScript('One two three four five, six.\nSeven eight');
  const t = spreadTiming(s, 6);

  it('breaks at the size limit, at punctuation and at the end of a line', () => {
    const g = groupWords(s, t, 3).map((x) => x.words.map((w) => w.text).join(' '));
    expect(g).toEqual(['One two three', 'four five,', 'six.', 'Seven eight']);
  });

  it('keeps a group on screen until the next one starts', () => {
    const g = groupWords(s, t, 3);
    for (let i = 0; i < g.length - 1; i++) expect(g[i].end).toBe(g[i + 1].start);
    expect(groupAt(g, g[1].start + 0.01)).toBe(g[1]);
  });

  it('breaks before a long pause', () => {
    const p = parseScript('Wait for it now');
    const timing = [
      { i: 0, start: 0, end: 0.3 },
      { i: 1, start: 0.3, end: 0.5 },
      { i: 2, start: 1.5, end: 1.8 },
      { i: 3, start: 1.8, end: 2 },
    ];
    expect(groupWords(p, timing, 4).map((x) => x.words.length)).toEqual([2, 2]);
  });
});
