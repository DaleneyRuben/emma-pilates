// «¿Otra evaluación?» in its other states, and several appointments (evaluation-booking-section.tsx, evaluation-next-slots.tsx,
// evaluation-used-month.tsx, next-evaluation-card.tsx `secondary`). The board that existed (C15), redrawn, plus its foot, and
// inventory rows 4–6, 8 and 12 (CP-D-4…6, CP-D-8, CP-D-12).
// Audit 44 and 45: C15 now carries «¿Otra evaluación?», and the later appointment keeps the initials, its action and its line.
// Where the card grows, the appointment is today's, inside the last 3 hours: it offers nothing, so it is short and the card fits.
const E = require('./40-evaluaciones-0-piezas.cjs');
const B = require('./40-evaluaciones-b-cita.cjs');
const { P, h, tx, C, pantalla, cita, linea, otra, otraRapida, proximos, selector, mesUsado, falloHorarios, anteriores, USADA, L } = E;
const board = E.board('Evaluación · ¿otra evaluación?');

const gratis = [cita({ cancel: true }), linea('Puedes cancelarla hasta 3 horas antes.', 'clock')];
const hoy = [cita({ ...B.HOY }), linea('Ya no se puede cancelar.', 'clock')];

// Row 4: booked, and no Plan covers another one. The offer line still comes from the slots («con tu plan», as the code words it).
const bloqueada = pantalla([cita({ pay: 'Bs 100 · Pagada', move: true }), linea(B.L_REPRO, 'clock'),
  otra([h('div', 'display:flex;flex-direction:column;gap:2px', tx('cuerpo', 'Necesitas un plan activo para reservar.'), h('a', { style: `display:inline-flex;align-items:center;min-height:44px;align-self:flex-start;color:${C.r600}`, href: L.planes }, tx('enlace', 'Ver planes')))], { offer: 'Cuesta Bs 100 con tu plan.' })]);
// Row 5: «Ver más días» opened: the offer, then the days and the slots inside the same white card.
const abierta = pantalla([...hoy, otra(selector({ plain: true, slots: [['09:45'], ['10:30'], ['11:15']] }), { offer: USADA })]);
// Row 6: the slots failed; her appointment stays.
const fallo = pantalla([...gratis, otra(falloHorarios(true))]);
// Row 8: no slot open and her month used: the used-month block inside the card. «Tu última evaluación» is the latest month's.
const mes = pantalla([...hoy, otra(mesUsado({ inside: true, last: 'vie 27 nov · 11:15' }), { offer: USADA })]);
// Row 12: the next three open slots in order do not share a Branch or a Nutritionist: the line drops the name and keeps the shared
// price, and each box says what differs. (A price under the box needs a free slot among the first three; none is, in this sample.)
const DESDE = 'Desde el lun 7 dic, tu primera evaluación del trimestre es gratis. Antes cuesta Bs 100.';
const distintas = pantalla([...gratis, otra(proximos({ line: 'Próximos horarios · Bs 100', offer: DESDE, slots: [['lun 30', '10:30', ['Achumani', 'Gabriela']], ['lun 30', '11:15', ['Achumani', 'Gabriela']], ['mar 1 dic', '09:00', ['Centro', 'Paola']]] }), { more: true })]);

// C15: two appointments under «Tus próximas evaluaciones»; the first is the main card, the later one a white card.
const despues = [cita({ later: true, lead: 'Tu cita · en 12 días', hour: '09:00', day: 'Mié 9 dic', pay: 'Bs 100 · Pagada', move: true }), linea(B.L_REPRO, 'clock')];
const varias = pantalla([P.sec('Tus próximas evaluaciones'), ...hoy, ...despues, otraRapida(B.LUN)]);
// C15s: the same page scrolled to its foot (the header stays): «¿Otra evaluación?» and «Anteriores».
const abajo = pantalla([otraRapida(B.LUN), ...anteriores()]);

module.exports = [
  board('C13k-evaluacion-otra-sin-plan.dc.html', 'C13k · Evaluación · «¿Otra evaluación?» sin plan que la cubra', bloqueada, ['CP-D-4']),
  board('C13k2-evaluacion-otra-ver-mas-dias.dc.html', 'C13k2 · Evaluación · «¿Otra evaluación?» con «Ver más días» abierto', abierta, ['CP-D-5']),
  board('C13k3-evaluacion-otra-error-en-horarios.dc.html', 'C13k3 · Evaluación · «¿Otra evaluación?» no pudo cargar los horarios', fallo, ['CP-D-6']),
  board('C13k4-evaluacion-otra-mes-usado.dc.html', 'C13k4 · Evaluación · «¿Otra evaluación?» con el mes usado y sin horarios', mes, ['CP-D-8']),
  board('C13k5-evaluacion-otra-horarios-distintos.dc.html', 'C13k5 · Evaluación · «¿Otra evaluación?» con tres horarios distintos', distintas, ['CP-D-12']),
  board('C15-evaluaciones-varias-y-anteriores.dc.html', 'C15 · Evaluación · varias citas', varias),
  board('C15s-evaluaciones-varias-abajo.dc.html', 'C15s · Evaluación · varias citas, «¿Otra evaluación?» y «Anteriores»', abajo),
];
