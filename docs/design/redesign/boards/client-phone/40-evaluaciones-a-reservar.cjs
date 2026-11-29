// «Evaluación nutricional» with nothing booked: the Plan's offer (or «Necesitas un plan activo»), the Nutritionist, «Reserva tu
// evaluación» and the slots (evaluation-availability-screen.tsx, evaluation-booking-section.tsx, evaluation-slot-picker.tsx,
// evaluation-offer-copy.ts, evaluation-no-plan.tsx). The boards that existed (C13, C13a, C13b, C13b2, C13n, C13u), redrawn, and
// inventory rows 9–11 and 18 (CP-D-9…11, CP-D-18). The old C13a packed the loading state and two failures: one board per state now.
const E = require('./40-evaluaciones-0-piezas.cjs');
const { P, S, C, RADIO, h, tx, icon, pantalla, selector, reserva, oferta, OFERTA, USADA, anteriores, L } = E;
const board = E.board('Evaluación · reservar');

const base = (o = {}) => pantalla([o.top || oferta(o.offer || OFERTA), ...reserva(selector(o.sel), { sole: o.sole }), o.after], { over: o.over });

// --- Cargando y errores -------------------------------------------------
// LoadingState («Cargando evaluaciones») drawn as the screen's shape: the offer, the Nutritionist, the title and the slots.
const boneCard = (kids, style) => P.card(kids, style);
const cargando = pantalla(h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando evaluaciones', 'data-c': 'cargando' },
  boneCard([S.bone(20, 20, 10), S.bone('70%', 14)], 'display:flex;align-items:center;gap:10px;padding:14px 16px'),
  boneCard([S.bone(40, 40, 20), h('span', 'flex:1;display:flex;flex-direction:column;gap:7px', S.bone('46%', 14), S.bone('66%', 12))], 'display:flex;align-items:center;gap:12px;padding:12px 16px'),
  S.bone(190, 18, 8, 'margin-top:6px'),
  boneCard([S.bone(110, 12, 6), h('div', 'display:flex;gap:8px', [0, 1, 2, 3, 4, 5].map(() => S.bone(48, 60, RADIO.celda))), S.bone(170, 12, 6, 'margin-top:4px'),
    h('div', 'display:flex;gap:8px', [0, 1, 2].map(() => S.bone('31%', 56, RADIO.celda))), S.bone('62%', 12, 6)], 'padding:14px 16px;display:flex;flex-direction:column;gap:10px;overflow:hidden')));
const falloCitas = pantalla(S.error({ icon: 'alert', text: 'No pudimos cargar tus evaluaciones.', retry: 'Reintentar', retryKind: 'solid' }));
// With the slots failing and nothing booked there is no offer (it comes with the slots) and no Nutritionist: the title, the failure
// in its place and «Anteriores».
const falloHorarios = pantalla([...reserva(E.falloHorarios(), { sole: false }), ...anteriores()]);

