// Shared pieces of batch 9d on a phone (75-pagos-*.cjs): the worker's own «Mis pagos», a statement («Liquidación»), one concept of
// it by day, and «Mi QR de cobro». It exports no boards. Conventions are the approved E-M01 (05-referencia-d-cuenta.cjs: the plain
// «Mis pagos» title, the period as the main card, «Historial» with one row per statement, «Mi QR de cobro» last) and E-M01T
// (staff-tablet/05-referencia-d-cuenta.cjs: the statement's capsule over its period, the total as the main card, the approval strip,
// the proportions bar, one row per concept and the hint in a white card).
// Copy follows apps/staff-mobile/src/profile: staff-pay-screen.tsx, pay-ledger.ts, pay-summary-card.tsx, pay-history.tsx,
// other-payments.tsx, pay-period-heading.ts, receipt-viewer.tsx, pay-statement-screen.tsx, pay-statement-card.tsx, statement-gate.tsx,
// pay-groups.ts, pay-group-rows.tsx, pay-group-screen.tsx, pay-line-days.ts and payout-qr/*; line texts from the backend's
// back-office/payroll (trainer-pay.ts, coordinator-pay.ts, salaried-pay.ts, pay-line-detail.ts, pay-statement-rows.ts).
// Sample, Friday 27 November 2026 at 09:41, as batches 9a–9c and E-M01/E-M01T. Rates: Bs 65 a class, Bs 25 a class cancelled for
// its minimum, 10 % of a first plan; Bs 50 a new client and Bs 3.000 base for the coordinator, Bs 50 an evaluation, Bs 2.800 the
// assistant's month. A period's approval day is its end (the day after its last), seven days later for the coordinator.
// Daniela Ortiz (instructora): noviembre en curso Bs 1.950 (30 × Bs 65, se aprueba desde el mar 1 dic); octubre Bs 2.340 (36 × Bs 65)
//   pagado el lun 2 nov y septiembre Bs 2.210 (34 × Bs 65) pagado el jue 1 oct, both with their receipt; her QR in order (lun 5 oct).
// Ana Méndez (coordinadora): noviembre en curso Bs 3.050 (base + 1 clienta nueva, se aprueba desde el mar 8 dic); octubre Bs 3.500
//   (base, 2 clientas nuevas, bono de renovación) aprobado y por pagar, as on E-D31; septiembre Bs 3.050 pagado el jue 1 oct; a payment
//   by hand of Bs 150,50 on jue 15 oct with its receipt; her QR has a problem («No se puede leer, la imagen está borrosa.»).
// Gabriela Rojas (nutricionista): noviembre en curso Bs 550 (11 evaluaciones); octubre Bs 700 (14 × Bs 50) aprobado y por pagar.
// Lorena Choque (asistente): noviembre en curso Bs 2.800 (sueldo mensual); octubre y septiembre Bs 2.800, pagados el lun 2 nov y
//   el jue 1 oct with their receipt («Último: Bs 2.800» on her Perfil). Andrea Suárez: octubre Bs 1.625 (lun 2 nov), septiembre
//   Bs 1.560 (jue 1 oct). Every board that needs other data says so in its title («dato de este tablero: …»).
const X = require('./05-referencia-0-piezas.cjs');
const A = require('./60-admin-0-piezas.cjs');
const Z = require('./65-admin-0-piezas.cjs');
const I = require('./15-instructora-0-piezas.cjs');
const G = require('../client-phone/31-pago-0-piezas.cjs');
const { P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen } = X;

const M = { pagos: 'E-M01.dc.html', ana: 'E-M02.dc.html', gabriela: 'E-M03.dc.html', nueva: 'E-M04.dc.html', lorena: 'E-M05.dc.html', liq: 'E-M06.dc.html', dia: 'E-M07.dc.html',
  qrMal: 'E-M08.dc.html', qr: 'E-M09.dc.html', sinQr: 'E-M10.dc.html', subiendo: 'E-M11.dc.html', grande: 'E-M09b.dc.html', visor: 'E-M01i.dc.html', perfilLorena: 'E-F02.dc.html', agenda: X.F.agenda };
const board = X.board('Mis pagos, liquidación y QR de cobro');

