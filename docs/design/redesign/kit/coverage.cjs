// Writes the coverage tables of the app redesign: one file per surface under docs/design/redesign-coverage/.
// A row per existing board (from each folder's canvas.json) and per state of docs/design/missing-boards-2026-11.md.
// A board counts as redrawn when a module under ../boards/<surface>/ exports it; an inventory state counts as drawn when a
// board lists its id in `covers` (ids look like CP-A-12: surface, section letter, row number).
// Usage: node coverage.cjs            Prints the totals; exits 1 with --strict when anything is still pending.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..', '..', '..');
const out = path.join(root, 'docs/design/redesign-coverage');
const SURFACES = [
  { key: 'client-phone', id: 'CP', folder: 'design/client/phone', heading: 'App de clientas en celular', name: 'Clientas en celular', lots: [2, 3, 4, 5] },
  { key: 'staff-phone', id: 'EP', folder: 'design/staff/phone', heading: 'App del equipo en celular', name: 'Equipo en celular', lots: [7, 8, 9] },
  { key: 'client-tablet', id: 'CT', folder: 'design/client/tablet', heading: 'App de clientas en tablet', name: 'Clientas en tablet', lots: [6] },
  { key: 'staff-tablet', id: 'ET', folder: 'design/staff/tablet', heading: 'App del equipo en tablet', name: 'Equipo en tablet', lots: [10] },
];
// Which batch redraws an existing board, by the start of its file name.
const LOT_OF = [
  [/^(C01|C02|C19|C20|C21|C26|CW|CP)/, 2], [/^C0[3-6]/, 3], [/^(C08|C09|C10|C11|C12|C17)/, 4], [/^C(1[3-68]|2[2-5])/, 5],
  [/^E-[AINS]\d/, 7], [/^E-[CRPKH]\d/, 8], [/^E-[DFM]\d/, 9], [/^\d\dT/, 6], [/^E-.*T/, 10],
];
const lotOf = (file, surface) => (surface.lots.length === 1 ? surface.lots[0] : (LOT_OF.find(([re]) => re.test(file)) || [0, surface.lots[0]])[1]);

const inventory = fs.readFileSync(path.join(root, 'docs/design/missing-boards-2026-11.md'), 'utf8').split('\n');
const statesOf = (surface) => {
  const rows = []; let on = false; let section = -1;
  for (const line of inventory) {
    if (line.startsWith('## ')) on = line.startsWith(`## ${surface.heading}`);
    else if (on && line.startsWith('### ')) section += 1;
    else if (on && /^\| \d+ \|/.test(line)) { const c = line.split('|').map((s) => s.trim()); rows.push({ id: `${surface.id}-${String.fromCharCode(65 + section)}-${c[1]}`, screen: c[2], state: c[3], lot: surface.lots[Math.min(section, surface.lots.length - 1)] }); }
  }
  return rows;
};

fs.mkdirSync(out, { recursive: true });
let pending = 0; const totals = [];
for (const s of SURFACES) {
  const dir = path.join(__dirname, '..', 'boards', s.key);
  const drawn = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.cjs')).flatMap((f) => require(path.join(dir, f))) : [];
  const byName = new Map(drawn.map((b) => [b.repoName || b.file, b])); const covers = new Map(drawn.flatMap((b) => (b.covers || []).map((id) => [id, b.repoName || b.file])));
  const index = JSON.parse(fs.readFileSync(path.join(root, s.folder, 'canvas.json'), 'utf8'));
  const boards = Object.keys(index.boards).sort(); const states = statesOf(s);
  const done = boards.filter((b) => byName.has(b)).length; const drawnStates = states.filter((r) => covers.has(r.id)).length;
  pending += boards.length - done + states.length - drawnStates; totals.push([s.name, boards.length, done, states.length, drawnStates]);
  const esc = (t) => t.replace(/\|/g, '\\|');
  const md = [`# Cobertura del rediseño: ${s.name}`, '', `Generado por \`docs/design/redesign/kit/coverage.cjs\`; no se edita a mano. Carpeta: \`${s.folder}/\`.`, '',
    `## Tableros (${done} de ${boards.length} redibujados)`, '', '| Tablero | Título | Lote | Estado |', '|---|---|---|---|',
    ...boards.map((b) => `| \`${b}\` | ${esc(index.boards[b].title || '')} | ${byName.has(b) ? byName.get(b).lot || 1 : lotOf(b, s)} | ${byName.has(b) ? 'Redibujado' : 'Pendiente'} |`), '',
    `## Estados del inventario (${drawnStates} de ${states.length} dibujados)`, '', 'El texto y la ruta del código de cada estado están en `docs/design/missing-boards-2026-11.md`, misma sección y número.', '', '| Id | Pantalla | Estado | Lote | Tablero |', '|---|---|---|---|---|',
    ...states.map((r) => `| ${r.id} | ${esc(r.screen)} | ${esc(r.state)} | ${r.lot} | ${covers.has(r.id) ? `\`${covers.get(r.id)}\`` : 'Pendiente'} |`), ''];
  fs.writeFileSync(path.join(out, `${s.key}.md`), md.join('\n'));
}
console.log(totals.map(([n, b, d, st, ds]) => `${n}: ${d}/${b} tableros, ${ds}/${st} estados`).join('\n'));
console.log(`Pendientes: ${pending}`);
if (process.argv.includes('--strict') && pending) process.exit(1);
