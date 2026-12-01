// Shared pieces of the staff tablet, batch 10 (10-*.cjs): the inventory states of «App del equipo en tablet», rows 1–35. It exports
// no boards. Every board keeps the words and sample of the phone board of the same state: instead of composing those screens again,
// `fone()` reads the phone board (staff-phone/*.cjs, required, never edited) and hands back the blocks its screen stacks, so the
// tablet board lays the very same blocks out the way apps/staff-mobile/src renders them at 834 pt: the header on the page's edge and
// the body in the code's centred column (`columna`), stretched between the 16 pt margins, or in the owner's list and detail
// (`dividida`, rules 31–32). The reference boards (00-referencia.cjs, 05-referencia-*.cjs) are read the same way with `tablet()`.
const fs = require('fs');
const path = require('path');
const Y = require('./05-referencia-0-piezas.cjs');

const { X, M, P, S, C, SOMBRA, T, h, tx, icon, screen, W, H } = Y;

// --- reading a built board ----------------------------------------------------------------------------------------------------------
// The top-level elements of a piece of markup (h() always closes its tags; SVG shapes close themselves).
const piezas = (html) => { const out = []; const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"]|"[^"]*")*)>/g; let d = 0; let start = -1; let m;
  while ((m = re.exec(html))) { const close = m[1] === '/'; const self = /\/\s*$/.test(m[3]) || m[2] === 'br';
    if (close) { d -= 1; if (d === 0) out.push(html.slice(start, re.lastIndex)); } else if (self) { if (d === 0) out.push(m[0]); } else { if (d === 0) start = m.index; d += 1; } }
  return out; };
const dentro = (el) => piezas(el.slice(el.indexOf('>') + 1, el.lastIndexOf('<')));
// leer(html) → { kids: the blocks the screen stacks, over: its veil, sheet, dialog or toast }.
const leer = (html) => { const parts = dentro(piezas(html)[0]); const body = parts.find((p) => p.startsWith('<div style="position:relative;box-sizing:border-box;min-height:100%;'));
  return { kids: dentro(body), over: parts.filter((p) => /data-c="(velo|hoja|dialogo|aviso-breve)"/.test(p.slice(0, 900))) }; };
const buscar = (dir, file) => { const d = path.join(__dirname, '..', dir);
  // On the tablet only the reference modules are read (this batch's own modules would require themselves).
  for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.cjs') && (dir === 'staff-phone' || /^0/.test(x))).sort()) { const b = require(path.join(d, f)).find((x) => x.file === file); if (b) return b; }
  throw new Error(`no board ${file} in ${dir}`); };
const fone = (file) => leer(buscar('staff-phone', `${file}.dc.html`).html);
const tablet = (file) => leer(buscar('staff-tablet', file).html);
// The two panels of a reference board drawn with `dividida`.
const lados = (file) => dentro(tablet(file).kids[0]).map(dentro);