// --- the role's frame ------------------------------------------------------------------------------------------------------------
// «Mis pagos» is a tab for the trainer, the nutritionist and the coordinator (with «Para contactar · 4», as on her other boards);
// the assistant opens it from Perfil and keeps her bar on Perfil. The statement and a concept stay over the bar (not task routes).
const ROL = { trainer: [X.TABS.trainer, 1], nutritionist: [X.TABS.nutritionist, 2], coordinator: [X.TABS.coordinator, 3], assistant: [X.TABS.assistant, 4] };
const marco = (rol, o) => { const [tabs, on] = ROL[rol]; const coord = rol === 'coordinator';
  const html = screen({ tabs, on, gap: o.gap ?? 10, deco: o.deco, over: [coord && X.tabCount(4), o.over], body: o.body });
  return coord ? X.barraCoord(html) : html; };

// --- Mis pagos ------------------------------------------------------------------------------------------------------------------
// PaySummaryCard: the eyebrow, the amount, the note; «Ver comprobante» rides on it when the last payment has a receipt.
const resumen = (ey, amount, note, o = {}) => X.main([tx('etiqueta', ey), tx('cifra-grande', amount, 'margin-top:4px'), tx('compacto', entero(note), 'margin-top:4px'),
  o.receipt && h('div', 'margin-top:2px;margin-bottom:-12px', P.heroLink('Ver comprobante', o.receipt))], o.receipt ? { pad: '20px 20px 14px' } : {});
