// Script rules and the chatbot prompts built from them.
//
// The rules are shown under the script box and pasted into the script prompt, so the person writing and the
// chatbot work to the same list. The editor's checks (script.ts) test the ones a program can test.
import { CUES, WORDS_PER_SEC } from './script.ts';

export interface Rule {
  title: string;
  detail: string;
}

export const SCRIPT_RULES: Rule[] = [
  { title: 'One line per shot', detail: 'Each line gets its own picture or clip, so put one idea on a line. Keep a line under about 25 words.' },
  {
    title: 'The first line is the hook',
    detail: 'People decide to stay or swipe in about two seconds. Say the surprising part in 12 words or fewer. Do not open with "Hey guys", your name or "today".',
  },
  { title: 'Keep it short', detail: '55 to 80 words reads in 20 to 30 seconds, which is where most reels do best. Stay under 60 seconds.' },
  {
    title: 'Write the way you talk',
    detail: 'Short sentences, everyday words, numbers the way you say them ("three hearts"). The captions show exactly what you write.',
  },
  {
    title: 'Cues in square brackets',
    detail: `A cue tells you how to read the line and never shows on screen. Use one of: ${CUES.map((c) => `[${c}]`).join(' ')}. Two to four in a reel is enough.`,
  },
  { title: 'Asterisks make a word pop', detail: 'Wrap one key word in a line in *asterisks* and it is coloured in the captions. Once or twice per reel.' },
  { title: 'End on something', detail: 'A twist, a question to comment on, or a line that leads back to the first one so the reel loops.' },
];

export type Platform = 'Instagram Reels' | 'TikTok' | 'YouTube Shorts';
export const PLATFORMS: Platform[] = ['Instagram Reels', 'TikTok', 'YouTube Shorts'];
export const LENGTHS = [15, 30, 45, 60] as const;

const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function ideaPrompt(o: { niche: string; platform: Platform; audience: string }): string {
  return `I make faceless short videos for ${o.platform}: my voice over pictures and clips, with captions. I need ideas for my next reels.

MY NICHE: ${o.niche.trim() || '(not decided yet: suggest three niches that suit a faceless voice-over channel, then give the ideas for the strongest one)'}
WHO WATCHES: ${o.audience.trim() || 'people who are curious about this niche, on their phones'}
TODAY: ${today()}

Search the web before you answer, if you can. Look at what is being talked about in this niche in the last 30 days: news, releases, search trends, questions people are asking on Reddit and in comments, and formats that are getting views on ${o.platform}. If you cannot browse, say so on the first line and give ideas that do not depend on recent news.

Then give me 10 reel ideas. For each one:
1. The hook: the first sentence I would say, 12 words or fewer, that makes someone stop scrolling.
2. What the reel says, in two sentences.
3. Why now: the trend, date or event that makes it worth posting this week, with the link where you saw it. Write "evergreen" if it does not depend on timing.
4. Pictures or clips I would need, and where to get them free (for example Pexels or Pixabay) or that I can make myself.
5. Effort: easy, medium or hard.

Rules for the ideas:
- Each idea answers one specific question or makes one specific claim. "5 facts about sleep" is too vague; "Why you wake up at 3 am" is specific.
- Only use facts you can confirm. Mark anything you are unsure of as UNSURE.
- No ideas that need my face, other people's copyrighted clips or music I would have to license.
- Mix the formats: a surprising fact, a myth that is wrong, a quick how-to, a story, a ranking.

End with the three ideas you would make first and one line on why.`;
}

export function scriptPrompt(o: { idea: string; platform: Platform; seconds: number; tone: string }): string {
  const lo = Math.round(o.seconds * WORDS_PER_SEC * 0.8);
  const hi = Math.round(o.seconds * WORDS_PER_SEC);
  return `Write the script for a faceless ${o.platform} video. I read it aloud myself, over pictures and clips, and my app turns each line into a shot with captions that follow my voice word by word.

THE IDEA: ${o.idea.trim() || '(I have not picked one: choose a strong, specific idea in a popular niche and say which one you chose in PART A)'}
LENGTH: about ${o.seconds} seconds, which is ${lo} to ${hi} words.
TONE: ${o.tone.trim() || 'friendly and quick, like telling a friend something surprising'}
TODAY: ${today()}

Check the facts on the web first if you can browse. Use only what you can confirm.

THE SCRIPT RULES (my app checks them)
${SCRIPT_RULES.map((r, i) => `${i + 1}. ${r.title}. ${r.detail}`).join('\n')}

Answer in two parts, in this order, with nothing after PART B.

PART A: NOTES (for me to read)
- Three hooks you considered, and which one you used and why.
- Every fact in the script, marked CONFIRMED (with where you saw it), LIKELY or UNSURE.
- A caption for the post (one or two sentences, the first line repeats the hook) and 3 to 5 hashtags.
- The picture or clip I need for each line, numbered to match the script lines.

PART B: THE SCRIPT (one code block)
Only the script inside one code block, so I can copy it with one click. One line per shot, cues in square brackets, emphasis in asterisks, no line numbers, no headings, no stage directions other than the cues.

Example of the format:
\`\`\`
[excited] Octopuses have *three* hearts.
Two of them pump blood through the gills.
[serious] The third one stops beating when they swim.
That is why they would rather crawl than swim.
\`\`\``;
}

/**
 * The script from a pasted chatbot answer: the contents of the last code block when there is one (PART B comes
 * last), otherwise the text as it is. Line numbers and bullet marks some chatbots add are removed.
 */
export function extractScript(answer: string): string {
  const blocks = [...answer.matchAll(/```[a-z]*\n([\s\S]*?)```/gi)].map((m) => m[1]);
  const body = blocks.length ? blocks[blocks.length - 1] : answer;
  return body
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*\u2022])\s+(?=\S)/, '').trim())
    .filter((l, i, all) => l || (i > 0 && all[i - 1]))
    .join('\n')
    .trim();
}

export const CHATBOTS = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Claude', url: 'https://claude.ai/new' },
  { name: 'Gemini', url: 'https://gemini.google.com/app' },
  { name: 'Perplexity', url: 'https://www.perplexity.ai/' },
];
