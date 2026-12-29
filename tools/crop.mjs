// Saves pictures of the questions whose formula, chart or table cannot be stored as text.
// Usage: node crop.mjs <paper id> [extra question numbers]   ->   ../images/<question id>.webp
// Needs Google Chrome. Ticks, crosses and answer colours are removed so the picture never gives the answer away.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const [, , id, ...extra] = process.argv;
const paper = JSON.parse(fs.readFileSync(`work/${id}.json`));
const jobs = paper.questions.filter((q, i) => q.flags.some(f => f !== 'answer') || extra.includes(String(i + 1)))
  .map(q => ({ id: q.id, from: q.from, marks: q.marks, whole: q.flags.some(f => f === 'options' || f === 'text') }));

const lib = path.resolve('node_modules/pdfjs-dist');
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url);
  if (url === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!DOCTYPE html>');
  const file = url === '/paper.pdf' ? path.join('../pdf', paper.file) : path.join(lib, path.normalize(url));
  fs.readFile(file, (err, data) => res.writeHead(err ? 404 : 200, { 'content-type': url.endsWith('.mjs') ? 'text/javascript' : 'application/octet-stream' }).end(data));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'groupd-crop-'));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', origin + '/']);

const until = async (what, get) => {
  for (let i = 0; i < 80; i++) { try { const v = await get(); if (v) return v; } catch { /* not ready yet */ } await new Promise(r => setTimeout(r, 250)); }
  throw new Error(what + ' did not start');
};
const port = await until('Chrome', () => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
const tab = await until('Page', async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.url.startsWith(origin)));
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let n = 0; const waiting = {};
ws.onmessage = e => { const m = JSON.parse(e.data); waiting[m.id]?.(m); };
const call = (method, params = {}) => new Promise(r => { waiting[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });

await until('PDF reader', async () => (await call('Runtime.evaluate', { awaitPromise: true, returnByValue: true,
  expression: `document.readyState === 'complete' && import('${origin}/build/pdf.mjs').then(() => true, () => false)` })).result.result.value === true);

async function crop(origin, job) { // runs inside Chrome
  const lib = await import(origin + '/build/pdf.mjs');
  lib.GlobalWorkerOptions.workerSrc = origin + '/build/pdf.worker.mjs';
  window.paper ??= await lib.getDocument({ url: origin + '/paper.pdf', standardFontDataUrl: origin + '/standard_fonts/' }).promise;
  const scale = 2, strips = [];
  const first = job.marks[0], end = job.marks.at(-1);
  const stop = job.whole ? { page: end.page, y: end.y - 12 } : { page: first.page, y: first.y + 16 };
  for (let p = job.from.page; p <= stop.page; p++) {
    const page = await window.paper.getPage(p), view = page.getViewport({ scale });
    const c = Object.assign(document.createElement('canvas'), { width: view.width, height: view.height });
    await page.render({ canvasContext: c.getContext('2d'), viewport: view, intent: 'print' }).promise;
    const Y = y => view.convertToViewportPoint(0, y)[1];
    const top = p === job.from.page ? Y(job.from.y + 11) : 130 * scale / 2, bottom = p === stop.page ? Y(stop.y) : view.height - 60;
    if (job.whole) hideAnswer(c, job.marks.filter(m => m.page === p).map((m, i, all) => {
      const half = ((all[i - 1]?.y ?? m.y) - (all[i + 1]?.y ?? m.y)) / (all[i - 1] && all[i + 1] ? 4 : 2) || 14; // half the gap between options
      const above = all[i - 1] ? (all[i - 1].y - m.y) / 2 : half, below = all[i + 1] ? (m.y - all[i + 1].y) / 2 : half;
      return { icon: Y(m.y), top: Math.round(Y(m.y + 6 + above)), bottom: Math.round(Y(m.y + 6 - below)) };
    }));
    strips.push([c, top, bottom - top]);
  }
  // Every option must look the same: no icon, same left edge, same black text.
  function hideAnswer(canvas, rows) {
    const x = canvas.getContext('2d', { willReadFrequently: true }), edge = Math.round(77.5 * scale);
    const ink = (r, g, b) => Math.min(r, g, b);
    // Move each cut between two options to the nearest blank line, so no letter is sliced.
    const blank = y => { const p = x.getImageData(55 * scale, y, 440 * scale, 1).data; for (let i = 0; i < p.length; i += 4) if (ink(p[i], p[i + 1], p[i + 2]) < 170) return false; return true; };
    const cut = y => { for (let d = 0; d < 12 * scale; d++) for (const t of [y + d, y - d]) if (blank(t)) return t; return y; };
    rows.forEach((row, i) => { row.bottom = cut(row.bottom); if (rows[i + 1]) rows[i + 1].top = row.bottom; });
    for (const { top, bottom, icon } of rows) {
      const left = 55 * scale, h = bottom - top, w = canvas.width - left - 40;
      x.fillStyle = '#fff'; x.fillRect(left, icon - 13.5 * scale, edge - left, 14 * scale); // the tick or cross
      const d = x.getImageData(left, top, w, h), px = d.data;
      let darkest = 255, start = w;
      for (let i = 0; i < px.length; i += 4) darkest = Math.min(darkest, ink(px[i], px[i + 1], px[i + 2]));
      for (let i = 0; i < px.length; i += 4) {
        const v = 255 * (ink(px[i], px[i + 1], px[i + 2]) - darkest) / (255 - darkest || 1);
        px[i] = px[i + 1] = px[i + 2] = v;
        const col = (i / 4) % w, row = top + Math.floor(i / 4 / w);
        if (v < 100 && col >= edge - left && row > icon - 14 * scale && row < icon) start = Math.min(start, col);
      }
      x.fillStyle = '#fff'; x.fillRect(20 * scale, top, canvas.width - 20 * scale - 40, h);
      x.putImageData(d, edge + 4 - start, top);
    }
  }
  const left = 54 * scale, width = 520 * scale;
  const out = Object.assign(document.createElement('canvas'), { width, height: strips.reduce((t, s) => t + s[2], 0) });
  const x = out.getContext('2d'); let y = 0;
  for (const [c, top, h] of strips) { x.drawImage(c, left, top, width, h, 0, y, width, h); y += h; }
  const d = x.getImageData(0, 0, out.width, out.height), px = d.data;
  let right = 0, low = 0;
  for (let i = 0; i < px.length; i += 4) {
    const v = Math.min(px[i], px[i + 1], px[i + 2]);
    if (v < 140) { const at = i / 4; right = Math.max(right, at % out.width); low = Math.max(low, Math.floor(at / out.width)); }
  }
  const trimmed = Object.assign(document.createElement('canvas'), { width: Math.min(out.width, right + 12), height: Math.min(out.height, low + 12) });
  trimmed.getContext('2d').drawImage(out, 0, 0);
  return trimmed.toDataURL('image/webp', 0.8);
}

fs.mkdirSync('../images', { recursive: true });
try {
  for (const job of jobs) {
    const { result } = await call('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(${crop})(${JSON.stringify(origin)}, ${JSON.stringify(job)})` });
    if (typeof result.result.value !== 'string') throw new Error(`${job.id}: ${result.exceptionDetails?.exception?.description}`);
    fs.writeFileSync(`../images/${job.id}.webp`, Buffer.from(result.result.value.split(',')[1], 'base64'));
  }
  console.log(id, 'pictures', jobs.map(j => j.id.split('-q')[1]).join(',') || 'none');
} finally {
  await Promise.race([call('Browser.close'), new Promise(r => setTimeout(r, 2000))]);
  server.close();
}
process.exit(0);
