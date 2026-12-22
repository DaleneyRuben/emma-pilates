// Exports one batch of the web redesign from the files read back from its Claude Design canvas into design/web/.
// Usage: node exportar-web.cjs <folder holding project/> <batch number | todo>
// «todo» exports every board of a build (build.cjs web <folder>, with MARCA_WEB=1 for the Brand Book) and lays the whole index out again.
// Copies every board of the batch (laptop and phone), the illustrations they load, deletes the old boards they replace and the
// boards the code can no longer show (coverage.cjs `obsolete`) of the batch's sections, and merges design/web/canvas.json: the
// batch's boards go in their own rows under «Rediseño · <section>», below every other board; replaced entries leave the index.
const fs = require('fs');
const path = require('path');

const [src, lotArg] = process.argv.slice(2);
const all = lotArg === 'todo';
const lot = Number(lotArg);
const root = path.join(__dirname, '..', '..', '..', '..');
const web = path.join(root, 'design/web');
const dir = path.join(__dirname, '..', 'boards', 'web');
const boards = fs.readdirSync(dir).filter((f) => f.endsWith('.cjs')).sort().flatMap((f) => require(path.join(dir, f))).filter((b) => all || b.lot === lot);
if (!boards.length) throw new Error(`no boards in batch ${lot}`);
const proj = path.join(src, 'project');
const index = JSON.parse(fs.readFileSync(path.join(web, 'canvas.json'), 'utf8'));

if (all) Object.assign(index, { boards: {}, order: [], notes: {} });

const replaced = new Set(boards.flatMap((b) => b.replaces || []));
for (const r of replaced) { if (fs.existsSync(path.join(web, r))) fs.rmSync(path.join(web, r)); delete index.boards[r]; }
const ill = new Set();
const logos = new Set();
for (const b of boards) {
  const from = path.join(proj, b.file);
  if (!fs.existsSync(from)) throw new Error(`not read back from the canvas: ${b.file}`);
  const html = fs.readFileSync(from, 'utf8');
  for (const m of html.matchAll(/ill\/([a-z0-9_]+\.png)/g)) ill.add(m[1]);
  for (const m of html.matchAll(/src="(emma-logo[a-z-]*\.png)"/g)) logos.add(m[1]);
  fs.writeFileSync(path.join(web, b.file), html);
  delete index.boards[b.file];
}
fs.mkdirSync(path.join(web, 'ill'), { recursive: true });
for (const i of ill) fs.copyFileSync(path.join(proj, 'ill', i), path.join(web, 'ill', i));

for (const l of logos) fs.copyFileSync(path.join(proj, l), path.join(web, l));

// Lay the batch out below everything else: one row per section, each laptop board followed by its phone twin.
const bottom = all ? -400 : Math.max(0, ...Object.values(index.boards).map((b) => b.y + b.h), ...Object.values(index.notes || {}).map((n) => n.y + 100));
let y = bottom + 700;
index.notes = index.notes || {};
const sections = [...new Set(boards.map((b) => b.section))];
for (const s of sections) {
  const key = `${all ? 'marca' : `rediseno-${lot}`}-${s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}`;
  index.notes[key] = { x: 0, y: y - 280, text: all ? s : `Rediseño · ${s}`, kind: 'title1', maxW: 9000 };
  let x = 0; let rowH = 0;
  for (const b of boards.filter((x2) => x2.section === s)) {
    const twin = b.file.endsWith('-cel.dc.html');
    if (!twin && x + b.w > 9000) { x = 0; y += rowH + 200; rowH = 0; }
    index.boards[b.file] = { x, y, w: b.w, h: b.h, title: b.title };
    x += b.w + (twin ? 160 : 80); rowH = Math.max(rowH, b.h);
  }
  y += rowH + 700;
}
index.order = [...index.order.filter((f) => index.boards[f] && !boards.some((b) => b.file === f)), ...boards.map((b) => b.file)];
fs.writeFileSync(path.join(web, 'canvas.json'), `${JSON.stringify(index, null, 1)}\n`);
console.log(`${boards.length} boards exported, ${replaced.size} replaced boards removed, ${ill.size} illustrations`);
