// Draws the pen sketches of the Reasoning tricks as SVG. The data comes from tools/labels/sketches.list.
const W = 320; // every sketch is this wide; the height follows from the content
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const r1 = v => Math.round(v * 10) / 10;
const text = (x, y, s, cls = '') => `<text x="${r1(x)}" y="${r1(y)}"${cls && ` class="${cls}"`}>${esc(s)}</text>`;
const line = (x1, y1, x2, y2, cls = '') => { // slightly bent, like a line drawn by hand
  const bend = Math.min(2.5, Math.hypot(x2 - x1, y2 - y1) / 30), a = Math.atan2(y2 - y1, x2 - x1);
  return `<path${cls && ` class="${cls}"`} d="M${r1(x1)} ${r1(y1)}Q${r1((x1 + x2) / 2 - bend * Math.sin(a))} ${r1((y1 + y2) / 2 + bend * Math.cos(a))} ${r1(x2)} ${r1(y2)}"/>`;
};
const ring = (x, y, rx, ry = rx, cls = 'red') => // an oval whose ends do not quite meet
  `<path class="${cls}" d="M${r1(x + rx * 0.5)} ${r1(y - ry)}C${r1(x - rx * 0.9)} ${r1(y - ry * 1.25)} ${r1(x - rx * 1.25)} ${r1(y + ry * 0.7)} ${r1(x - rx * 0.1)} ${r1(y + ry)}S${r1(x + rx * 1.35)} ${r1(y - ry * 0.6)} ${r1(x + rx * 0.15)} ${r1(y - ry * 1.12)}"/>`;
const head = (x, y, angle, cls = '') => [-2.6, 2.6].map(t => line(x, y, x + 8 * Math.cos(angle + t), y + 8 * Math.sin(angle + t), cls)).join('');
const arrow = (x1, y1, x2, y2, cls = '') => line(x1, y1, x2, y2, cls) + head(x2, y2, Math.atan2(y2 - y1, x2 - x1), cls);
const wide = (s, size = 9) => String(s).length * size;
const shrink = (width, height, body, y) => { // centres a row and makes it smaller when it is too wide
  const k = Math.min(1, (W - 8) / width);
  return [`<g transform="translate(${r1((W - width * k) / 2)} ${r1(y)}) scale(${k.toFixed(3)})">${body}</g>`, y + height * k];
};

