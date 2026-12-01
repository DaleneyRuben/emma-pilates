// Shared pieces of the administrator's boards on a phone (60-admin-*.cjs): «Hoy», «Pagos pendientes», «Revisar pago», the freezes
// and «Cancelar una clase». It exports no boards. Conventions are those of the approved E-D01 and E-D02a (00-referencia.cjs) and
// E-D09 (05-referencia-c-gestion.cjs): the role header with the bell, the total to confirm as the main card, the tiles of the day,
// the request as the main card with its facts under it; tasks (no tab bar) end on their actions (rule 27; the code pins them in a
// footer panel). Copy follows apps/staff-mobile/src/administrator (home/*, pending-payments-screen.tsx, review-payment-screen.tsx,
// payment-breakdown.tsx, freezes-screen.tsx, freeze-row.tsx, freeze-format.ts, freeze-review-card.tsx, review-freeze-screen.tsx,
// refuse-freeze-step.tsx, freeze-refusal.ts, cancel-class-screen.tsx, cancel-session-screen.tsx), ui/all-clear-card.tsx,
// ui/session-time.ts, ui/branch-field.tsx and mobile-core's BrandToast, NoticeRow, OtherDateSheet and FullScreenImage.
// Sample, Friday 27 November 2026 at 09:41. The administrator is Patricia Quispe (Ana Méndez is the coordinator since batch 8).
// The three QR payments of E-D02a (Bs 3.035), at the founder price of E-P01 (15 % off): Mariana Peña's next Paquete de 8 clases
// (Bs 560 − Bs 84 = Bs 476, sent at 09:07, starts lun 7 dic, no invoice), Sofía Guzmán's next Trimestral 36 clases (Bs 2.190 −
// Bs 328 = Bs 1.862, sent at 08:31, starts vie 4 dic as on E-P07a, invoice to NIT 4512367) and Fabiola Torrez's first Paquete de 12
// clases (Bs 820 − Bs 123 = Bs 697, sent from the desk at 07:36, starts today, no invoice; she has no booking today). Valeria
// Quiroga's Paquete de 12 clases was confirmed at 08:20. Freezes: Valeria asks 14–20 Dec (E-D09); decided are Lucía Fernández's
// (1–3 Dec, withdrawn on Thursday), Carolina Vega's (30 Nov–5 Dec, approved on Wednesday, ends lun 14 dic as on E-C09) and Rocío
// Vargas's (23–29 Nov, refused last Saturday). Achumani today as on E-H01: 11:00 Cadillac 3 de 8 and 18:00 Mat Pilates 5 de 8
// are left; Norte has nothing left (E-S02). Sábado 28 at Achumani as on E-R01d. The cancellation window is 2 h 30.
const X = require('./05-referencia-0-piezas.cjs');
const I = require('./15-instructora-0-piezas.cjs');
const Z = require('./40-cobros-0-piezas.cjs');
const RZ = require('./35-reservas-0-piezas.cjs');

const { F, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen } = X;
const K = X.K;
const tabs = P.TABS.admin;
const N = { hoy: F.hoy, pagos: 'E-D02a.dc.html', revisar: 'E-D04.dc.html', rechazar: 'E-D05.dc.html', ampliado: 'E-D04g.dc.html', congelamientos: 'E-D07.dc.html', congelar: F.congelar,
  rechazo: 'E-D11.dc.html', cancelar: 'E-D12a.dc.html', confirmar: 'E-D14.dc.html', hecho: 'E-D15.dc.html', otra: 'E-D12d.dc.html', facturas: '#', avisos: F.avisos };

