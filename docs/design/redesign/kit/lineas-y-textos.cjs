// Follow-ups 370 and 371 (owner, 2026-12-25): the divider lines and the text sizes of every board, apps and web.
// Usage: node lineas-y-textos.cjs <design dir> [--solo <regex>] [--informe <report.json>] [--probar] [--sin lineas|textos]
//   Rewrites the boards in place; --probar only reports. Meant to run once, on the boards as they were at fe065b065.
// Each board is opened in a browser without its runtime, every element numbered; the page says which style of which element
// changes, and only those declarations are written back into the source. Copy, order, colours and drawings are never touched.
// Lines (370): only between two rows of one list, #EADAD6, from where the text starts; none in lists of facts; one over a total.
// Text (371): Oranienbaum for titles and one main figure, Fira Sans for the rest, on eight sizes; no Crimson Pro.
const fs = require('fs');
const path = require('path');
const { parse, print } = require('./bloques-344u.cjs');
const { chromium } = require(require.resolve('@playwright/test', { paths: [path.join(__dirname, '../../../../apps/admin-web')] }));
const inPage = require('./lineas-y-textos-pagina.cjs');

const FOLDERS = ['client/phone', 'client/tablet', 'staff/phone', 'staff/tablet', 'web'];
const css = (n) => (n.attrs.match(/style="([^"]*)"/) || ['', ''])[1];
const setCss = (n, st) => { n.attrs = /style="/.test(n.attrs) ? n.attrs.replace(/style="[^"]*"/, () => `style="${st}"`) : `${n.attrs} style="${st}"`; };
// A style may hold url(data:…;base64,…): a semicolon inside brackets does not end a declaration.
const decls = (st) => (st.match(/(?:[^;(]|\([^)]*\))+/g) || []).filter((d) => d.trim());

const applyEdit = (n, { set = {}, drop = [] }) => {
  let ds = decls(css(n));
  const named = (p) => (d) => d.trim().startsWith(`${p}:`);
  for (const p of drop) ds = ds.filter((d) => !named(p)(d));
  for (const [p, v] of Object.entries(set)) {
    const i = ds.findLastIndex(named(p));
    if (i < 0) ds.push(`${p}:${v}`); else ds[i] = `${p}:${v}`;
  }
  setCss(n, ds.join(';'));
};

const START = '</helmet>'; const END = '</x-dc>';
const convert = async (page, file, src, opts) => {
  const from = src.indexOf(START) + START.length; const to = src.lastIndexOf(END);
  if (from < START.length || to < 0) throw new Error(`${file}: no board`);
  const root = parse(src.slice(from, to));
  if (print(root) !== src.slice(from, to)) throw new Error(`${file}: the tree does not print back the board`);
  const nodes = [];
  const walk = (n) => { for (const k of n.kids) if (k.tag) { nodes.push(k); walk(k); } };
  walk(root);
  const kept = nodes.map((n) => n.attrs);
  nodes.forEach((n, i) => { n.attrs = ` data-k="${i}"${n.attrs}`; });
  const helmet = src.slice(src.indexOf('<helmet>') + 8, from - START.length);
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">${helmet}</head><body>${print(root)}</body></html>`;
  nodes.forEach((n, i) => { n.attrs = kept[i]; });
  const tmp = path.join(path.dirname(file), `.lt-${opts.slot}.html`);
  fs.writeFileSync(tmp, html);
  let res;
  try {
    await page.goto(`file://${tmp}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    res = await page.evaluate(inPage, { name: path.basename(file, '.dc.html'), folder: opts.folder, sin: opts.sin, casos: opts.casos || {} });
  } finally { fs.unlinkSync(tmp); }
  for (const [k, edit] of Object.entries(res.edits)) {
    const n = nodes[+k];
    if (edit.remove) n.up.kids.splice(n.up.kids.indexOf(n), 1); else applyEdit(n, edit);
  }
  let head = src.slice(0, from);
  if (!opts.sin.includes('textos')) head = head.replace(/family=Crimson\+Pro:[^&"]*&(?:amp;)?/g, '');
  return { out: head + print(root) + src.slice(to), res };
};

const run = async (dir, opts) => {
  const files = FOLDERS.flatMap((folder) => fs.readdirSync(path.join(dir, folder)).filter((f) => f.endsWith('.dc.html') && (!opts.solo || opts.solo.test(`${folder}/${f}`))).sort().map((f) => ({ folder, f })));
  const browser = await chromium.launch(); const report = {}; const errors = [];
  let next = 0; let changed = 0;
  await Promise.all([0, 1, 2, 3, 4, 5].map(async (slot) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 2600 } });
    while (next < files.length) {
      const { folder, f } = files[next]; next += 1;
      const file = path.join(dir, folder, f); const src = fs.readFileSync(file, 'utf8');
      try {
        const { out, res } = await convert(page, file, src, { ...opts, slot, folder });
        report[`${folder}/${f}`] = { ...res, edits: Object.keys(res.edits).length };
        if (out !== src) { changed += 1; if (!opts.probar) fs.writeFileSync(file, out); }
      } catch (e) { errors.push(`${folder}/${f}: ${e.message.split('\n')[0]}`); }
    }
  }));
  await browser.close();
  return { files: files.length, changed, report, errors };
};
module.exports = { convert, run };

if (require.main === module) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
  if (!process.argv[2]) throw new Error('usage: node lineas-y-textos.cjs <design dir>');
  run(path.resolve(process.argv[2]), { solo: arg('--solo') && new RegExp(arg('--solo')), probar: process.argv.includes('--probar'), sin: [arg('--sin')].filter(Boolean), casos: JSON.parse(arg('--casos') || '{}') }).then(({ files, changed, report, errors }) => {
    const sum = (k) => Object.values(report).reduce((a, r) => a + r[k], 0);
    console.log(`${files} tableros, ${changed} cambian; líneas ${sum('lineasAntes')} -> ${sum('lineasDespues')}; textos cambiados ${sum('textos')}; ${errors.length} errores`);
    errors.slice(0, 20).forEach((e) => console.log(e));
    const odd = {}; for (const [f, r] of Object.entries(report)) for (const o of r.raros) (odd[o] ||= []).push(f);
    Object.entries(odd).slice(0, 60).forEach(([o, fs_]) => console.log('raro', o, fs_.length, fs_[0]));
    if (arg('--informe')) fs.writeFileSync(arg('--informe'), JSON.stringify(report));
    process.exitCode = errors.length ? 1 : 0;
  });
}
