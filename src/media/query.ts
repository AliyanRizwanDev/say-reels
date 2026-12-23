// Search words for each line of a script, when the chatbot did not give any.
//
// A line alone is often too vague to search ("The third one stops when they swim"), so each query is the
// line's own strongest words plus the reel's topic: the word the script keeps coming back to.
import type { ParsedScript } from '../lib/script.ts';

const STOP = new Set(
  `a about above after again against all almost also am an and any are around as at back be because been before being
  below between both but by can could did do does doing down during each even ever every few for from further get gets
  got had has have having he her here hers him his how i if in into is it its itself just know let like made make many
  me more most much must my never next no nor not now of off on once one only or other our out over own really right
  same say says see she should so some still such than that the their them then there these they thing things think
  this those though through to too under until up us very was way we well were what when where which while who why
  will with would yet you your yours time times people next follow comment comments video reel day days thats dont
  its im youre theyre cant wont isnt arent whats lot lots kind sort maybe actually basically literally nobody somebody
  everyone everything something nothing anything rather along quite pretty enough always often sometimes ago today
  tomorrow yesterday why because first second third fourth fifth last two three four five six seven eight nine ten
  hundred thousand million billion half once twice instead almost already yeah okay`.split(/\s+/),
);

const word = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, '').replace(/'s$/, '').replace(/'/g, '');

/** Content words of a text, in order, without stop words or short words. */
export function contentWords(text: string): string[] {
  return text
    .split(/\s+/)
    .map(word)
    .filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
}

/** Plural to singular, close enough for a search box: octopuses to octopus, stories to story, cats to cat. */
export function singular(w: string): string {
  if (/uses$/.test(w)) return w.slice(0, -2);
  if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + 'y';
  if (/(ches|shes|xes)$/.test(w)) return w.slice(0, -2);
  if (/[^su]s$/.test(w) && w.length > 3) return w.slice(0, -1);
  return w;
}

/**
 * The word the whole script is about. The hook usually names the subject in its first content word, so that
 * wins unless some other word comes back on three or more lines.
 */
export function topicOf(parsed: ParsedScript): string {
  const counts = new Map<string, number>();
  for (const b of parsed.beats)
    for (const w of new Set(contentWords(b.text).map(singular))) counts.set(w, (counts.get(w) ?? 0) + 1);
  let best = '', n = 0;
  for (const [w, c] of counts) if (c > n) (best = w), (n = c);
  const hook = contentWords(parsed.beats[0]?.text ?? '')[0];
  if (n >= 3 || !hook) return best;
  return singular(hook);
}

/** A search query for one line: emphasised words first, then the longest content words, plus the topic. */
export function queryFor(parsed: ParsedScript, beat: number, topic = topicOf(parsed)): string {
  const b = parsed.beats[beat];
  if (!b) return topic;
  const t = singular(topic);
  const emphasised = b.words.filter((w) => w.emphasis).map((w) => word(w.text)).filter((w) => w && !STOP.has(w));
  const rest = contentWords(b.text)
    .filter((w) => singular(w) !== t && !emphasised.includes(w))
    .sort((a, c) => c.length - a.length);
  const picked = [...new Set([...emphasised, ...rest])].filter((w) => singular(w) !== t).slice(0, 2);
  return [topic, ...picked].filter(Boolean).join(' ');
}
