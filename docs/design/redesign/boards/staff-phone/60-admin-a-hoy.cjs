// The administrator's «Hoy» in its other states, «Pagos pendientes» with nothing to confirm and «Facturas» with nothing uploaded.
// Copy: administrator/home/administrator-home-screen.tsx, home/home-tile.tsx, ui/all-clear-card.tsx, pending-payments-screen.tsx,
// review-payment-screen.tsx (the notices it sends back), navigation.tsx and impersonation/impersonation-context.tsx (the «Ver la app
// como» lines), invoices/invoices-screen.tsx.
const A = require('./60-admin-0-piezas.cjs');

const { X, N, P, hoy, total, toast, alDia, vacio, TODO_AL_DIA } = A;
const board = X.board('Administradora · Hoy y pagos');

// A day with nothing pending: «Todo al día» in the main card's place, every tile and the invoices row «Al día». The data are this
// board's own: no payment, salary, fault, freeze or invoice is waiting; Achumani's and Norte's boxes were both closed, so it reads «Al
// día» with what the payments expected; no notification is unread.
const todoAlDia = hoy({ bell: '', lead: alDia('No hay pagos por confirmar'), day: TODO_AL_DIA });

// Back from «Revisar pago»: the toast over the home, the total already without the payment decided.
// Fabiola Torrez's first plan, which starts today, confirmed: Mariana's and Sofía's remain (Bs 476 + Bs 1.862).
const confirmado = hoy({ lead: total(2, 'Bs 2.338'), over: toast('Pago confirmado') });
// Fabiola's payment rejected (E-D05): the same two remain.
const rechazado = hoy({ lead: total(2, 'Bs 2.338'), over: toast('Pago rechazado') });
// Mariana Peña's next plan confirmed: it starts the day after her current plan ends. Sofía's and Fabiola's remain (Bs 1.862 + Bs 697).
const siguiente = hoy({ lead: total(2, 'Bs 2.559'), over: toast('Plan siguiente programado desde el lun 7 dic') });
// She left «Ver la app como» Daniela Ortiz (E-D25) with «Salir», or its 30 minutes ran out: the line lands on «Hoy».
const salir = hoy({ lead: total(3, 'Bs 3.035'), over: toast('Dejaste de ver la app como Daniela Ortiz.') });
const tiempo = hoy({ lead: total(3, 'Bs 3.035'), over: toast('Terminó el tiempo para ver la app como Daniela Ortiz.') });

// «Pagos pendientes» once the last payment is decided (pulled to refresh): one small line under the way back, no total, no rows.
const pagosAlDia = X.screen({ tabs: A.tabs, on: 0, gap: 12, body: [P.title('Pagos pendientes', { back: 'Hoy', href: N.hoy }), alDia('No hay pagos por confirmar')] });

// «Facturas» from «Facturas por subir», on «Subidas» before any invoice was uploaded: EmptyState, no action (the tabs are the way on).
const subidasVacia = X.screen({ tabs: A.tabs, on: 0, gap: 12, body: [P.title('Facturas', { back: 'Hoy', href: N.hoy }), P.seg(['Por subir · 4', 'Subidas'], 1),
  vacio({ fig: 'side.png', size: 148, pad: '28px 8px', title: 'Sin facturas', text: 'Todavía no se subió ninguna.' })] });

module.exports = [
  board('E-D01a.dc.html', 'D01a · Hoy · todo al día (datos de este tablero: un día sin pendientes y las dos sucursales ya cerraron su caja)', todoAlDia, ['EP-C-1']),
  board('E-D01b.dc.html', 'D01b · Hoy · pago confirmado', confirmado, ['EP-C-2']),
  board('E-D01c.dc.html', 'D01c · Hoy · pago rechazado', rechazado, ['EP-C-3']),
  board('E-D03.dc.html', 'D03 · Hoy · plan siguiente programado', siguiente, ['EP-C-4']),
  board('E-D01d.dc.html', 'D01d · Hoy · dejaste de ver la app como Daniela', salir, ['EP-C-5']),
  board('E-D01e.dc.html', 'D01e · Hoy · terminó el tiempo de ver la app como Daniela', tiempo, ['EP-C-6']),
  board('E-D02.dc.html', 'D02 · Pagos pendientes · todo al día', pagosAlDia, ['EP-C-8']),
  board('E-D17a.dc.html', 'D17a · Facturas · subidas, todavía ninguna (dato de este tablero: todavía no se subió ninguna)', subidasVacia, ['EP-C-42']),
];
