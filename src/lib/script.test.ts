import { describe, expect, it } from 'vitest';
import { parseScript, SAMPLE_SCRIPT } from './script.ts';

describe('parseScript', () => {
  it('makes one beat per non-empty line and keeps cues out of the caption text', () => {
    const s = parseScript('[excited] Hello *big* world.\n\n[whisper] Second line');
    expect(s.beats).toHaveLength(2);
    expect(s.beats[0].text).toBe('Hello big world.');
    expect(s.beats[0].cues).toEqual(['excited']);
    expect(s.beats[1].line).toBe(3);
    expect(s.words.map((w) => w.norm)).toEqual(['hello', 'big', 'world', 'second', 'line']);
  });

  it('marks emphasis across several words', () => {
    const s = parseScript('This is *really very* loud');
    expect(s.words.filter((w) => w.emphasis).map((w) => w.text)).toEqual(['really', 'very']);
  });

  it('reports an unclosed asterisk', () => {
    expect(parseScript('This is *loud').notes.some((n) => n.level === 'error')).toBe(true);
  });

  it('warns about a long hook and a greeting', () => {
    const long = parseScript('Hey guys welcome back to the channel today we are going to talk about octopuses');
    expect(long.notes.filter((n) => n.level === 'warn')).toHaveLength(2);
  });

  it('keeps a dash with the caption but does not count it as a word', () => {
    const s = parseScript('Wait - what');
    expect(s.wordCount).toBe(2);
    expect(s.words[0].text).toBe('Wait -');
  });

  it('estimates reading time', () => {
    const s = parseScript(SAMPLE_SCRIPT);
    expect(s.estimatedSec).toBeGreaterThan(15);
    expect(s.estimatedSec).toBeLessThan(30);
    expect(s.notes.filter((n) => n.level !== 'tip')).toEqual([]);
  });
});
