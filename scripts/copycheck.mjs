// npm run copycheck: flags filler words, emoji, em dashes and exclamation marks in interface text and docs.
// The product's copy should sound like a person wrote it for one reader. Exits 1 on any hit.
// Usage: node scripts/copycheck.mjs [files...]   (no files = src/**/*.tsx, README.md, docs/*.md)
import { globSync, readFileSync } from 'node:fs';

const BANNED = [
  'delve', 'tapestry', 'testament', 'pivotal', 'vibrant', 'seamless', 'seamlessly', 'robust',
  'leverage', 'unlock', 'unleash', 'supercharge', 'elevate', 'game-changer', 'cutting-edge',
  'revolutionize', 'effortlessly', 'empower', 'harness', 'in today\'s', 'landscape of',
];
const EMOJI = /\p{Extended_Pictographic}/u;

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [...globSync('src/**/*.tsx'), 'README.md', ...globSync('docs/*.md')];

// Only look at text a reader sees: JSX text and string literals in .tsx, prose lines in Markdown.
function chunks(file, text) {
  const out = [];
  const lines = text.split('\n');
  if (file.endsWith('.md')) {
    let fenced = false;
    lines.forEach((l, i) => {
      if (l.startsWith('```')) fenced = !fenced;
      else if (!fenced) out.push({ line: i + 1, text: l.replace(/!\[/g, '').replace(/`[^`]*`/g, '') });
    });
    return out;
  }
  lines.forEach((l, i) => {
    const jsxText = [...l.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]);
    const strings = [...l.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]);
    for (const t of [...jsxText, ...strings]) if (/[a-z]{3,}\s/i.test(t)) out.push({ line: i + 1, text: t });
  });
  return out;
}

let hits = 0;
for (const file of files) {
  for (const { line, text } of chunks(file, readFileSync(file, 'utf8'))) {
    const problems = [];
    for (const w of BANNED) if (new RegExp(`\\b${w}\\b`, 'i').test(text)) problems.push(`"${w}"`);
    if (text.includes('\u2014')) problems.push('em dash');
    if (EMOJI.test(text)) problems.push('emoji');
    if (/[a-z]!(\s|$)/i.test(text)) problems.push('exclamation mark');
    for (const p of problems) {
      hits++;
      console.log(`${file}:${line}  ${p}  ${text.trim().slice(0, 90)}`);
    }
  }
}
if (hits) {
  console.log(`\n${hits} copy problem${hits === 1 ? '' : 's'}. See docs/DESIGN.md, Words.`);
  process.exit(1);
}
console.log(`copycheck: ${files.length} files clean`);
