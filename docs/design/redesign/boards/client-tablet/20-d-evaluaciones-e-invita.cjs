// Client tablet, part 1 · Evaluación nutricional (13T, 15T), Confirma tu cita (14T) and Invita a una amiga (16T).
// 13T · evaluation-availability-screen.tsx:180-299: nothing booked and the Plan's offer present, so `TabletColumns` with
//   `leftWidth={300}`: the offer and, with one Nutritionist seeing every slot (`nutritionistApart`), her card | «Reserva tu
//   evaluación» and the picker. Not a task route: back «Inicio», the tab bar on Inicio.
// 15T · the same screen with appointments (`items.length > 0`): `TabletColumns`, equal halves — «Tus próximas evaluaciones» and the
//   appointments (the first the main card, the next one `secondary`, white) | «¿Otra evaluación?» and «Anteriores».
// 14T · book-evaluation-screen.tsx:150-226: the appointment in a centred `TabletColumn` of 520; the footer's button in a 520 column
//   on the white FooterPanel, pinned to the foot as on the phone board C14 (the earlier batch pinned it to match the code).
// 16T (CT-A-5) · referrals-screen.tsx:84-122: `TabletColumns`, equal halves — her code card and «Cómo funciona» | «Tus invitadas».
//   16T draws «Tus invitadas» empty, as C16b; 16Ts draws it with her invited friends (C16s, CP-D-29), allowed since the owner's
//   decision of 2026-12-01 (rule 34 does not apply to her own invitees).
// Evaluations keep their own 3-hour limit; sample as on the phone boards (Gabriela Rojas, Achumani; Gilian's code GILIAN).
const M = require('./10-muestra-0-piezas.cjs');
const E = require('../client-phone/40-evaluaciones-0-piezas.cjs');
const B = require('../client-phone/40-evaluaciones-b-cita.cjs');
const I = require('../client-phone/45-invita-0-piezas.cjs');
const { screen } = require('../../kit/shell.cjs');
const { P, C, h, tx, tarea, columna, mitades, angosta, ancha, tabs, BG } = M;

const L = { inicio: '02T-inicio.dc.html', eval: '13T-evaluacion-nutricional.dc.html', mias: '15T-mis-evaluaciones.dc.html' };
// «Evaluación nutricional» over Inicio: back control, the tab bar on Inicio, only the top-right blob on the ground (rule 7).
const pantalla = (title, body) => screen({ w: M.W, h: M.H, tabs, on: 0, deco: 'none', bg: BG, gap: 14, body: [P.title(title, { back: 'Inicio', href: L.inicio }), body] });

// --- 13T · Evaluación nutricional · reservar ------------------------------------------------------------------------------------
const reservar = pantalla('Evaluación nutricional', angosta([E.oferta(E.OFERTA), E.nutricionista()], E.reserva(E.selector({ href: '14T-confirmar-evaluacion.dc.html' }), { sole: false })));

// --- 15T · Evaluación nutricional · varias citas -----------------------------------------------------------------------------------
const hoy = [ancha(E.cita({ ...B.HOY })), E.linea('Ya no se puede cancelar.', 'clock')];
const despues = [E.cita({ later: true, lead: 'Tu cita · en 12 días', hour: '09:00', day: 'Mié 9 dic', pay: 'Bs 100 · Pagada', move: true }), E.linea(B.L_REPRO, 'clock')];
const varias = pantalla('Evaluación nutricional', mitades([P.sec('Tus próximas evaluaciones'), ...hoy, ...despues], [E.otraRapida(B.LUN), ...E.anteriores()]));

// --- 14T · Confirma tu cita · gratis -------------------------------------------------------------------------------------------
// The slot as the main card (EmphasisCard) and the three facts (IconRowGroup), as on C14.
const turno = ancha(h('div', { style: `${P.HERO}padding:16px 22px;display:flex;flex-direction:column;gap:2px`, 'data-c': 'tarjeta-principal' }, P.fig('plank_w.png', { top: 10, w: 124, right: -10 }),
  tx('etiqueta', 'Lunes 30 de noviembre', 'position:relative'), tx('hora-grande', '09:45', 'position:relative;margin-top:2px'), tx('compacto', '45 minutos · Gabriela Rojas · Achumani', 'position:relative;max-width:320px')));
const hecho = (ic, text) => h('div', 'display:flex;align-items:center;gap:12px;min-height:44px;padding:0 16px', E.any(ic, 18), tx('titulo-fila', text, 'flex:1;min-width:0'));
const hechos = P.card([hecho('check', 'Es gratis: no usa clases de tu plan'), hecho('bell', 'Te avisamos un día y una hora antes'), hecho('undo', 'Cancela hasta 3 horas antes')]
  .flatMap((r, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 16px`), r]), 'padding:4px 0', { 'data-c': 'datos' });
// FooterPanel: white, pinned to the foot across the whole width, the 520 column inside.
const panel = (kids) => h('div', { style: `position:absolute;left:0;right:0;bottom:0;padding:16px 32px 34px;background:${C.blanco};border-top:1px solid ${C.r100};box-shadow:0 -8px 18px -14px rgba(147,97,93,.6);display:flex;flex-direction:column`, 'data-c': 'panel-de-pie' }, kids);
const confirma = tarea({ title: 'Confirma tu cita', back: 'Evaluación nutricional', href: L.eval, body: columna(520, [turno, hechos]),
  over: panel(columna(520, E.K.pie({ label: 'Confirmar evaluación', href: L.mias }))) });

// --- 16T · Invita a una amiga ----------------------------------------------------------------------------------------------------
const invita = pantalla('Invita a una amiga', mitades([ancha(I.codigo()), ...I.como()], I.sinInvitadas()));

const invitadas = pantalla('Invita a una amiga', mitades([ancha(I.codigo()), ...I.como()], I.invitadas()));
const board = M.board('Clientas en tablet · evaluación e invitaciones');
module.exports = [
  board('13T-evaluacion-nutricional.dc.html', '13T · Evaluación nutricional · reserva tu evaluación', reservar, { repoName: '13T Evaluación Nutricional (Tablet).dc.html' }),
  board('14T-confirmar-evaluacion.dc.html', '14T · Confirma tu cita · gratis', confirma, { repoName: '14T Confirmar Evaluación (Tablet).dc.html' }),
  board('15T-mis-evaluaciones.dc.html', '15T · Evaluación nutricional · varias citas y «Anteriores»', varias, { repoName: '15T Mis Evaluaciones (Tablet).dc.html' }),
  board('16T-invita-a-una-amiga.dc.html', '16T · Invita a una amiga', invita, { repoName: '16T Mis Referidos (Tablet).dc.html', covers: ['CT-A-5'] }),
  board('16Ts-invita-con-invitadas.dc.html', '16Ts · Invita a una amiga · con amigas invitadas', invitadas),
];
