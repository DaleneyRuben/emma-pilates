// Shared pieces of «Evaluación nutricional» and «Confirma tu cita» (apps/client-mobile/src/evaluations: evaluation-availability-screen.tsx,
// next-evaluation-card.tsx, next-evaluation-state.ts, evaluation-booking-section.tsx, evaluation-slot-picker.tsx, evaluation-next-slots.tsx,
// evaluation-screen-parts.tsx, evaluation-used-month.tsx, evaluation-no-plan.tsx, evaluation-card.tsx, book-evaluation-screen.tsx).
// It exports no boards: the 40-evaluaciones-* modules compose their states from `pantalla`, `cita` and the booking pieces.
// «Evaluación nutricional» is not a task route (navigation.tsx): it opens over Inicio with the tab bar in view, so it carries the back
// control «Inicio» and the bar on Inicio. «Confirma tu cita» (BookEvaluation) is a task: back «Evaluación nutricional», no tab bar.
// An appointment reads like a class: her next one is the main card with the hour first (the code's «Lun 30 nov · 09:45» split into
// the hour and the day, same words); a later one is a white card with the same order.
// Evaluations have their own fixed limit, 3 hours before the start (apps/backend/src/booking/evaluations/evaluation-rules.ts, D11),
// which the code writes as «3 horas»: it is not the studio's class cancellation window (2 h 30).
// Sample: today vie 27 nov 2026, 09:41. Gabriela Rojas sees clients at Achumani on lun, mié and vie, 09:00–12:00 (45-minute slots
// 09:00, 09:45, 10:30, 11:15). Gilian's evaluation is lun 30 nov 09:45 («Tu cita · en 3 días»); lun 30 09:00 is taken by someone else.
const K = require('./30-planes-0-piezas.cjs');
const G = require('./31-pago-0-piezas.cjs');
const M = require('./25-mis-reservas-0-piezas.cjs');
const { P, S, C, SOMBRA, RADIO, h, tx, icon, any, screen } = K;

const tabs = P.TABS.client;
const L = { inicio: 'C02-inicio-con-plan.dc.html', planes: 'C08-elige-tu-plan.dc.html', eval: 'C13-evaluacion-reserva.dc.html', gratis: 'C13d-evaluacion-gratis-reservada.dc.html',
  pagada: 'C13f-evaluacion-pagada.dc.html', mover: 'C13v-evaluacion-mover.dc.html', hojaMover: 'C13w-evaluacion-hoja-mover.dc.html', cancelar: 'C13x-evaluacion-hoja-cancelar.dc.html',
  hojaComprobante: 'C15c-evaluacion-hoja-comprobante.dc.html', confirma: 'C14-confirma-tu-cita-gratis.dc.html', confirmaPagada: 'C14b-confirma-tu-cita-pagada.dc.html',
  listo: 'C14c-confirma-tu-cita-comprobante-listo.dc.html', sinPlan: 'C13b2-evaluacion-sin-plan-hoja.dc.html', liberado: 'C13g-evaluacion-turno-liberado.dc.html' };
const board = K.board;

// --- the screen -------------------------------------------------------------------------------------------------------------
// Only the top-right blob on the ground: small text runs down to the tab bar (rule 7).
const pantalla = (body, o = {}) => screen({ tabs, on: 0, deco: 'none', bg: K.BG, gap: o.gap ?? 10, over: o.over, body: [P.title('Evaluación nutricional', { back: 'Inicio', href: L.inicio }), body] });
const NOTE = 'Puedes reservar hasta 3 horas antes.';
const NOTE_MOVE = 'Puedes reprogramarla hasta 3 horas antes.';
// The failure box of the screen (InlineError on its soft box): what happened, with the alert icon.
const fallo = K.alerta;

