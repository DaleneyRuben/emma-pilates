// Shared pieces of the coordinator's «Para contactar» on a phone (45-contactar-*.cjs). It exports no boards. Conventions are those of
// the approved «Para contactar · lista» (E-K01, 05-referencia-c-gestion.cjs): the soft note, the count over one white card of quiet
// rows (her initials, her name, her reasons as words, her start led by what is wrong with her phone), the WhatsApp ring only when her
// phone can open it, and the coordinator's five-tab bar with the list's count. Copy follows apps/staff-mobile/src/coordinator
// (contact-list-screen.tsx, contact-list-parts.tsx, contact-list-copy.ts) and mobile-core's ConfirmationSheet, NoticeRow and BrandToast.
// Sample, Friday 27 November 2026 at 09:41: K01's four clients, more reasons first, then whoever started earliest: Carla Mendoza
// (two reasons, since lun 9 nov, 🇧🇴 +591 70077007 as in E-C14), Rocío Vargas (two reasons, no phone, since mié 11 nov), Natalia Flores
// (since lun 16 nov) and Andrea Salinas (since mar 17 nov). Until 09:32 a fifth one led the list: Paola Méndez, since lun 26 oct, with
// all three reasons and an incomplete phone (7012345); at 09:32 she booked today's 11:00 Cadillac (her «Primera clase» on E-I05) and
// left it, so her boards (E-K01a, E-K03a) show the list of 09:30 with 5.
const X = require('./05-referencia-0-piezas.cjs');
const I = require('./15-instructora-0-piezas.cjs');
const R = require('../client-phone/25-mis-reservas-0-piezas.cjs');

const { F, TABS, P, S, C, RADIO, h, tx, icon, screen } = X;
const N = { lista: F.contactar, hoja: 'E-K02.dc.html', sinTel: 'E-K03.dc.html', ficha: 'E-C14.dc.html', buscar: F.coord };

// --- the row (ContactRow) ---------------------------------------------------------------------------------------------------------------
const wa = (name) => h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href: '#', 'aria-label': `Abrir WhatsApp a ${name}` },
  h('span', `width:36px;height:36px;border-radius:18px;box-sizing:border-box;background:${C.blanco};border:1.5px solid ${C.r400};display:inline-flex;align-items:center;justify-content:center`, icon('chat', 18)));
const fila = (c) => h('div', { style: 'display:flex;align-items:center;padding:0 12px 0 0', 'data-c': 'fila' },
  h('a', { style: `flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:10px 4px 10px 12px;min-height:48px;text-decoration:none;color:${C.r600}`, href: c.href || N.hoja }, P.avatar(c.ini),
    h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', c.name), tx('secundario', c.line), tx('secundario', c.meta))),
  c.phone && wa(c.name), icon('chev', 16));
const DOS = '7 días sin reservar · menos de 2 clases a los 15 días';
const C4 = {
  carla: { ini: 'CM', name: 'Carla Mendoza', line: DOS, meta: 'Empezó el lun 9 nov', phone: true, sheet: '🇧🇴 +591 70077007 · empezó el lun 9 nov', reasons: ['7 días sin reservar', 'Menos de 2 clases a los 15 días'] },
  rocio: { ini: 'RV', name: 'Rocío Vargas', line: DOS, meta: 'Sin teléfono · empezó el mié 11 nov', href: N.sinTel, sheet: 'Sin teléfono · empezó el mié 11 nov', reasons: ['7 días sin reservar', 'Menos de 2 clases a los 15 días'], note: 'No tiene teléfono registrado' },
  natalia: { ini: 'NF', name: 'Natalia Flores', line: '7 días sin reservar', meta: 'Empezó el lun 16 nov', phone: true },
  andrea: { ini: 'AS', name: 'Andrea Salinas', line: '7 días sin reservar', meta: 'Empezó el mar 17 nov', phone: true },
  paola: { ini: 'PM', name: 'Paola Méndez', line: '7 días sin reservar · menos de 2 clases a los 15 días · menos de 4 clases en su primer mes', meta: 'Celular incompleto · empezó el lun 26 oct', href: 'E-K03a.dc.html', sheet: 'Celular incompleto · empezó el lun 26 oct',
    reasons: ['7 días sin reservar', 'Menos de 2 clases a los 15 días', 'Menos de 4 clases en su primer mes'], note: 'Su celular está incompleto (7012345)' },
};
const TODAS = ['carla', 'rocio', 'natalia', 'andrea'];

// --- the screen (ContactListScreen) -----------------------------------------------------------------------------------------------------
const nota = () => P.note('chat', 'Clientas nuevas que conviene escribir. Salen solas de la lista cuando reservan.');
const cuantas = (n) => (n === 1 ? '1 clienta' : `${n} clientas`);
// lista(keys, { over, body, count }) — the tab root with K01's header, note and rows; the bar's count follows the list.
const lista = (keys, o = {}) => { const n = o.count ?? keys.length;
  return X.barraCoord(screen({ tabs: TABS.coordinator, on: 1, gap: 10, over: [n > 0 && X.tabCount(n, true), o.over], body: o.body || [P.title('Para contactar'), nota(), P.sec(cuantas(keys.length)), P.rows(keys.map((k) => fila(C4[k])))] })); };

// --- her sheet (ContactSheet on ConfirmationSheet, tone primary) ----------------------------------------------------------------------
// «Por qué está aquí» on the soft 50 inset with its 200 rule, a dot before each reason (boards K02–K03).
const porQue = (reasons) => h('div', { style: `display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r200}`, 'data-c': 'motivos' }, tx('etiqueta', 'Por qué está aquí'),
  reasons.map((r) => h('div', 'display:flex;align-items:center;gap:10px', h('span', `width:6px;height:6px;border-radius:3px;background:${C.r600};flex-shrink:0`), tx('cuerpo', r))));
const SIN_WA = ', así que no se puede abrir WhatsApp. Háblale en el estudio o revisa su ficha.';
// hoja(client, { failure }) — the name as the title, her phone and start, why she is here, why WhatsApp cannot open, the failure of
// a mark (NoticeRow), then the solid action, «Marcar contactada» outlined and «Volver».
const hoja = (c, o = {}) => S.sheet({ title: c.name, body: [tx('secundario', c.sheet), porQue(c.reasons), c.note && tx('cuerpo', `${c.note}${SIN_WA}`), o.failure && h('div', { role: 'alert' }, I.aviso(o.failure))],
  actions: [P.btn(c.note ? 'Abrir su ficha' : 'Escribir por WhatsApp', { href: c.note ? N.ficha : '#' }), P.btn('Marcar contactada', { kind: 'outline', href: '#' }), P.link('Volver', { href: N.lista })] });

module.exports = [];
Object.assign(module.exports, { X, I, R, N, wa, fila, DOS, C4, TODAS, nota, cuantas, lista, porQue, hoja, F, TABS, P, S, C, h, tx, icon, screen });
