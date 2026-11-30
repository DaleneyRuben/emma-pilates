// Reference boards of the staff app on a phone, second batch · running the day: «Revisar congelamiento»
// (administrator/review-freeze-screen.tsx, freeze-review-card.tsx), the assistant's «Caja» with the cash counted
// (cash-close/cash-close-form.tsx), the coordinator's «Para contactar» (coordinator/contact-list-screen.tsx) and «Horario»
// (schedule/schedule-screen.tsx). Reviewing a freeze is a task (no tab bar); the other three are tab roots.
const X = require('./05-referencia-0-piezas.cjs');
const { F, TABS, K, P, S, C, RADIO, h, tx, icon, screen } = X;
const board = X.board('Referencia · el día en el estudio');

// --- Revisar congelamiento · pedido -------------------------------------------------------------------------------------------------
// What she asks for is the main card; Plan, «Vencería» and Motivo are the facts under it. «Aprobar» is the one solid button and
// «Rechazar con un motivo» ends the request, so it takes the Destructivo outline (rule 22); both close the page.
const pedido = X.main([h('div', 'display:flex;align-items:center;gap:12px', X.ini('VQ'), tx('titulo-seccion', 'Valeria Quiroga', 'flex:1;min-width:0')),
  tx('compacto', 'Pide congelar del lun 14 al dom 20 dic (7 días)', 'margin-top:6px')], { pad: '18px 16px 20px' });
const congelar = K.tarea({ title: 'Revisar congelamiento', back: 'Congelamientos', gap: 12, body: [pedido,
  S.facts([['Plan', 'Paquete de 12 clases'], ['Vencería', 'dom 3 ene (antes dom 27 dic)'], ['Motivo', 'Viaje familiar']]),
  h('div', 'height:2px'), P.btn('Aprobar', { href: '#' }), P.btn('Rechazar con un motivo', { kind: 'danger', href: '#' })] });

// --- Caja · conteo con diferencia ---------------------------------------------------------------------------------------------------
// She counts first, in one large amount; what the payments expect and the difference appear once she has typed her count; a
// difference opens «Nota». The button and its reminder end the form (rule 27; the code keeps them in a fixed footer).
const conteo = P.card([tx('titulo-fila', '¿Cuánto efectivo hay en la caja?'),
  h('label', { style: `display:flex;align-items:center;gap:12px;height:64px;padding:0 20px;box-sizing:border-box;border-radius:${RADIO.boton}px;background:${C.blanco};border:2px solid ${C.r600}`, 'data-c': 'campo', 'aria-label': '¿Cuánto efectivo hay en la caja?' }, tx('titulo-fila', 'Bs'), tx('cifra-grande', '840')),
  tx('compacto', 'Cuenta los billetes antes de mirar el total esperado.')], 'padding:14px;display:flex;flex-direction:column;gap:10px');
const caja = screen({ tabs: TABS.assistant, on: 3, gap: 8, body: [X.head('Viernes 27 de noviembre · Achumani', 'Cerrar caja'), conteo,
  S.facts([['Esperado según los pagos', 'Bs 850'], ['Diferencia', 'Falta Bs 10']]),
  P.card([tx('compacto', '3 ventas en efectivo hoy en Achumani'), S.field({ label: 'Nota (opcional)', hint: 'Ej.: faltó cambio para un billete de 200' })], 'padding:14px;display:flex;flex-direction:column;gap:10px'),
  P.btn('Cerrar caja', { href: '#' }), K.centro('Te pediremos confirmar: un cierre no se puede deshacer.')] });

// --- Para contactar · lista ---------------------------------------------------------------------------------------------------------
// ContactRow: her name, why she is on the list and when she started (led by what is wrong with her phone); the WhatsApp ring
// shows only when her phone can open it; the row opens her sheet. More reasons first, then whoever started earliest.
const wa = (name) => h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href: '#', 'aria-label': `Abrir WhatsApp a ${name}` },
  h('span', `width:36px;height:36px;border-radius:18px;box-sizing:border-box;background:${C.blanco};border:1.5px solid ${C.r400};display:inline-flex;align-items:center;justify-content:center`, icon('chat', 18)));
const contacto = (initials, name, reasons, meta, phone) => h('div', { style: 'display:flex;align-items:center;padding:0 12px 0 0', 'data-c': 'fila' },
  h('a', { style: `flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:10px 4px 10px 12px;min-height:48px;text-decoration:none;color:${C.r600}`, href: '#' }, P.avatar(initials),
    h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', name), tx('secundario', reasons), tx('secundario', meta))),
  phone && wa(name), icon('chev', 16));
const DOS = '7 días sin reservar · menos de 2 clases a los 15 días';
const contactar = X.barraCoord(screen({ tabs: TABS.coordinator, on: 1, gap: 10, over: X.tabCount(4, true), body: [P.title('Para contactar'),
  P.note('chat', 'Clientas nuevas que conviene escribir. Salen solas de la lista cuando reservan.'),
  P.sec('4 clientas'),
  P.rows([contacto('CM', 'Carla Mendoza', DOS, 'Empezó el lun 9 nov', true), contacto('RV', 'Rocío Vargas', DOS, 'Sin teléfono · empezó el mié 11 nov'),
    contacto('NF', 'Natalia Flores', '7 días sin reservar', 'Empezó el lun 16 nov', true), contacto('AS', 'Andrea Salinas', '7 días sin reservar', 'Empezó el mar 17 nov', true)])] }));

// --- Horario · asistente ------------------------------------------------------------------------------------------------------------
// The week, today's next class as the main card (read-only here, so it opens nothing), «Reservar para una clienta» as the one
// solid button, and the day's other classes under their count: the ones already given keep their place in the list.
const SEMANA = [{ l: 'Hoy', n: 27, on: 1 }, { l: 'sáb', n: 28 }, { l: 'dom', n: 29 }, { l: 'lun', n: 30 }, { l: 'mar', n: 1 }, { l: 'mié', n: 2 }, { l: 'jue', n: 3 }];
const siguiente = X.main([X.entre(tx('etiqueta', 'Próxima'), P.pill('3 de 8', 'white')), tx('titulo-seccion', '11:00 · Cadillac'), P.heroLine('pin', 'Achumani · Daniela Ortiz · 50 min')],
  { fig: 'plank_w.png', figO: { top: 46, w: 68, right: 8 }, pad: '14px 20px 18px' });
const horario = screen({ tabs: TABS.assistant, on: 2, gap: 10, body: [X.head('Asistente · Achumani', 'Horario'), P.days(SEMANA), siguiente,
  P.sec('4 clases hoy'),
  P.rows([X.cls({ hour: '08:00', type: 'Mat Pilates', sub: 'Daniela Ortiz · 50 min', places: '4 de 8' }), X.cls({ hour: '09:00', type: 'Reformer Pilates', sub: 'Daniela Ortiz · 50 min', pill: 'Completa' }), X.cls({ hour: '18:00', type: 'Mat Pilates', sub: 'Daniela Ortiz · 50 min', places: '5 de 8' })]),
  P.btn('Reservar para una clienta', { href: F.buscar })] });

module.exports = [
  board(F.congelar, 'D09 · Revisar congelamiento · pedido', congelar),
  board(F.caja, 'S05 · Caja · conteo con diferencia', caja),
  board(F.contactar, 'K01 · Para contactar · lista', contactar),
  board(F.horario, 'H01 · Horario · asistente', horario),
];