// --- small shared pieces ------------------------------------------------------------------------------------------------------------
const centro = K.centro;
const aviso = I.aviso;
// BrandToast: the check, its title (one line in these boards) and the × that closes it, over the tab bar or the home indicator.
const toast = (title, bottom = 104) => h('div', { style: `position:absolute;left:16px;right:16px;bottom:${bottom}px;display:flex;align-items:center;gap:10px;padding:8px 4px 8px 14px;border-radius:${RADIO.boton}px;background:${C.r600};color:${C.blanco};box-shadow:0 6px 14px -10px rgba(147,97,93,.6)`, 'data-c': 'aviso-breve', role: 'status' },
  icon('check', 20), tx('titulo-fila', title, 'flex:1;min-width:0'),
  h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.blanco}`, href: '#', 'aria-label': 'Cerrar aviso' }, icon('x', 16)));
// AllClearCard: «Todo al día» with what is clear under it, in one small white card (FIX-083).
const alDia = (message) => P.card([icon('check', 22), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Todo al día'), tx('secundario', message))],
  'display:flex;align-items:center;gap:12px;padding:14px 16px', { 'data-c': 'al-dia', role: 'status' });
// A smaller StateScreen «inList»: the illustration, the sentence, the note and, where the code has one, the next step.
const vacio = (o) => h('div', { style: `display:flex;flex-direction:column;align-items:center;gap:8px;padding:${o.pad || '8px 8px'};text-align:center`, 'data-c': 'vacio' },
  h('span', `width:${o.size || 112}px;height:${o.size || 112}px;border-radius:50%;background:${C.blanco};box-shadow:${SOMBRA.tarjeta};position:relative;overflow:hidden`, h('img', { src: `ill/${o.fig || 'side.png'}`, alt: '', style: `position:absolute;left:50%;top:50%;width:${(o.size || 112) + 4}px;transform:translate(-50%,-50%)` })),
  tx('titulo-bloque', o.title, 'margin-top:4px'), o.text && tx('cuerpo', o.text), o.action && h('div', 'align-self:stretch;margin-top:4px;display:flex;flex-direction:column', o.action));
// A table of facts with an optional label on top; a `strong` row reads in titulo-fila (PaymentBreakdown's «Total»).
const tabla = (label, list) => P.card([label && tx('etiqueta', label, 'padding:14px 14px 4px'), list.map(([k, v, strong], i) => [i > 0 && X.raya(14),
  h('div', 'display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:11px 14px', tx(strong ? 'titulo-fila' : 'compacto', k), tx(strong ? 'titulo-fila' : 'compacto-600', v, 'text-align:right'))])], '', { 'data-c': 'datos' });

// --- Hoy -------------------------------------------------------------------------------------------------------------------------------
const head = (bell = '2') => X.head('Administradora', 'Hoy', bell);
// The total to confirm as E-D01 draws it: the count on the eyebrow, the amount large with «en total», «Revisar» to the list.
const total = (n, amount, link = 'Revisar') => P.hero({ ey: `Por confirmar · ${n}`, title: `${amount} <span style="font-family:'Work Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.4">en total</span>`, raw: true, big: true, link, linkHref: N.pagos, textW: 300 });
const DIA = { sueldos: ['Bs 4.200', '2 por pagar'], caja: ['Bs 850', 'Sin cerrar'], fallas: ['2', 'Abiertas'], congelar: ['1', 'Por revisar'], facturas: '4' };
const TODO_AL_DIA = { sueldos: ['Bs 0', 'Al día'], caja: ['Bs 850', 'Al día'], fallas: ['0', 'Al día'], congelar: ['0', 'Al día'], facturas: 'Al día' };
const mosaico = (d = DIA) => [h('div', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px', [
  P.statTile({ icon: 'money', figure: d.sueldos[0], label: 'Sueldos', pill: [d.sueldos[1]] }), P.statTile({ icon: 'lock', figure: d.caja[0], label: 'Caja de hoy', pill: [d.caja[1]] }),
  P.statTile({ icon: 'tool', figure: d.fallas[0], label: 'Fallas de equipos', pill: [d.fallas[1]] }), P.statTile({ icon: 'snow', figure: d.congelar[0], label: 'Congelamientos', pill: [d.congelar[1]], href: N.congelamientos })]),
P.rows([{ icon: 'doc', title: 'Facturas por subir', pill: [d.facturas], href: N.facturas, chev: true }])];
// hoy({ lead, day, bell, over }) — the tab root: header, what leads (the total or «Todo al día»), the tiles, the invoices row.
const hoy = (o) => screen({ tabs, on: 0, gap: 10, over: o.over, body: [head(o.bell), o.lead, ...mosaico(o.day)] });

// --- Revisar pago ----------------------------------------------------------------------------------------------------------------------
// The payments the boards open (see the sample above). `start` is the «Empieza» row: [label, value].
const PAGO = {
  mariana: { ini: 'MP', name: 'Mariana Peña', plan: 'Paquete de 8 clases', amount: 'Bs 476', price: 'Bs 560', off: '−Bs 84', sent: 'vie 27 nov · 09:07', start: ['Plan siguiente', 'Empieza el lun 7 dic'] },
  sofia: { ini: 'SG', name: 'Sofía Guzmán', plan: 'Trimestral 36 clases', amount: 'Bs 1.862', price: 'Bs 2.190', off: '−Bs 328', sent: 'vie 27 nov · 08:31', start: ['Plan siguiente', 'Empieza el vie 4 dic'], nit: 'NIT 4512367 · Sofía Guzmán' },
  fabiola: { ini: 'FT', name: 'Fabiola Torrez', plan: 'Paquete de 12 clases', amount: 'Bs 697', price: 'Bs 820', off: '−Bs 123', sent: 'vie 27 nov · 07:36' },
  valeria: { ini: 'VQ', name: 'Valeria Quiroga', plan: 'Paquete de 12 clases', amount: 'Bs 697', price: 'Bs 820', off: '−Bs 123', sent: 'vie 27 nov · 08:12', state: 'Confirmado', nit: 'NIT 6034521 · Valeria Quiroga' },
  natalia: { ini: 'NC', name: 'Natalia Cruz', plan: 'Paquete de 8 clases', amount: 'Bs 476', price: 'Bs 560', off: '−Bs 84', sent: 'jue 26 nov · 19:05', state: 'Rechazado' },
  carla: { ini: 'CM', name: 'Carla Mendoza', plan: 'Paquete de 4 clases', amount: 'Bs 289', price: 'Bs 340', off: '−Bs 51', sent: 'mié 25 nov · 18:40', state: 'Anulado' },
};
// The amount as the screen's one main card, its state at the eyebrow's end, then who and what.
const monto = (p) => X.main([X.entre(tx('etiqueta', 'Monto a verificar'), P.pill(p.state || 'Pendiente', 'white')), tx('cifra-grande', p.amount, 'margin-top:4px'), tx('cuerpo', `${p.name} · ${p.plan}`)], { pad: '18px 20px 20px', gap: 6 });
const desglose = (p) => tabla('Desglose', [['Precio del plan', p.price], ['Descuento 15 %', p.off], ['Total', p.amount, true]]);
// IconRowGroup: the way, when it was sent, when it starts (only a later start), the invoice.
const datos = (p) => P.rows([{ icon: 'money', title: 'Transferencia', chev: false }, { icon: 'clock', title: `Enviado el ${p.sent}`, chev: false },
  p.start && { icon: 'cal', title: p.start[0], right: p.start[1], chev: false },
  p.nit ? { icon: 'doc', title: 'Factura', sub: p.nit, chev: false } : { icon: 'doc', title: 'Sin factura', right: 'No la pidió', chev: false }].filter(Boolean));
// The receipt as the photo shows it: a transfer slip, drawn without words (it is an image, not the app's copy).
const raya = (w, c = C.r200, hh = 10) => h('span', `display:block;width:${w};height:${hh}px;border-radius:${hh / 2}px;background:${c}`);
const papel = (hh = 188, w = 150) => h('div', { style: `height:${hh}px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r200};display:flex;align-items:center;justify-content:center`, role: 'img', 'aria-label': 'Comprobante de transferencia' },
  h('div', `width:${w}px;padding:${w / 9}px ${w / 11}px;box-sizing:border-box;background:${C.blanco};border-radius:10px;box-shadow:${SOMBRA.tarjeta};display:flex;flex-direction:column;align-items:center;gap:${w / 18}px`,
    h('span', `width:${w / 4.7}px;height:${w / 4.7}px;border-radius:50%;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, icon('check', Math.round(w / 8))), raya('70%', C.r400, w / 15), raya('90%', C.r200, w / 15), raya('60%', C.r200, w / 15), raya('80%', C.r200, w / 15)));
