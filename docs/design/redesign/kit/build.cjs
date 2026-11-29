// Builds the boards of one surface into a Claude Design canvas folder (never into design/: the export is read back from the canvas).
// Usage: node build.cjs <surface> <outDir> [filter]   surface = system | client-phone | client-tablet | staff-phone | staff-tablet
// Each module in ../boards/<surface>/ exports a list of { file, title, w, h, html, section }.
const fs = require('fs');
const path = require('path');
const { doc } = require('./shell.cjs');

const [surface, out, filter] = process.argv.slice(2);
const src = path.join(__dirname, '..', 'boards', surface);
const boards = fs.readdirSync(src).filter((f) => f.endsWith('.cjs')).sort().flatMap((f) => require(path.join(src, f)));
const picked = boards.filter((b) => !filter || b.file.includes(filter));
const proj = path.join(out, 'project');
fs.mkdirSync(proj, { recursive: true });
const seen = new Set();
for (const b of picked) {
  if (seen.has(b.file)) throw new Error(`duplicate board ${b.file}`);
  seen.add(b.file);
  if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]*\.dc\.html$/.test(b.file)) throw new Error(`canvas-unsafe name ${b.file}`);
  fs.writeFileSync(path.join(proj, b.file), doc(b));
}
// Lay the boards out in rows by section: 80 px between frames, a title above each row.
const index = { v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }, title: `Rediseño opción 3 · ${surface}`, launch: { view: 'canvas' }, pages: [], boards: {}, order: [], notes: {}, designSystems: [] };
const sections = [...new Set(picked.map((b) => b.section || 'Tableros'))];
let y = 300;
sections.forEach((s, i) => {
  const list = picked.filter((b) => (b.section || 'Tableros') === s);
  let x = 0; let rowH = 0;
  for (const b of list) { index.boards[b.file] = { x, y, w: b.w, h: b.h, title: b.title }; index.order.push(b.file); x += b.w + 80; rowH = Math.max(rowH, b.h); }
  index.notes[`n-${i}`] = { x: 0, y: y - 280, text: s, kind: 'title1', maxW: Math.max(x - 80, 390) };
  y += rowH + 700;
});
fs.writeFileSync(path.join(proj, 'canvas.json'), `${JSON.stringify(index, null, 1)}\n`);
console.log(`${picked.length} board(s) → ${proj}`);
