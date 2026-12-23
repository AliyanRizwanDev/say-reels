import { describe, expect, it } from 'vitest';
import { alignTranscript, beatTimes, spreadTiming } from './align.ts';
import { parseScript } from './script.ts';

const script = parseScript('Octopuses have three hearts.\nTwo pump blood through the gills.');
const heard = [
  ['octopuses', 0.2, 0.8],
  ['have', 0.8, 1.0],
  ['3', 1.0, 1.3],
  ['hearts', 1.3, 1.8],
  ['um', 1.9, 2.0],
  ['to', 2.2, 2.4],
  ['pump', 2.4, 2.7],
  ['blood', 2.7, 3.0],
  ['through', 3.0, 3.2],
  ['the', 3.2, 3.3],
  ['gills', 3.3, 3.8],
].map(([text, start, end]) => ({ text: text as string, start: start as number, end: end as number }));

describe('alignTranscript', () => {
  it('times every script word and skips filler the script does not have', () => {
    const { words, matched } = alignTranscript(script, heard, 4);
    expect(words).toHaveLength(script.wordCount);
    expect(words[0]).toMatchObject({ start: 0.2, end: 0.8 });
    expect(words[3]).toMatchObject({ start: 1.3, end: 1.8 }); // hearts
    expect(words[6].start).toBeCloseTo(2.7); // blood
    expect(matched).toBeGreaterThan(0.75);
  });

  it('fills misheard words between their neighbours, in order', () => {
    const { words } = alignTranscript(script, heard, 4);
    // "three" was heard as "3", "two" as "to": both get times between their neighbours
    expect(words[2].start).toBeGreaterThanOrEqual(words[1].end);
    expect(words[2].end).toBeLessThanOrEqual(words[3].start);
    expect(words[4].start).toBeGreaterThanOrEqual(words[3].end);
    for (let i = 1; i < words.length; i++) expect(words[i].start).toBeGreaterThanOrEqual(words[i - 1].end);
  });

  it('copes with an empty transcript', () => {
    const { words, matched } = alignTranscript(script, [], 4);
    expect(matched).toBe(0);
    expect(words.at(-1)!.end).toBeLessThanOrEqual(4);
  });
});

describe('spreadTiming', () => {
  it('uses the line marks from recording', () => {
    const words = spreadTiming(script, 4, [0, 2]);
    expect(words[3].end).toBeLessThanOrEqual(1.9);
    expect(words[4].start).toBeCloseTo(2);
  });
});

describe('beatTimes', () => {
  it('covers the whole voice without gaps', () => {
    const { words } = alignTranscript(script, heard, 4);
    const t = beatTimes(script, words, 4);
    expect(t[0].start).toBe(0);
    expect(t[0].end).toBe(t[1].start);
    expect(t[1].end).toBe(4);
  });
});
