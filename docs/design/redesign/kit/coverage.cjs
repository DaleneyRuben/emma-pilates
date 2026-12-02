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
  // The admin web (batches 11–17): the November rows (W-A, W-B) plus the states added in December (W-G, docs/design/web-inventory-2026-12.md).
  // Every web screen comes out at laptop and phone size; a phone board stands in for the old 420 px board it replaces.
  { key: 'web', id: 'W', folder: 'design/web', heading: 'Web de administración', name: 'Web de administración', lots: [11, 15], extra: 'docs/design/web-inventory-2026-12.md',
    obsolete: ['RW-clientas-cortesia.dc.html', 'RW-clientas-acceso-prueba.dc.html', 'RW-clientas-acceso-prueba-dado.dc.html', 'RW-clientas-acceso-prueba-error.dc.html', 'RW-sueldos.dc.html', 'RW-sueldos-420.dc.html'] },
];
// Which web batch draws a screen, by the section its name starts with.
const WEB_LOT = [[/^(Acceso|Marco|Inicio|RW-(acceso|marco|inicio))/, 11], [/^(Horario|RW-horario)/, 12], [/^(Clientas|RW-clientas)/, 13], [/^(Promociones|Comentarios|RW-(promos|campana|referidos|comentarios))/, 14],
  [/^(Dinero|Pagos|Caja|Sueldos|Gastos|RW-(pagos|caja|sueldos|gastos|personal-sueldo))/, 15], [/^(Estudio|Personal|Insumos|Equipos|RW-(personal|insumos|equipos))/, 16], [/^(Informes|Ajustes|RW-(informes|ajustes))/, 17]];
const webLot = (text) => (WEB_LOT.find(([re]) => re.test(text)) || [0, 17])[1];
// Which batch redraws an existing board, by the start of its file name.
const LOT_OF = [
  [/^(C01|C02|C19|C20|C21|C26|CW|CP)/, 2], [/^C0[3-6]/, 3], [/^(C08|C09|C10|C11|C12|C17)/, 4], [/^C(1[3-68]|2[2-5])/, 5],
  [/^E-[AINS]\d/, 7], [/^E-[CRPKH]\d/, 8], [/^E-[DFM]\d/, 9], [/^\d\dT/, 6], [/^E-.*T/, 10],
];
const lotOf = (file, surface) => (surface.key === 'web' ? webLot(file) : surface.lots.length === 1 ? surface.lots[0] : (LOT_OF.find(([re]) => re.test(file)) || [0, surface.lots[0]])[1]);

const inventory = fs.readFileSync(path.join(root, 'docs/design/missing-boards-2026-11.md'), 'utf8').split('\n');
const statesOf = (surface) => {
  const rows = []; let on = false; let section = -1;
  for (const line of inventory) {
    if (line.startsWith('## ')) on = line.startsWith(`## ${surface.heading}`);
    else if (on && line.startsWith('### ')) section += 1;
    else if (on && /^\| \d+ \|/.test(line)) { const c = line.split('|').map((s) => s.trim()); rows.push({ id: `${surface.id}-${String.fromCharCode(65 + section)}-${c[1]}`, screen: c[2], state: c[3], lot: surface.key === 'web' ? webLot(c[2]) : surface.lots[Math.min(section, surface.lots.length - 1)] }); }
  }
  if (surface.extra) {
    let on2 = false;
    for (const line of fs.readFileSync(path.join(root, surface.extra), 'utf8').split('\n')) {
      if (line.startsWith('## ')) on2 = line.startsWith('## 2.');
      else if (on2 && /^\| \d+ \|/.test(line)) { const c = line.split('|').map((x) => x.trim()); rows.push({ id: `${surface.id}-G-${c[1]}`, screen: `${c[2]} · ${c[3]}`, state: c[4], lot: webLot(c[2]) }); }
    }
  }
  return rows;
};

fs.mkdirSync(out, { recursive: true });
let pending = 0; const totals = [];
for (const s of SURFACES) {
  const dir = path.join(__dirname, '..', 'boards', s.key);
  const drawn = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.cjs')).flatMap((f) => require(path.join(dir, f))) : [];
  const byName = new Map(drawn.flatMap((b) => [[b.repoName || b.file, b], ...[...(b.replaces || []), ...(b.phoneReplaces || [])].map((r) => [r, b])]));
  const obsolete = new Set(s.obsolete || []); const covers = new Map(drawn.flatMap((b) => (b.covers || []).map((id) => [id, b.repoName || b.file])));
  const index = JSON.parse(fs.readFileSync(path.join(root, s.folder, 'canvas.json'), 'utf8'));
  const boards = Object.keys(index.boards).sort(); const states = statesOf(s);
  const done = boards.filter((b) => byName.has(b) || obsolete.has(b)).length; const drawnStates = states.filter((r) => covers.has(r.id)).length;
  pending += boards.length - done + states.length - drawnStates; totals.push([s.name, boards.length, done, states.length, drawnStates]);
  const esc = (t) => t.replace(/\|/g, '\\|');
  const md = [`# Cobertura del rediseño: ${s.name}`, '', `Generado por \`docs/design/redesign/kit/coverage.cjs\`; no se edita a mano. Carpeta: \`${s.folder}/\`.`, '',
    `## Tableros (${done} de ${boards.length} redibujados)`, '', '| Tablero | Título | Lote | Estado |', '|---|---|---|---|',
    ...boards.map((b) => `| \`${b}\` | ${esc(index.boards[b].title || '')} | ${byName.has(b) ? byName.get(b).lot || 1 : lotOf(b, s)} | ${obsolete.has(b) ? 'Ya no existe en el código: se borra' : byName.has(b) ? (byName.get(b).file === b ? 'Redibujado' : `Reemplazado por \`${byName.get(b).file}\``) : 'Pendiente'} |`), '',
    `## Estados del inventario (${drawnStates} de ${states.length} dibujados)`, '', 'El texto y la ruta del código de cada estado están en `docs/design/missing-boards-2026-11.md`, misma sección y número.', '', '| Id | Pantalla | Estado | Lote | Tablero |', '|---|---|---|---|---|',
    ...states.map((r) => `| ${r.id} | ${esc(r.screen)} | ${esc(r.state)} | ${r.lot} | ${covers.has(r.id) ? `\`${covers.get(r.id)}\`` : 'Pendiente'} |`), ''];
  fs.writeFileSync(path.join(out, `${s.key}.md`), md.join('\n'));
}
console.log(totals.map(([n, b, d, st, ds]) => `${n}: ${d}/${b} tableros, ${ds}/${st} estados`).join('\n'));
console.log(`Pendientes: ${pending}`);
if (process.argv.includes('--strict') && pending) process.exit(1);
