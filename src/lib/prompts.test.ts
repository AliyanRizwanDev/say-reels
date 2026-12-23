import { describe, expect, it } from 'vitest';
import { extractScript, ideaPrompt, SCRIPT_RULES, scriptPrompt } from './prompts.ts';
import { parseScript } from './script.ts';

describe('extractScript', () => {
  it('takes the last code block from a two-part answer', () => {
    const answer = 'PART A: NOTES\n- hooks...\n```\nnot this\n```\nPART B\n```text\n[excited] Line one.\nLine *two*.\n```\n';
    expect(extractScript(answer)).toBe('[excited] Line one.\nLine *two*.');
  });

  it('removes line numbers and bullets a chatbot added', () => {
    expect(extractScript('1. First line.\n2) Second line.\n- Third line.')).toBe('First line.\nSecond line.\nThird line.');
  });

  it('keeps plain pasted text as it is', () => {
    expect(extractScript('  Just a line.\n\nAnother.  ')).toBe('Just a line.\n\nAnother.');
  });

  it('gives a script the parser accepts', () => {
    const s = parseScript(extractScript('```\n[curious] Why do cats knead?\nIt started when they were kittens.\n```'));
    expect(s.beats).toHaveLength(2);
    expect(s.notes.filter((n) => n.level === 'error')).toEqual([]);
  });
});

describe('prompts', () => {
  it('puts every rule into the script prompt with the word range', () => {
    const p = scriptPrompt({ idea: 'Why cats knead', platform: 'TikTok', seconds: 30, tone: '' });
    for (const r of SCRIPT_RULES) expect(p).toContain(r.title);
    expect(p).toContain('62 to 78 words');
    expect(p).toContain('Why cats knead');
  });

  it('asks for research and handles an empty niche', () => {
    const p = ideaPrompt({ niche: '', platform: 'Instagram Reels', audience: '' });
    expect(p).toContain('last 30 days');
    expect(p).toContain('suggest three niches');
  });
});
