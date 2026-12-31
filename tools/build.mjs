// Combines the labelled papers into ../data/questions.json (2026) and ../data/questions-2025.json. Usage: node build.mjs
// A question that appears in several papers is stored once per file, with all its papers listed. A question asked in both
// years has the same id in both files, so the app can join them and a Done mark counts for both.
import fs from 'node:fs';
import { sketchKinds } from '../js/sketch.js';
import { lessons, memoryList } from '../js/learn.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SAME_FACT_SUBJECTS = ['General Science', 'General Awareness'];
const LEVELS = ['easy', 'medium', 'hard'];
const keyOf = new Map(), problems = [];
// The 2026 papers come first, so their question ids never change. The 2025 papers come from one book: they get
// labels step by step, and tricks and pictures only for some questions, so a missing one is not an error.
const years = { 2026: { papers: [], byKey: new Map() }, 2025: { papers: [], byKey: new Map(), partial: true, waiting: 0 } };

const readRows = file => fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => line.split('|'));
const types = new Map(readRows('labels/types.list').map(([code, ...rest]) => [code, rest]));

// Reworded repeats point to the first question of their group.
const sameAs = new Map(readRows('labels/same.list').flatMap(([line]) => { const [first, ...rest] = line.trim().split(' '); return rest.map(id => [id, first]); }));

// One pen-free hint per Maths question, and the questions whose tick in the PDF is wrong.
const tricks = new Map(readRows('labels/tricks.list'));
const corrections = new Map(readRows('labels/corrections.list').map(([id, letter, note]) => [id, { answer: 'ABCD'.indexOf(letter), note }]));

// The final order of every seating question, drawn by the app: question id|kind|names in order.
const DIAGRAMS = ['round', 'round-out', 'row', 'stack', 'floors', 'days', 'none'];
const diagrams = new Map(readRows('labels/diagrams.list').map(([id, kind, order = '']) => [id, { kind, order: order.split(' ').filter(Boolean) }]));
for (const [id, { kind, order }] of diagrams) if (!DIAGRAMS.includes(kind) || (kind !== 'none' && order.length < 4) || (kind === 'days' && order.length !== 7)) problems.push(`diagrams.list: ${id} incomplete`);

// Pen sketches of the other Reasoning questions, drawn by js/sketch.js: question id|kind|data as JSON.
const sketches = new Map(readRows('labels/sketches.list').map(([id, kind, ...json]) => [id, { kind, data: JSON.parse(json.join('|')) }]));
for (const [id, { kind }] of sketches) if (!sketchKinds.includes(kind)) problems.push(`sketches.list: ${id} has an unknown kind`);

const damaged = new Set(readRows('labels/damaged.list').map(([id]) => id.trim())); // text lost in the 2025 PDF: left out

const names = Object.fromEntries(readRows('labels/hindi.list')); // Hindi titles, shown instead of the English names

// A label is one of: type code|difficulty, news topic|difficulty|fact, or chapter|type|difficulty|method or fact.
function expand([a, b, c, d]) {
  if (d !== undefined) return [a, b, c, d];
  if (c !== undefined) return ['Current Affairs', a, b, c];
  const [chapter, type, method] = types.get(a) || [];
  return [chapter, type, b, method];
}

