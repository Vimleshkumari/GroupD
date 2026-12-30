// Reads one RRB paper PDF and writes its questions, options and marked answers as JSON.
// Usage: node extract.mjs paper.pdf   ->   work/<date>-<shift>.json
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { getDocument, OPS, Util } from 'pdfjs-dist/legacy/build/pdf.mjs';

const file = process.argv[2];
const [, dd, mm, yyyy, shift] = /(\d\d)-(\d\d)-(\d{4})-S(\d)/.exec(path.basename(file));
const id = `${yyyy}-${mm}-${dd}-s${shift}`;
const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(file)), verbosity: 0, isEvalSupported: false }).promise;

// ---------- positions: question numbers, tick/cross icons, formula images, raised or lowered digits ----------
const anchors = [], icons = [], pictures = [], small = [];
let spaced = ''; // text with correct word spacing (but some letters out of order)
const TICK = '16x16', CROSS = '31x21';

for (let page = 1; page <= doc.numPages; page++) {
  const p = await doc.getPage(page);
  const { fnArray, argsArray } = await p.getOperatorList();
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const add = (w, h, t) => {
    const size = `${w}x${h}`, item = { page, x: t[4], y: t[5], w: Math.abs(t[0]), h: Math.abs(t[3]) };
    if (size === TICK || size === CROSS) icons.push({ ...item, tick: size === TICK });
    else pictures.push(item);
  };
  fnArray.forEach((fn, i) => {
    const a = argsArray[i];
    if (fn === OPS.save) stack.push(m);
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) m = stack.pop() || m;
    else if (fn === OPS.transform) m = Util.transform(m, a);
    else if (fn === OPS.paintFormXObjectBegin) { stack.push(m); if (a[0]) m = Util.transform(m, a[0]); }
    else if (fn === OPS.paintImageXObject) add(a[1], a[2], m);
    else if (fn === OPS.paintImageXObjectRepeat) {
      const image = p.objs.has(a[0]) ? p.objs.get(a[0]) : p.commonObjs.get(a[0]);
      for (let k = 0; k < a[3].length; k += 2) add(image.width, image.height, Util.transform(m, [a[1], 0, 0, a[2], a[3][k], a[3][k + 1]]));
    } else if (fn === OPS.paintInlineImageXObject) add(a[0].width, a[0].height, m);
    else if (fn === OPS.paintInlineImageXObjectGroup) a[1].forEach(e => add(e.w, e.h, Util.transform(m, e.transform)));
  });
  const { items } = await p.getTextContent();
  spaced += items.map(t => t.str + (t.hasEOL ? '\n' : '')).join('') + '\n';
  let line = null; // last normal-sized text
  for (const t of items) {
    const [x, y, size] = [t.transform[4], t.transform[5], Math.abs(t.transform[3])];
    const q = /^\s*Q\.\s*(\d+)/.exec(t.str);
    if (q) anchors.push({ q: +q[1], page, x, y });
    if (!t.str.trim()) continue;
    if (line && size < line.size * 0.9 && Math.abs(y - line.y) < 8 && /^[\s\d.+\-−–a-z]{1,6}$/i.test(t.str))
      small.push({ page, x, y, before: line.str.trim().slice(-3), str: t.str.trim(), up: y > line.y });
    else line = { str: t.str, y, size };
  }
}
// The site's logo and watermark repeat at the same size and left edge on many pages; formulas and charts do not.
const place = p => [p.x, p.w, p.h].map(Math.round).join();
const pagesAt = new Map();
for (const p of pictures) pagesAt.set(place(p), (pagesAt.get(place(p)) || new Set()).add(p.page));
const formulas = pictures.filter(p => p.w < 500 && pagesAt.get(place(p)).size < 4);

const order = (a, b) => a.page - b.page || b.y - a.y;
anchors.sort(order);
const inside = (list, i) => list.filter(o => {
  const top = { ...anchors[i], y: anchors[i].y + 12 }, next = anchors[i + 1];
  return order(top, o) <= 0 && (!next || order(o, { ...next, y: next.y + 12 }) < 0);
}).sort(order);

