// Shared pieces of the «Detalle de clase» boards (apps/client-mobile/src/booking/session-detail-screen.tsx, session-hero.tsx,
// session-facts.tsx and the footers). It exports no boards of its own: the 21-detalle-* modules compose their states from `detalle`.
// The detail opens on top of Reservar, so it carries the back control with «Reservar»; the code keeps the tab bar visible on it
// (navigation.tsx: SessionDetail is not a task route), so the bar stays, on «Reservar». Once the class is known the code's header is
// only the arrow and the main card names the class; while it loads or fails the header says «Clase».
const { C, SOMBRA, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const tabs = P.TABS.client;
const L = { reservar: 'C03-reservar.dc.html', detalle: 'C04-detalle-clase.dc.html', reservas: 'C05-mis-reservas.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

const back = h('div', { style: 'display:flex', 'data-c': 'encabezado' }, h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;color:${C.r600};text-decoration:none`, href: L.reservar },
  h('span', `width:36px;height:36px;border-radius:18px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:${SOMBRA.disco}`, icon('back', 18)), tx('compacto-600', 'Reservar')));

// The class as the main card: the day as its label, the hour first, the class and «50 minutos · termina 11:50» (SessionHero).
// `quiet` is the same on a white card, for a day she cannot book (frozen plan, C04j). `o.hour` moves the class (11:00 by default).
const DUR = (hour) => { const [hh, mm] = hour.split(':').map(Number); const end = hh * 60 + mm + 50; return `50 minutos · termina ${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`; };
const clase = (o = {}) => { const hour = o.hour || '11:00'; return o.quiet
  ? P.card([tx('etiqueta', o.day), tx('titulo-seccion', `${hour} · Mat Pilates`), h('span', 'display:flex;align-items:center;gap:6px', icon('clock', 16), tx('compacto', DUR(hour)))], 'padding:16px 18px;display:flex;flex-direction:column;gap:6px', { 'data-c': 'clase' })
  : P.heroBig({ pill: o.day, hour, name: 'Mat Pilates', lines: [['clock', DUR(hour)]], fig: 'side_w.png', figW: 150 }).replace('padding:16px 20px 16px', 'padding:14px 20px 14px'); };
// SessionFacts: the trainer, the branch, the free places and the last row (free cancellation, or the waitlist promise when full).
// The kit's `facts` with tighter rows, so the action stays above the tab bar the code keeps on this screen.
const facts = (list) => P.card(list.map(([k, v], i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 14px`), h('div', 'display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:9px 14px', tx('compacto', k), v && tx('compacto-600', v, 'text-align:right'))]), '', { 'data-c': 'datos' });
const datos = (o = {}) => facts([[o.role || 'Instructora', o.trainer || 'Daniela Ortiz'], ['Sucursal', 'Achumani'], ['Lugares', o.full ? 'Clase llena' : o.places || '5 de 12 libres'],
  o.full ? ['Te avisamos si se libera un lugar', ''] : o.cancel !== null && ['Cancelas gratis hasta', o.cancel || 'mar 1 dic · 08:30']].filter(Boolean));
const sobre = () => P.card([tx('titulo-fila', 'Sobre la clase'), tx('compacto', 'Fortalece el centro y mejora la postura.')], 'padding:10px 14px;display:flex;flex-direction:column;gap:4px', { 'data-c': 'sobre-la-clase' });

// --- pieces of the foot -------------------------------------------------
const centro = (text) => tx('secundario', text, 'text-align:center');
// A status said across the foot: icon and words, never the shape of a button.
const estado = (ic, text) => h('div', { style: 'display:flex;align-items:center;justify-content:center;gap:8px;min-height:32px;text-align:center', 'data-c': 'estado' }, ic && icon(ic, 18), tx('titulo-fila', text));
// FooterNotice: a refused booking or the used week, with its alert icon.
const aviso = (text) => P.note('alert', text, { danger: true });
const fallo = (text) => h('div', { style: `display:flex;align-items:flex-start;justify-content:center;gap:6px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 16, 'currentColor', 'margin-top:1px'), tx('secundario', text));
const reservarBtn = (o = {}) => P.btn('Reservar esta clase', o);
// «Reservar esta clase» and what it takes from the plan (usesLine).
const reservar = (line = 'Usarás 1 de tus 35 clases.', o = {}) => [reservarBtn(o), centro(line)];
// The off button says why under it and offers the way out as a link (BookingOffFooter, OwnBookingFooter, WeeklyCapFooter).
const apagado = (reason, action, o = {}) => [P.btn(o.label || 'Reservar esta clase', { kind: 'off' }), reason && centro(reason), action && P.link(action, { href: o.href }), o.error && fallo(o.error)];
const espera = (o = {}) => [centro('La lista de espera no usa clases de tu plan'), P.btn('Unirme a la lista de espera', o)];
// BookedFooter: the status, «Cancelar reserva» (it ends something: Destructivo) and until when it is free.
const reservada = (o = {}) => [estado('check', 'Ya reservaste esta clase'), P.btn('Cancelar reserva', { kind: 'danger', busy: o.busy, href: o.href }).replace(`border-top-color:${C.blanco}`, `border-top-color:${C.destructivo}`), o.free !== null && centro(o.free || 'Cancelas gratis hasta el mar 1 dic a las 08:30.'), o.error && fallo(o.error)];

const SEMANA = 'Te quedan 3 clases esta semana';
// detalle({ day, hour, quiet, role, trainer, places, full, cancel, week, about, foot, over })
const detalle = (o = {}) => screen({ tabs, on: 1, gap: 7, over: o.over, body: [back, clase({ day: o.day || 'Martes 1 de diciembre', hour: o.hour, quiet: o.quiet }), datos(o),
  o.week !== null && P.note('cal', P.b(o.week || SEMANA)), o.about !== null && sobre(),
  h('div', { style: 'display:flex;flex-direction:column;gap:6px;margin-top:2px', 'data-c': 'pie-de-accion' }, o.foot)] });

module.exports = [];
Object.assign(module.exports, { tabs, L, board, back, clase, datos, sobre, centro, estado, aviso, fallo, reservar, reservarBtn, apagado, espera, reservada, detalle, SEMANA, P, S, h, tx, icon, C, screen });
