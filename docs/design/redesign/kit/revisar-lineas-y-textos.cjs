// Proves what lineas-y-textos.cjs did to the boards (follow-ups 370 and 371).
// Usage: node revisar-lineas-y-textos.cjs <before dir> <after dir> [report.json] [--parte i/n]
//   fuente   the source differs in something other than type, lines and the space they leave: copy, order, colours, drawings
//   letra    a font other than Oranienbaum and Fira Sans, or a size outside the scale on a board that is not in large type
//   corte    text that now leaves its box, the screen or its column, or a label that now takes more lines
//   choque   two texts that now touch
const fs = require('fs');
const path = require('path');
const { parse } = require('./bloques-344u.cjs');
const { chromium } = require(require.resolve('@playwright/test', { paths: [path.join(__dirname, '../../../../apps/admin-web')] }));
const FOLDERS = ['client/phone', 'client/tablet', 'staff/phone', 'staff/tablet', 'web'];
const ALLOWED = /^(font-family|font-size|font-weight|line-height|letter-spacing|text-transform|border-top|border-bottom|margin-top|background-(image|repeat|position|size|origin))$/;
const [, , A, B, out] = process.argv; const at = process.argv.indexOf('--parte');
const [part, parts] = at < 0 ? [0, 1] : process.argv[at + 1].split('/').map(Number);