// --- the appointment --------------------------------------------------------------------------------------------------------
// The Nutritionist's initials on a disc beside «name · branch · duration» (the Nutritionist is staff, never another client).
const iniciales = (on) => h('span', `width:30px;height:30px;border-radius:15px;background:${on ? C.blanco : C.r50};border:1px solid ${on ? C.blanco : C.r200};box-sizing:border-box;color:${C.r600};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tx('pastilla', 'GR'));
const persona = (on, text = 'Gabriela Rojas · Achumani · 45 min') => h('div', 'display:flex;align-items:center;gap:8px;position:relative', iniciales(on), tx('compacto', text, 'flex:1;min-width:0'));
// Actions: «Sube tu comprobante de transferencia» full width, then «Cambiar fecha» as a button and «Cancelar» as a link (it ends
// something, rule 22). On the main card they are white; on a later appointment's white card they keep the outline.
const accionBtn = (text, on, o = {}) => h('a', { style: `display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;flex:${o.flex ?? 'none'};${on ? `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.blanco}` : `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r600}`}`, href: o.href || '#', 'data-c': 'boton', 'aria-busy': o.busy ? 'true' : undefined },
  o.busy && h('span', `width:16px;height:16px;border-radius:8px;border:2px solid ${C.r200};border-top-color:${C.r600};box-sizing:border-box;flex-shrink:0`), tx('boton-chico', text, 'white-space:nowrap'));
const cancelarLink = (on) => h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:${on ? C.blanco : C.r600};flex-shrink:0`, href: L.cancelar }, tx('enlace', 'Cancelar'));
const acciones = (o, on) => (o.receipt || o.move || o.cancel) && h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:6px;position:relative',
  o.receipt && accionBtn('Sube tu comprobante de transferencia', on, { busy: o.busy, href: L.hojaComprobante }),
  (o.move || o.cancel) && h('div', 'display:flex;align-items:center;gap:12px', o.move && accionBtn('Cambiar fecha', on, { flex: '1', href: L.mover }), o.cancel && cancelarLink(on)));
// cita({ lead, hour, day, pay, receipt, busy, move, cancel, later }) — `later` draws a following appointment on a white card.
const cita = (o) => { const on = !o.later; const lead = o.lead || 'Tu cita · en 3 días';
  const kids = [h('div', 'position:relative;align-self:flex-start', P.pill(lead, on ? 'white' : 'outline')),
    h('div', 'display:flex;align-items:baseline;gap:12px;margin:10px 0 4px;position:relative', tx(on ? 'hora-grande' : 'cifra-grande', o.hour || '09:45'), tx('titulo-lista', o.day || 'Lun 30 nov')),
    persona(on), tx('titulo-fila', `${o.pay || 'Gratis · primera del trimestre'} · llega 10 min antes`, 'position:relative'), acciones(o, on)];
  return on ? h('div', { style: `${P.HERO}padding:16px 20px ${o.receipt || o.move || o.cancel ? 10 : 18}px;display:flex;flex-direction:column;gap:6px`, 'data-c': 'tarjeta-principal' }, P.fig('side_w.png', { top: 8, w: 116, right: -22 }), kids)
    : P.card(kids, 'padding:14px 16px;display:flex;flex-direction:column;gap:6px', { 'data-c': 'cita' }); };
// The state's line under the appointment (its own white card in the code): informative, so the system's notice.
const linea = (text, ic = 'info') => P.note(ic, S.esc(text));
// The appointment the studio released (C13g): a white card with the time struck through and the exception as a solid label; the
// line and «Elegir turno» under it. While she picks the new time the button steps aside.
const liberada = (o = {}) => [P.card([tx('etiqueta', 'Lunes 30 de noviembre'), tx('cifra-grande', '09:45', 'text-decoration:line-through'), tx('cuerpo', '45 minutos · Gabriela Rojas · Achumani'), h('span', 'align-self:flex-start;margin-top:4px', P.pill('El estudio liberó tu turno', 'solid'))],
  'padding:16px 18px;display:flex;flex-direction:column;gap:6px', { 'data-c': 'cita' }),
P.card([tx('cuerpo', 'Tu pago de Bs 100 sigue vigente: elige otro turno y no pagas de nuevo.'), !o.moving && P.btn('Elegir turno', { href: L.mover })], 'padding:14px 16px;display:flex;flex-direction:column;gap:12px')];

