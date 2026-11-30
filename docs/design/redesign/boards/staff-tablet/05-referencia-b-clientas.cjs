// Reference boards of the staff app on a tablet, second batch · a client from the front desk. Words and sample as the phone
// boards E-C02, E-C08, E-R01 and E-P02 (staff-phone/05-referencia-b-clientas.cjs).
// C02T · ONE board for the phone's E-C02 and E-C08: assistant/client-search-screen.tsx:34-42 and :84-93 show the results in the
//   360 pt panel with the chosen row marked (`selectedId`, :66; no chevron on it, ui/person-row.tsx:87-90) and her file in the detail panel (client-panel.tsx:73). In the
//   panel the file has no back control (client-overview-screen.tsx:87-89: «Beside the search on a tablet there is nowhere to go
//   back to»). The file is Lucía Fernández's, as on E-C08, so the search is «Lu» and she is the chosen result; the three rows
//   keep E-C02's three cases (phone and email, «Celular incompleto», «Pendiente»).
// R01T · assistant/browse-sessions-screen.tsx:160 (`standalone={tablet}`), :248 (the day's count is a title above the next class
//   on a tablet) and :261-262 (`TabletGrid`: the day's other classes as loose cards, two to a row). The client, the filters and
//   the next class stretch between the page's margins. A task: back control, no tab bar.
// P02T · assistant/confirm-cash-payment-screen.tsx:267 — the form inside `CenteredCard maxWidth={520}`; the button ends the
//   form in that column (rule 27; the code pins it on a footer panel of the same column).
const Y = require('./05-referencia-0-piezas.cjs');
const { X, F, TABS, K, P, C, SOMBRA, RADIO, h, tx, icon, raiz, tarea, head, columna } = Y;
const board = Y.board('Referencia · clientas, reservas y cobros en tablet');

// --- Buscar clienta · resultados, con la ficha de la elegida al lado -----------------------------------------------------------------
const quien = (initials, name, phone, email, o = {}) => P.row({ initials, title: name, sub: phone || email, sub2: phone && email, pill: o.pending && ['Pendiente'], href: F.buscar, sel: o.sel, chev: o.sel ? false : undefined });
const resultados = P.rows([Y.elegida(quien('LF', 'Lucía Fernández', '🇧🇴 +591 70011001', 'lucia@ejemplo.com', { sel: true })), quien('LM', 'Luciana Mendoza', 'Celular incompleto', 'luciana.mendoza@ejemplo.com'), quien('LA', 'Luz Arce', null, 'luz@ejemplo.com', { pending: true })]);
// The file in the panel: her face, name and contact (no back control), the plan as the main card, the two actions, her records.
const identidad = h('div', { style: 'display:flex;align-items:center;gap:14px;padding:3px 0 2px 3px', 'data-c': 'identidad' }, X.cara('LF'),
  h('div', 'min-width:0;display:flex;flex-direction:column;gap:4px', tx('titulo-pagina', 'Lucía Fernández', '', { tag: 'h2', attrs: { style: `${Y.T['titulo-pagina']}margin:0` } }), tx('secundario', '🇧🇴 +591 70011001 · lucia@ejemplo.com')));
const plan = X.main([X.entre(tx('etiqueta', 'Trimestral 36 clases'), P.pill('Activa', 'white')),
  h('div', 'display:flex;align-items:baseline;gap:10px;margin-top:6px', tx('cifra-grande', '24'), tx('destacado', 'clases disponibles')),
  tx('compacto', '24 de 36 del plan · vence el lun 1 feb')], { pad: '16px 20px 18px' });
