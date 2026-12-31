// Reads a book (one PDF with many papers) and writes one work file per paper, like extract.mjs does.
// Usage: node extract-book.mjs book.pdf [set numbers, like 9,10]   ->   work/<date>-s<shift>.json
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { joinBookWords, joinSplitWords } from './spaces.mjs';

const [, , file, only] = process.argv, PARTS = 6;
const places = JSON.parse(fs.readFileSync(`work/layout-${path.basename(file, '.pdf')}.json`)), PAGES = places.at(-1).page;
const run = promisify(execFile), size = Math.ceil(PAGES / PARTS);
const raw = (await Promise.all(Array.from({ length: PARTS }, (_, i) =>
  run('pdftotext', ['-raw', '-f', i * size + 1, '-l', Math.min(PAGES, (i + 1) * size), '-enc', 'UTF-8', file, '-'].map(String), { encoding: 'utf8', maxBuffer: 1e8 })))).map(r => r.stdout).join('\n');

const layout = new Map(places.map(q => [`${q.set}-${q.n}`, q]));
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', DOWN = '₀₁₂₃₄₅₆₇₈₉';
const script = (s, up) => {
  const out = [...s].map(c => /\d/.test(c) ? (up ? UP : DOWN)[c] : /[-−–]/.test(c) ? (up ? '⁻' : '₋') : c === '+' ? (up ? '⁺' : '₊') : null);
  return out.includes(null) ? (up ? `^(${s})` : `_(${s})`) : out.join('');
};
const known = JSON.parse(fs.readFileSync('../data/questions.json')).questions.flatMap(q => [q.question, ...q.options]).join(' ');
const clean = raw.replace(/\r/g, '').replace(/\f/g, '\n')
  .replace(/^(BLACKBOOK APP|Blackbook|\d+ Questions • Answer Key|General Science|Mathematics|General Awareness|General Intelligence & Reasoning)$/gm, '')
  .replace(/्[\u200c\u200d]*\n(?=[\u0900-\u097F])/g, '्').replace(/[\u200c\u200d]/g, '').replace(/ट्टढ़/g, 'दृढ़').replace(/बाॅ/g, 'बॉ').replace(/ाॅ/g, 'ॉ');
const text = joinBookWords(joinSplitWords(clean, known));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Split words over two lines, and powers and charges that the layout did not mark as small digits.
const tidy = s => (s || '').replace(/\s+/g, ' ').trim()
  .replace(/([\u095D\u093C]\u093F) ए(?![\u0900-\u0963])/g, '$1ए').replace(/\b(cm|km|2n)([23])\b/g, (_, a, d) => a + UP[d]).replace(/\bCO32-/g, 'CO₃²⁻').replace(/\bCO2(?!\d)/g, 'CO₂').replace(/SO4(?=\()/g, 'SO₄')
  .replace(/(?<=\((?:H|Na)|Cu)\+(?=\)|में)/g, '⁺').replace(/\(OH-\)/g, '(OH⁻)').replace(/⁺में/g, '⁺ में').replace(/CO₂के/g, 'CO₂ के').replace(/(^|\s)के ले(?= के पत्ते)/g, '$1केले');
const shifts = new Map();
const totals = {};
fs.mkdirSync('work', { recursive: true });
for (const part of text.split(/(?=RRB Level-1 \d{4} Set \d+ ·)/).slice(1)) {
  const [, exam, set, day, month, year, time] = /^RRB Level-1 (\d{4}) Set (\d+) · (\d+) (\w+) (\d+) · (.*?) · Hindi/.exec(part);
  const date = `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}-${day.padStart(2, '0')}`;
  const shift = (shifts.get(date) ?? 0) + 1; shifts.set(date, shift);
  if (only && !only.split(',').includes(set)) continue;
  const id = `${date}-s${shift}`;
  // Some books name the subject after the question number, others the topic, so the subject comes from the number.
  let next = 1;
  const chunks = part.split(/\n(?=Q\d+ .*\n)/).slice(1).reduce((all, chunk) => {
    if (+/^Q(\d+)/.exec(chunk)[1] === next) { all.push(chunk); next++; } else all[all.length - 1] += '\n' + chunk;
    return all;
  }, []);
  const questions = chunks.map(chunk => {
    const n = +/^Q(\d+)/.exec(chunk)[1];
    const place = layout.get(`${set}-${n}`), flags = [];
    let body = chunk.slice(chunk.indexOf('\n')), from = 0;
    for (const s of place.small) { // digits that belong above or below the line
      const tail = s.before.match(/[\w)\]}]+$/)?.[0] ?? '', at = tail ? body.indexOf(tail + s.str, from) : -1;
      if (at < 0) { flags.push('script'); continue; }
      const fixed = tail + script(s.str, s.up);
      body = body.slice(0, at) + fixed + body.slice(at + tail.length + s.str.length); from = at + fixed.length;
    }
    const parts = body.split(/\n\s*([ABCD])\.(?=\s|$)/);
    // A matching question also has a list A to D of its own: the last four are the options.
    const start = parts.lastIndexOf('A') < 1 ? parts.length : parts.lastIndexOf('A');
    const options = [1, 3, 5, 7].map(k => parts[start + k] ?? ''), ask = tidy(parts.slice(0, start).join(' '));
    const ticks = options.map(o => o.includes('✓'));
    if (ticks.filter(Boolean).length !== 1) flags.push('answer');
    if (parts.slice(start).filter((_, k) => k % 2 === 0).join('') !== 'ABCD' || options.some(o => !tidy(o.replace('✓', '')))) flags.push('options');
    if (!ask) flags.push('text');
    if (place.images.length) flags.push('formula');
    if (!flags.includes('options') && (place.images.some(([, y, , h]) => y + h / 2 < place.a + 6) || new Set(options.map(tidy)).size < 4)) flags.push('options');
    return { id: `${id}-q${n}`, subject: n < 26 ? 'General Science' : n < 51 ? 'Maths' : n < 81 ? 'Reasoning' : 'General Awareness', question: ask.replace(/(?<=[ऀ-ॿ)] ?\?) \d{4,6}$/, ''), options: options.map(o => tidy(o.replace('✓', ''))), answer: ticks.indexOf(true), flags };
  });
  for (const q of questions) for (const f of q.flags) (totals[f] ??= []).push(q.id);
  if (questions.length !== 100 || questions.some((q, i) => !q.id.endsWith(`-q${i + 1}`))) console.log(id, 'questions', questions.length);
  fs.writeFileSync(`work/${id}.json`, JSON.stringify({ id, cycle: `Group D ${exam}`, date, shift, time, set: +set, file: path.basename(file), questions }, null, 1));
}
console.log(shifts.size, 'days', Object.entries(totals).map(([f, l]) => `${f}: ${l.length} ${l.slice(0, 8)}`));
