// Shared pieces of the staff tablet, batch 10b (15-*.cjs): the inventory states of «App del equipo en tablet», rows 37–69. It exports
// no boards. As in batch 10a (10-*.cjs, whose pieces it requires), every board reads the phone board of the same state with `fone()`
// and lays its very blocks out the way apps/staff-mobile/src renders them at 834 pt; where a list's rows open a detail, the board draws
// the owner's list and detail (`dividida`, rules 31–32) with the chosen row filled (`elegir`), even where the code only stretches the
// phone layout — each module's header says where that is an open decision.
const Z = require('./10-0-piezas.cjs');

const { Y, M, P, C, h, screen, W, H, dentro, elegir } = Z;

// --- lists ------------------------------------------------------------------------------------------------------------------------------
// marcar(list, n): the n-th row (1-based) of a phone list card filled as the chosen one. Rows are the card's own links; a card whose rows
// sit one level down (a group label over them) is searched there too.
const marcar = (list, n) => { let i = 0;
  const walk = (el) => { const open = el.slice(0, el.indexOf('>') + 1); const kids = dentro(el);
    if (!kids.some((k) => k.startsWith('<a '))) return open + kids.map((k) => (k.startsWith('<div') ? walk(k) : k)).join('') + el.slice(el.lastIndexOf('<'));
    return open + kids.map((k) => (k.startsWith('<a ') && (i += 1) === n ? elegir(k) : k)).join('') + el.slice(el.lastIndexOf('<')); };
  const out = walk(list); if (i < n) throw new Error(`no row ${n} in the list`); return out; };

// --- the detail panel ---------------------------------------------------------------------------------------------------------------------
// The phone's own header in the panel beside the list: no back control (there is nowhere to go back to beside the list, as C02T's file),
// the title an h2 under the screen's h1, the eyebrow and the subtitle kept. `drop` lines it up with the list's title: 52 under a back
// control, 32 under a role capsule.
const enPanel = (head, drop = 52) => head.replace(/^(<div [^>]*>)<a [\s\S]*?<\/a>/, '$1').replace('data-c="encabezado"', 'data-c="encabezado-del-panel"')
  .replace(/<h1 style="([^"]*)">([\s\S]*?)<\/h1>/, '<h2 style="$1">$2</h2>').replace(/^<div style="/, `<div style="margin-top:${drop}px;`);
// The screen's one main card stays on the list's side (rule 19): the panel's own main card turns into a white card with the same words.
const blanca = (html) => html.replace(P.HERO, `position:relative;overflow:hidden;${P.CARD}`).replace(/background-image:linear-gradient\(150deg,#9C6864 -?\d+%,#93615D \d+%\);/, '')
  .replace('data-c="tarjeta-principal"', 'data-c="tarjeta"').replace(/<img [^>]*>/g, '').split(`color:${C.blanco};border:1px solid ${C.blanco};`).join(`color:${C.r600};border:1px solid ${C.r400};`)
  .split(`background:${C.blanco};color:${C.r600};display:inline-flex`).join(`background:${C.r100};color:${C.r600};display:inline-flex`);

// --- screens ------------------------------------------------------------------------------------------------------------------------------
// A list and detail of tasks (no tab bar): the split under the page's margins, the hairline down to the foot.
const tareaDividida = (lista, detalle) => screen({ w: W, h: H, side: 16, deco: 'none', bg: M.BG, gap: 14, body: Y.dividida(lista, detalle) });
// A tab root (or a screen that keeps the bar) split in list and detail.
const raizDividida = (tabs, on, lista, detalle, o = {}) => { const html = Y.raiz({ tabs, on, deco: 'none', over: o.over, body: Y.dividida(lista, detalle) });
  return o.coord ? Y.barraCoord(html) : html; };
// A task stretched between the 16 pt margins, its phone header on the page's edge.
const estirada = (kids, gap = 12) => Z.tareaCon(kids[0], kids.slice(1).map(Y.ancha), { gap });
// A task whose body sits in the code's centred column.
const enColumna = (kids, width, gap = 12) => Z.tareaCon(kids[0], Y.columna(width, kids.slice(1).map(Y.ancha), gap), { gap });
// The blocks of a phone task drawn as one wrapper (client-phone's `tarea`: the header and the body in one column).
const abrir = (file) => dentro(Z.fone(file).kids[0]);

module.exports = [];
Object.assign(module.exports, { Z, marcar, enPanel, blanca, tareaDividida, raizDividida, estirada, enColumna, abrir, ...Z });