const kinds = {
  // Items in a row. g: rings around [start, count], r: ringed, x: struck out, n: counting numbers below
  series({ t, g = [], r = [], x = [], n = {} }) {
    const perRow = t.length <= 14 ? t.length : Math.ceil(t.length / Math.ceil(t.length / 13)), cell = 23, rowH = 44;
    const left = (W - perRow * cell) / 2, at = i => [left + (i % perRow + 0.5) * cell, 22 + Math.floor(i / perRow) * rowH];
    let out = t.map((s, i) => { const [cx, cy] = at(i); return text(cx, cy, s, x.includes(i) ? 'faint' : '') + (x.includes(i) ? line(cx - 8, cy + 5, cx + 8, cy - 5, 'red') : '') + (i in n ? text(cx, cy + 20, n[i], 'small red') : ''); }).join('');
    g.forEach(([start, count], k) => {
      for (let i = start; i < start + count;) { // a group can run on into the next row
        const end = Math.min(start + count, (Math.floor(i / perRow) + 1) * perRow), [x1, cy] = at(i), [x2] = at(end - 1);
        out += ring((x1 + x2) / 2, cy, (x2 - x1) / 2 + 12.5, k % 2 ? 16 : 12.5, k % 2 ? 'green' : 'red'); i = end;
      }
    });
    for (const i of r) out += ring(...at(i), 11, 13);
    return [out, Math.ceil(t.length / perRow) * rowH + (Object.keys(n).length ? 10 : 0)];
  },
  // Cards of cells: a above, b below, s: change of each cell, m: where each cell of b comes from, ra and rb: ringed, l: plain
  pairs({ p }) {
    const cards = p.map(c => {
      const cell = Math.max(c.s ? 30 : 23, ...[...c.a, ...(c.b || [])].map(s => wide(s) + 10)), n = c.a.length, w = n * cell, X = i => (i + 0.5) * cell, low = 72;
      let out = c.a.map((s, i) => text(X(i), 16, s)).join('') + (c.ra || []).map(i => ring(X(i), 16, 11, 13)).join('');
      if (c.b) {
        out += c.b.map((s, i) => {
          const from = c.m ? c.m[i] : i;
          return (c.l ? '' : arrow(X(from), 28, X(i), low - 14, 'thin')) + text(X(i), low, s) + (c.s ? text(X(i) + (X(from) - X(i)) * 0.35 + 11, 47, c.s[i], 'tiny red') : '');
        }).join('') + (c.rb || []).map(i => ring(X(i), low, 11, 13)).join('');
      }
      if (c.c) out += text(w / 2, c.b ? low + 24 : 40, c.c, 'small red');
      return { w: Math.max(w, wide(c.c || '', 6)), h: (c.b ? 88 : 34) + (c.c ? 20 : 0), out };
    });
    let y = 4, out = '', row = [];
    const flush = () => {
      if (!row.length) return;
      const width = row.reduce((s, c) => s + c.w, 0) + (row.length - 1) * 22; let x = 0, body = '';
      for (const c of row) { body += `<g transform="translate(${r1(x)} 0)">${c.out}</g>`; x += c.w + 22; }
      const [g, next] = shrink(width, Math.max(...row.map(c => c.h)), body, y); out += g; y = next + 6; row = [];
    };
    for (const c of cards) { if (row.length && row.reduce((s, d) => s + d.w + 22, c.w) > W - 8) flush(); row.push(c); }
    flush();
    return [out, y];
  },
  // Chains with a jump over each step. h: heading, n: items, s: labels, r: ringed items, o: the answer row
  jumps({ c }) {
    let y = 4, out = '';
    const headW = Math.max(0, ...c.map(k => wide(k.h || '', 7.5))), tall = c.some(k => k.s);
    for (const k of c) {
      let x = headW ? headW + 12 : 0, body = k.h ? text(headW / 2, 36, k.h, 'small') : '', last;
      k.n.forEach((s, i) => {
        const w = wide(s) + 6; if (i) {
          const label = k.s?.[i - 1] || '', gap = Math.max(20, wide(label, 6.4) - (w + last.w) / 2 + 10), x1 = last.c, x2 = x + gap + w / 2;
          if (k.s) body += (label ? `<path class="thin" d="M${r1(x1 + 3)} 24Q${r1((x1 + x2) / 2)} 6 ${r1(x2 - 3)} 24"/>` + head(x2 - 3, 24, 1) + text((x1 + x2) / 2, 7, label, 'small red') : '');
          else body += text(x + gap / 2, 36, '–');
          x += gap;
        }
        body += text(x + w / 2, 36, s); if (k.r?.includes(i)) body += ring(x + w / 2, 36, w / 2 + 5, 13);
        last = { c: x + w / 2, w }; x += w;
      });
      if (k.o) { body += text(x + 12, 36, '✓', 'red'); x += 20; }
      const [g, next] = shrink(x + 10, tall ? 56 : 40, `<g transform="translate(5 ${tall ? 4 : -12})">${body}</g>`, y); out += g; y = next;
    }
    return [out, y + 2];
  },
  // Lines of words or letters. r: ringed, x: struck out
  rows({ w }) {
    let y = 4, out = '';
    for (const { t, r = [], x = [] } of w) {
      let cx = 0, body = '';
      t.forEach((s, i) => {
        const wd = wide(s, 9.5) + 12, m = cx + wd / 2;
        body += text(m, 18, s, x.includes(i) ? 'faint' : '') + (x.includes(i) ? line(m - wd / 2 + 4, 23, m + wd / 2 - 4, 13, 'red') : '') + (r.includes(i) ? ring(m, 18, wd / 2 + 1, 13) : ''); cx += wd;
      });
      const [g, next] = shrink(cx, 38, body, y); out += g; y = next;
    }
    return [out, y];
  },
  // Three sets. n: middle set and the two others, s: statement type and whether it starts from the middle set
  venn({ n, s }) {
    const M = [160, 92, 40], mark = (x, y, t) => text(x, y, t, 'red');
    let out = '', extra = '';
    const both = s.every(([t, start]) => t === 'A' && start), pens = ['', 'red', 'green'];
    s.forEach(([type, start], i) => {
      const d = i ? 1 : -1, big = type === 'A' && start;
      const [x, r] = big ? [M[0] + d * (both ? 16 : 10), 62] : type === 'A' ? [M[0] + d * 20, 15] : type === 'E' ? [M[0] + d * 88, 30] : [M[0] + d * 50, 32];
      extra += ring(x, M[1], r, r, pens[i + 1]);
      if (type === 'E') extra += mark(M[0] + d * 49, M[1], '✗');
      if (type === 'O') extra += mark(start ? M[0] - d * 8 : x + d * 12, M[1], '✓');
      if (type === 'I') extra += mark(M[0] + d * 29, M[1], '✓');
      const lx = i ? 250 : 70;
      extra += line(lx, 164, x + d * r * 0.55, M[1] + r * 0.8, `thin ${pens[i + 1]}`) + text(lx, 176, n[i + 1], `small ${pens[i + 1]}`);
    });
    out += ring(...M, M[2], 'blue') + line(M[0], 24, M[0], M[1] - 42, 'thin') + text(M[0], 13, n[0], 'small');
    return [out + extra, 192];
  },
  // Family tree. p: name, gender, column, row; e: m = married, s = brother or sister, p = parent above child
  tree({ p, e, r }) {
    const cols = Math.max(...p.map(q => q[2])), gapX = Math.min(74, cols ? 250 / cols : 74), left = (W - cols * gapX) / 2, rows = Math.max(...p.map(q => q[3]));
    const longest = Math.max(...p.map(q => q[0].length)), rx = longest > 2 ? Math.min(gapX / 2 - 5, longest * 4 + 5) : 14, at = {};
    for (const [name, , x, y] of p) at[name] = [left + x * gapX, 24 + y * 62];
    let out = e.map(([type, a, b]) => {
      const [A, B] = [at[a], at[b]], d = Math.sign(B[0] - A[0]);
      if (type === 'p') return line(A[0], A[1] + 15, B[0], B[1] - 15);
      const high = Math.abs(A[0] - B[0]) > gapX * 1.5; // someone sits between them: go over the top
      if (type === 'm') return high ? `<path d="M${r1(A[0])} ${A[1] - 15}Q${r1((A[0] + B[0]) / 2)} ${A[1] - 40} ${r1(B[0])} ${B[1] - 15}"/>` : line(A[0] + d * rx, A[1] - 3, B[0] - d * rx, B[1] - 3) + line(A[0] + d * rx, A[1] + 3, B[0] - d * rx, B[1] + 3);
      return high ? `<path class="dash" d="M${r1(A[0])} ${A[1] - 15}Q${r1((A[0] + B[0]) / 2)} ${A[1] - 40} ${r1(B[0])} ${B[1] - 15}"/>` : line(A[0] + d * rx, A[1], B[0] - d * rx, B[1], 'dash');
    }).join('');
    for (const [name, sex] of p) {
      const [x, y] = at[name], cls = r.includes(name) ? 'asked' : 'paper';
      out += (sex === 'M' ? `<rect class="${cls}" x="${r1(x - rx)}" y="${y - 14}" width="${r1(rx * 2)}" height="28" rx="2"/>` : `<ellipse class="${cls}${sex ? '' : ' dash'}" cx="${r1(x)}" cy="${y}" rx="${r1(rx)}" ry="15"/>`) + text(x, y, name, longest > 2 ? 'small' : '');
    }
    return [out, 48 + rows * 62];
  },
  // A walk. l: direction and distance of each part, e: only the final direction matters
  path({ l, e }) {
    const go = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, pts = [[0, 0]];
    for (const [d, n] of l) { const [x, y] = pts.at(-1); pts.push([x + go[d][0] * n, y + go[d][1] * n]); }
    const squeeze = (k, size) => { // keeps the order of the points but gives short parts enough room
      const v = [...new Set(pts.map(p => Math.round(p[k] * 100) / 100))].sort((a, b) => a - b), span = v.at(-1) - v[0] || 1, min = Math.min(30, size / v.length);
      const gaps = v.slice(1).map((q, i) => Math.max(min, (q - v[i]) / span * size)), k2 = Math.min(1, size / (gaps.reduce((a, b) => a + b, 0) || 1)), map = new Map([[v[0], 0]]);
      let sum = 0; gaps.forEach((q, i) => { sum += q * k2; map.set(v[i + 1], sum); });
      return [q => map.get(Math.round(q * 100) / 100), sum];
    };
    const [fx, w] = squeeze(0, 200), [fy, h] = squeeze(1, 150), left = (W - w) / 2, P = pts.map(([x, y]) => [left + fx(x), 26 + fy(y)]);
    let out = '';
    l.forEach(([d, n], i) => {
      const [a, b] = [P[i], P[i + 1]], flat = go[d][0] !== 0;
      out += arrow(...a, ...b) + text((a[0] + b[0]) / 2 + (flat ? 0 : d === 'N' ? 13 : -13), (a[1] + b[1]) / 2 + (flat ? (d === 'E' ? -10 : 11) : 0), n, 'small');
    });
    const end = P.at(-1), start = P[0], off = (p, q) => { const a = Math.atan2(p[1] - q[1], p[0] - q[0]); return [p[0] + 15 * Math.cos(a), p[1] + 15 * Math.sin(a)]; };
    if (!e) out += line(...end, ...start, 'red dash');
    const S = e || (start[0] === end[0] && start[1] === end[1]) ? [start[0] - 14, start[1] + 8] : off(start, end), T = off(end, e ? P.at(-2) : start);
    out += `<circle class="dot" cx="${r1(start[0])}" cy="${r1(start[1])}" r="3.5"/>` + text(...S, 'A', 'red') + (e ? '' : `<circle class="dot" cx="${r1(end[0])}" cy="${r1(end[1])}" r="3.5"/>` + text(...T, 'P', 'red'));
    out += arrow(300, 40, 300, 18, 'thin') + text(300, 8, 'N', 'small');
    return [out, h + 52];
  },
  places({ p, r }) {
    const cols = Math.max(...p.map(q => q[1])), rows = Math.max(...p.map(q => q[2])), gap = Math.min(80, 230 / (cols || 1)), left = (W - cols * gap) / 2 - 10, at = q => [left + q[1] * gap, 24 + q[2] * 48];
    const [a, b] = r.map(n => at(p.find(q => q[0] === n))), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return [p.map(q => text(...at(q), q[0]) + (r.includes(q[0]) ? ring(...at(q), 13, 13) : '')).join('') + (Math.abs(b[1] - a[1]) < 1 && Math.abs(b[0] - a[0]) > gap * 1.5
      ? `<path class="red dash" d="M${r1(a[0])} ${a[1] + 15}Q${r1((a[0] + b[0]) / 2)} ${a[1] + 44} ${r1(b[0])} ${b[1] + 15}"/>` + head(b[0], b[1] + 15, -2, 'red')
      : arrow(a[0] + 17 * Math.cos(t), a[1] + 17 * Math.sin(t), b[0] - 17 * Math.cos(t), b[1] - 17 * Math.sin(t), 'red dash')) + arrow(302, 44, 302, 20, 'thin') + text(302, 9, 'N', 'small'), 48 + rows * 48];
  },
  // A sum. o: as printed, n: the new sign above a changed one, l: the lines below
  work({ o, n, l }) {
    let x = 0, body = '';
    o.forEach((s, i) => {
      const w = wide(s, 10) + 10, m = x + w / 2, changed = n[i] !== undefined;
      body += text(m, 36, s, changed ? 'faint' : '') + (changed ? line(m - 8, 41, m + 8, 31, 'red') + text(m, 14, n[i], 'red') : ''); x += w;
    });
    let [out, y] = shrink(x, Object.keys(n).length ? 52 : 40, `<g transform="translate(0 ${Object.keys(n).length ? 0 : -14})">${body}</g>`, 2);
    l.forEach((s, i) => {
      const last = i === l.length - 1, [g, next] = shrink(wide(s, 9), 28, text(wide(s, 9) / 2, 14, s, last ? 'red' : ''), y); out += g;
      if (last) out += line(W / 2 - 26, y + 27, W / 2 + 26, y + 26, 'red');
      y = next;
    });
    return [out, y + 6];
  },
  // People in a line. n: how many, d: places with a name, t and b: braces above and below from place to place
  bar({ n, d, t, b }) {
    const X = i => 22 + (i - 1) / (n - 1) * 276, mid = 62;
    const near = d.length > 1 && d.some((q, i) => i && Math.abs(X(q[0]) - X(d[i - 1][0])) < 42), named = d.some(q => q[1]);
    const brace = (from, to, s, up) => { const [x1, x2] = [X(from), X(to)], y = mid + (up ? -14 : named ? 34 : 14) + (up || !near ? 0 : 12), k = up ? -1 : 1; return `<path class="thin" d="M${r1(x1)} ${y}v${7 * k}H${r1(x2)}v${-7 * k}"/>` + text(Math.min(W - wide(s, 3.4) - 4, Math.max(wide(s, 3.4) + 4, (x1 + x2) / 2)), y + 18 * k, s, 'small red'); };
    let out = line(X(1), mid, X(n), mid);
    for (let i = 0; i <= 12; i++) out += line(X(1) + i * 23, mid - 4, X(1) + i * 23, mid + 4, 'thin');
    d.forEach(([i, name], k) => { out += `<circle class="dot" cx="${r1(X(i))}" cy="${mid}" r="5.5"/>` + (name ? text(Math.max(wide(name, 3.6), Math.min(W - wide(name, 3.6), X(i))), mid + 17 + (near && k % 2 ? 13 : 0), name, 'small') : ''); });
    t.forEach(([p, q, s]) => out += brace(p, q, s, true)); b.forEach(([p, q, s]) => out += brace(p, q, s, false));
    return [out, mid + (named ? 66 : 46) + (near ? 12 : 0)];
  },
  // Data sufficiency. i: what each statement gives, v: which is enough (1, 2, B = both together, N = not even together)
  ds({ i, v }) {
    const rows = [['I', i[0], v === '1'], ['II', i[1], v === '2'], ['I + II', '', v !== 'N']];
    return [rows.map(([name, note, ok], k) => {
      const y = 20 + k * 34; if (k === 2 && v !== 'B' && v !== 'N') return '';
      return text(28, y, name, 'small') + `<text class="note" x="58" y="${y}">${esc(k === 2 ? '' : note)}</text>` + text(300, y, ok ? '✓' : '✗', ok ? 'green big' : 'red big') + line(12, y + 17, 308, y + 16, 'thin');
    }).join(''), v === 'B' || v === 'N' ? 110 : 76];
  },
};

export function sketch({ kind, data }) {
  const [body, height] = kinds[kind](data);
  return `<svg viewBox="0 0 ${W} ${Math.ceil(height)}" aria-hidden="true">${body}</svg>${data.f ? `<p class="result" lang="en">${esc(data.f)}</p>` : ''}`;
}
export const sketchKinds = Object.keys(kinds);
