// Staff tablet, batch 10 · Clientas (ET-A-15, ET-A-17 … ET-A-23). Words and sample as the phone boards E-C01, E-R07, E-R10, E-C14,
// E-C08 and E-C05 (staff-phone/30-clientas-*.cjs, 35-reservas-c-reservas.cjs, 05-referencia-b-clientas.cjs), read with `fone()`.
// Clientas is list and detail on a tablet for every role that holds it (assistant/client-search-screen.tsx:84-93, :99-102): the 360 pt
// search panel, the hairline at 376, the client's panel in the rest (client-panel.tsx), as the references C04T and C02T draw it.
// C01T · client-panel.tsx:54-65: nothing chosen yet, the assistant's search and shortcuts on the left, the EmptyState `panel` on the right.
// R07T, R10T · client-panel.tsx:75 and :77: the panel swaps to her bookings or her history; client-records-header.tsx:31-35 heads
//   it with the way back to her file («Lucía Fernández»), «Reservas de Lucía» and Próximas | Historial. The left keeps C02T's search
//   («Lu», Lucía chosen). The history is rows (class-history-list.tsx:62), not the client app's grid.
// C14T · client-overview-screen.tsx:68-70 and role-tabs.tsx:323: the coordinator's file shows contact instead of selling; her five
//   tabs with «Para contactar · 4». Searching «Car» finds Carla Mendoza (chosen, E-C14's file) and Carolina Vega (E-C09).
// C08T, R07Tc, R10Tc · the full-screen file (opened from «Nueva clienta», a notification or «Para contactar»: new-client-screen.tsx:106,
//   notification-destinations.ts:50, contact-list-screen.tsx:86) and the bookings and history it opens (client-overview-screen.tsx:256,
//   :264; client-bookings-screen.tsx:123; client-history-screen.tsx:16) stretch the phone layout, with the back control and the tab bar
//   of the phone boards.
// C05T · new-client-screen.tsx:197: the form in a centred card column of 560, no tab bar; «Crear cuenta» ends it (rule 27).
const Z = require('./10-0-piezas.cjs');

const { Y, X, P, C, T, h, tx, fone, lados, tareaCon } = Z;
const board = Y.board('Equipo en tablet · clientas');
const F = { buscar: Y.F.buscar, reservas: 'E-R07T-reservas-en-el-panel.dc.html', historial: 'E-R10T-historial-en-el-panel.dc.html' };

// C02T's ground: only the bottom-left blob, her contact being small text at the top of the right panel (rule 7).
const SUELO = `background-color:${C.r50};background-image:radial-gradient(584px 263px at 0 100%,rgba(231,204,191,.7),rgba(231,204,191,0) 70%);`;
const asistente = (body, o = {}) => Y.raiz({ tabs: Y.TABS.assistant, on: 1, deco: 'none', bg: o.bg, gap: o.gap, body });

// --- list and detail --------------------------------------------------------------------------------------------------------------------
const [, ...buscador] = fone('E-C01').kids;
const inicio = asistente(Y.dividida([Y.head('Asistente · Achumani', 'Buscar clienta', '3'), ...buscador],
  Y.elige('user', 'Selecciona una clienta para ver sus detalles', 'Busca por nombre, teléfono o correo en el panel izquierdo. Su ficha se abrirá aquí, sin perder la lista.')));
const [resultadosLu] = lados(F.buscar);
// In the panel the BackBar heads the panel, not the screen (the screen's header is the search panel's).
const enPanel = (kids) => asistente(Y.dividida(resultadosLu, kids.map(Y.ancha).map((k) => k.replace('data-c="encabezado"', 'data-c="encabezado-del-panel"'))), { bg: SUELO });

// The coordinator: «Car», Carla chosen, her file without selling beside it.
const quien = (initials, name, phone, email, sel) => { const r = P.row({ initials, title: name, sub: phone, sub2: email, href: '#', sel, chev: sel ? false : undefined }); return sel ? Y.elegida(r) : r; };
const identidad = (ini, name, contact) => h('div', { style: 'display:flex;align-items:center;gap:14px;padding:3px 0 2px 3px', 'data-c': 'identidad' }, X.cara(ini),
  h('div', 'min-width:0;display:flex;flex-direction:column;gap:4px', tx('titulo-pagina', name, '', { tag: 'h2', attrs: { style: `${T['titulo-pagina']}margin:0` } }), tx('secundario', contact)));
const coord = Y.barraCoord(Y.raiz({ tabs: Y.TABS.coordinator, on: 0, deco: 'none', bg: SUELO, over: Y.tabCount(4), body: Y.dividida(
  [Y.head('Coordinadora', 'Buscar clienta', '2'), X.buscador('Car'), P.rows([quien('CM', 'Carla Mendoza', '🇧🇴 +591 70077007', 'carla.mendoza@ejemplo.com', true), quien('CV', 'Carolina Vega', '🇧🇴 +591 70055005', 'carolina@ejemplo.com')]), X.crear()],
  [identidad('CM', 'Carla Mendoza', '🇧🇴 +591 70077007 · carla.mendoza@ejemplo.com'), ...fone('E-C14').kids.slice(1).map(Y.ancha)]) }));

// --- full screen -------------------------------------------------------------------------------------------------------------------------
const completa = (file) => asistente(fone(file).kids.map(Y.ancha), { gap: 12 });
const [cabezaNueva, ...nueva] = fone('E-C05').kids;

module.exports = [
  board('E-C01T-buscar-clienta.dc.html', 'C01T · Buscar clienta · asistente, nada elegido («Selecciona una clienta…»)', inicio, ['ET-A-15']),
  board(F.reservas, 'R07T · Buscar clienta con «Reservas de Lucía» en el panel · próximas', enPanel(fone('E-R07').kids), ['ET-A-17']),
  board(F.historial, 'R10T · Buscar clienta con «Reservas de Lucía» en el panel · historial', enPanel(fone('E-R10').kids), ['ET-A-18']),
  board('E-C14T-buscar-clienta-coordinadora.dc.html', 'C14T · Buscar clienta · coordinadora, con la ficha de Carla al lado (contacto en lugar de venta)', coord, ['ET-A-19']),
  board('E-C08T-ficha.dc.html', 'C08T · Ficha a pantalla completa · abierta desde Nueva clienta, un aviso o Para contactar (estirada)', completa('E-C08'), ['ET-A-20']),
  board('E-R07T-reservas.dc.html', 'R07T · Reservas de Lucía a pantalla completa · próximas (estirada)', completa('E-R07'), ['ET-A-21']),
  board('E-R10T-historial.dc.html', 'R10T · Historial de clases a pantalla completa (estirado)', completa('E-R10'), ['ET-A-22']),
  board('E-C05T-nueva-clienta.dc.html', 'C05T · Nueva clienta · completando', tareaCon(cabezaNueva, Y.columna(560, nueva, 12), { gap: 12 }), ['ET-A-23']),
];
