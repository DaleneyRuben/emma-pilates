// Shared pieces of «Mis reservas» and «Reprogramar» (apps/client-mobile/src/booking: bookings-screen.tsx, booking-card.tsx,
// next-booking-hero.tsx, reschedule-screen.tsx). It exports no boards: the 25-* and 26-* modules compose their states from these
// functions, on the composition of the reference C05 (00-referencia.cjs): title, «Próximas / Historial», the next booking as the
// main card with the hour big, the following bookings as a list under «Después», and an outline «Reservar otra clase».
// The studio's cancellation window is 2 h 30 (formatCancellationWindow(150)); today is vie 27 nov, 09:41, so a booking is inside
// the window only if it starts before about 12:10 today. The reference's lun 30 09:00 class is free to cancel until 06:30 that day.
const { C, SOMBRA, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const tabs = P.TABS.client;
const L = { reservas: 'C05-mis-reservas.dc.html', historial: 'C05d-historial.dc.html', reservar: 'C03-reservar.dc.html', reprogramar: 'C06n-reprogramar-sin-elegir.dc.html', cancelar: 'C05c-cancelar-reserva.dc.html', salir: 'C05f-salir-de-la-lista.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// The refusal the code shows between the header and the list (bookings-failure) and under the options of Reprogramar.
const failure = (text) => h('div', { role: 'alert' }, P.note('alert', S.esc(text), { danger: true }));
// page(body, { hist, failure, over }) — the tab root with its header and the two-option selector.
const page = (body, o = {}) => screen({ tabs, on: 2, gap: 10, over: o.over, body: [P.title('Mis reservas'), P.seg(['Próximas', 'Historial'], o.hist ? 1 : 0, [L.reservas, L.historial]), o.failure && failure(o.failure), body] });

// The next booking as the main card. `o.lines` replaces «branch · trainer» (inside the window the code says the time range and
// «faltan menos de 2 h 30»); `o.action` is the booking's one action as the card's link. Outside the window the card says until when
// she cancels for free («Cancelas gratis hasta…», the class's hour less 2 h 30), as option 3 draws it (owner's decision 6, 2026-12-01);
// `o.free: null` leaves it out while the studio's window is unknown. Only the last place or a full class close the top row, in option
// 3's words («1 lugar», «Llena»); the kit's heroBig has a single label there, so the row is widened to hold both.
const less = (hh) => { const [a, b] = hh.split(':').map(Number); const m = a * 60 + b - 150; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const next = (o = {}) => { const ey = P.pill(`Próxima · ${o.day || 'lun 30'}`, 'white');
  const free = o.lines || o.free === null ? null : `Cancelas gratis hasta ${o.free || `${o.day || 'lun 30'} · ${less(o.hour || '09:00')}`}`;
  const html = P.heroBig({ pill: `Próxima · ${o.day || 'lun 30'}`, hour: o.hour || '09:00', name: o.name || 'Mat Pilates', lines: o.lines || [['pin', `Achumani · ${o.trainer || 'Daniela Ortiz'}`]],
    note: free, noteIcon: 'clock', fig: 'side_w.png', figW: 150, figO: o.places ? { top: 46 } : undefined, cancel: o.action, cancelHref: o.href });
  return o.places ? html.replace(`<div style="position:relative;align-self:flex-start">${ey}</div>`, `<div style="position:relative;align-self:stretch;display:flex;align-items:center;justify-content:space-between;gap:8px" data-c="fila-superior">${ey}${P.pill(o.places, 'white')}</div>`) : html; };
const nextRef = (o = {}) => next({ action: 'Cancelar reserva', href: L.cancelar, ...o });

// A following booking as a list row: date and hour first, the class, then «trainer · branch» in the code's order.
const bk = (top, type, trainer, o = {}) => ({ type, top, title: type, sub: o.sub || `${trainer} · Achumani`, href: o.href === undefined ? '#' : o.href, ...(o.pill ? { pillBelow: [o.pill] } : {}) });
// The same row with its action as a text link under it, when that action is the board's subject.
const linked = (r, text, href) => h('div', 'display:flex;flex-direction:column', P.row({ ...r, href: undefined, chev: false }),
  h('a', { style: `display:inline-flex;align-items:center;min-height:44px;margin:-8px 0 0 70px;align-self:flex-start;color:${C.r600}`, href: href || '#' }, tx('enlace-secundario', text)));
const R = {
  mie: bk('mié 2 dic · 18:30', 'Reformer Pilates', 'Camila Rojas'),
  vie: bk('vie 4 dic · 09:00', 'Mat Pilates', 'Daniela Ortiz'),
  // A place on the waitlist is a state label; it opens nothing.
  espera: bk('jue 3 dic · 18:00', 'Cadillac', 'Daniela Ortiz', { pill: 'En lista de espera', href: null }),
};
const waitRow = () => linked(R.espera, 'Salir de la lista de espera', L.salir);
const after = (list) => [P.sec('Después'), P.rows(list)];
const bookMore = () => P.btn('Reservar otra clase', { kind: 'outline', href: L.reservar });
// The reference C05, to stand behind sheets and brief notices.
const std = (o = {}) => [nextRef(o.next), after(o.rows || [R.mie, R.vie]), o.more !== false && bookMore()];

// BrandToast (packages/mobile-core/src/ui/brand-toast.tsx): a title, one line under it and the × that closes it. The kit's toast
// carries one sentence, so the two-line notice is composed here with the same surface.
const toast = (title, note) => h('div', { style: `position:absolute;left:16px;right:16px;bottom:104px;display:flex;align-items:flex-start;gap:10px;padding:12px 4px 12px 14px;border-radius:${RADIO.boton}px;background:${C.r600};color:${C.blanco};box-shadow:${SOMBRA.flotante}`, 'data-c': 'aviso-breve', role: 'status' },
  icon('check', 20, 'currentColor', 'margin-top:1px'),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', title), note && tx('compacto', note)),
  h('a', { style: `width:44px;height:44px;margin:-10px 0;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.blanco}`, href: L.reservas, 'aria-label': 'Cerrar aviso' }, icon('x', 16)));

// A fact inside a confirmation sheet (CancelBookingFacts): icon, the fact, an optional second line.
const UNDO = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M8.500 5L4.500 9l4 4M4.500 9h9.500a5 5 0 0 1 0 10H11"/></svg>`;
const fact = (ic, text, sub) => h('div', 'display:flex;align-items:center;gap:12px;min-height:44px', h('span', `width:40px;height:40px;border-radius:20px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, ic === 'undo' ? UNDO : icon(ic, 20)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('compacto-600', text), sub && tx('secundario', sub)));

module.exports = [];
Object.assign(module.exports, { tabs, L, board, failure, page, next, nextRef, bk, linked, R, waitRow, after, bookMore, std, toast, fact, P, S, h, tx, icon, C, screen });
