import { describe, expect, it } from 'vitest';
import { parseScript, SAMPLE_SCRIPT } from '../lib/script.ts';
import { choose, rank } from './pick.ts';
import { contentWords, queryFor, topicOf } from './query.ts';
import type { Candidate } from './sources.ts';

describe('queries', () => {
  const s = parseScript(SAMPLE_SCRIPT);

  it('finds the topic the script keeps returning to', () => {
    expect(topicOf(parseScript('Cats knead with their paws.\nCats did this as kittens.\nIt calms cats down.'))).toBe('cat');
  });

  it('builds a query from the topic and the line', () => {
    const t = topicOf(s);
    const q = queryFor(s, 1, t);
    expect(q.startsWith(t)).toBe(true);
    expect(q).toMatch(/gills|blood|pump/);
    expect(q.split(' ').length).toBeLessThanOrEqual(3);
  });

  it('takes the subject from the hook, in the singular', () => {
    const s = parseScript(SAMPLE_SCRIPT);
    expect(topicOf(s)).toBe('octopus');
    expect(queryFor(s, 3)).not.toMatch(/rather/);
  });

  it('puts emphasised words first', () => {
    const p = parseScript('Sharks are older than *trees*.');
    expect(queryFor(p, 0, 'sharks')).toBe('sharks trees older');
  });

  it('drops stop words and numbers', () => {
    expect(contentWords('So next time you see 3 of them walking')).toEqual(['walking']);
  });
});

const c = (id: string, w: number, h: number, kind: 'image' | 'video' = 'image'): Candidate => ({
  id, source: 'openverse', kind, thumb: '', full: '', width: w, height: h, title: id, credit: '', licence: 'CC0', page: '',
});

describe('picking', () => {
  it('prefers tall, sharp pictures over wide or small ones', () => {
    const order = rank([c('wide', 1920, 1080), c('small', 300, 500), c('tall', 1080, 1920)], 'any').map((x) => x.c.id);
    expect(order[0]).toBe('tall');
  });

  it('prefers the asked-for kind', () => {
    expect(rank([c('img', 1080, 1920), c('vid', 1080, 1920, 'video')], 'video')[0].c.id).toBe('vid');
  });

  it('never picks a file already used on another line', () => {
    const items = [c('a', 1080, 1920), c('b', 1080, 1920), c('d', 1080, 1920)];
    const used = new Set(['a', 'b']);
    expect(choose(items, 'any', used)?.id).toBe('d');
    expect(choose(items, 'any', new Set(['a', 'b', 'd']))).toBeNull();
  });

  it('takes the best one when the random draw is low', () => {
    expect(choose([c('wide', 1920, 1080), c('tall', 1080, 1920)], 'any', new Set(), () => 0)?.id).toBe('tall');
  });
});
