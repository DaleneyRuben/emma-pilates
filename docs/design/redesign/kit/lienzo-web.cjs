// Prepares the Claude Design canvas folder of one web batch from a build (build.cjs web <build>): keeps only the batch's boards,
// copies the illustrations and logo they load, and writes project/canvas.json with one row per section (each laptop board beside
// its phone twin) and files.json, the list of files to publish.
// Usage: node lienzo-web.cjs <build dir> <batch number> <out dir> "<canvas title>"
const fs = require('fs');
const path = require('path');

const [build, lotArg, out, title] = process.argv.slice(2);
const lot = Number(lotArg);
const root = path.join(__dirname, '..', '..', '..', '..');
const dir = path.join(__dirname, '..', 'boards', 'web');
const boards = fs.readdirSync(dir).filter((f) => f.endsWith('.cjs')).sort().flatMap((f) => require(path.join(dir, f))).filter((b) => b.lot === lot);
const proj = path.join(out, 'project');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(proj, 'ill'), { recursive: true });
const assets = new Set();
for (const b of boards) {
  const html = fs.readFileSync(path.join(build, 'project', b.file), 'utf8');
  fs.writeFileSync(path.join(proj, b.file), html);
  for (const m of html.matchAll(/src="((?:ill\/)?[a-z0-9_-]+\.png)"/g)) assets.add(m[1]);
}
for (const a of assets) fs.copyFileSync(a.startsWith('ill/') ? path.join(root, 'design/system', a) : path.join(root, 'design/web', a), path.join(proj, a));
const index = { v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }, title, launch: { view: 'canvas' }, pages: [], boards: {}, order: [], notes: {}, designSystems: [] };
let y = 300;
[...new Set(boards.map((b) => b.section))].forEach((s, i) => {
  index.notes[`n-${i}`] = { x: 0, y: y - 280, text: s, kind: 'title1', maxW: 9000 };
  let x = 0; let rowH = 0;
  for (const b of boards.filter((b2) => b2.section === s)) {
    const twin = b.file.endsWith('-cel.dc.html');
    if (!twin && x + b.w > 9000) { x = 0; y += rowH + 200; rowH = 0; }
    index.boards[b.file] = { x, y, w: b.w, h: b.h, title: b.title, is_interactive: true }; index.order.push(b.file);
    x += b.w + (twin ? 160 : 80); rowH = Math.max(rowH, b.h);
  }
  y += rowH + 700;
});
fs.writeFileSync(path.join(proj, 'canvas.json'), `${JSON.stringify(index, null, 1)}\n`);
const files = [...boards.map((b) => `project/${b.file}`), ...[...assets].map((a) => `project/${a}`)];
fs.writeFileSync(path.join(out, 'files.json'), JSON.stringify(files.map((p) => ({ path: p }))));
console.log(`${boards.length} boards, ${assets.size} assets, ${files.length + 1} files`);