// ---------- text: correct letters, with false spaces removed using the spacing above ----------
const simplify = w => w.replace(/[\0ि।,?.()‘’“”:]/g, '').replace(/र्/g, '');
const words = new Set(spaced.split(/\s+/).map(simplify));
const neverEndsWord = w => /(ृ|[रक]ं|कु|कुं|दू|ट्र|कैं)$/.test(w) && !/(शंकु|राष्ट्र)$/.test(w);
// Split words seen in the papers that the rules cannot recognise. Add new ones here, with the space.
const SPLIT_WORDS = ['के न्या', 'कारे ज', 'कै रियोटिक', 'रे लगाड़ी', 'फे डरे', 'डरे शन', 'रे खीय', 'ट्रि क', 'स्फे ट', 'कें चुए', 'के कड़े', 'छू टें', 'कै प्चर',
  'टोरे ज', 'टू र्नामेंट', 'क्टू बर', 'रैं क', 'क्रे डिट', 'क्रू ज', 'रें ज', 'फे फड़', 'स्के टर', 'कै शबैक', 'फै क्चरिं', 'क्चरिं ग', 'के यर', 'फें क', 'ल्फे ट', 'मुक्के बाज',
  'मैके निज्म', 'क्रे ता', 'करें गे', 'शरे खा', 'एं ट्री', 'पोरे ट', 'मार्के ट', 'रे फ्रिज', 'जरे टर', 'फै क्ट्री', 'क्रै मजेट', 'एं ड', 'फें स', 'च्छे द', 'गल्फू ड', 'परें सी', 'रेटिं ग', 'किं ग', 'शर्क रा', 'फ़ु टबॉल', 'फु प्फु', 'प्फु सों', 'छे ल्लो', 'कै लेंडर', 'रिफै म्पि', 'फै क्टर', 'ऊं चाई', 'स्कै न', 'फ्रे डरिक', 'क्वे स्ट', 'डिकै प्रि', 'फे स्टि', 'स्के टिं', 'बढ़े गा', 'सके गें',
  'अनुकू लन', 'पे ज़ोन', 'ऑथेंटिके शन', 'वॉरफ़े यर', 'स्फे रिक', 'फ्रंटि यर', 'क्रे स्तान', 'प्लीके शन', 'प्लिके शन', 'निके शन', 'पोरे शन', 'लेरे शन', 'पिरे शन', 'न्यूट्रि शन', 'प्रोफे शन'].map(w => w.split(' '));
const splitPair = (a, b) => SPLIT_WORDS.some(([x, y]) => a.endsWith(x) && b.startsWith(y) && (y.length > 1 || !/^[\u0900-\u097F]/.test(b[1] ?? ''))) || /(कें|रें)$/.test(a) && /^द्र/.test(b) || /राष्ट्र$/.test(a) && /^(पति|ीय)/.test(b) || /र्कि$/.test(a) && /^क/.test(b) || /ड्रि$/.test(a) && /^ड/.test(b);
const text = execFileSync('pdftotext', ['-layout', '-enc', 'UTF-8', file, '-'], { encoding: 'utf8', maxBuffer: 1e8 })
  .replace(/\r/g, '').replace(/\u200d[ ]?(?=[\u0900-\u097F,])/g, '').replace(/([\u0915-\u0939\u093c\u094d]) (?=[\u093e-\u094d]\S)/g, '$1').replace(/ {2,}/g, ' ')
  .replace(/परति([:ः])/g, 'परित$1').replace(/प्राप्त(?=(कि|की|के|कर|हो|हु))/g, 'प्राप्त ')
  .replace(/([^\s]*[\u0900-\u097F]) (?=([\u0900-\u097F][^\s]*))/g, (all, a, b) =>
    neverEndsWord(a) || splitPair(a, b) || (words.has(simplify(a + b)) && !(words.has(simplify(a)) && words.has(simplify(b)))) ? a : all);