const ficha = [identidad, plan,
  h('div', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px', P.btn('Reservar clase', { href: F.reservar }), P.btn('Registrar pago', { kind: 'outline', href: F.pago })),
  P.menu([{ icon: 'cal', label: 'Reservas', sub: 'Próxima: lun 30 nov · 09:00' }, { icon: 'clock', label: 'Historial de clases' }])];
// Her contact is small text at the top of the right panel, so this ground keeps only its bottom-left blob (rule 7).
const SUELO = `background-color:${C.r50};background-image:radial-gradient(584px 263px at 0 100%,rgba(231,204,191,.7),rgba(231,204,191,0) 70%);`;
const buscar = raiz({ tabs: TABS.assistant, on: 1, deco: 'none', bg: SUELO, body: Y.dividida([head('Asistente · Achumani', 'Buscar clienta', '3'), X.buscador('Lu'), resultados, X.crear()], ficha) });

// --- Reservar una clase -------------------------------------------------------------------------------------------------------------
const para = P.card([P.avatar('LF'), tx('compacto', `Reservando para ${P.b('Lucía Fernández')}`, 'flex:1;min-width:0', { raw: true })], 'display:flex;align-items:center;gap:10px;padding:8px 12px', { 'data-c': 'para-quien' });
const sucursal = h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;background:${C.blanco};color:${C.r600};text-decoration:none;align-self:flex-start;box-shadow:${SOMBRA.disco}`, href: '#', 'data-c': 'selector-de-lista' },
  icon('pin', 16), tx('compacto', `Sucursal ${P.b('Achumani')}`, '', { raw: true }), icon('down', 16));
const SEMANA = [{ l: 'Hoy', n: 27, on: 1 }, { l: 'sáb', n: 28 }, { l: 'dom', n: 29 }, { l: 'lun', n: 30 }, { l: 'mar', n: 1 }, { l: 'mié', n: 2 }, { l: 'jue', n: 3 }];
const siguiente = Y.ancha(X.main([tx('etiqueta', 'Próxima'), tx('titulo-seccion', '11:00 · Cadillac'), P.heroLine('pin', 'Achumani · Daniela Ortiz'),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px', P.pill('3 de 8', 'white'), icon('chev', 18))],
{ fig: 'plank_w.png', figO: { top: 8, w: 122, right: 70 }, href: '#', pad: '20px 24px 18px' }));
const reservar = tarea({ title: 'Reservar una clase', back: 'Lucía Fernández', href: F.buscar, body: [para, sucursal, P.days(SEMANA, 8), P.chips(['Todas', 'Cadillac', 'Mat Pilates', 'Reformer Pilates'], 0, true),
  P.sec('Hoy · 2 clases'), siguiente, Y.grilla([Y.suelta({ hour: '18:00', type: 'Mat Pilates', sub: 'Daniela Ortiz', note: 'Quedan 3 lugares', places: '5 de 8', href: '#' })], 16)] });

// --- Registrar pago · efectivo ------------------------------------------------------------------------------------------------------
const cobro = X.main([h('div', 'display:flex;align-items:center;gap:10px', X.ini('VA', 32), tx('compacto-600', 'Valentina Arce · Paquete de 8 clases', 'flex:1;min-width:0')),
  h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:10px', h('div', 'display:flex;flex-direction:column;gap:4px', tx('etiqueta', 'A cobrar'), tx('cifra-grande', 'Bs 476')),
    h('div', 'display:flex;flex-direction:column;gap:2px;text-align:right;padding-bottom:2px', tx('compacto', '8 clases · Bs 560'), tx('compacto', 'Descuento · −Bs 84')))], { pad: '18px 22px 20px' });
const opcion = (label, next, on) => h('a', { style: `display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:64px;padding:8px 12px 8px 14px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r400};`}`, href: '#', role: 'radio', 'aria-checked': on ? 'true' : 'false', 'data-sel': on ? '1' : undefined },
  h('span', 'display:flex;align-items:center;justify-content:space-between;gap:6px', tx('titulo-fila', label), on && icon('check', 16)), tx('secundario', next));
const bloque = (label, kids, style = '') => P.card([tx('etiqueta', label), kids], `padding:14px;display:flex;flex-direction:column;gap:10px;${style}`);
const comoPaga = bloque('Cómo paga', h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px', role: 'radiogroup', 'aria-label': 'Cómo paga' }, opcion('Efectivo', 'Entra a la caja de hoy', true), opcion('QR', 'Subes el comprobante')));
// StartDateStrip scrolls sideways inside its card: the column fits eight days and the ninth peeks.
const dia = (l, n, m, on) => h('a', { style: `flex:none;width:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:62px;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r300};`}`, href: '#', 'data-sel': on ? '1' : undefined }, tx('pastilla', l), tx('titulo-lista', String(n)), tx('pastilla', m));
const DIAS = [['Hoy', 27, 'nov', true], ['sáb', 28, 'nov'], ['dom', 29, 'nov'], ['lun', 30, 'nov'], ['mar', 1, 'dic'], ['mié', 2, 'dic'], ['jue', 3, 'dic'], ['vie', 4, 'dic'], ['sáb', 5, 'dic']];
const empieza = bloque('Empieza', h('div', { style: 'display:flex;gap:6px;margin-right:-14px;overflow:hidden', 'data-c': 'fecha-de-inicio', 'data-asoma': '1' }, DIAS.map((d) => dia(...d))), 'overflow:hidden');
const factura = P.card([h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', 'Pide factura'), tx('secundario', 'Sin factura si no la pide')), X.interruptor(false, 'Pide factura')], 'display:flex;align-items:center;gap:10px;padding:8px 12px 8px 14px', { 'data-c': 'factura' });
const pago = tarea({ title: 'Registrar pago', back: 'Elige un plan', body: columna(520, [cobro, comoPaga, empieza, factura,
  Y.hueco(), K.centro('Confirma con el efectivo en mano: el plan se activa al instante.'), P.btn('Confirmar Bs 476 en efectivo', { href: '#' })], 10) });

module.exports = [
  board(F.buscar, 'C02T · Buscar clienta · resultados con la ficha de la elegida al lado (C02 + C08)', buscar, ['ET-A-16']),
  board(F.reservar, 'R01T · Reservar una clase · hoy', reservar, ['ET-A-24']),
  board(F.pago, 'P02T · Registrar pago · efectivo', pago, ['ET-A-28']),
];
