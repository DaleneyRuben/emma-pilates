// The client's file as the assistant sees it, in its other states (client-overview-screen.tsx, client-plan-card.tsx,
// client-freeze-row.tsx, state-card.tsx): frozen with the next plan paid, a freeze still to review, no plan, a QR payment in
// review and an ended plan. Composition of the approved E-C08: her face, name and contact in the header, the plan as the main
// card, the actions that apply under it, then «Reservas» and «Historial de clases». The file keeps the tab bar on Clientas.
const Z = require('./30-clientas-0-piezas.cjs');

const { X, ficha, plan, congelado, estado, acciones, filas, sinPlan } = Z;
const board = X.board('Clientas · ficha');

// Carolina Vega: her freeze (approved) starts on Monday and a second «Paquete de 8 clases» is already paid, so there is no
// «Registrar pago» (the API refuses a third plan); «Reservar clase» stays. Her next booking is today at 18:00.
const congelada = ficha({ who: ['CV', 'Carolina Vega', '🇧🇴 +591 70055005 · carolina@ejemplo.com'], body: [
  plan({ name: 'Paquete de 8 clases', n: 5, line: '5 de 8 del plan · vence el lun 14 dic', next: 'Próximo plan ya pagado: Paquete de 8 clases, desde el mar 15 dic. Podrás registrar otro pago cuando empiece.' }),
  congelado('Congelado del lun 30 nov al sáb 5 dic', 'Aprobado · no puede reservar esos días'), acciones(true, false), filas('vie 27 nov · 18:00')] });
// Valeria Quiroga bought her plan today and asked to freeze 14–20 Dec (the request the administrator reviews, E-D09).
const porRevisar = ficha({ who: ['VQ', 'Valeria Quiroga', '🇧🇴 +591 70123456 · valeria@ejemplo.com'], body: [
  plan({ name: 'Paquete de 12 clases', n: 11, line: '11 de 12 del plan · vence el sáb 26 dic' }),
  congelado('Pidió congelar del lun 14 dic al dom 20 dic', 'Está por revisar'), acciones(true, true), filas()] });
// Natalia Cruz never had a plan: «Sin plan activo» stands in for it, with «Registrar pago» as its one action.
const sinPlanAsistente = ficha({ who: ['NC', 'Natalia Cruz', '🇧🇴 +591 70044004 · natalia.cruz@ejemplo.com'], body: [sinPlan('asistente'), filas()] });
// Fabiola Torrez's first plan, paid by QR at the desk (one of the three of E-D02a, E-P05 → E-P07): no plan yet, no cash action.
const enRevision = ficha({ who: ['FT', 'Fabiola Torrez', '🇧🇴 +591 70066006 · fabiola@ejemplo.com'], body: [
  estado('doc', 'Pago en revisión', 'Paquete de 12 clases · Administración lo revisa y activa el plan de Fabiola.'), filas()] });
// Valeria Mendoza's plan ended with two classes unused: «Plan vencido», the classes «sin usar», «Registrar pago» alone.
const vencido = ficha({ who: ['VM', 'Valeria Mendoza', 'Celular incompleto · vale.mendoza@ejemplo.com'], body: [
  plan({ name: 'Paquete de 8 clases', state: 'Plan vencido', n: 2, unit: 'clases sin usar', line: '2 de 8 del plan · venció el sáb 14 nov' }), acciones(false, true), filas()] });

module.exports = [
  board('E-C09.dc.html', 'C09 · Ficha · congelada y con el próximo plan pagado', congelada),
  board('E-C09a.dc.html', 'C09a · Ficha · congelamiento pedido, por revisar', porRevisar, ['EP-B-16']),
  board('E-C10.dc.html', 'C10 · Ficha · sin plan activo (asistente)', sinPlanAsistente),
  board('E-C10a.dc.html', 'C10a · Ficha · pago por QR en revisión', enRevision, ['EP-B-14']),
  board('E-C11.dc.html', 'C11 · Ficha · plan vencido', vencido),
];
