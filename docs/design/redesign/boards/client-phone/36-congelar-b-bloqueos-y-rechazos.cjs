// «Congelar plan» · loading, failing, blocked and refused: the board that existed (C12j), redrawn, and inventory rows 48, 49 and
// 57–63 (CP-C-48, CP-C-49, CP-C-57…63).
// Blocked (freeze-plan-screen.tsx, `blocked`): no calendar, the reason in its place, «Enviar solicitud» off.
// Refused after sending: the alert goes under «Motivo», over the button; the page is drawn scrolled to its end.
const Z = require('./36-congelar-0-piezas.cjs');
const { P, S, C, RADIO, h, congelar, pantalla, cargando, fallo, SEMANA, MOTIVO, DIC } = Z;
const board = Z.board('Congelar plan · bloqueos y rechazos');

// --- Cargando y error ---------------------------------------------------------
const boneCal = P.card([h('div', 'display:flex;justify-content:center;padding:12px 0 6px', S.bone(170, 22)), h('div', 'display:grid;grid-template-columns:repeat(7,1fr);gap:16px 0;justify-items:center;padding:8px 0', Array.from({ length: 35 }, () => S.bone(22, 16, 6)))], 'padding:6px 10px 12px');
const carga = pantalla(cargando('Cargando plan', [S.bone('100%', 58, RADIO.celda), boneCal, P.card([S.bone(70, 14), S.bone('100%', 52, RADIO.celda), S.bone('86%', 12, 6)], 'padding:14px;display:flex;flex-direction:column;gap:10px'), S.bone('100%', 52, RADIO.boton)]), 10);
const error = pantalla(fallo('No pudimos cargar tu plan.'), 10);

// --- Bloqueado ----------------------------------------------------------------
const bloqueado = (why) => congelar({ blocked: why });

// --- Rechazos al enviar: the days and «Motivo» stay as she left them ---------
const rechazo = (message) => congelar({ scrolled: true, cal: { ...DIC, start: 7, end: 13, weeks: 3 }, summary: SEMANA, value: MOTIVO, message });

module.exports = [
  board('C12o-congelar-plan-cargando.dc.html', 'C12o · Congelar plan · cargando', carga, ['CP-C-48']),
  board('C12o2-congelar-plan-error.dc.html', 'C12o2 · Congelar plan · error al cargar', error, ['CP-C-49']),
  board('C12j-congelar-plan-bloqueado.dc.html', 'C12j · Congelar plan · bloqueado: ya pidió un congelamiento', bloqueado('Ya pediste un congelamiento para este plan.')),
  board('C12j2-congelar-plan-plan-de-menos-de-90-dias.dc.html', 'C12j2 · Congelar plan · bloqueado: plan de menos de 90 días', bloqueado('Solo los planes de 90 días se pueden congelar.'), ['CP-C-57']),
  board('C12j3-congelar-plan-siguiente-al-dia-siguiente.dc.html', 'C12j3 · Congelar plan · bloqueado: el plan siguiente empieza al día siguiente', bloqueado('Tu plan siguiente empieza el dom 29 nov, al día siguiente de que vence este: ya no se puede congelar.'), ['CP-C-58']),
  board('C12j4-congelar-plan-plazo-terminado.dc.html', 'C12j4 · Congelar plan · bloqueado: el plazo para congelar terminó', bloqueado('Tu plan vence el jue 26 nov: el congelamiento tiene que terminar ese día o antes.'), ['CP-C-59']),
  board('C12q-congelar-plan-rechazo-sin-explicacion.dc.html', 'C12q · Congelar plan · solicitud rechazada sin explicación', rechazo('No pudimos congelar tu plan con esas fechas. Revisa las fechas e inténtalo de nuevo.'), ['CP-C-60']),
  board('C12q2-congelar-plan-no-se-puede-congelar.dc.html', 'C12q2 · Congelar plan · solicitud rechazada: el plan no se puede congelar', rechazo('Este plan no se puede congelar.'), ['CP-C-61']),
  board('C12q3-congelar-plan-fechas-no-validas.dc.html', 'C12q3 · Congelar plan · solicitud rechazada: fechas no válidas', rechazo('Esas fechas no son válidas.'), ['CP-C-62']),
  board('C12q4-congelar-plan-no-se-pudo-enviar.dc.html', 'C12q4 · Congelar plan · no se pudo enviar la solicitud', rechazo('No pudimos enviar la solicitud. Inténtalo de nuevo.'), ['CP-C-63']),
];
