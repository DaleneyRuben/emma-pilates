// Reference boards of the staff app on a phone, second batch · a client from the front desk: «Buscar clienta» with results
// (assistant/client-search-parts.tsx), her file (client-overview-screen.tsx, client-plan-card.tsx), «Reservar una clase» for her
// (browse-sessions-screen.tsx) and «Registrar pago» in cash (confirm-cash-payment-screen.tsx and its payment-* parts).
// Clientas and the file keep the tab bar; booking and charging are tasks (role-tabs.tsx, taskRoutes): back control, no tab bar.
const X = require('./05-referencia-0-piezas.cjs');
const { F, TABS, K, P, S, C, SOMBRA, RADIO, h, tx, icon, screen } = X;
const board = X.board('Referencia · clientas, reservas y cobros');
const tabs = TABS.assistant;

// --- Buscar clienta · resultados ----------------------------------------------------------------------------------------------------
// PersonRow: her initials, her name, then her phone and her email («Celular incompleto» when the digits fit no mobile; the code
// joins both with a dot on one clipped line, here each keeps its own line so nothing is cut), and «Pendiente» while she has
// not activated her account. «Crear clienta nueva» is the outlined button under the results.
const quien = (initials, name, phone, email, pending) => ({ initials, title: name, sub: phone || email, sub2: phone && email, pill: pending && ['Pendiente'], href: F.ficha });
const buscar = screen({ tabs, on: 1, gap: 12, body: [X.head('Asistente · Achumani', 'Buscar clienta', '3'), X.buscador('Vale'),
  P.rows([quien('VQ', 'Valeria Quiroga', '🇧🇴 +591 70123456', 'valeria@ejemplo.com'), quien('VM', 'Valeria Mendoza', 'Celular incompleto', 'vale.mendoza@ejemplo.com'), quien('VA', 'Valentina Arce', null, 'valentina@ejemplo.com', true)]),
  X.crear()] });

// --- Ficha · plan activo ------------------------------------------------------------------------------------------------------------
// The header holds her face, her name and her contact; the plan is the main card (the classes she can still book, where they
// come from and when they end); «Reservar clase» leads and «Registrar pago» follows; then her bookings and her history.
const fichaHead = h('div', { style: 'display:flex;flex-direction:column;gap:10px', 'data-c': 'encabezado' }, X.volver('Clientas', F.buscar),
  h('div', 'display:flex;align-items:center;gap:14px;padding-left:3px', X.cara('LF'), h('div', 'min-width:0;display:flex;flex-direction:column;gap:4px', X.h1('Lucía Fernández'), tx('secundario', '🇧🇴 +591 70011001 · lucia@ejemplo.com'))));
const plan = X.main([X.entre(tx('etiqueta', 'Trimestral 36 clases'), P.pill('Activa', 'white')),
  h('div', 'display:flex;align-items:baseline;gap:10px;margin-top:6px', tx('cifra-grande', '24'), tx('destacado', 'clases disponibles')),
  tx('compacto', '24 de 36 del plan · vence el lun 1 feb')], { pad: '16px 20px 18px' });