// The receipt card: «Comprobante», «Ampliar» once loaded, and what is there (the photo, a line, its failure).
const comprobante = (st = 'ok') => P.card([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px', tx('etiqueta', 'Comprobante'), st === 'ok' && h('a', { style: `display:inline-flex;align-items:center;min-height:44px;margin:-10px 0;color:${C.r600}`, href: N.ampliado }, tx('enlace', 'Ampliar'))),
  st === 'ok' ? h('a', { href: N.ampliado, style: 'display:block', 'aria-label': 'Ampliar comprobante' }, papel())
    : st === 'loading' ? h('div', { style: 'display:flex;flex-direction:column;gap:8px', role: 'status', 'aria-label': 'Cargando el comprobante' }, S.bone('100%', 120, RADIO.celda), tx('secundario', 'Cargando el comprobante…'))
      : st === 'error' ? S.error({ icon: 'alert', text: 'No pudimos mostrar el comprobante.', retry: 'Reintentar', retryKind: 'solid' }).replace('padding:24px 8px', 'padding:4px 4px 2px')
        : tx('secundario', 'Todavía no hay comprobante.')], 'padding:14px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'comprobante' });
// The footer, at the end of the content: the failure, the invoice note, «Confirmar pago» (off until the receipt shows), «Rechazar».
const pie = (o = {}) => h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:2px', 'data-c': 'pie-de-accion' },
  o.failure && aviso(o.failure), o.invoice && centro('Podrás subir la factura cuando confirmes el pago.'),
  P.btn('Confirmar pago', o.off ? { kind: 'off' } : { href: N.hoy }), P.link('Rechazar', { danger: true, href: N.rechazar }));
