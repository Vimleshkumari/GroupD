// Saves pictures of a book's questions that contain formula pictures. Usage: node crop-book.mjs book.pdf [out folder] [question ids]
// Needs Google Chrome, and work/ from book-layout.mjs and extract-book.mjs. The tick and the answer colour are removed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const [, , file, outDir = '../images', only] = process.argv, TABS = 4;
const layout = new Map(JSON.parse(fs.readFileSync(`work/layout-${path.basename(file, '.pdf')}.json`)).map(q => [`${q.set}-${q.n}`, q]));
const jobs = [];
for (const f of fs.readdirSync('work').filter(f => /^\d.*\.json$/.test(f))) {
  const paper = JSON.parse(fs.readFileSync(`work/${f}`));
  if (paper.set && paper.file === path.basename(file)) for (const [i, q] of paper.questions.entries())
    if (only ? only.split(',').includes(q.id) : q.flags.length) jobs.push({ id: q.id, whole: q.flags.some(x => x === 'options' || x === 'text'), ...layout.get(`${paper.set}-${i + 1}`) });
}
const lib = path.resolve('node_modules/pdfjs-dist');
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url);
  if (url === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!DOCTYPE html>');
  fs.readFile(url === '/paper.pdf' ? file : path.join(lib, path.normalize(url)), (err, data) => res.writeHead(err ? 404 : 200, { 'content-type': url.endsWith('.mjs') ? 'text/javascript' : 'application/octet-stream' }).end(data));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`, profile = fs.mkdtempSync(path.join(os.tmpdir(), 'groupd-crop-'));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank']);
const until = async (what, get) => { for (let i = 0; i < 80; i++) { try { const v = await get(); if (v) return v; } catch { /* not ready yet */ } await new Promise(r => setTimeout(r, 250)); } throw new Error(what + ' did not start'); };
const port = await until('Chrome', () => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);

async function crop(origin, job) { // runs inside Chrome
  const lib = await import(origin + '/build/pdf.mjs');
  lib.GlobalWorkerOptions.workerSrc = origin + '/build/pdf.worker.mjs';
  window.paper ??= await lib.getDocument({ url: origin + '/paper.pdf', standardFontDataUrl: origin + '/standard_fonts/' }).promise;
  const scale = 2.2, page = await window.paper.getPage(job.page), view = page.getViewport({ scale });
  const c = Object.assign(document.createElement('canvas'), { width: view.width, height: view.height }), x = c.getContext('2d', { willReadFrequently: true });
  x.stroke = () => {}; // no box outlines: the green one gives the answer away
  await page.render({ canvasContext: x, viewport: view, intent: 'print' }).promise;
  const Y = y => view.convertToViewportPoint(0, y)[1], wide = job.x > 300 || job.ticks[0][0] > 500 ? 566 : 276;
  for (const [tx, ty] of job.ticks) { x.fillStyle = '#fff'; x.fillRect((tx - 7) * scale, Y(ty + 14), 24 * scale, 22 * scale); }
  const left = (job.x - 3) * scale, top = Y(job.y - 6), width = (wide - job.x + 3) * scale, bottom = job.whole ? Y(job.low - 5) : Y(job.a + 11);
  const d = x.getImageData(left, top, width, bottom - top), px = d.data;
  const answers = (Y(job.a + 11) - top) * d.width * 4; // colours stay above the options, so chart keys can be read; below, green would give the answer away
  let right = 0, low = 0;
  for (let i = 0; i < px.length; i += 4) { // black text on white, whatever colour the answer had
    let v = Math.min(255, Math.max(0, ((px[i] + px[i + 1] + px[i + 2]) / 3 - 90) * 255 / 110)); // pale backgrounds and lines become white
    const coloured = i < answers && Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]) > 40;
    if (!coloured) px[i] = px[i + 1] = px[i + 2] = v;
    if (coloured || v < 140) { right = Math.max(right, i / 4 % d.width); low = Math.max(low, Math.floor(i / 4 / d.width)); }
  }
  const out = Object.assign(document.createElement('canvas'), { width: Math.min(d.width, right + 12), height: Math.min(d.height, low + 10) });
  out.getContext('2d').putImageData(d, 0, 0);
  return out.toDataURL('image/webp', 0.8);
}

fs.mkdirSync(outDir, { recursive: true });
jobs.sort((a, b) => a.page - b.page);
await Promise.all(Array.from({ length: TABS }, async (_, k) => {
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?${origin}/`, { method: 'PUT' })).json(), ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  let n = 0; const waiting = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); waiting[m.id]?.(m); };
  const run = expression => new Promise(r => { waiting[++n] = r; ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
  await until('PDF reader', async () => (await run(`location.origin === '${origin}' && document.readyState === 'complete' && import('${origin}/build/pdf.mjs').then(() => true, () => false)`)).result.result.value === true);
  for (let job; (job = jobs.shift());) {
    const { result } = await run(`(${crop})(${JSON.stringify(origin)}, ${JSON.stringify(job)})`);
    if (typeof result.result.value !== 'string') throw new Error(`${job.id}: ${result.exceptionDetails?.exception?.description}`);
    fs.writeFileSync(`${outDir}/${job.id}.webp`, Buffer.from(result.result.value.split(',')[1], 'base64'));
  }
  ws.close();
}));
chrome.kill(); server.close();
console.log('pictures done');
process.exit(0);