const board = (s) => parse(s.slice(s.indexOf('</helmet>') + 9, s.lastIndexOf('</x-dc>')));
const style = (n) => Object.fromEntries((((n.attrs || '').match(/style="([^"]*)"/) || [])[1] || '').match(/(?:[^;(]|\([^)]*\))+/g)?.filter((d) => d.trim()).map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; }) || []);
const bare = (n) => (n.attrs || '').replace(/\s*style="[^"]*"/, '');
const isLine = (n) => { const s = style(n); return n.tag && !n.kids.length && /^[12]px$/.test(s.height || ''); };
const source = (a, b, found) => {
  if ((a.text ?? null) !== (b.text ?? null) || a.tag !== b.tag || bare(a) !== bare(b)) { found.add(`${a.tag || a.text} / ${b.tag || b.text}`); return; }
  const x = style(a); const y = style(b);
  for (const p of new Set([...Object.keys(x), ...Object.keys(y)])) if (x[p] !== y[p] && !ALLOWED.test(p) && !(p === 'background' && isLine(a))) found.add(`${p}: ${x[p]} -> ${y[p]}`);
  // The lines that go are elements of their own: both sides are compared without them.
  const x2 = (a.kids || []).filter((k) => !isLine(k)); const y2 = (b.kids || []).filter((k) => !isLine(k));
  if (x2.length !== y2.length || (b.kids || []).length > (a.kids || []).length) { found.add(`${a.tag}: ${x2.length} -> ${y2.length} elementos`); return; }
  x2.forEach((k, i) => source(k, y2[i], found));
};

const measure = () => {
  const root = document.querySelector('[data-c="pantalla"]') || document.body; const R = root.getBoundingClientRect(); const list = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode; const e = n.parentElement; if (!n.data.trim() || /STYLE|SCRIPT/.test(e.tagName) || e.closest('svg,[style*="linear-gradient(120deg"]')) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); const s = getComputedStyle(e);
    const rows = new Set([...r.getClientRects()].map((q) => Math.round(q.top / 4))).size;
    let cut = b.right > R.right + 1 && b.left < R.right || b.left < R.left - 1;
    for (let a = e, k = 0; a && a !== root && k < 4 && !cut; a = a.parentElement, k += 1) { const q = a.getBoundingClientRect(); const z = getComputedStyle(a); if (z.display === 'inline') continue; if (b.right > q.right + 1.5 || b.left < q.left - 1.5 || (a.style.height && (b.bottom > q.bottom + 2 || b.top < q.top - 2) && z.position !== 'absolute')) cut = true; if (z.position === 'absolute' || z.overflowX !== 'visible') break; }
    const layer = e.closest('[data-c="hoja"],[data-c="dialogo"],[data-c="barra-de-pestanas"],[data-c="pie-de-accion"],[data-c="hoja-de-acceso"],[data-c="menu-emergente"],[data-c="panel-lateral"],[data-c="aviso-breve"],[data-c="toast"]');
    list.push({ t: n.data.trim().slice(0, 40), fam: s.fontFamily.split(',')[0].replace(/["']/g, ''), size: parseFloat(s.fontSize), x: b.left - R.left, y: b.top - R.top, r: b.right - R.left, b: b.bottom - R.top, rows, cut, layer: layer ? layer.dataset.c : '', act: !!e.closest('[data-c^="boton"],[data-c="etiqueta"],[data-c="selector"],nav'), out: b.bottom > R.bottom - 1 });
  }
  const hits = new Set();
  for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) { const p = list[i]; const q = list[j]; if (p.layer !== q.layer) continue; const w = Math.min(p.r, q.r) - Math.max(p.x, q.x); const h = Math.min(p.b, q.b) - Math.max(p.y, q.y); if (w > 2 && h > Math.min(p.b - p.y, q.b - q.y) * 0.3) hits.add(`${p.t} × ${q.t}`); }
  // How far the content under the fixed bar reaches, on a screen that does not scroll.
  return { list, hits: [...hits] };
};

(async () => {
  const files = FOLDERS.flatMap((d) => fs.readdirSync(path.join(B, d)).filter((f) => f.endsWith('.dc.html')).sort().map((f) => `${d}/${f}`)).filter((_, i) => i % parts === part);
  const browser = await chromium.launch(); const results = {}; let next = 0;
  const open = async (page, dir, f) => {
    const s = fs.readFileSync(path.join(dir, f), 'utf8'); const from = s.indexOf('</helmet>');
    const tmp = path.join(dir, path.dirname(f), `.rev-${process.pid}-${page.slot}.html`);
    fs.writeFileSync(tmp, `<!doctype html><html lang="es"><head><meta charset="utf-8">${s.slice(s.indexOf('<helmet>') + 8, from)}</head><body>${s.slice(from + 9, s.lastIndexOf('</x-dc>'))}</body></html>`);
    try { await page.goto(`file://${tmp}`); await page.evaluate(() => document.fonts.ready); return await page.evaluate(measure); } finally { fs.unlinkSync(tmp); }
  };
  await Promise.all([0, 1].map(async (slot) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1400 } }); page.slot = slot;
    while (next < files.length) {
      const f = files[next]; next += 1; const bad = [];
      const found = new Set(); source(board(fs.readFileSync(path.join(A, f), 'utf8')), board(fs.readFileSync(path.join(B, f), 'utf8')), found);
      for (const x of found) bad.push(['fuente', x.slice(0, 160)]);
      const a = await open(page, A, f); const b = await open(page, B, f);
      const big = b.list.some((x) => Math.abs(x.size - Math.round(x.size)) > 0.01) || /letra-(gr|a)|E-D01m|E-S07n|E-P02g/.test(f);
      const scale = f.startsWith('web') ? [34, 38, 20, 17, 16, 15, 14, 12] : f.includes('tablet') ? [64, 44, 34, 38, 20, 17, 16, 14, 12] : [44, 34, 38, 20, 17, 16, 14, 12];
      for (const x of b.list) {
        if (x.fam === 'Crimson Pro') bad.push(['letra', `Crimson ${x.size} ${x.t}`]);
        else if (/Fira Sans|Oranienbaum/.test(x.fam) && !big && !/E-I15/.test(f) && x.size < 70 && !scale.includes(x.size)) bad.push(['letra', `${x.fam} ${x.size} ${x.t}`]);
      }
      const same = a.list.length === b.list.length;
      if (same) b.list.forEach((x, i) => { const y = a.list[i];
        if (x.cut && !y.cut) bad.push(['corte', `${x.t} (${y.size} -> ${x.size})`]);
        else if (x.rows > y.rows && (x.act || x.fam === 'Oranienbaum' || x.size >= 20)) bad.push(['corte', `${x.t}: ${y.rows} -> ${x.rows} renglones`]);
        else if (x.out && !y.out) bad.push(['corte', `${x.t}: sale por abajo`]); });
      for (const h of b.hits) if (!a.hits.includes(h)) bad.push(['choque', h]);
      if (bad.length) results[f] = bad;
    }
  }));
  await browser.close();
  const count = {}; for (const bad of Object.values(results)) for (const k of new Set(bad.map((x) => x[0]))) count[k] = (count[k] || 0) + 1;
  console.log(`${files.length} tableros, ${Object.keys(results).length} con fallas`, JSON.stringify(count));
  if (out && !out.startsWith('--')) fs.writeFileSync(out, JSON.stringify(results));
  process.exitCode = Object.keys(results).length ? 1 : 0;
})();
