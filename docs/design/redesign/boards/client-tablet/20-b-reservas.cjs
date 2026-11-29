// Client tablet, part 1 · Mis reservas (05T, redone from the reference), Reprogramar clase (06T) and the Historial tab (07T).
// 05T (CT-A-6) · bookings-screen.tsx:225-252 and styles.wideTabs: «Próximas / Historial» ride at the end of the title's row, 340 wide;
//   the next booking is NextBookingHero at full width; the others are BookingCard in `TabletGrid` (two to a row). The code has no
//   «Reservar otra clase» button (audit of 05T), so the board leaves it out; NextBookingHero carries no «Cancelas gratis hasta…» line,
//   and its attendees' initials are never drawn on a client board (rule 34). Same composition as the sample 05Tb/05Tc.
// 06T · reschedule-screen.tsx:148-229: `TabletColumns` with `leftWidth={300}` (Tu reserva actual · «Se reemplaza») and the rest
//   («Otras clases de hoy», a single choice); the footer's line and «Confirmar cambio» in a `TabletColumn` of 480. The code pins that
//   footer on a white panel; as on the phone board C06 the button ends the content (rule 27), in the 480 column. Rescheduling is
//   offered only inside the 2 h 30 window, so the booking is today's 11:00 (09:41 now), as on C06.
// 07T · class-history-tab.tsx → class-history-list.tsx:60-92: on a tablet (`useWideScreen`) the summary stays the main card at full
//   width; each month is its header strip as its own card (styles.wideHeader) over its classes, one card each, in `TabletGrid` (12 apart).
const M = require('./10-muestra-0-piezas.cjs');
const K = require('../client-phone/25-mis-reservas-0-piezas.cjs');
const { P, C, h, tx, tarea, conBarra, angosta, grilla, columna, ancha } = M;
const { icon } = require('../../kit/base.cjs');

const L = { reservas: '05T-mis-reservas.dc.html', historial: '07T-historial-de-clases.dc.html', cancelar: '05Tc-cancelar-reserva.dc.html', reprogramar: '06T-reprogramar.dc.html' };
const cabecera = (hist) => h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:24px',
  P.title('Mis reservas'), h('div', 'width:340px;flex-shrink:0', P.seg(['Próximas', 'Historial'], hist ? 1 : 0, [L.reservas, L.historial])));
const pagina = (body, hist) => conBarra({ on: 2, gap: 16, body: [cabecera(hist), body] });

// --- 05T · Mis reservas -------------------------------------------------------------------------------------------------------------
const proxima = () => ancha(K.next({ places: '5 de 8 libres', action: 'Cancelar reserva', href: L.cancelar }));
const tarjeta = (r) => P.card(K.linked(r, 'Cancelar reserva', L.cancelar), 'overflow:hidden;padding-bottom:4px');
const reservas = pagina([proxima(), grilla([tarjeta(K.R.mie), tarjeta(K.R.vie)])]);

// --- 06T · Reprogramar clase -----------------------------------------------------------------------------------------------------
// The choice of C06: the hour first, the class, «trainer · N de M lugares», the radio; selected = rosa profundo fill plus the tick.
const radio = (on) => h('span', { style: `width:24px;height:24px;border-radius:12px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${on ? `background:${C.blanco};color:${C.r600}` : `border:1.5px solid ${C.r500}`}`, 'aria-hidden': 'true' }, on && icon('check', 14));
const HOY = [['10:30', 'Mat Pilates', 'Daniela Ortiz · 4 de 12 lugares'], ['12:00', 'Reformer Pilates', 'Andrea Suárez · 8 de 12 lugares'], ['18:00', 'Cadillac', 'Camila Rojas · 2 de 6 lugares']];
const otras = (on) => [P.sec('Otras clases de hoy'), P.rows(HOY.map(([top, type, sub], i) => ({ type, top, title: type, sub, sel: i === on, href: L.reprogramar, chev: false, after: radio(i === on) })))];
const actual = () => [P.sec('Tu reserva actual'), P.rows([{ type: 'Reformer Pilates', top: 'Hoy · 11:00', title: 'Reformer Pilates', sub: '11:00 – 11:50 · Daniela Ortiz', pillBelow: ['Se reemplaza'] }])];
const reprogramar = tarea({ title: 'Reprogramar clase', back: 'Mis reservas', href: L.reservas, body: [angosta(actual(), otras(1)),
  columna(480, [tx('secundario', 'Tu lugar de las 11:00 se libera al confirmar', 'text-align:center;margin-top:4px'), P.btn('Confirmar cambio', { href: L.reservas })], 8)] });

