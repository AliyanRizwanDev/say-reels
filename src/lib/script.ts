// The script: what the creator writes and then reads aloud.
//
//   [excited] Octopuses have *three* hearts.
//   [whisper] And two of them stop when they swim.
//
// One line is one beat: one picture or clip on screen. Square-bracket cues tell the reader how to say the
// line and are never shown in captions. Words between asterisks are emphasised in the captions.

export const CUES = [
  'excited', 'curious', 'surprised', 'serious', 'calm', 'whisper', 'fast', 'slow', 'pause', 'smile', 'laugh', 'sad', 'angry', 'dramatic',
] as const;

export interface ScriptWord {
  /** the word as written, punctuation kept, asterisks removed */
  text: string;
  /** lower case, letters and digits only: what gets matched against the transcript */
  norm: string;
  beat: number;
  emphasis: boolean;
}

export interface Beat {
  index: number;
  /** the line without cues and asterisks, as it appears in captions */
  text: string;
  cues: string[];
  /** 1-based line in the source text, for messages */
  line: number;
  words: ScriptWord[];
}

export interface Note {
  level: 'error' | 'warn' | 'tip';
  line: number | null;
  text: string;
}

export interface ParsedScript {
  beats: Beat[];
  words: ScriptWord[];
  wordCount: number;
  /** read at a natural short-video pace, 2.6 words a second */
  estimatedSec: number;
  notes: Note[];
}

export const WORDS_PER_SEC = 2.6;
const CUE_RE = /\[([^\]]*)\]/g;

export const normalize = (w: string) =>
  w
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

export function parseScript(source: string): ParsedScript {
  const beats: Beat[] = [];
  const notes: Note[] = [];
  const lines = source.replace(/\r\n?/g, '\n').split('\n');

  lines.forEach((raw, i) => {
    const line = i + 1;
    if (!raw.trim()) return;
    const cues: string[] = [];
    for (const m of raw.matchAll(CUE_RE)) {
      const cue = m[1].trim().toLowerCase();
      if (!cue) continue;
      cues.push(cue);
      if (!(CUES as readonly string[]).includes(cue))
        notes.push({ level: 'tip', line, text: `"[${cue}]" is not a built-in cue. It still shows on the teleprompter; captions skip it.` });
    }
    const spoken = raw.replace(CUE_RE, ' ').replace(/\s+/g, ' ').trim();
    if (!spoken) {
      if (cues.length) notes.push({ level: 'warn', line, text: 'This line only has a cue. Put the cue in front of the words it belongs to.' });
      return;
    }
    if ((spoken.match(/\*/g) ?? []).length % 2)
      notes.push({ level: 'error', line, text: 'An asterisk is not closed. Wrap emphasised words like *this*.' });

    const index = beats.length;
    const words: ScriptWord[] = [];
    let inEmphasis = false;
    for (const token of spoken.split(' ')) {
      const opens = token.startsWith('*');
      const closes = token.endsWith('*') && token.length > 1;
      const emphasis = inEmphasis || opens;
      if (opens && !closes) inEmphasis = true;
      if (closes) inEmphasis = false;
      const text = token.replace(/\*/g, '');
      const norm = normalize(text);
      if (!text) continue;
      // a dash or a lone symbol stays with the caption text but is not a spoken word
      if (!norm) {
        if (words.length) words[words.length - 1].text += ` ${text}`;
        continue;
      }
      words.push({ text, norm, beat: index, emphasis });
    }
    beats.push({ index, text: spoken.replace(/\*/g, ''), cues, line, words });
  });

  const words = beats.flatMap((b) => b.words);
  const wordCount = words.length;
  const estimatedSec = Math.round((wordCount / WORDS_PER_SEC) * 10) / 10;

  if (!beats.length) notes.push({ level: 'tip', line: null, text: 'Write one sentence per line. Each line gets its own picture.' });
  else {
    const hook = beats[0];
    if (hook.words.length > 12)
      notes.push({ level: 'warn', line: hook.line, text: `The first line has ${hook.words.length} words. Viewers decide in about two seconds; keep the hook to 12 words or fewer.` });
    if (/^(hi|hey|hello|welcome|today)\b/i.test(hook.text))
      notes.push({ level: 'warn', line: hook.line, text: 'The hook starts with a greeting. Open on the surprising part instead.' });
    if (estimatedSec > 90)
      notes.push({ level: 'error', line: null, text: `About ${Math.round(estimatedSec)} seconds when read. Reels and Shorts work best under 60; the export stops at 90.` });
    else if (estimatedSec > 60)
      notes.push({ level: 'warn', line: null, text: `About ${Math.round(estimatedSec)} seconds when read. Under 60 keeps more viewers to the end.` });
    for (const b of beats)
      if (b.words.length > 28)
        notes.push({ level: 'tip', line: b.line, text: `This line is ${b.words.length} words, about ${Math.round(b.words.length / WORDS_PER_SEC)} seconds on one picture. Split it to keep the screen moving.` });
    if (!beats.some((b) => b.cues.length) && beats.length >= 3)
      notes.push({ level: 'tip', line: null, text: 'Add a cue like [excited] or [whisper] to a line or two. It reminds you to change your voice while reading.' });
  }

  return { beats, words, wordCount, estimatedSec, notes };
}

export const SAMPLE_SCRIPT = `[excited] Octopuses have *three* hearts.
Two of them pump blood through the gills.
[serious] The third one stops beating when they swim.
That is why they would rather crawl than swim.
[curious] So next time you see one walking along the sea floor,
[smile] it is just saving its heart. Follow for more.`;