// --- booking: the Nutritionist, the days and the slots ------------------------------------------------------------------------
const nutricionista = () => P.card([P.avatar('GR'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', 'Gabriela Rojas'), tx('secundario', 'Nutricionista · 45 min · Achumani'))], 'display:flex;align-items:center;gap:12px;padding:12px 16px', { 'data-c': 'nutricionista' });
// A tappable box for a day or a slot: white with the 400 outline; the chosen day is rosa profundo (rule 10).
const CAJA = `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;`;
const dia = ([l, n], on) => h('a', { style: `${CAJA}flex:none;width:48px;height:60px;${on ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r400}`}`, href: '#', 'data-sel': on ? '1' : undefined }, tx('pastilla', l), tx('cifra', String(n)));
// The strip scrolls sideways: the last day peeks at the card's edge.
const dias = (list, on = 0) => h('div', { style: 'display:flex;gap:8px;margin-right:-16px;overflow:hidden', 'data-c': 'tira-de-dias', 'data-asoma': '1' }, list.map((d, i) => dia(d, i === on)));
const hora = (time, caps = [], o = {}) => h('a', { style: `${CAJA}${o.flex ? 'flex:1;min-width:0' : 'width:calc((100% - 16px) / 3)'};min-height:${caps.length ? 62 : 56}px;padding:6px 4px;background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r400};text-align:center`, href: o.href || L.confirma },
  o.day && tx('pastilla', o.day), tx('cifra', time), caps.map((c) => tx('pastilla', c)));
const DIAS = [['lun', 30], ['mié', 2], ['vie', 4], ['lun', 7], ['mié', 9], ['vie', 11]];
// selector({ days, on, title, count, slots: [[time, captions]], plain, note, href }) — EvaluationSlotPicker: «Días disponibles», the
// strip, the day's title and how many slots, the grid and the section's note at the foot. `plain` is inside «¿Otra evaluación?».
const selector = (o = {}) => { const slots = o.slots || [['09:45'], ['10:30'], ['11:15']];
  const kids = [tx('etiqueta', 'Días disponibles'), dias(o.days || DIAS, o.on || 0),
    h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px', tx('etiqueta', o.title || 'Lunes 30 de noviembre', 'flex:1;min-width:0'), tx('pastilla', slots.length === 1 ? '1 horario' : `${slots.length} horarios`)),
    h('div', 'display:flex;flex-wrap:wrap;gap:8px', slots.map(([t, caps]) => hora(t, caps, { href: o.href }))), o.note !== null && tx('secundario', o.note || NOTE)];
  return o.plain ? h('div', 'display:flex;flex-direction:column;gap:10px', kids) : P.card(kids, 'padding:14px 16px;display:flex;flex-direction:column;gap:10px;overflow:hidden', { 'data-c': 'horarios' }); };
// «Reserva tu evaluación» with nothing booked: the Nutritionist's card (when one sees every slot), the title and the body.
const reserva = (body, o = {}) => [o.sole !== false && nutricionista(), P.sec(o.title || 'Reserva tu evaluación'), body];
// The Plan's offer (OfferCard): informative, the tag icon and the line.
const oferta = (text) => K.oferta(text);
const OFERTA = 'Tu primera evaluación del trimestre es gratis.';
const USADA = 'Ya usaste la gratis de este trimestre · Bs 100.';
// NoSlots and UsedMonth: a quiet block whose first line is a row title.
const sinHorarios = (inside) => h('div', { style: inside ? 'display:flex;flex-direction:column;gap:4px' : '', 'data-c': 'sin-horarios' }, inside ? [tx('titulo-fila', 'No hay horarios disponibles por ahora.'), tx('cuerpo', 'Vuelve a revisar en unos días.')]
  : P.card([tx('titulo-fila', 'No hay horarios disponibles por ahora.'), tx('cuerpo', 'Vuelve a revisar en unos días.')], 'padding:16px 18px;display:flex;flex-direction:column;gap:6px'));
const mesUsado = (o = {}) => { const kids = [tx('titulo-fila', 'Ya usaste tu evaluación de este mes.'), tx('cuerpo', 'Podrás agendar la de diciembre desde el 1 de diciembre.'),
  h('div', `display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r100}`, tx('etiqueta', 'Tu última evaluación'), tx('titulo-fila', o.last || 'vie 6 nov · 09:45'))];
return o.inside ? h('div', 'display:flex;flex-direction:column;gap:8px', kids) : P.card(kids, 'padding:16px 18px;display:flex;flex-direction:column;gap:8px', { 'data-c': 'mes-usado' }); };
// QueryFailure inside the booking section: the alert on its disc, the sentence and «Reintentar».
const falloHorarios = (inside) => { const kids = [h('span', `width:56px;height:56px;border-radius:28px;background:${C.r50};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center`, icon('alert', 26)),
  tx('cuerpo', 'No pudimos cargar los horarios de evaluación.', 'text-align:center'), h('div', 'align-self:stretch', P.btn('Reintentar'))];
return inside ? h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:12px;padding:6px 0 2px', role: 'alert' }, kids) : P.card(kids, 'padding:20px 18px;display:flex;flex-direction:column;align-items:center;gap:12px', { role: 'alert' }); };

// «¿Otra evaluación?» (booked, not moving): the label, «Ver más días» while the three boxes show, and its body on one white card.
const otra = (body, o = {}) => P.card([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px', tx('etiqueta', '¿Otra evaluación?'), o.more && h('a', { style: `display:inline-flex;align-items:center;min-height:44px;margin:-6px 0;color:${C.r600}`, href: '#' }, tx('enlace', 'Ver más días'))), o.offer && tx('secundario', o.offer), body],
  'padding:12px 16px 14px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'otra-evaluacion' });
// NextSlots: the line, the next three slots as boxes (day and hour; what they do not share goes under the hour), the offer and the note.
const QUICK = [['lun 30', '10:30'], ['lun 30', '11:15'], ['mié 2 dic', '09:00']];
const proximos = (o = {}) => [tx('secundario', o.line || 'Próximos horarios con Gabriela · Bs 100'), h('div', 'display:flex;gap:8px', (o.slots || QUICK).map(([d, t, caps]) => hora(t, caps || [], { day: d, flex: true }))),
  o.offer !== null && tx('secundario', o.offer || USADA), tx('secundario', NOTE)];
const otraRapida = (o = {}) => otra(proximos(o), { more: true });

// «Anteriores»: one white card of rows, the date and the Nutritionist on the left and the state as a label on the right.
const ANT = [['mié 7 oct · 10:30', 'Pagada'], ['mié 5 ago · 09:00', 'Incluida'], ['vie 3 jul · 09:45', 'Cancelada']];
const anteriores = (list = ANT) => [P.sec('Anteriores'), P.rows(list.map(([when, label]) => h('div', 'display:flex;align-items:center;gap:10px;padding:12px 16px;min-height:52px', tx('cuerpo', `${when} · Gabriela Rojas`, 'flex:1;min-width:0'), P.pill(label))))];

// The two-line notice (BrandToast) over the tab bar; its × closes it.
const aviso = (title, note) => M.toast(title, note).replace(M.L.reservas, L.gratis);

// The ConfirmationSheet facts: lines in the code's styles inside the kit's sheet.
const hojaTexto = (style, text) => tx(style, text);

module.exports = [];
Object.assign(module.exports, { K, G, M, P, S, C, SOMBRA, RADIO, h, tx, icon, any, screen, tabs, L, board, pantalla, NOTE, NOTE_MOVE, fallo, persona, accionBtn, cita, linea, liberada,
  nutricionista, dia, dias, hora, DIAS, selector, reserva, oferta, OFERTA, USADA, sinHorarios, mesUsado, falloHorarios, otra, QUICK, proximos, otraRapida, ANT, anteriores, aviso, hojaTexto });
