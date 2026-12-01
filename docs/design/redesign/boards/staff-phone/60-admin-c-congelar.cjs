// The freezes (administrator/freezes-screen.tsx, freeze-row.tsx, freeze-format.ts, freeze-review-card.tsx, review-freeze-screen.tsx,
// refuse-freeze-step.tsx, freeze-refusal.ts): the list with a request and without one, the review once decided (approved, refused,
// withdrawn), its errors, and the refusal step with nothing chosen, with «Otro motivo» and with its message written.
// The list keeps the tab bar (Pagos); reviewing and refusing are tasks. Composition of the approved E-D09.
const A = require('./60-admin-0-piezas.cjs');

const { X, I, N, P, S, h, tx, FZ, NOTA_CONGELAR, cabezaLista, revision, VALERIA, VALERIA_DATOS, rechazar, toast, vacio } = A;
const board = X.board('Administradora · congelamientos');

// --- Congelamientos ------------------------------------------------------------------------------------------------------------------
// Valeria Quiroga's request to review (the tile's «1»), then the decided ones, newest first: Lucía Fernández withdrew hers on
// Thursday («Retirada»), Carolina Vega's was approved on Wednesday, Rocío Vargas's refused on Saturday.
const DECIDIDAS = [FZ.lucia, FZ.carolina, FZ.rocio];
const conPedido = X.screen({ tabs: A.tabs, on: 0, gap: 10, body: [cabezaLista(), P.note('snow', NOTA_CONGELAR), P.sec('Por revisar · 1'), P.rows([FZ.valeria]), P.sec('Decididas'), P.rows(DECIDIDAS)] });
// Nothing to review once Valeria's is approved (E-D10, at 09:41): the empty state in the list's place, Valeria's at the head of
// «Decididas». Drawn scrolled to its end, the header fixed, so the last row clears the tab bar.
const sinPedidos = I.desplazada({ tabs: A.tabs, head: cabezaLista(), headH: 96, scroll: 80, gap: 10, content: [P.note('snow', NOTA_CONGELAR),
  vacio({ size: 104, title: 'No hay solicitudes por revisar', text: 'Te avisamos cuando una clienta pida pausar su plan.' }), P.sec('Decididas'), P.rows([FZ.valeriaOk, ...DECIDIDAS])] });

// --- Revisar congelamiento · decided ------------------------------------------------------------------------------------------------
// Valeria's request approved at 09:41: the table moves her end («Vence»), the decision line, and the toast that closes the page.
const aprobado = revision({ who: ['VQ', 'Valeria Quiroga', 'Pidió congelar del lun 14 al dom 20 dic (7 días)'], facts: [['Plan', 'Paquete de 12 clases'], ['Vence', 'sáb 2 ene (antes sáb 26 dic)'], ['Motivo', 'Viaje familiar']],
  decided: 'Aprobada por Patricia Quispe el vie 27 nov a las 09:41', over: toast('Listo. La clienta ya fue avisada.', 40) });
// Rocío Vargas's request refused on Saturday: her plan's end does not move («Vence»), the refusal's reason joins the table.
const rechazado = revision({ who: ['RV', 'Rocío Vargas', 'Pidió congelar del lun 23 al dom 29 nov (7 días)'],
  facts: [['Plan', 'Paquete de 8 clases'], ['Vence', 'jue 10 dic'], ['Motivo', 'Exámenes en la universidad'], ['Motivo del rechazo', 'Faltan días de aviso. Necesitamos 48 h de aviso para congelar.']],
  decided: 'Rechazada por Patricia Quispe el sáb 21 nov a las 10:15' });
// Lucía Fernández withdrew hers on Thursday: her end stays where it was.
const retirado = revision({ who: ['LF', 'Lucía Fernández', 'Pidió congelar del mar 1 al jue 3 dic (3 días)'], facts: [['Plan', 'Trimestral 36 clases'], ['Vence', 'lun 1 feb'], ['Motivo', 'Viaje de trabajo']],
  decided: 'Retirada por la clienta el jue 26 nov a las 19:40' });

