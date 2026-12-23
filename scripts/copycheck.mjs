// npm run copycheck: checks interface text and docs for the patterns in Wikipedia's "Signs of AI writing"
// (https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) and the rules in docs/DESIGN.md, Words.
// Exits 1 on any hit. Usage: node scripts/copycheck.mjs [files...]
// (no files = src/**/*.tsx, index.html, README.md, CHANGELOG.md, docs/*.md)
//
// Markdown phrases in "double quotes" are skipped, so a doc can name a pattern without tripping the check.
import { globSync, readFileSync } from 'node:fs';

// Vocabulary from the Wikipedia page's word lists, plus marketing filler.
const WORDS = [
  'additionally', 'align with', 'aligns with', 'boasts', 'bolstered', 'crucial', 'deep dive', 'delve', 'delves',
  'emphasizing', 'emphasising', 'enduring', 'enhance', 'enhances', 'enhancing', 'foster', 'fosters', 'fostering',
  'garner', 'garnered', 'interplay', 'intricate', 'intricacies', 'meticulous', 'meticulously', 'multifaceted',
  'pivotal', 'robust', 'showcase', 'showcases', 'showcasing', 'tapestry', 'testament', 'underscore', 'underscores',
  'valuable', 'vibrant', 'nestled', 'groundbreaking', 'seamless', 'seamlessly', 'leverage', 'unlock', 'unleash',
  'supercharge', 'elevate', 'game-changer', 'cutting-edge', 'revolutionize', 'effortlessly', 'empower', 'harness',
  'serves as', 'stands as', 'functions as', 'commitment to', 'in summary', 'in conclusion', 'to sum up',
  "it's important to note", 'it is important to note', 'worth noting', 'i hope this helps', 'let me know',
  'evolving landscape', 'landscape of', 'key role', 'plays a vital role', 'rich history',
];

const RULES = [
  ['"not just / not only" contrast', /\bnot (just|only|merely)\b/i],
  ['"rather than" contrast', /\brather than\b/i],
  ['"X, not Y" contrast', /,\s+not (a |an |the )?[\w']+[.!]?\s*$/i],
  ['"no X, no Y" slogan', /\bno [\w-]+( [\w-]+)?, no [\w-]+/i],
  ['wrap-up opener', /(^|[.:]\s+)(overall|ultimately|in short),/i],
  ['em dash', /\u2014/],
  ['curly quote', /[\u2018\u2019\u201C\u201D]/],
  ['emoji', /\p{Extended_Pictographic}/u],
];

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [...globSync('src/**/*.tsx'), 'index.html', 'README.md', 'CHANGELOG.md', ...globSync('docs/*.md')];

const hits = [];
const hit = (file, line, rule, text) => hits.push(`${file}:${line}  ${rule}  ${text.trim().slice(0, 100)}`);

function check(file, line, text, kind) {
  const t = kind === 'prose' ? text.replace(/"[^"]*"/g, '""') : text;
  for (const w of WORDS) if (new RegExp(`(^|[^\\w-])${w.replace(/[-]/g, '\\-')}($|[^\\w-])`, 'i').test(t)) hit(file, line, `"${w}"`, text);
  for (const [name, re] of RULES) if (re.test(t)) hit(file, line, name, text);
  if (kind === 'ui' && /[a-z]!(\s|$)/i.test(t)) hit(file, line, 'exclamation mark', text);
}

for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  if (file.endsWith('.md')) {
    let fenced = false;
    lines.forEach((l, i) => {
      if (l.startsWith('```')) return void (fenced = !fenced);
      if (fenced) return;
      const text = l.replace(/`[^`]*`/g, '``').replace(/\]\([^)]*\)/g, ']');
      if (/^\s*([-*]|\d+\.)\s+\*\*[^*]+\*\*/.test(l)) hit(file, i + 1, 'bold label at the start of a list item', l);
      const h = l.match(/^#{1,6}\s+(.*)$/);
      if (h) {
        const big = h[1].split(/\s+/).slice(1).filter((w) => w.length > 3 && /^[A-Z][a-z]/.test(w));
        if (big.length >= 2) hit(file, i + 1, 'Title Case heading (use sentence case)', l);
      }
      check(file, i + 1, text, 'prose');
    });
    continue;
  }
  // .tsx and .html: only text a reader sees, JSX text and string literals that contain words
  lines.forEach((l, i) => {
    const jsxText = [...l.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]);
    const strings = [...l.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]);
    const attrs = [...l.matchAll(/content="([^"]+)"/g)].map((m) => m[1]);
    for (const t of [...jsxText, ...strings, ...attrs]) if (/[a-z]{3,}\s/i.test(t)) check(file, i + 1, t, 'ui');
  });
}

if (hits.length) {
  console.log(hits.join('\n'));
  console.log(`\n${hits.length} copy problem${hits.length === 1 ? '' : 's'}. See docs/DESIGN.md, Words.`);
  process.exit(1);
}
console.log(`copycheck: ${files.length} files clean`);