const ficha = screen({ tabs, on: 1, gap: 12, deco: 'none', body: [fichaHead, plan,
  h('div', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px', P.btn('Reservar clase', { href: F.reservar }), P.btn('Registrar pago', { kind: 'outline', href: '#' })),
  P.menu([{ icon: 'cal', label: 'Reservas', sub: 'Próxima: lun 30 nov · 09:00' }, { icon: 'clock', label: 'Historial de clases' }])] });

// --- Reservar una clase -------------------------------------------------------------------------------------------------------------
// ClientBanner says whose behalf she acts on. The branch, the week and the class types are the filters of the client's Reservar;
// today's next class is the main card (it opens the class) and the rest of the day follows as rows.
const para = P.card([P.avatar('LF'), tx('compacto', `Reservando para ${P.b('Lucía Fernández')}`, 'flex:1;min-width:0', { raw: true })], 'display:flex;align-items:center;gap:10px;padding:8px 12px', { 'data-c': 'para-quien' });
const sucursal = h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;background:${C.blanco};color:${C.r600};text-decoration:none;align-self:flex-start;box-shadow:${SOMBRA.disco}`, href: '#', 'data-c': 'selector-de-lista' },
  icon('pin', 16), tx('compacto', `Sucursal ${P.b('Achumani')}`, '', { raw: true }), icon('down', 16));
const SEMANA = [{ l: 'Hoy', n: 27, on: 1 }, { l: 'sáb', n: 28 }, { l: 'dom', n: 29 }, { l: 'lun', n: 30 }, { l: 'mar', n: 1 }, { l: 'mié', n: 2 }, { l: 'jue', n: 3 }];
const siguiente = X.main([tx('etiqueta', 'Próxima'), tx('titulo-seccion', '11:00 · Cadillac'), P.heroLine('pin', 'Achumani · Daniela Ortiz'),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px', P.pill('3 de 8', 'white'), icon('chev', 18))],
{ fig: 'plank_w.png', figO: { top: 10, w: 104, right: 14 }, href: '#' });
// FilterChips scrolls sideways: the chips sit 12 apart so the last one is cut through its word and reads as peeking, not as a clipped border.
const tipos = P.chips(['Todas', 'Cadillac', 'Mat Pilates', 'Reformer Pilates']).replace('display:flex;gap:6px;', 'display:flex;gap:12px;');
const reservar = K.tarea({ title: 'Reservar una clase', back: 'Lucía Fernández', href: F.ficha, body: [para, sucursal, P.days(SEMANA), tipos, siguiente,
  P.sec('Hoy · 2 clases'), P.rows([X.cls({ hour: '18:00', type: 'Mat Pilates', sub: 'Daniela Ortiz', note: 'Quedan 3 lugares', places: '5 de 8', href: '#' })])] });

// --- Registrar pago · efectivo ------------------------------------------------------------------------------------------------------
// What is collected is the main card (PaymentChargeBlock); «Cómo paga» as two large options that say what happens next;
// «Empieza» as the strip of days; «Pide factura» as a switch; the reminder and the one solid button end the form (rule 27).
const cobro = X.main([h('div', 'display:flex;align-items:center;gap:10px', X.ini('VA', 32), tx('compacto-600', 'Valentina Arce · Paquete de 8 clases', 'flex:1;min-width:0')),
  h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:10px', h('div', 'display:flex;flex-direction:column;gap:4px', tx('etiqueta', 'A cobrar'), tx('cifra-grande', 'Bs 476')),
    h('div', 'display:flex;flex-direction:column;gap:2px;text-align:right;padding-bottom:2px', tx('compacto', '8 clases · Bs 560'), tx('compacto', 'Descuento · −Bs 84')))], { pad: '16px 20px 18px' });
const opcion = (label, next, on) => h('a', { style: `display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:64px;padding:8px 8px 8px 10px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r400};`}`, href: '#', role: 'radio', 'aria-checked': on ? 'true' : 'false', 'data-sel': on ? '1' : undefined },
  h('span', 'display:flex;align-items:center;justify-content:space-between;gap:6px', tx('titulo-fila', label), on && icon('check', 16)), tx('secundario', next));
const bloque = (label, kids, style = '') => P.card([tx('etiqueta', label), kids], `padding:14px;display:flex;flex-direction:column;gap:10px;${style}`);
const comoPaga = bloque('Cómo paga', h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px', role: 'radiogroup', 'aria-label': 'Cómo paga' }, opcion('Efectivo', 'Entra a la caja de hoy', true), opcion('QR', 'Subes el comprobante')));
// StartDateStrip: weekday, day and month on each tile; the strip scrolls sideways inside its card, so the next tile peeks.
const dia = (l, n, m, on) => h('a', { style: `flex:none;width:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:62px;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r300};`}`, href: '#', 'data-sel': on ? '1' : undefined }, tx('pastilla', l), tx('titulo-lista', String(n)), tx('pastilla', m));
const empieza = bloque('Empieza', h('div', { style: 'display:flex;gap:6px;margin-right:-14px;overflow:hidden', 'data-c': 'fecha-de-inicio', 'data-asoma': '1' }, [dia('Hoy', 27, 'nov', true), dia('sáb', 28, 'nov'), dia('dom', 29, 'nov'), dia('lun', 30, 'nov'), dia('mar', 1, 'dic'), dia('mié', 2, 'dic')]), 'overflow:hidden');
const factura = P.card([h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', 'Pide factura'), tx('secundario', 'Sin factura si no la pide')), X.interruptor(false, 'Pide factura')], 'display:flex;align-items:center;gap:10px;padding:8px 12px 8px 14px', { 'data-c': 'factura' });
const pago = K.tarea({ title: 'Registrar pago', back: 'Elige un plan', gap: 10, body: [cobro, comoPaga, empieza, factura,
  h('div', 'height:2px'), K.centro('Confirma con el efectivo en mano: el plan se activa al instante.'), P.btn('Confirmar Bs 476 en efectivo', { href: '#' })] });

module.exports = [
  board(F.buscar, 'C02 · Buscar clienta · resultados', buscar),
  board(F.ficha, 'C08 · Ficha · plan activo (asistente)', ficha),
  board(F.reservar, 'R01 · Reservar una clase · hoy', reservar),
  board(F.pago, 'P02 · Registrar pago · efectivo', pago),
];
