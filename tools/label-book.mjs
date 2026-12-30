// Writes the Maths and Reasoning labels of the 2025 papers. Lines of the other subjects are kept.
// The type comes from book-types.list (set by hand) or from the wording; the difficulty is the usual one of that type in 2026.
// Usage: node label-book.mjs
import fs from 'node:fs';
import { classifyMaths } from './classify-maths.mjs';
import { classifyReasoning } from './classify-reasoning.mjs';

const rows = file => fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('|'));
const byHand = new Map(rows('labels/book-types.list')), damaged = new Set(rows('labels/damaged.list').map(([id]) => id.trim()));
const types = new Set(rows('labels/types.list').map(([code]) => code)), files = fs.readdirSync('labels').filter(f => f.endsWith('.txt'));

const levels = {}; // type code -> how often each difficulty was given in 2026
for (const f of files.filter(f => f.startsWith('2026-08'))) for (const [, code, level, more] of rows(`labels/${f}`)) if (!more && types.has(code)) { levels[code] ??= {}; levels[code][level] = (levels[code][level] || 0) + 1; }
const usual = code => levels[code] ? Object.entries(levels[code]).sort((a, b) => b[1] - a[1])[0][0] : 'medium';

let written = 0;
for (const f of fs.readdirSync('work').filter(f => /^20\d\d-\d\d-\d\d-s\d\.json$/.test(f))) {
  const paper = JSON.parse(fs.readFileSync(`work/${f}`));
  if (!paper.set) continue; // only the papers of the 2025 book have a set number
  const file = `labels/${paper.id}.txt`, lines = new Map();
  if (fs.existsSync(file)) for (const row of rows(file)) lines.set(+row[0], row.join('|'));
  paper.questions.forEach((q, i) => {
    if (!['Maths', 'Reasoning'].includes(q.subject) || damaged.has(q.id)) return;
    const code = byHand.get(q.id) ?? (q.subject === 'Maths' ? classifyMaths(q) : classifyReasoning(q));
    if (!types.has(code)) { console.log(`${q.id}: unknown type ${code}: ${q.question.slice(0, 100)}`); return; }
    lines.set(i + 1, `${i + 1}|${code}|${usual(code)}`); written++;
  });
  fs.writeFileSync(file, [...lines].sort((a, b) => a[0] - b[0]).map(l => l[1]).join('\n') + '\n');
}
console.log(`${written} labels written`);
