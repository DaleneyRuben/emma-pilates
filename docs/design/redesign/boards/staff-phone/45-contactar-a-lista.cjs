// «Para contactar» in its other states (coordinator/contact-list-screen.tsx, contact-list-parts.tsx): her sheet with WhatsApp, without
// a phone, with an incomplete phone and the third reason, a mark that failed, the notice after marking and the empty list.
// The list is the coordinator's second tab: the bar stays, «Para contactar» open with the list's count.
const Z = require('./45-contactar-0-piezas.cjs');

const { X, R, N, P, S, h, C4, TODAS, lista, hoja } = Z;
const board = X.board('Para contactar');

// Carla Mendoza's sheet over K01: her phone can open WhatsApp, so it is the solid action.
const carla = lista(TODAS, { over: hoja(C4.carla) });
// Rocío Vargas has no phone: why WhatsApp cannot open, and «Abrir su ficha» takes the solid place.
const rocio = lista(TODAS, { over: hoja(C4.rocio) });
// The mark failed: NoticeRow inside the sheet, above the actions, which stay as they were.
const fallo = lista(TODAS, { over: hoja(C4.carla, { failure: 'No pudimos marcar a Carla Mendoza. Inténtalo de nuevo.' }) });
// With Jimena Rocha on the list too (see the pieces): she leads with the three reasons on one line and her incomplete phone before her start.
const CINCO = ['jimena', ...TODAS];
const tercer = lista(CINCO);
const jimena = lista(CINCO, { over: hoja(C4.jimena) });
// Carla marked: she leaves the list (3 now, the bar too) and BrandToast says so, with her first name only.
const marcada = lista(TODAS.slice(1), { over: R.toast('Carla, contactada', 'Sale de la lista y queda registrado a tu nombre') });
// Nobody to contact: StateScreen «card» in the middle of the space under the header, its sentence and the text action; no count.
const vacia = lista([], { count: 0, body: [P.title('Para contactar'), h('div', 'flex:1'),
  P.card(S.empty({ fig: 'side.png', title: 'Nadie para contactar', text: 'Aquí aparecen las clientas nuevas que dejan de reservar o toman pocas clases.', action: P.link('Buscar una clienta', { href: N.buscar }) }), 'padding:0 16px 8px'), h('div', 'flex:1')] });

module.exports = [
  board('E-K01a.dc.html', 'K01a · Para contactar · lista con el tercer motivo (5 clientas)', tercer, ['EP-B-53']),
  board(N.hoja, 'K02 · Para contactar · hoja de la clienta', carla),
  board('E-K02a.dc.html', 'K02a · Para contactar · hoja, no se pudo marcar', fallo, ['EP-B-55']),
  board(N.sinTel, 'K03 · Para contactar · hoja sin teléfono', rocio),
  board('E-K03a.dc.html', 'K03a · Para contactar · hoja con celular incompleto y el tercer motivo', jimena, ['EP-B-53', 'EP-B-54']),
  board('E-K04.dc.html', 'K04 · Para contactar · contactada', marcada),
  board('E-K05.dc.html', 'K05 · Para contactar · vacío', vacia),
];