// --- 07T · Historial -------------------------------------------------------------------------------------------------------------
// The summary as on C05d: the lead, the figure as the card's title; the illustration in the right part, clear of the text.
const resumen = (text) => ancha(h('div', { style: `${P.HERO}padding:18px 24px 20px;display:flex;flex-direction:column;gap:4px;min-height:92px;box-sizing:border-box;justify-content:center`, 'data-c': 'tarjeta-principal' },
  P.fig('cobra_w.png', { w: 170, top: -4, right: -10 }), tx('compacto', 'Has asistido a', 'position:relative'), tx('titulo-seccion', text, 'position:relative;max-width:420px')));
// The month's strip: its own card on the soft tone, the heading and the count.
const tira = (heading, n) => P.card([tx('etiqueta', heading), tx('pastilla', `${n} ${n === 1 ? 'clase' : 'clases'}`)], `background:${C.crema};display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px`, { 'data-c': 'mes' });
const cls = (top, type, trainer) => P.card(P.row({ type, top, title: type, sub: `${trainer} · Achumani`, pad: 12 }), 'overflow:hidden;height:100%;box-sizing:border-box');
const mes = (heading, list) => h('div', 'display:flex;flex-direction:column;gap:12px', tira(heading, list.length), grilla(list.map((c) => cls(...c)), 12));
const NOV = [['mié 25 nov · 09:00', 'Mat Pilates', 'Daniela Ortiz'], ['lun 23 nov · 18:30', 'Reformer Pilates', 'Camila Rojas']];
const OCT = [['vie 30 oct · 09:00', 'Cadillac', 'Daniela Ortiz'], ['mar 27 oct · 18:30', 'Reformer Pilates', 'Andrea Suárez'], ['jue 22 oct · 09:00', 'Mat Pilates', 'Daniela Ortiz']];
// Earlier months keep coming under the tab bar: the list scrolls back to March.
const SEP = [['mar 29 sept · 18:30', 'Reformer Pilates', 'Camila Rojas'], ['jue 24 sept · 09:00', 'Mat Pilates', 'Daniela Ortiz'], ['lun 21 sept · 18:30', 'Cadillac', 'Andrea Suárez'], ['mié 16 sept · 09:00', 'Mat Pilates', 'Daniela Ortiz']];
const AGO = [['vie 28 ago · 09:00', 'Mat Pilates', 'Daniela Ortiz'], ['mar 25 ago · 18:30', 'Reformer Pilates', 'Camila Rojas'], ['jue 20 ago · 09:00', 'Cadillac', 'Daniela Ortiz'], ['lun 17 ago · 18:30', 'Reformer Pilates', 'Andrea Suárez']];
const historial = pagina([resumen('37 clases desde marzo'), mes('Noviembre 2026', NOV), mes('Octubre 2026', OCT), mes('Septiembre 2026', SEP), mes('Agosto 2026', AGO)], true);

const board = M.board('Clientas en tablet · reservas');
module.exports = [
  board('05T-mis-reservas.dc.html', '05T · Mis reservas', reservas, { repoName: '05T Mis Reservas (Tablet).dc.html', covers: ['CT-A-6'] }),
  board('06T-reprogramar.dc.html', '06T · Reprogramar clase · clase elegida', reprogramar, { repoName: '06T Reprogramar (Tablet).dc.html' }),
  board('07T-historial-de-clases.dc.html', '07T · Mis reservas · Historial', historial, { repoName: '07T Historial de Clases (Tablet).dc.html' }),
];