const cycle = 'Group D ' + (/Subject\s+RRB Level.*?(\d{4})/.exec(text)?.[1] ?? yyyy); // the recruitment year printed on the paper
const chunks = new Map();
for (const part of text.split(/(?=\bQ\.\d+\b)/)) {
  const n = /^Q\.(\d+)/.exec(part);
  if (n) chunks.set(+n[1], part.slice(n[0].length));
}

const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', DOWN = '₀₁₂₃₄₅₆₇₈₉';
const script = (s, up) => {
  const out = [...s].map(c => /\d/.test(c) ? (up ? UP : DOWN)[c] : /[-−–]/.test(c) ? (up ? '⁻' : '₋') : c === '+' ? (up ? '⁺' : '₊') : null);
  return out.includes(null) ? (up ? `^(${s})` : `_(${s})`) : out.join('');
};

const SECTIONS = [[25, 'General Science'], [50, 'Maths'], [80, 'Reasoning'], [100, 'General Awareness']];
const questions = anchors.map((a, i) => {
  const flags = [];
  let body = (chunks.get(a.q) || '').split(/Section\s*:/)[0].replace(/\f/g, '\n').replace(/^\s*Ans\b/m, ' ');
  let from = 0;
  for (const s of inside(small, i)) {
    const tail = s.before.match(/[\w)\]}]+$/)?.[0] ?? '';
    const at = tail ? body.indexOf(tail + s.str, from) : -1;
    if (at < 0) { flags.push('script'); continue; }
    const fixed = tail + script(s.str, s.up);
    body = body.slice(0, at) + fixed + body.slice(at + tail.length + s.str.length);
    from = at + fixed.length;
  }
  const parts = body.split(/(?:^|\n)\s*([ABCD])\.(?=\s|$)/);
  const tidy = s => (s || '').replace(/\s+/g, ' ').trim();
  const options = ['A', 'B', 'C', 'D'].map(l => tidy(parts[parts.indexOf(l) + 1]));
  // Anything after a blank line below option D belongs to the page footer or the next question.
  const last = parts.lastIndexOf('D') + 1;
  if (last) options[3] = tidy(parts[last].trimStart().split(/\n\s*\n/)[0]);
  const marks = inside(icons, i);
  if (marks.length !== 4 || marks.filter(x => x.tick).length !== 1) flags.push('answer');
  if (parts.length !== 9 || options.some(o => !o)) flags.push('options');
  if (!tidy(parts[0])) flags.push('text');
  // A vowel sign at the start of a word, or two in a row, means the PDF text itself is scrambled: use a picture instead.
  const scrambled = t => /(^|[\s(])[\u0901-\u0903\u093e-\u094d]/.test(t) || /[\u093e-\u094c]{2}/.test(t);
  if (scrambled(tidy(parts[0]))) flags.push('scrambled');
  if (options.some(scrambled)) flags.push('scrambled', 'options');
  const pics = inside(formulas, i);
  if (pics.length) flags.push('formula');
  // A formula below the start of option A, or options that read the same, means part of the options is an image.
  if (!flags.includes('options') && marks[0] && (new Set(options).size < 4 || pics.some(p => order(marks[0], { ...p, y: p.y + 4 }) < 0))) flags.push('options');
  return {
    id: `${id}-q${a.q}`, subject: SECTIONS.find(([last]) => a.q <= last)[1],
    question: tidy(parts[0]), options, answer: marks.findIndex(x => x.tick), flags,
    from: { page: a.page, y: a.y }, marks: marks.map(({ page, y, tick }) => ({ page, y, tick })),
  };
});
fs.mkdirSync('work', { recursive: true });
fs.writeFileSync(`work/${id}.json`, JSON.stringify({ id, cycle, date: `${yyyy}-${mm}-${dd}`, shift: +shift, file: path.basename(file), questions }, null, 1));
const flagged = f => questions.filter(q => q.flags.includes(f)).map(q => q.id.split('-q')[1]).join(',') || '-';
console.log(id, 'questions', questions.length, ...['answer', 'text', 'options', 'formula', 'script', 'scrambled'].map(f => `| ${f}: ${flagged(f)}`));