// --- the page ---------------------------------------------------------------------------------------------------------------------------
// The title of the detail panel (as C02T's name and M01T's period): no back control, nowhere to go back to beside the list.
const titulo2 = (text) => tx('titulo-pagina', text, '', { tag: 'h2', attrs: { style: `${T['titulo-pagina']}margin:7px 0 0`, 'data-c': 'titulo-del-panel' } });
// A task with the phone's own header block (a back control alone, a BackBar with a subtitle…), no tab bar.
const tareaCon = (head, body, o = {}) => screen({ w: W, h: H, side: 16, deco: 'none', bg: M.BG, gap: o.gap ?? 14, over: o.over, body: [head, body] });
// The chosen row of a phone list (rule 32): rosa profundo fill, white text, no chevron; initials and icon discs turn white.
const elegir = (row) => Y.M.elegida(Y.elegida(row.replace(/color:#93615D/, `color:${C.blanco};background:${C.r600}`).replace(/<svg[^>]*>(?:(?!<svg).)*<\/svg>(<\/a>)$/, '$1')))
  .replace(/^<a /, '<a data-sel="1" ');

// --- sign-in pages (no session) -----------------------------------------------------------------------------------------------------------
// The approved sign-in layout of E-A14T: the logo (and the team capsule where the code names it) over a white sheet anchored to the
// bottom. auth-layout.tsx:192-197 keeps the staff pages in a centred phone-width column of 480 (they never use the client's tablet
// sheet), so their sheet is 480 wide; the sign-in itself keeps A14T's 560 sheet (login-screen.tsx:307-322).
const acceso = (kids, o = {}) => screen({ w: W, h: H, gap: 0, body: [h('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px',
  h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: `width:${o.logoW || 300}px` }), o.capsule !== false && X.role('Acceso del equipo')),
h('div', { style: `align-self:center;width:${o.w || 480}px;box-sizing:border-box;margin-bottom:-34px;padding:30px 28px 52px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px`, 'data-c': 'hoja-de-acceso' }, kids)] })
  .replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');
// The kids of a phone sign-in sheet.
const hojaDe = (file) => dentro(fone(file).kids.find((k) => k.includes('data-c="hoja-de-acceso"')));

// --- Mi agenda (instructora) ----------------------------------------------------------------------------------------------------------
// trainer-agenda-screen.tsx:147 and :194 — the header on the page's edge, the day in a centred column of 560. agenda(kids, over, head).
const agenda = (kids, over, head) => Y.raiz({ tabs: Y.TABS.trainer, on: 0, gap: 12, over, body: [head || fone('E-I01').kids[0], Y.columna(560, kids.map(Y.ancha), 10)] });

// --- Horario (the owner's list and detail of H01T) ------------------------------------------------------------------------------------
// The class rows, the capacity card and the facts of H01T (05-referencia-c-gestion.cjs), parametrised by the chosen class.
const CLASES = [{ hour: '08:00', type: 'Mat Pilates', places: '4 de 8', taken: 4 }, { hour: '09:00', type: 'Reformer Pilates', pill: 'Completa', taken: 8 }, { hour: '11:00', type: 'Cadillac', places: '3 de 8', taken: 3 }, { hour: '18:00', type: 'Mat Pilates', places: '5 de 8', taken: 5 }];
const claseH = (o, sel, href) => h('a', { style: `display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:48px;text-decoration:none;color:${sel ? C.blanco : C.r600};${sel ? `background:${C.r600};` : ''}`, href, 'data-c': 'fila', 'data-sel': sel ? '1' : undefined }, P.thumb(o.type),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-lista', o.hour), tx('compacto-600', o.type), tx('secundario', 'Daniela Ortiz · 50 min')),
  o.pill ? (sel ? P.pill(o.pill, 'white') : P.pill(o.pill)) : tx('compacto-600', o.places, 'white-space:nowrap'));
const delDia = (on, href) => P.rows(CLASES.map((c, i) => claseH(c, i === on, href)));
// CapacitySummary (assistant/capacity-summary.tsx:25-45): the day and hour, the class, «Completa» on a white capsule when it is full,
// the free places of the total and the bar of the booked share.
const cupo = (on) => { const c = CLASES[on]; const free = 8 - c.taken;
  return X.main([tx('etiqueta', `Viernes 27 de noviembre · ${c.hour}`), tx('titulo-seccion', c.type), free === 0 && h('span', 'align-self:flex-start;margin-top:6px', P.pill('Completa', 'white')),
    h('div', 'display:flex;align-items:baseline;gap:10px;margin-top:8px', tx('cifra-grande', String(free)), tx('destacado', `lugares libres de 8`)),
    h('div', { style: `height:8px;border-radius:4px;background:${C.r500};margin-top:8px;overflow:hidden`, role: 'img', 'aria-label': `${c.taken} de 8 lugares ocupados` }, h('span', `display:block;width:${(c.taken / 8) * 100}%;height:100%;background:${C.blanco}`))],
  { fig: 'plank_w.png', figO: { top: 30, w: 96, right: 10 }, pad: '20px 20px 22px', tall: true }); };
const fin = (hour) => { const [hh, mm] = hour.split(':').map(Number); const t = hh * 60 + mm + 50; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const dato = (lead, label, value) => h('div', { style: 'display:flex;align-items:center;gap:10px;padding:8px 12px;min-height:44px', 'data-c': 'fila' }, lead, tx('titulo-fila', label, 'flex:1;min-width:0'), value && tx('compacto', value, 'white-space:nowrap'));
const datos = (on) => P.card([dato(P.avatar('DO'), 'Daniela Ortiz', 'Instructora'), X.raya(), dato(P.icoDisc('pin'), 'Sucursal Achumani'), X.raya(), dato(P.icoDisc('clock'), `${CLASES[on].hour} – ${fin(CLASES[on].hour)}`, '50 min')], 'overflow:hidden', { 'data-c': 'lista' });
const claseAlLado = (on) => [h('div', 'height:76px;flex-shrink:0'), cupo(on), datos(on)];

module.exports = [];
Object.assign(module.exports, { Y, piezas, dentro, leer, fone, tablet, lados, titulo2, tareaCon, elegir, acceso, hojaDe, agenda, CLASES, delDia, cupo, datos, claseAlLado,
  X, M, P, S, C, SOMBRA, T, h, tx, icon, screen, W, H });