const cabezaPago = (back = 'Pagos pendientes') => P.title('Revisar pago', { back, href: back === 'Pagos pendientes' ? N.pagos : N.avisos });
// revisar(body, back) — the task from its top. alFinalPago(body) — scrolled to its end, the header fixed over the content.
const revisar = (body, back) => K.tarea({ title: 'Revisar pago', back: back || 'Pagos pendientes', href: back ? N.avisos : N.pagos, gap: 10, body });
const alFinalPago = (body, o = {}) => Z.alFinal(body, { head: cabezaPago(o.back), shift: o.shift });
// The pending payment, whole: the top boards draw it from the main card, the bottom ones from its end.
const pendiente = (p, o = {}) => [monto(p), desglose(p), datos(p), comprobante(o.receipt), pie({ ...o, invoice: !!p.nit, off: o.receipt && o.receipt !== 'ok' })];

// --- Congelamientos ---------------------------------------------------------------------------------------------------------------
// FreezeRow: her initials, her name, the dates and days (wrapping), then the reason or how it was decided.
const congelamiento = (ini, name, period, note, href = N.congelar) => ({ initials: ini, title: name, sub: period, sub2: note, href });
const FZ = {
  valeria: congelamiento('VQ', 'Valeria Quiroga', 'lun 14 al dom 20 dic · 7 días', 'Viaje familiar'),
  valeriaOk: congelamiento('VQ', 'Valeria Quiroga', 'lun 14 al dom 20 dic · 7 días', 'Aprobada · ahora vence el sáb 2 ene', 'E-D10.dc.html'),
  lucia: congelamiento('LF', 'Lucía Fernández', 'mar 1 al jue 3 dic · 3 días', 'Retirada', 'E-D10b.dc.html'),
  carolina: congelamiento('CV', 'Carolina Vega', 'lun 30 nov al sáb 5 dic · 6 días', 'Aprobada · ahora vence el lun 14 dic', 'E-D10.dc.html'),
  rocio: congelamiento('RV', 'Rocío Vargas', 'lun 23 al dom 29 nov · 7 días', 'Rechazada', 'E-D10a.dc.html'),
};
const NOTA_CONGELAR = 'Pausan el plan de la clienta. Los días congelados se suman a su vencimiento.';
const cabezaLista = () => P.title('Congelamientos', { back: 'Hoy', href: N.hoy });
// The request as E-D09 draws it: her initials and name, what she asked; the table under it.
const pedido = (ini, name, line) => X.main([h('div', 'display:flex;align-items:center;gap:12px', X.ini(ini), tx('titulo-seccion', name, 'flex:1;min-width:0')), tx('compacto', line, 'margin-top:6px')], { pad: '18px 16px 20px' });
const decision = (text) => P.card(tx('cuerpo', text), 'padding:12px 16px', { 'data-c': 'decision' });
// revision({ who: [ini, name, line], facts, decided, error, actions, over }) — «Revisar congelamiento» from Congelamientos.
const revision = (o) => K.tarea({ title: 'Revisar congelamiento', back: 'Congelamientos', href: N.congelamientos, gap: 12, over: o.over, body: [pedido(...o.who), S.facts(o.facts), o.error && aviso(o.error), o.decided && decision(o.decided),
  o.actions !== false && !o.decided && [h('div', 'height:2px'), P.btn('Aprobar', { href: 'E-D10.dc.html' }), P.btn('Rechazar con un motivo', { kind: 'danger', href: N.rechazo })]] });