// PayHistory: the period, its state with its icon (check when paid, clock otherwise), what it paid, the arrow to the statement.
// A period of days breaks only at its dash, so each day stays whole on a narrow row.
const dias = (period) => period.split(' – ').map((d) => d.replace(/ /g, '\u00a0')).join(' – ');
// A day («mar 8 dic») and an amount («Bs 1.250») never break inside a sentence either.
const entero = (text) => text.replace(/\b(dom|lun|mar|mié|jue|vie|sáb) (\d{1,2}) ([a-z]{3})\b/g, '$1\u00a0$2\u00a0$3').replace(/Bs (\d)/g, 'Bs\u00a0$1');
const mes = (period, state, amount, href = '#') => ({ icon: state.startsWith('Pagado') ? 'check' : 'clock', title: dias(period), sub: state, amount, href });
const historial = (list) => [P.sec('Historial'), P.rows(list)];
// ReceiptThumbnail: the receipt's photo at 40 pt, drawn as a neutral photo block (never a fake receipt).
const mini = () => h('span', { style: `width:40px;height:40px;border-radius:10px;background:${C.r100};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, role: 'img', 'aria-label': 'Comprobante' }, icon('camera', 18));
// OtherPayments: a payment with no statement; with a receipt it opens it, without one it shows the payment icon and is inert.
// otro(amount, day, receipt) — `receipt` is the href of its viewer, or false.
const otro = (amount, day, receipt) => h(receipt ? 'a' : 'div', { style: `display:flex;align-items:center;gap:12px;min-height:68px;padding:10px 14px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: receipt || undefined, 'data-c': 'fila' },
  receipt ? mini() : h('span', 'width:40px;height:40px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0', icon('money', 20)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', amount), tx('secundario', `${day} · ${receipt ? 'ver comprobante' : 'sin comprobante'}`)), receipt && icon('chev', 16));
const otros = (title, list) => [P.sec(title), P.card(list.map((r, i) => [i > 0 && X.raya(14), r]), 'overflow:hidden', { 'data-c': 'lista' })];
// PayoutQrRow: «Mi QR de cobro» last on the tab, with «Sin subir» or «Tiene un problema» at its end; nothing while it is in order.
// The label keeps one line; the value is quiet, and in Destructivo when it is a problem (valueTone «error»).
const filaQr = (value, href = M.qr) => P.rows([h('a', { style: `display:flex;align-items:center;gap:10px;padding:6px 12px;min-height:56px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href, 'data-c': 'fila' },
  P.icoDisc('qr'), tx('titulo-fila', 'Mi QR de cobro', 'flex:1;min-width:0;white-space:nowrap'), value && tx('compacto', value, `white-space:nowrap;${value === 'Tiene un problema' ? `color:${C.destructivo}` : ''}`), icon('chev', 16))]);
// pagos(rol, { summary, history, others, othersTitle, qr, qrHref, error, over }) — the tab's root (or the assistant's pushed screen).
const pagos = (rol, o) => marco(rol, { over: o.over, gap: o.gap, body: [rol === 'assistant' ? P.title('Mis pagos', { back: 'Perfil', href: M.perfilLorena }) : P.title('Mis pagos'),
  o.summary, o.error, o.history && historial(o.history), o.others && otros(o.othersTitle || 'Otros pagos', o.others), rol !== 'assistant' && filaQr(o.qr, o.qrHref)] });
// StateScreen «card»: the illustration, the sentence, the note and «Ver mi agenda» only for those with an agenda.
const vacio = (note, action) => P.card(A.vacio({ fig: 'side.png', title: 'Todavía no tienes pagos', text: note, action, pad: '18px 10px 14px' }), 'padding:0 8px 6px');
// The receipt failed to open: InlineError in a white card under what opened it.
const sinVer = () => P.card(h('div', { style: `display:flex;align-items:center;gap:8px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 18), tx('compacto-600', 'No pudimos mostrar el comprobante.')), 'padding:12px 14px');
// FullScreenImage «dark», the receipt's viewer: «Pago del …» and the × on its top row, the photo whole on rosa profundo.
const visorRecibo = (title, back) => screen({ deco: 'none', bg: `background-color:${C.r600};`, gap: 18, body: [
  h('div', { style: `display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin-top:4px;color:${C.blanco}`, 'data-c': 'encabezado' },
    tx('titulo-seccion', title, '', { tag: 'h1', attrs: { style: `${T['titulo-seccion']}margin:0;color:${C.blanco}` } }),
    h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.blanco}`, href: back, 'aria-label': 'Cerrar' }, icon('x', 24))),
  h('div', { style: 'flex:1;display:flex;align-items:center;justify-content:center;padding-bottom:40px', role: 'img', 'aria-label': 'Comprobante del pago' }, A.papel(540, 260).replace('height:540px', 'height:540px;width:100%'))] });

// --- Liquidación ----------------------------------------------------------------------------------------------------------------
// ScreenHeader of a statement or a concept: the way back, the capsule (E-M01T) and the period or the concept, its summary under it.
const cabeza = (back, href, eyebrow, title, sub) => h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'encabezado' }, X.volver(back, href), X.role(eyebrow), X.h1(title), sub && tx('cuerpo', sub));
// Only the way back while the statement loads, fails or is gone (StatementGate draws BackBar with no title).
const soloVolver = (back, href) => h('div', { style: 'display:flex;flex-direction:column', 'data-c': 'encabezado' }, X.volver(back, href));
const total = (amount, state) => X.main([tx('etiqueta', 'Total'), tx('cifra-grande', amount, 'margin-top:4px'), tx('titulo-fila', entero(state), 'margin-top:4px')], { pad: '20px 20px 22px', tall: true });
// PaymentStrip: where the money stands, its icon on a disc; paid with a receipt, the thumbnail, «Ver comprobante» and the arrow.
const franja = (ic, title, note) => P.card([P.icoDisc(ic), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', title), tx('secundario', note))], 'display:flex;align-items:center;gap:10px;padding:10px 12px', { 'data-c': 'aviso' });
const franjaRecibo = (title, href) => P.card([mini(), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', title), tx('enlace-secundario', 'Ver comprobante')), icon('chev', 16)],
  'display:flex;align-items:center;gap:10px;padding:10px 12px', { href, 'aria-label': `Ver el comprobante del ${title.toLowerCase()}` });
const FRANJA = {
  open: () => franja('clock', 'Todavía sin aprobar', 'Puede cambiar hasta que administración lo apruebe.'),
  closed: (day) => franja('clock', 'Cerrada · todavía sin aprobar', day ? `Administración la aprueba desde el ${day}.` : 'Falta que administración la apruebe.'),
  unpaid: () => franja('clock', 'Aprobada · falta el pago', 'Administración ya aprobó este total.'),
  paid: (day, href = M.visor) => franjaRecibo(`Pagado el ${day}`, href),
};
// One fill per concept (pay-groups.ts), in the brand's scale: the share of the proportions bar and the dot on its row.
const FILL = { 'Clases dictadas': C.r500, 'Canceladas por mínimo': C.r300, 'Comisiones de primer plan': C.r600, Base: C.r200, 'Clientas nuevas': C.r600, Bono: C.r400, Evaluaciones: C.r500, Otros: C.r300 };
const punto = (label) => h('span', `width:8px;height:8px;border-radius:4px;background:${FILL[label]};flex-shrink:0`);
// groups: [[label, note, amount, value]] — value (whole bolivianos) sizes the bar.
const barra = (groups) => h('div', { style: 'display:flex;gap:2px;height:8px;border-radius:4px;overflow:hidden', role: 'img', 'aria-label': 'Proporción de cada concepto' }, groups.map(([l, , , v]) => h('span', `flex:${v};background:${FILL[l]}`)));
const grupo = ([label, note, amount], href) => h('a', { style: `display:flex;align-items:center;gap:12px;min-height:64px;padding:12px 12px 12px 16px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href, 'data-c': 'fila' },
  punto(label), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', label), note && tx('secundario', note)), tx('cifra', amount, 'white-space:nowrap'), icon('chev', 16));
const pista = (text) => P.card(tx('secundario', text), 'padding:10px 16px');
const conceptos = (groups, hint, href = M.dia) => [barra(groups), P.card(groups.map((g, i) => [i > 0 && X.raya(14), grupo(g, href)]), 'overflow:hidden', { 'data-c': 'lista' }), hint && pista(hint)];
const CLASES = 'Toca un grupo para ver cada clase con su fecha.';
// liquidacion(rol, { back, eyebrow, period, amount, state, strip, groups, hint, over }) — PayStatementScreen.
const liquidacion = (rol, o) => marco(rol, { gap: 10, deco: 'none', over: o.over, body: [cabeza('Mis pagos', o.back, o.eyebrow || 'Liquidación', o.period), total(o.amount, o.state), o.strip, o.error, ...conceptos(o.groups, o.hint, o.href)] });

// --- Un concepto por día ---------------------------------------------------------------------------------------------------------
// A day's white strip (CardLabel): the day in capitals, its count and sum at the end; then its classes as the staff class row.
const tiraDia = (day, end) => P.card(h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', tx('etiqueta', day), tx('pastilla', end)), 'padding:12px 16px', { 'data-c': 'dia' });
const dia = (day, end, list) => [tiraDia(day, end), P.card(list.map(([hour, type, sub, amount], i) => [i > 0 && X.raya(), X.cls({ hour, type, sub, places: amount })]), 'overflow:hidden', { 'data-c': 'lista' })];
// UndatedRows: a line that names no class; identical ones join with their count; the amount at the row end in titulo-fila.
const sinFecha = (list) => P.card(list.map(([title, note, amount], i) => [i > 0 && X.raya(14), h('div', { style: 'display:flex;align-items:center;gap:12px;min-height:60px;padding:10px 16px;box-sizing:border-box', 'data-c': 'fila' },
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', title), note && tx('secundario', note)), tx('titulo-fila', amount, 'white-space:nowrap'))]), 'overflow:hidden', { 'data-c': 'lista' });
// concepto(rol, { period, label, sum, body }) — PayGroupScreen: back to «Liquidación», the period's capsule, the concept, its sum.
const concepto = (rol, o) => marco(rol, { gap: 8, deco: 'none', body: [cabeza('Liquidación', o.back || M.liq, o.period, o.label, o.sum), h('div', 'height:2px'), ...o.body] });

// --- Mi QR de cobro --------------------------------------------------------------------------------------------------------------
// A task (no tab bar), back to where she opened it; the action ends the content (rule 27; the code pins it in FooterPanel).
const tareaQr = (o) => screen({ deco: 'none', bg: X.K.BG, gap: 10, over: o.over, body: [P.title('Mi QR de cobro', { back: o.back || 'Mis pagos', href: o.href || M.pagos }), ...o.body] });
const INTRO = 'Administración lo usa para pagarte tu sueldo. Si tu QR tiene algún problema, te avisaremos para que subas uno nuevo.';
const intro = () => P.card(tx('cuerpo', INTRO), 'padding:12px 16px');
// The problem as the push says it: the alert, «Tu QR tiene un problema», what administration wrote (or the line without a reason).
const problema = (reason) => P.card([icon('alert', 20, 'currentColor', 'margin-top:1px'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Tu QR tiene un problema'),
  tx('cuerpo', reason ? `Administración avisó: «${reason}» Sube uno nuevo para que puedan pagarte.` : 'Administración avisó que tu QR tiene un problema. Sube uno nuevo para que puedan pagarte.'))],
  'display:flex;align-items:flex-start;gap:10px;padding:12px 16px', { 'data-c': 'aviso', role: 'alert' });
// PayoutQrCard: her QR whole in a white box ringed in 200 (a neutral QR block, never a code that scans), dimmed while flagged;
// under it the day she uploaded it, or that administration is not using it. Tapping the QR enlarges it.
const tarjetaQr = (line, o = {}) => P.card([h('a', { style: `display:block;padding:12px;border-radius:16px;background:${C.blanco};box-shadow:inset 0 0 0 1px ${C.r200};${o.flagged ? 'opacity:.45;' : ''}`, href: M.grande, 'aria-label': 'Tu QR de cobro, toca para ampliarlo' },
  G.qr(200).replace('Código QR del estudio', 'Tu QR de cobro')), h('div', 'display:flex;align-items:center;gap:8px', icon(o.flagged ? 'alert' : 'check', 18), tx('titulo-fila', line))],
  'display:flex;flex-direction:column;align-items:center;gap:12px;padding:22px 16px 16px', { 'data-c': 'qr' });
// E-M10: the white dashed box opens the gallery, as «Subir mi QR» does.
const cajaVacia = () => h('a', { style: `display:flex;flex-direction:column;align-items:center;gap:8px;padding:28px 24px;border-radius:${RADIO.tarjeta}px;background:${C.blanco};border:1.5px dashed ${C.r400};text-decoration:none;color:${C.r600};text-align:center`, href: M.subiendo, 'data-c': 'campo-de-archivo', 'aria-label': 'Todavía no subiste tu QR de cobro' },
  icon('qr', 40), tx('titulo-fila', 'Todavía no subiste tu QR de cobro'), tx('cuerpo', 'Toca aquí para elegir la imagen del QR de tu banco desde tu galería.'));
// ReceiptUploadingRow in a white card: «Preparando foto…», or the picked photo with «Subiendo tu QR» and its progress.
const subiendo = (preparing) => P.card(preparing ? h('div', { style: 'display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;box-sizing:border-box', 'data-c': 'fila', 'aria-busy': 'true' }, G.disco('upload'), tx('titulo-fila', 'Preparando foto…', 'flex:1;min-width:0'))
  : h('div', { style: 'display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;box-sizing:border-box', 'data-c': 'fila', 'aria-busy': 'true' }, G.foto(), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:8px', tx('titulo-fila', 'Subiendo tu QR'), Z.avance(60))), 'overflow:hidden');
const fallo = (text) => h('div', { style: `display:flex;align-items:flex-start;gap:8px;padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r200};color:${C.destructivo}`, 'data-c': 'aviso', role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:1px'), tx('compacto-600', text, 'flex:1;min-width:0'));
const pieQr = (...kids) => Z.pie(...kids);
const subir = (label = 'Subir mi QR') => pieQr(P.btn(label, { href: M.subiendo }));
const esperando = () => pieQr(P.btn('Subir mi QR', { kind: 'off' }), A.centro('Espera a que termine de subir'));

module.exports = [];
Object.assign(module.exports, { X, A, Z, I, G, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen, M, board, ROL, marco, resumen, dias, entero, mes, historial, mini, otro, otros, filaQr, pagos, vacio, sinVer, visorRecibo,
  cabeza, soloVolver, total, franja, franjaRecibo, FRANJA, FILL, barra, grupo, pista, conceptos, CLASES, liquidacion, tiraDia, dia, sinFecha, concepto, tareaQr, INTRO, intro, problema, tarjetaQr, cajaVacia, subiendo, fallo, pieQr, subir, esperando });
