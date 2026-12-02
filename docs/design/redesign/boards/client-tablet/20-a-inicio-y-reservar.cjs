// Client tablet, part 1 · Inicio on an Android tablet, Reservar in landscape and the class detail beside the list.
// 02T Android (800 × 1280) · home-screen.tsx:266-291: HomeHeader centres the band's content at 720 (`tabletWidth={720}`), then a
//   `TabletColumn` of 720; with a next class and an active paid plan (`pairedOnTablet`) the next class and the Plan row sit side by
//   side in `TabletColumns` (equal halves), then «Reservar otra clase» (bookBlock), «Tus próximas clases» (option 3, as on 02T), the promotions (none in this sample, as on the
//   phone board C02, so the carousel renders nothing) and «Accesos rápidos» as two tiles.
// 03T Horizontal (1194 × 834) and 04T · browse-sessions-screen.tsx:30 renders `BrowseSplit` when `useWideScreen()`; browse-split.tsx:
//   past 1000 pt (`rowBandWidth`) the Branch and the week's notice ride at the end of the title's row (ScreenHeader `action`), under
//   it they go under the title; `SplitPanels`: the 392 pt list panel holds the days, the Class Types wrapped (`wrap`) and the classes;
//   the chosen class opens beside it in `SessionPanel` (session-detail-screen.tsx with `InSessionPanel`: no header of its own, the
//   hero, the facts, the week's notice, «Sobre la clase», the footer). The chosen row stays marked (rule 32).
// Sample: the phone boards' (C02, C03, C04): mar 1 dic is another week, so the band says «Esa semana te quedan 3 clases»; the class
//   chosen is 11:00 Mat Pilates with Daniela Ortiz, 11 of 12 booked, «1 lugar» (as the reference 03T), free to cancel until 08:30 (window 2 h 30).
const M = require('./10-muestra-0-piezas.cjs');
const I = require('../client-phone/15-inicio-0-piezas.cjs');
const R = require('../client-phone/20-reservar-0-piezas.cjs');
const D = require('../client-phone/21-detalle-0-piezas.cjs');
const { screen } = require('../../kit/shell.cjs');
const { P, C, h, tabs, columna, mitades, paneles } = M;

const L = { reservar: '03T-reservar.dc.html', reservas: '05T-mis-reservas.dc.html' };

// --- 02T · Inicio on an Android tablet -------------------------------------------------------------------------------------------
// «Tus próximas clases» as on the reference 02T (option 3, owner's decision 6): the code has no such list today.
const PROXIMAS = [['lun 30 nov · 09:00', 'Mat Pilates', 'Daniela Ortiz'], ['mié 2 dic · 18:30', 'Reformer Pilates', 'Camila Rojas'], ['vie 4 dic · 09:00', 'Mat Pilates', 'Daniela Ortiz']];
const inicioAndroid = screen({ w: 800, h: 1280, tabs, on: 0, gap: 16, body: [
  columna(720, I.top()),
  columna(720, [mitades([I.nextClass({ compact: true })], [I.plan()]), P.btn('Reservar otra clase', { href: L.reservar }),
    P.sec('Tus próximas clases'), P.rows(PROXIMAS.map(([top, type, trainer]) => ({ type, top, title: type, sub: `Achumani · ${trainer}`, href: L.reservas }))), ...I.tiles], 12)] });

// --- Reservar: band, list panel and the chosen class -------------------------------------------------------------------------------
// The week's notice on the band: informative, the white strip with its icon (the code's white 40 pt capsule).
const semana = () => h('div', { style: 'align-self:flex-start;flex-shrink:0' }, P.note('cal', P.b('Esa semana te quedan 3 clases')).replace('padding:10px 12px;border-radius:14px', 'padding:10px 16px;border-radius:999px'));
const pills = () => h('div', 'display:flex;align-items:center;flex-wrap:wrap;gap:12px', P.select('Sucursal: Achumani'), semana());
// oneRow: the pills at the end of the title's row (landscape); otherwise under the title.
const banda = (oneRow) => (oneRow
  ? h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:24px', P.title('Reservar'), pills())
  : [P.title('Reservar'), pills()]);
// The chosen row: rosa profundo fill, white text (rule 32).
const elegida = (html) => html.replace(`min-height:48px;text-decoration:none;color:${C.r600}`, `min-height:48px;text-decoration:none;background:${C.r600};color:${C.blanco}`).replace('data-c="fila"', 'data-c="fila" data-sel="1"');
const DIA = [R.cls('09:00', 'Cadillac', 'Daniela Ortiz', 5), R.cls('10:00', 'Reformer Pilates', 'Andrea Suárez', 12), elegida(R.cls('11:00', 'Mat Pilates', 'Daniela Ortiz', 11)), R.cls('12:00', 'Mat Pilates', 'Camila Rojas', 4)];
const lista = () => [R.strip({ on: 1 }), P.chips(R.TYPES, 0, true), ...R.list('Martes 1 de diciembre', '4 clases', DIA)];
// SessionDetailScreen inside the panel: no header, the footer's button ends the panel's content (rule 27).
const detalle = () => [D.clase({ day: 'Martes 1 de diciembre' }), D.datos({ places: '1 lugar' }), P.note('cal', P.b(D.SEMANA)), D.sobre(),
  h('div', { style: 'display:flex;flex-direction:column;gap:6px;margin-top:2px', 'data-c': 'pie-de-accion' }, D.reservar())];
const reservar = (w, hh, oneRow) => screen({ w, h: hh, tabs, on: 1, deco: 'none', gap: 14, body: [banda(oneRow), paneles(lista(), detalle())] });

const board = (file, title, html, o = {}) => ({ ...M.board('Clientas en tablet · inicio y reservar')(file, title, html, o), ...(o.w ? { w: o.w, h: o.h } : {}) });
module.exports = [
  board('02T-inicio-android.dc.html', '02T · Inicio · tablet Android', inicioAndroid, { repoName: '02T Inicio (Tablet Android).dc.html', w: 800, h: 1280 }),
  board('03T-reservar-horizontal.dc.html', '03T · Reservar · horizontal, la clase elegida al lado de la lista', reservar(1194, 834, true), { repoName: '03T Reservar Horizontal (Tablet).dc.html', w: 1194, h: 834 }),
  board('04T-detalle-de-sesion.dc.html', '04T · Detalle de clase en el panel de Reservar', reservar(834, 1194, false), { repoName: '04T Detalle de Sesión (Tablet).dc.html' }),
];