const VALERIA = ['VQ', 'Valeria Quiroga', 'Pide congelar del lun 14 al dom 20 dic (7 días)'];
const VALERIA_DATOS = [['Plan', 'Paquete de 12 clases'], ['Vencería', 'sáb 2 ene (antes sáb 26 dic)'], ['Motivo', 'Viaje familiar']];
// RefuseFreezeStep: the reason as chips, the message (optional unless «Otro motivo»), the warning card, the two actions.
const MOTIVOS = ['Faltan días de aviso', 'Ya usó su congelamiento', 'Otro motivo'];
const rechazar = (o) => K.tarea({ title: 'Rechazar congelamiento', back: 'Revisar congelamiento', href: N.congelar, gap: 12, body: [tx('compacto', 'Valeria recibirá este motivo en su app.', 'margin-top:-4px'),
  P.card([tx('etiqueta', 'Motivo'), h('div', { role: 'radiogroup', 'aria-label': 'Motivo' }, P.chips(MOTIVOS, o.on ?? -1, true))], 'padding:14px;display:flex;flex-direction:column;gap:10px'),
  P.card(S.field({ label: o.on === 2 ? 'Mensaje para Valeria' : 'Mensaje para Valeria (opcional)', value: o.message, area: true, focus: !!o.message, hint: 'Ej.: Necesitamos 48 h de aviso para congelar.' }), 'padding:14px'),
  P.card([tx('titulo-fila', 'Esto no se puede deshacer'), tx('cuerpo', 'Valeria podrá pedir otro congelamiento.')], 'padding:14px 16px;display:flex;flex-direction:column;gap:4px', { 'data-c': 'aviso' }),
  h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:2px', 'data-c': 'pie-de-accion' }, P.btn('Rechazar y avisar a Valeria', o.reason ? { kind: 'off' } : { kind: 'danger', href: 'E-D10a.dc.html' }), o.reason && centro(o.reason),
    P.btn('Volver', { kind: 'outline', href: N.congelar }))] });

// --- Cancelar una clase ----------------------------------------------------------------------------------------------------------------
// BranchField inside the filters card: «Sucursal Achumani» with the chevron (the administrator sees two branches); open, the chips.
const SUCURSALES = ['Todas las sucursales', 'Achumani', 'Norte'];
const sucursal = (name, open) => [h('a', { style: `display:flex;align-items:center;gap:8px;min-height:44px;padding:0 4px;text-decoration:none;color:${C.r600}`, href: '#', 'aria-expanded': open ? 'true' : 'false' },
  icon('pin', 16), tx('cuerpo', `Sucursal <span style="${T['titulo-fila']}">${name}</span>`, 'flex:1;min-width:0', { raw: true }), icon('chev', 14)),
open && h('div', 'padding:0 0 4px', P.chips(SUCURSALES, SUCURSALES.indexOf(name), true))];
const TIPOS = ['Todas', 'Cadillac', 'Mat Pilates', 'Reformer Pilates'];
// `scrolled` draws the strip moved left so a later chip that is chosen shows whole.
const tipos = (on = 0, scrolled) => (scrolled ? h('div', { style: 'margin:0 -8px;padding-left:8px;overflow:hidden', 'data-asoma': '1' }, P.chips(TIPOS, on).replace('margin-right:-16px', `margin-left:-${scrolled}px`))
  : P.chips(TIPOS, on).replace('margin-right:-16px', 'margin-right:-8px'));