// --- Sin plan -----------------------------------------------------------
// NoPlanNotice stands where the offer would be; the times stay, and a tap on one opens the sheet (C13b2), never a booking.
const NOTA = 'Con el plan trimestral, la primera evaluación del trimestre es gratis.';
const sinPlanAviso = P.card([h('div', 'display:flex;align-items:flex-start;gap:10px', icon('lock', 20, 'currentColor', 'margin-top:1px'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Necesitas un plan activo'), tx('secundario', NOTA))),
  P.btn('Ver planes', { small: true, href: L.planes })], 'padding:14px 16px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'sin-plan' });
const sinPlan = (over) => base({ top: sinPlanAviso, sel: { href: L.sinPlan }, over });
const hojaSinPlan = S.sheet({ title: 'Necesitas un plan activo', text: NOTA, actions: [P.btn('Ver planes', { href: L.planes }), P.link('Volver', { href: 'C13b-evaluacion-sin-plan.dc.html' })] });

// --- Sin horarios y mes usado -------------------------------------------
// With no open slot there is no Nutritionist card (no slot names her).
const sinHorarios = pantalla([oferta(OFERTA), ...reserva(E.sinHorarios(), { sole: false })]);
const mesUsado = pantalla([oferta(USADA), ...reserva(E.mesUsado(), { sole: false }), ...anteriores([['vie 6 nov · 09:45', 'Incluida'], ['mié 7 oct · 10:30', 'Pagada'], ['mié 5 ago · 09:00', 'Incluida']])]);
// Row 18: the history labels the old boards never drew (evaluationHistoryLabel), under the no-slots screen.
const etiquetas = pantalla([oferta(OFERTA), ...reserva(E.sinHorarios(), { sole: false }), ...anteriores([['mié 7 oct · 10:30', 'Pago en revisión'], ['mié 5 ago · 09:00', 'No asistió'], ['vie 3 jul · 09:45', 'Pago rechazado']])]);

// --- Ofertas y cuadrícula mezclada --------------------------------------
// Row 9: a Plan under 90 days does not include it. Row 10: a next Plan includes it from a later day; free and paid slots are both
// open, so every slot says its price under the hour (mixedPrices), the first day's all «Bs 100».
const cuesta = base({ offer: 'Cuesta Bs 100 con tu plan.' });
const DESDE = 'Desde el lun 7 dic, tu primera evaluación del trimestre es gratis. Antes cuesta Bs 100.';
const desde = base({ offer: DESDE, sel: { slots: [['09:45', ['Bs 100']], ['10:30', ['Bs 100']], ['11:15', ['Bs 100']]] } });
// Row 11: two Branches, two Nutritionists and both prices open: no Nutritionist card, and under each hour what differs.
const MIX = [['09:45', ['Achumani', 'Gabriela Rojas', 'Bs 100']], ['10:30', ['Centro', 'Paola Méndez', 'Bs 100']], ['11:15', ['Achumani', 'Gabriela Rojas', 'Bs 100']]];
const mezcla = base({ offer: DESDE, sole: false, sel: { days: [['lun', 30], ['mar', 1], ['mié', 2], ['vie', 4], ['lun', 7], ['mar', 8]], slots: MIX } });
// The same grid on a day with one slot: «1 horario».
const uno = base({ offer: DESDE, sole: false, sel: { days: [['lun', 30], ['mar', 1], ['mié', 2], ['vie', 4], ['lun', 7], ['mar', 8]], on: 1, title: 'Martes 1 de diciembre', slots: [['09:00', ['Centro', 'Paola Méndez', 'Bs 100']]] } });

module.exports = [
  board('C13-evaluacion-reserva.dc.html', 'C13 · Evaluación · reserva tu evaluación', base()),
  board('C13a-evaluacion-cargando-error.dc.html', 'C13a · Evaluación · cargando', cargando),
  board('C13a2-evaluacion-error-al-cargar.dc.html', 'C13a2 · Evaluación · no se pudieron cargar tus evaluaciones', falloCitas),
  board('C13a3-evaluacion-error-en-horarios.dc.html', 'C13a3 · Evaluación · no se pudieron cargar los horarios', falloHorarios),
  board('C13b-evaluacion-sin-plan.dc.html', 'C13b · Evaluación · sin plan · con horarios', sinPlan()),
  board('C13b2-evaluacion-sin-plan-hoja.dc.html', 'C13b2 · Evaluación · sin plan · tocó un horario', sinPlan(hojaSinPlan)),
  board('C13n-evaluacion-sin-horarios.dc.html', 'C13n · Evaluación · sin horarios', sinHorarios),
  board('C13u-evaluacion-mes-usado.dc.html', 'C13u · Evaluación · ya usaste la de este mes', mesUsado),
  board('C13o-evaluacion-cuesta-con-tu-plan.dc.html', 'C13o · Evaluación · el plan no incluye la evaluación', cuesta, ['CP-D-9']),
  board('C13o2-evaluacion-gratis-desde-otra-fecha.dc.html', 'C13o2 · Evaluación · gratis desde el próximo plan, precio bajo cada hora', desde, ['CP-D-10']),
  board('C13m-evaluacion-horarios-mezclados.dc.html', 'C13m · Evaluación · sucursales, nutricionistas y precios mezclados', mezcla, ['CP-D-11']),
  board('C13m2-evaluacion-un-horario.dc.html', 'C13m2 · Evaluación · horarios mezclados, un horario ese día', uno, ['CP-D-11']),
  board('C13n2-evaluacion-anteriores-etiquetas.dc.html', 'C13n2 · Evaluación · «Anteriores» con No asistió, Pago en revisión y Pago rechazado', etiquetas, ['CP-D-18']),
];
