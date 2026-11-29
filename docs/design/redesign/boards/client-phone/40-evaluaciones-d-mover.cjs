// «Evaluación nutricional» · moving, cancelling and the released slot (evaluation-booking-section.tsx `moving`, evaluation-screen-parts.tsx
// MovingBand, reschedule-confirm-sheet.tsx, reschedule-evaluation.ts, the cancel ConfirmationSheet of evaluation-availability-screen.tsx,
// next-evaluation-card.tsx `released`). The boards that existed (C13g, C13v, C13w, C13x), redrawn, and inventory rows 16 and 17
// (CP-D-16, CP-D-17). Audit 39: the note while moving is «Puedes reprogramarla…». Audit 40: the line stays under the appointment.
// While she moves it, the appointment's actions step aside and there is no Nutritionist card.
const E = require('./40-evaluaciones-0-piezas.cjs');
const B = require('./40-evaluaciones-b-cita.cjs');
const { P, S, C, h, tx, pantalla, cita, linea, liberada, selector, fallo, anteriores, NOTE_MOVE, L } = E;
const board = E.board('Evaluación · mover y cancelar');

// MovingBand: the line on a white card with «Volver» as a link under it.
const banda = (when = 'lunes 30 de noviembre, 09:45') => P.card([tx('cuerpo', `Cambias tu cita del ${when}. Elige el nuevo horario.`), h('a', { style: `display:inline-flex;align-items:center;min-height:44px;min-width:56px;align-self:flex-start;color:${C.r600}`, href: L.pagada }, tx('enlace', 'Volver'))],
  'padding:12px 16px 2px;display:flex;flex-direction:column;gap:2px', { 'data-c': 'cambias-tu-cita' });
// Her own slot is left out of the days, so lun 30 shows 10:30 and 11:15.
const LUN = { slots: [['10:30'], ['11:15']], note: NOTE_MOVE, href: L.hojaMover };
const MIE = { on: 1, title: 'Miércoles 2 de diciembre', slots: [['09:00'], ['09:45'], ['10:30']], note: NOTE_MOVE, href: L.hojaMover };
const nuevo = (o = {}) => [P.sec('Elige el nuevo horario'), banda(), o.failure && fallo(o.failure), selector(o.sel || LUN)];
const pagada = [cita({ pay: 'Bs 100 · Pagada' }), linea(B.L_REPRO, 'clock')];
// `down` is the page scrolled until the appointment's line (the header stays), so the band, a failure, the days, the slots and the
// note all show above the tab bar; the sheet board keeps the top of the page behind it.
const mover = (o = {}) => pantalla([...(o.down ? pagada.slice(1) : pagada), ...nuevo(o)], { gap: 8, over: o.over });

// «¿Mover tu evaluación?»: before and after, the new one as the key line, and that the payment stays.
const hojaMover = S.sheet({ title: '¿Mover tu evaluación?', body: [tx('cuerpo', 'Antes: lunes 30 de noviembre, 09:45'), tx('titulo-fila', 'Ahora: miércoles 2 de diciembre, 10:30'), tx('cuerpo', '45 min · Gabriela Rojas'), tx('cuerpo', 'El pago se mantiene: no pagas de nuevo.'), tx('cuerpo', 'El horario anterior queda libre para otras clientas.')],
  actions: [P.btn('Sí, mover evaluación'), P.link('Volver', { href: L.mover })] });
// «¿Cancelar esta evaluación?» over her free appointment: it ends something, so the Destructivo outline.
const hojaCancelar = S.sheet({ title: '¿Cancelar esta evaluación?', body: [tx('titulo-fila', 'Lunes 30 de noviembre, 09:45 · 45 min · Gabriela Rojas'), tx('cuerpo', 'Podrás reservar otra evaluación para este mes.'), tx('cuerpo', 'El horario queda libre y otras clientas podrán reservarlo.')],
  actions: [P.btn('Sí, cancelar evaluación', { kind: 'danger' }), P.link('Volver', { href: L.gratis })] });
const cancelar = B.estado('gratis', { over: hojaCancelar });

// The released slot (C13g): no other evaluation is offered until she picks the new time. Row 17: after «Elegir turno».
const liberadaPantalla = pantalla([...liberada(), ...anteriores()]);
const eligiendo = pantalla([...liberada({ moving: true }).slice(1), ...nuevo()], { gap: 8 });

const ERR = [['C13v2-evaluacion-mover-horario-ocupado', 'Ese horario ya no está disponible. Elige otro.', 'horario ocupado'],
  ['C13v3-evaluacion-mover-horario-cerrado', 'Ese horario ya cerró: se puede reprogramar hasta 3 horas antes.', 'horario cerrado'],
  ['C13v4-evaluacion-mover-ya-pagada', 'Esta evaluación ya está pagada. Puedes reprogramarla.', 'ya pagada'],
  ['C13v5-evaluacion-mover-error', 'No pudimos reprogramar la evaluación. Inténtalo de nuevo.', 'falló']];

module.exports = [
  board('C13v-evaluacion-mover.dc.html', 'C13v · Evaluación · elegir el nuevo horario · página abajo', mover({ down: true })),
  board('C13w-evaluacion-hoja-mover.dc.html', 'C13w · Hoja «¿Mover tu evaluación?»', mover({ sel: MIE, over: hojaMover })),
  board('C13x-evaluacion-hoja-cancelar.dc.html', 'C13x · Hoja «¿Cancelar esta evaluación?»', cancelar),
  ...ERR.map(([f, text, what]) => board(`${f}.dc.html`, `${f.slice(0, 5)} · Evaluación · mover: ${what} · página abajo`, mover({ down: true, failure: text }), ['CP-D-16'])),
  board('C13g-evaluacion-turno-liberado.dc.html', 'C13g · Evaluación · el estudio liberó tu turno', liberadaPantalla),
  board('C13g2-evaluacion-turno-liberado-elige.dc.html', 'C13g2 · Evaluación · turno liberado, elige el nuevo horario · página abajo', eligiendo, ['CP-D-17']),
];