// These papers were added after the others. They are read last in their year, because a repeated question keeps the id of
// the first paper read, and the tricks and the Done marks in the app hang on that id. The app still gets everything by date.
const ADDED_LATER = ['2026-08-05-s3', '2026-08-06-s1', '2026-08-11-s1', '2026-08-25-s3'];
const late = file => ADDED_LATER.includes(file.replace('.txt', '')) ? 1 : 0;
const yearOf = id => id < '2026-03' ? 2025 : 2026; // the 2025 exam ran from November 2025 to February 2026
for (const file of fs.readdirSync('labels').filter(f => f.endsWith('.txt')).sort((a, b) => yearOf(b) - yearOf(a) || late(a) - late(b) || a.localeCompare(b))) {
  const id = file.replace('.txt', ''), year = years[yearOf(id)], { papers, byKey, partial } = year;
  const paper = JSON.parse(fs.readFileSync(`work/${id}.json`));
  const [y, m, d] = paper.date.split('-');
  papers.push({ id, name: `${+d} ${MONTHS[m - 1]} ${y}, Shift ${paper.shift}`, year: String(yearOf(id)), ...(paper.time && { time: paper.time }), file: paper.file });
  const labels = new Map(readRows(`labels/${file}`).map(([n, ...rest]) => [+n, expand(rest)]));

  paper.questions.forEach((q, i) => {
    if (damaged.has(q.id)) return;
    if (partial && !labels.has(i + 1)) { year.waiting++; return; }
    const [chapter, type, difficulty, note] = labels.get(i + 1) || [];
    const image = fs.existsSync(`../images/${q.id}.webp`) ? `images/${q.id}.webp` : undefined;
    if (!chapter || !type || !note || !LEVELS.includes(difficulty)) problems.push(`${q.id}: label missing or incomplete`);
    if (q.answer < 0) problems.push(`${q.id}: no marked answer`);
    if (!image && q.flags.length) problems.push(`${q.id}: needs a picture (${q.flags})`);
    // With a picture that includes the options, the buttons only need the letters.
    const optionsInImage = Boolean(image) && q.options.some(o => !o);
    const key = keyOf.get(sameAs.get(q.id)) ?? (image ? q.id : [q.question, ...[...q.options].sort()].join('|').replace(/[\s,.;:!?।‘’'"“”()\u200b-\u200d]/g, '').toLowerCase());
    keyOf.set(q.id, key);
    if (byKey.has(key)) {
      const first = byKey.get(key);
      first.papers.push(id);
      first.numbers.push(i + 1);
      if (q.question !== first.question) (first.otherWordings ??= []).push(q.question);
      return;
    }
    const earlier = partial && years[2026].byKey.get(key);
    if (earlier) {
      const { otherWordings, ...same } = earlier;
      byKey.set(key, { ...same, papers: [id], numbers: [i + 1] });
      return;
    }
    const fix = corrections.get(q.id), trick = tricks.get(q.id), diagram = diagrams.get(q.id), sketch = sketches.get(q.id);
    if (!partial && ['Maths', 'Reasoning'].includes(q.subject) && !trick) problems.push(`${q.id}: no quick trick in tricks.list`);
    if (!partial && q.subject === 'Reasoning' && chapter !== 'Seating and Arrangement' && !sketch) problems.push(`${q.id}: no sketch in sketches.list`);
    if (!partial && chapter === 'Seating and Arrangement' && !diagram) problems.push(`${q.id}: no picture in diagrams.list`);
    byKey.set(key, {
      id: q.id, subject: q.subject, chapter, type, [SAME_FACT_SUBJECTS.includes(q.subject) ? 'fact' : 'method']: note, difficulty,
      question: q.question, ...(image && { image }), options: optionsInImage ? ['A', 'B', 'C', 'D'] : q.options, ...(optionsInImage && { optionsInImage }),
      ...(trick && { trick }), ...(diagram && diagram.kind !== 'none' && { diagram }), ...(sketch && { sketch }), answer: fix?.answer ?? q.answer, ...(fix && { keyNote: fix.note }), verified: true, papers: [id], numbers: [i + 1], // numbers: its question number in each paper
    });
  });
}
const byDate = (a, b) => a.id.localeCompare(b.id, 'en', { numeric: true });
for (const { papers, byKey } of Object.values(years)) {
  papers.sort(byDate);
  for (const q of byKey.values()) {
    const seen = q.papers.map((id, i) => ({ id, n: q.numbers[i] })).sort(byDate);
    q.papers = seen.map(p => p.id); q.numbers = seen.map(p => p.n);
  }
}
const every = Object.values(years).flatMap(y => [...y.byKey.values()]);
for (const id of [...sameAs.keys(), ...sameAs.values()]) if (!keyOf.has(id)) problems.push(`same.list: ${id} not found`);
for (const id of [...tricks.keys(), ...corrections.keys(), ...diagrams.keys(), ...sketches.keys()]) if (!every.some(q => q.id === id)) problems.push(`tricks.list, corrections.list, diagrams.list or sketches.list: ${id} not found`);
for (const [id, { answer, note }] of corrections) if (answer < 0 || !note) problems.push(`corrections.list: ${id} incomplete`);
for (const name of new Set(every.flatMap(q => [q.subject, q.chapter, q.type]))) if (name && !names[name]) problems.push(`hindi.list: no Hindi title for "${name}"`);
// Every Reasoning question type needs its steps and a solved example in js/learn.js.
const steps = new Map(lessons.flatMap(l => Object.entries(l.types).map(([type, t]) => [`${l.chapter}|${type}`, t])));
const reasoning = every.filter(q => q.subject === 'Reasoning');
for (const key of new Set(reasoning.map(q => `${q.chapter}|${q.type}`))) if (!steps.has(key)) problems.push(`js/learn.js: no steps for "${key}"`);
for (const [key, { example }] of steps) if (!reasoning.some(q => q.id === example && `${q.chapter}|${q.type}` === key)) problems.push(`js/learn.js: the example of "${key}" is not a question of that type`);
for (const [, , chapter] of memoryList) if (!lessons.some(l => l.chapter === chapter)) problems.push(`js/learn.js: no lesson "${chapter}"`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const lines = list => list.map(x => '    ' + JSON.stringify(x)).join(',\n');
for (const [year, { papers, byKey, waiting }] of Object.entries(years)) {
  const questions = year === '2026' ? [...byKey.values()].sort(byDate) : [...byKey.values()];
  fs.writeFileSync(year === '2026' ? '../data/questions.json' : `../data/questions-${year}.json`, `{\n  "names": ${JSON.stringify(names)},\n  "papers": [\n${lines(papers)}\n  ],\n  "questions": [\n${lines(questions)}\n  ]\n}\n`);
  console.log(`${year}: ${papers.length} papers, ${questions.length} questions, ${questions.filter(q => q.image).length} with pictures${waiting ? `, ${waiting} still without a label` : ''}`);
}
