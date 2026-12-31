// Finds where each question of a book (one PDF with many papers) is on its page, with its formula pictures, ticks and raised or lowered digits.
// Usage: node book-layout.mjs book.pdf   ->   work/layout-<book name>.json   (used by extract-book.mjs and crop-book.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { getDocument, OPS, Util } from 'pdfjs-dist/legacy/build/pdf.mjs';

const [, , file, part] = process.argv, PARTS = 4;
if (part === undefined) {
  const self = fileURLToPath(import.meta.url), all = await Promise.all(Array.from({ length: PARTS }, (_, i) =>
    promisify(execFile)(process.execPath, [self, file, String(i)], { encoding: 'utf8', maxBuffer: 1e9 }).then(r => JSON.parse(r.stdout))));
  const pages = all.flat().sort((a, b) => a.page - b.page);
  let set = 0;
  const questions = pages.flatMap(p => p.questions.map(q => { if (q.n === 1) set++; return { set, page: p.page, ...q }; }));
  fs.writeFileSync(`work/layout-${path.basename(file, '.pdf')}.json`, JSON.stringify(questions));
  console.log('questions', questions.length, 'with pictures', questions.filter(q => q.images.length).length, 'with raised digits', questions.filter(q => q.small.length).length, 'unplaced pictures', pages.reduce((s, p) => s + p.lost, 0));
  process.exit(0);
}

const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(file)), verbosity: 0 }).promise, out = [];
for (let page = 4 + +part; page <= doc.numPages; page += PARTS) {
  const p = await doc.getPage(page), images = [], questions = [];
  const { items } = await p.getTextContent();
  let last = null;
  items.forEach((t, i) => {
    const [x, y, size] = [t.transform[4], t.transform[5], Math.abs(t.transform[3])];
    if (!t.str.trim() || size < 1 || y > 815 || y < 28) return;
    const n = t.str === 'Q' && size > 8.5 && size < 9 && (Math.abs(x - 30) < 2 || Math.abs(x - 320) < 2) ? /^\d+/.exec(items.slice(i + 1, i + 4).map(s => s.str).join('')) : null;
    if (n) { questions.push({ n: +n[0], x, y, low: y, ticks: [], images: [], small: [] }); last = null; return; }
    const q = questions.at(-1);
    if (!q || (size > 8.1 && size < 8.3) || (size > 7.3 && size < 7.5)) return; // section titles
    if (t.str === 'A' && size < 9 && Math.abs(x - q.x - 7) < 3 && /^\s*\./.test(items.slice(i + 1, i + 3).map(s => s.str).join(''))) q.a = y; // the last one is option A
    if (t.str.includes('✓')) { q.ticks.push([x, y]); return; }
    q.low = Math.min(q.low, y);
    if (last && size < last.size * 0.9 && size > 4 && Math.abs(y - last.y) < 8 && y !== last.y && y < q.y - 5 && /^[\d.+\-−–a-z()]{1,6}$/i.test(t.str.trim()))
      q.small.push({ before: last.str.slice(-6), str: t.str.trim(), up: y > last.y });
    else if (size > 8.5) last = { str: (last && Math.abs(last.y - y) < 0.5 ? last.str : '') + t.str.trim(), y, size };
  });
  const { fnArray, argsArray } = await p.getOperatorList();
  let m = [1, 0, 0, 1, 0, 0], lost = 0;
  const stack = [];
  fnArray.forEach((fn, i) => {
    const a = argsArray[i];
    if (fn === OPS.save) stack.push(m);
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) m = stack.pop() || m;
    else if (fn === OPS.transform) m = Util.transform(m, a);
    else if (fn === OPS.paintFormXObjectBegin) { stack.push(m); if (a[0]) m = Util.transform(m, a[0]); }
    else if ((fn === OPS.paintImageXObject && a[1] !== 1240) || fn === OPS.paintInlineImageXObject) images.push([m[4], m[5], Math.abs(m[0]), Math.abs(m[3])]);
    else if (fn === OPS.paintImageXObjectRepeat) for (let k = 0; k < a[3].length; k += 2) { const t = Util.transform(m, [a[1], 0, 0, a[2], a[3][k], a[3][k + 1]]); images.push([t[4], t[5], Math.abs(t[0]), Math.abs(t[3])]); }
  });
  for (const [x, y, w, h] of images) {
    const q = questions.filter(q => q.y + 6 > y + h / 2 && (q.x > 300 ? x > 312 : x < 312 || q.ticks.some(t => t[0] > 500))).sort((a, b) => a.y - b.y || b.x - a.x)[0];
    if (!q) { lost++; continue; }
    q.images.push([x, y, w, h]); q.low = Math.min(q.low, y);
  }
  out.push({ page, questions, lost });
  p.cleanup();
}
process.stdout.write(JSON.stringify(out));
