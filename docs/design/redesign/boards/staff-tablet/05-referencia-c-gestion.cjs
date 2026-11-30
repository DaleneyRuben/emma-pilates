// Reference boards of the staff app on a tablet, second batch · running the day. Words and sample as the phone boards E-D09,
// E-S05, E-K01 and E-H01 (staff-phone/05-referencia-c-gestion.cjs).
// D09T · administrator/review-freeze-screen.tsx:143 and :180-184 — the request, its facts and the two decisions in a centred
//   column of 560 (`tablet: { maxWidth: 560 }`). A task: back control, no tab bar.
// S05T · cash-close/cash-close-screen.tsx:153 — the count inside `CenteredCard maxWidth={520}`; «Cerrar caja» and its reminder
//   end the form in that column (rule 27; the code pins them on a footer of the same column).
// K01T · coordinator/contact-list-screen.tsx:128 and :169 — the note and the list in a centred column of 560; the title stays
//   on the screen's edge.
// H01T · the code has NO two-column Horario: schedule/schedule-screen.tsx:63 stretches the phone layout (`screen: { paddingHorizontal:
//   spacing.lg }`, no tablet style) and its rows open nothing (schedule-class-card.tsx:19 «read-only, so it opens nothing»; the
//   SessionRow at :58-66 has no onPress). The board draws the owner's list and detail anyway: an open redesign decision.
const Y = require('./05-referencia-0-piezas.cjs');
const { X, F, TABS, K, P, S, C, RADIO, h, tx, icon, raiz, tarea, head, columna } = Y;
const board = Y.board('Referencia · el día en el estudio en tablet');

// --- Revisar congelamiento · pedido -------------------------------------------------------------------------------------------------
const pedido = X.main([h('div', 'display:flex;align-items:center;gap:12px', X.ini('VQ'), tx('titulo-seccion', 'Valeria Quiroga', 'flex:1;min-width:0')),
  tx('compacto', 'Pide congelar del lun 14 al dom 20 dic (7 días)', 'margin-top:6px')], { pad: '20px 22px 22px' });
const congelar = tarea({ title: 'Revisar congelamiento', back: 'Congelamientos', body: columna(560, [pedido,
  S.facts([['Plan', 'Paquete de 12 clases'], ['Vencería', 'dom 3 ene (antes dom 27 dic)'], ['Motivo', 'Viaje familiar']]),
  Y.hueco(), P.btn('Aprobar', { href: '#' }), P.btn('Rechazar con un motivo', { kind: 'danger', href: '#' })]) });

// --- Caja · conteo con diferencia ---------------------------------------------------------------------------------------------------
const conteo = P.card([tx('titulo-fila', '¿Cuánto efectivo hay en la caja?'),
  h('label', { style: `display:flex;align-items:center;gap:12px;height:76px;padding:0 20px;box-sizing:border-box;border-radius:${RADIO.boton}px;background:${C.blanco};border:2px solid ${C.r600}`, 'data-c': 'campo', 'aria-label': '¿Cuánto efectivo hay en la caja?' }, tx('titulo-fila', 'Bs'), tx('cifra-grande', '840')),
  tx('compacto', 'Cuenta los billetes antes de mirar el total esperado.')], 'padding:14px;display:flex;flex-direction:column;gap:10px');
const caja = raiz({ tabs: TABS.assistant, on: 3, body: [head('Viernes 27 de noviembre · Achumani', 'Cerrar caja'), columna(520, [conteo,
  S.facts([['Esperado según los pagos', 'Bs 850'], ['Diferencia', 'Falta Bs 10']]),
  P.card([tx('compacto', '3 ventas en efectivo hoy en Achumani'), S.field({ label: 'Nota (opcional)', hint: 'Ej.: faltó cambio para un billete de 200' })], 'padding:14px;display:flex;flex-direction:column;gap:10px'),
  Y.hueco(), P.btn('Cerrar caja', { href: '#' }), K.centro('Te pediremos confirmar: un cierre no se puede deshacer.')], 10)] });

// --- Para contactar · lista ---------------------------------------------------------------------------------------------------------
const wa = (name) => h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href: '#', 'aria-label': `Abrir WhatsApp a ${name}` },
  h('span', `width:36px;height:36px;border-radius:18px;box-sizing:border-box;background:${C.blanco};border:1.5px solid ${C.r400};display:inline-flex;align-items:center;justify-content:center`, icon('chat', 18)));