// --- Revisar congelamiento · errors -------------------------------------------------------------------------------------------------
// «Aprobar» refused because the freeze already started. Valeria asks for 14–20 Dec; this board alone has her ask from yesterday.
const yaEmpezo = revision({ who: ['VQ', 'Valeria Quiroga', 'Pide congelar del jue 26 nov al mié 2 dic (7 días)'], facts: [['Plan', 'Paquete de 12 clases'], ['Vencería', 'sáb 2 ene (antes sáb 26 dic)'], ['Motivo', 'Viaje familiar']],
  error: 'El congelamiento ya empezó. Recházalo y pide uno desde mañana.' });
// The other refusals share the place: «Este congelamiento ya fue decidido.» (drawn), «No puedes decidir un congelamiento.» and
// «No pudimos guardar la decisión.».
const yaDecidido = revision({ who: VALERIA, facts: VALERIA_DATOS, error: 'Este congelamiento ya fue decidido.' });
// The review failed to load: QueryFailure under the way back and the title.
const errorCarga = X.K.tarea({ title: 'Revisar congelamiento', back: 'Congelamientos', href: N.congelamientos, gap: 12, body: [I.falla('No pudimos cargar el congelamiento.')] });

// --- Rechazar congelamiento ------------------------------------------------------------------------------------------------------------
// «Otro motivo» with her message written; nothing chosen yet («Elige un motivo.»); «Otro motivo» with the message still empty.
const conMensaje = rechazar({ on: 2, message: 'Escríbenos al estudio y lo vemos juntas.' });
const sinMotivo = rechazar({ reason: 'Elige un motivo.' });
const otroMotivo = rechazar({ on: 2, reason: 'Escribe el motivo para Valeria.' });

module.exports = [
  board('E-D07.dc.html', 'D07 · Congelamientos · con un pedido (una decidida, retirada)', conPedido, ['EP-C-19']),
  board('E-D08.dc.html', 'D08 · Congelamientos · sin pedidos', sinPedidos),
  board('E-D10.dc.html', 'D10 · Revisar congelamiento · aprobado', aprobado),
  board('E-D10a.dc.html', 'D10a · Revisar congelamiento · rechazado, con su motivo (el vencimiento no se mueve)', rechazado, ['EP-C-20', 'EP-C-22']),
  board('E-D10b.dc.html', 'D10b · Revisar congelamiento · retirado por la clienta (el vencimiento no se mueve)', retirado, ['EP-C-21', 'EP-C-22']),
  board('E-D09a.dc.html', 'D09a · Revisar congelamiento · ya empezó (dato de este tablero: pide desde el jue 26 nov)', yaEmpezo, ['EP-C-23']),
  board('E-D09b.dc.html', 'D09b · Revisar congelamiento · ya fue decidido', yaDecidido, ['EP-C-24']),
  board('E-D09b2.dc.html', 'D09b2 · Revisar congelamiento · no puedes decidir un congelamiento', revision({ who: VALERIA, facts: VALERIA_DATOS, error: 'No puedes decidir un congelamiento.' }), ['EP-C-24']),
  board('E-D09b3.dc.html', 'D09b3 · Revisar congelamiento · no se pudo guardar la decisión', revision({ who: VALERIA, facts: VALERIA_DATOS, error: 'No pudimos guardar la decisión.' }), ['EP-C-24']),
  board('E-D09c.dc.html', 'D09c · Revisar congelamiento · no se pudo cargar', errorCarga, ['EP-C-171']),
  board('E-D11.dc.html', 'D11 · Rechazar congelamiento · otro motivo, con mensaje', conMensaje),
  board('E-D11a.dc.html', 'D11a · Rechazar congelamiento · sin motivo elegido', sinMotivo, ['EP-C-25']),
  board('E-D11b.dc.html', 'D11b · Rechazar congelamiento · otro motivo, falta el mensaje', otroMotivo, ['EP-C-26']),
];
