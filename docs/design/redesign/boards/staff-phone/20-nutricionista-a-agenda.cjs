// The nutritionist's «Mi agenda» in its other states: the appointment under way, the main card without WhatsApp, the cancel sheet
// for a paid and an unpaid appointment, the toast once cancelled, the cancel failure and the agenda without appointments.
// Copy: apps/staff-mobile/src/nutritionist/nutritionist-agenda-screen.tsx, agenda-next-appointment.tsx, agenda-copy.ts,
// agenda-later-card.tsx and coordinator/contact-list-copy.ts (the phone's words).
const N = require('./20-nutricionista-0-piezas.cjs');

const { X, K, P, S, h, agenda, despues, ISA, LUC, SOF, hecho } = N;
const board = X.board('Nutricionista · Mi agenda');
const ISA_LATER = despues('10:30', 'Isabel Arce', 'Hoy · Primera evaluación · Pagada');

// --- The next appointment --------------------------------------------------------------------------------------------------------
// Started (09:15, so «En curso» at 09:41): no «Cancelar evaluación»; the white WhatsApp button stays.
const enCurso = agenda({ next: { ey: 'En curso', when: 'Hoy · 09:15', ini: 'MP', name: 'Mariana Peña', meta: 'Seguimiento · 45 min · Pagada', cancel: false }, later: [ISA_LATER, LUC] });
// Her phone cannot open WhatsApp: the line says why («Sin teléfono» or «Celular incompleto»), the cancel link stays.
const sinWhatsApp = agenda({ next: { ...ISA, noWa: 'Sin teléfono para WhatsApp' } });

// --- Cancelling ------------------------------------------------------------------------------------------------------------------
// ConfirmationSheet in the destructive tone: the appointment, what happens, the payment line only when it was paid, the note, the
// ending answer in the Destructivo outline (rule 22) and «Volver».
const hoja = (rows) => S.sheet({ title: '¿Cancelar esta evaluación?', body: [h('div', 'display:flex;flex-direction:column;gap:4px', rows), S.para('Esto no se puede deshacer.')],
  actions: [P.btn('Sí, cancelar evaluación', { kind: 'danger', href: 'E-N03.dc.html' }), P.link('Volver', { href: N.N.agenda })] });
const pagada = agenda({ over: hoja([hecho('cal', 'Hoy, 10:30 · Isabel Arce'), hecho('bell', 'Le avisamos y el horario queda libre'), hecho('money', 'El pago de Isabel sigue vigente; ella elige otro turno.')]) });
// The unpaid follow-up of Monday: the day by its title date, two rows only.
const sinPagar = agenda({ over: hoja([hecho('cal', 'Lunes 30 de noviembre, 09:00 · Sofía Guzmán'), hecho('bell', 'Le avisamos y el horario queda libre')]) });
// Cancelled: the agenda reads again without it and the brand toast names her and the hour until it is closed.
const cancelada = agenda({ next: { when: 'Hoy · 11:15', ini: 'LF', name: 'Lucía Fernández', meta: 'Seguimiento · 45 min · Pagada' }, later: [SOF], over: K.toast('Evaluación cancelada', 'Isabel Arce · 10:30') });
// The cancel failed: NoticeRow above the main card; the appointment is still there.
const fallo = agenda({ notice: K.aviso('No pudimos cancelar la evaluación. Inténtalo de nuevo.'), later: [LUC] });

// --- Without appointments ------------------------------------------------------------------------------------------------------------
// StateScreen in the list's flow: the illustration, the title, the note and the way to her availability.
const vacia = X.screen({ tabs: N.tabs, on: 0, gap: 10, body: [N.head(), P.card(S.empty({ fig: 'side.png', title: 'No tienes evaluaciones', text: 'Revisa tu disponibilidad para que las clientas puedan reservar.', action: P.btn('Ver mi disponibilidad', { href: N.N.disp }) }), 'padding:0 16px 12px')] });

module.exports = [
  board('E-N01a.dc.html', 'N01a · Mi agenda · cita en curso, sin «Cancelar evaluación»', enCurso, ['EP-A-38']),
  board('E-N01b.dc.html', 'N01b · Mi agenda · sin teléfono para WhatsApp (igual «Celular incompleto para WhatsApp»)', sinWhatsApp, ['EP-A-39']),
  board('E-N02.dc.html', 'N02 · Mi agenda · ¿cancelar esta evaluación?', pagada),
  board('E-N02a.dc.html', 'N02a · Mi agenda · ¿cancelar? una evaluación sin pagar', sinPagar, ['EP-A-40']),
  board('E-N03.dc.html', 'N03 · Mi agenda · evaluación cancelada', cancelada),
  board('E-N03a.dc.html', 'N03a · Mi agenda · no se pudo cancelar', fallo, ['EP-A-41']),
  board('E-N04.dc.html', 'N04 · Mi agenda · sin evaluaciones', vacia),
];