const contacto = (initials, name, reasons, meta, phone) => h('div', { style: 'display:flex;align-items:center;padding:0 12px 0 0', 'data-c': 'fila' },
  h('a', { style: `flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:10px 4px 10px 12px;min-height:48px;text-decoration:none;color:${C.r600}`, href: '#' }, P.avatar(initials),
    h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', name), tx('secundario', reasons), tx('secundario', meta))),
  phone && wa(name), icon('chev', 16));
const DOS = '7 días sin reservar · menos de 2 clases a los 15 días';
const contactar = Y.barraCoord(raiz({ tabs: TABS.coordinator, on: 1, over: Y.tabCount(4, true), body: [P.title('Para contactar'), columna(560, [
  P.note('chat', 'Clientas nuevas que conviene escribir. Salen solas de la lista cuando reservan.'),
  P.sec('4 clientas'),
  P.rows([contacto('CM', 'Carla Mendoza', DOS, 'Empezó el lun 9 nov', true), contacto('RV', 'Rocío Vargas', DOS, 'Sin teléfono · empezó el mié 11 nov'),
    contacto('NF', 'Natalia Flores', '7 días sin reservar', 'Empezó el lun 16 nov', true), contacto('AS', 'Andrea Salinas', '7 días sin reservar', 'Empezó el mar 17 nov', true)])])] }));

// --- Horario · asistente, con la clase elegida al lado ---------------------------------------------------------------------------------
// The owner's two columns (rules 31 and 32): the week, the day's classes with the chosen one filled, and «Reservar para una
// clienta» ending the list on the left; that class on the right, with what the staff's class detail shows
// (assistant/assistant-session-detail-screen.tsx:215-240: CapacitySummary, her trainer, the branch and the hours).
const SEMANA = [{ l: 'Hoy', n: 27, on: 1 }, { l: 'sáb', n: 28 }, { l: 'dom', n: 29 }, { l: 'lun', n: 30 }, { l: 'mar', n: 1 }, { l: 'mié', n: 2 }, { l: 'jue', n: 3 }];
const clase = (o) => h('a', { style: `display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:48px;text-decoration:none;color:${o.sel ? C.blanco : C.r600};${o.sel ? `background:${C.r600};` : ''}`, href: F.horario, 'data-c': 'fila', 'data-sel': o.sel ? '1' : undefined }, P.thumb(o.type),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-lista', o.hour), tx('compacto-600', o.type), tx('secundario', 'Daniela Ortiz · 50 min')),
  o.pill ? P.pill(o.pill) : tx('compacto-600', o.places, 'white-space:nowrap'));
const delDia = P.rows([clase({ hour: '08:00', type: 'Mat Pilates', places: '4 de 8' }), clase({ hour: '09:00', type: 'Reformer Pilates', pill: 'Completa' }), clase({ hour: '11:00', type: 'Cadillac', places: '3 de 8', sel: true }), clase({ hour: '18:00', type: 'Mat Pilates', places: '5 de 8' })]);
// CapacitySummary: the day and the hour, the class, the free places of the total and their bar (3 of 8 taken).
const cupo = X.main([tx('etiqueta', 'Viernes 27 de noviembre · 11:00'), tx('titulo-seccion', 'Cadillac'),
  h('div', 'display:flex;align-items:baseline;gap:10px;margin-top:8px', tx('cifra-grande', '5'), tx('destacado', 'lugares libres de 8')),
  h('div', { style: `height:8px;border-radius:4px;background:${C.r500};margin-top:8px;overflow:hidden`, role: 'img', 'aria-label': '3 de 8 lugares ocupados' }, h('span', `display:block;width:37.5%;height:100%;background:${C.blanco}`))],
{ fig: 'plank_w.png', figO: { top: 30, w: 96, right: 10 }, pad: '20px 20px 22px', tall: true });
const dato = (lead, label, value) => h('div', { style: 'display:flex;align-items:center;gap:10px;padding:8px 12px;min-height:44px', 'data-c': 'fila' }, lead, tx('titulo-fila', label, 'flex:1;min-width:0'), value && tx('compacto', value, 'white-space:nowrap'));
const datos = P.card([dato(P.avatar('DO'), 'Daniela Ortiz', 'Instructora'), X.raya(), dato(P.icoDisc('pin'), 'Sucursal Achumani'), X.raya(), dato(P.icoDisc('clock'), '11:00 – 11:50', '50 min')], 'overflow:hidden', { 'data-c': 'lista' });
const horario = raiz({ tabs: TABS.assistant, on: 2, deco: 'none', body: Y.dividida(
  [head('Asistente · Achumani', 'Horario'), P.days(SEMANA), P.sec('4 clases hoy'), delDia, Y.hueco(), P.btn('Reservar para una clienta', { href: F.buscar })],
  [h('div', 'height:76px;flex-shrink:0'), cupo, datos]) });

module.exports = [
  board(F.congelar, 'D09T · Revisar congelamiento · pedido', congelar, ['ET-A-43']),
  board(F.caja, 'S05T · Caja · conteo con diferencia', caja, ['ET-A-30']),
  board(F.contactar, 'K01T · Para contactar · lista', contactar, ['ET-A-36']),
  board(F.horario, 'H01T · Horario · asistente, con la clase elegida al lado', horario),
];