// The filters share one white card (E-D12); its days keep 4 px apart so each stays 44 px wide inside it: the branch, six days and «Otra» (30 days ahead), the class types.
const filtros = (o) => P.card([sucursal(o.branch || 'Achumani', o.open), RZ.dias('on' in o ? o.on : 27, { otra: true, picked: o.picked }).replace('repeat(7,minmax(0,1fr));gap:6px', 'repeat(7,minmax(0,1fr));gap:4px'), tipos(o.chip, o.scrolled)], 'padding:6px 8px 12px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'filtros' });
// TodayHero: «Próxima» and the places, the hour and class, where and with whom; it opens «Cancelar clase».
const proxima = () => X.main([X.entre(tx('etiqueta', 'Próxima'), h('span', 'display:inline-flex;align-items:center;gap:6px', P.pill('3 de 8', 'white'), icon('chev', 18))), tx('titulo-seccion', '11:00 · Cadillac'),
  P.heroLine('pin', 'Achumani · Daniela Ortiz')], { fig: 'plank_w.png', figO: { top: 44, w: 64, right: 10 }, pad: '14px 20px 18px', href: N.confirmar });
const clase = (hour, type, sub, places) => X.cls({ hour, type, sub, places, href: N.confirmar });
// cancelar({ branch, open, on, picked, chip, body, over }) — the task from Horario.
const cancelar = (o) => K.tarea({ title: 'Cancelar una clase', back: 'Horario', href: 'E-H01.dc.html', gap: 10, over: o.over, body: [filtros(o), ...o.body] });
const sinClases = (title, o = {}) => vacio({ fig: 'side.png', size: 104, title, text: o.text || 'Elige otro día o una fecha más adelante.', action: o.action || P.link('Elegir otra fecha', { href: N.otra }) });
// «Cancelar clase»: the class on a white card, «Qué va a pasar» when it has bookings, the warning, the failure, the two actions.
const hecho3 = (ic, text) => ({ icon: ic, title: text, chev: false });
const confirmar = (o) => K.tarea({ title: 'Cancelar clase', back: 'Cancelar una clase', href: N.cancelar, gap: 12, body: [
  P.card([tx('titulo-bloque', o.type), tx('cuerpo', o.when), tx('cuerpo', o.who), tx('cuerpo', o.places)], 'padding:16px;display:flex;flex-direction:column;gap:4px', { 'data-c': 'clase' }),
  o.booked > 0 && [P.sec('Qué va a pasar'), P.rows([hecho3('x', o.booked === 1 ? 'Se cancela la reserva' : `Se cancelan las ${o.booked} reservas`),
    hecho3('check', o.rules === false ? 'Cada clienta recupera su clase, aun dentro del plazo de cancelación' : 'Cada clienta recupera su clase, aun fuera del plazo de 2 h 30'), hecho3('bell', 'Avisamos a cada clienta por notificación')])],
  aviso(o.booked === 0 ? 'Esto no se puede deshacer. La clase no tiene reservas.' : 'Esto no se puede deshacer.').replace('role="alert"', 'role="note"'),
  h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:2px', 'data-c': 'pie-de-accion' }, o.failure && h('div', { style: `display:flex;align-items:flex-start;justify-content:center;gap:6px;color:${C.destructivo};text-align:center`, role: 'alert' }, icon('alert', 16, 'currentColor', 'margin-top:1px'), tx('secundario', o.failure)),
    P.btn('Sí, cancelar clase', { kind: 'danger', href: N.hecho }), P.link('Volver', { href: N.cancelar }))] });
// The outcome (E-D15): the way back alone, the state card, what was cancelled, «Volver a las clases».
const cancelada = (note, type, date) => screen({ deco: 'none', bg: K.BG, gap: 12, body: [h('div', { style: 'display:flex', 'data-c': 'encabezado' }, X.volver('Cancelar una clase', N.cancelar)),
  P.card([h('span', `width:56px;height:56px;border-radius:28px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, icon('check', 28)), tx('titulo-bloque', 'Clase cancelada'), tx('cuerpo', note)],
    'display:flex;flex-direction:column;align-items:center;gap:8px;padding:22px 18px;text-align:center', { 'data-c': 'resultado' }),
  S.facts([['Clase', type], ['Fecha', date]]), h('div', 'height:2px'), P.btn('Volver a las clases', { href: N.cancelar })] });

module.exports = [];
Object.assign(module.exports, { X, I, Z, RZ, K, N, tabs, centro, aviso, toast, alDia, vacio, tabla, head, total, DIA, TODO_AL_DIA, mosaico, hoy, PAGO, monto, desglose, datos, papel, comprobante, pie, cabezaPago, revisar, alFinalPago, pendiente,
  congelamiento, FZ, NOTA_CONGELAR, cabezaLista, pedido, decision, revision, VALERIA, VALERIA_DATOS, MOTIVOS, rechazar, sucursal, tipos, filtros, proxima, clase, cancelar, sinClases, confirmar, cancelada, F, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen });
