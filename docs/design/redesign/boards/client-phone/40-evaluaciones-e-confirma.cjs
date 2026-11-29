// «Confirma tu cita» (book-evaluation-screen.tsx, with the payment flow's TransferQrCard and ReceiptRow) and the «Sube tu comprobante»
// sheet (evaluation-receipt-sheet.tsx). The boards that existed (C14, C14b, C14c, C15c), redrawn, and inventory rows 19–24
// (CP-D-19…24). Reuses the QR card, the receipt rows and the foot of 31-pago-0-piezas.cjs.
// Audit 41–43: the ready receipt is the thumbnail, «Cambiar» and ×; QR before receipt, as in C14b; the failure ends the content.
// The code hands this screen only «empty», «uploading» without photo or progress, and «ready» (receiptStateOf): no «Preparando foto…»
// and no percentage here. The button and its line sit on the white footer panel fixed at the foot of the screen (FooterPanel,
// book-evaluation-screen.tsx); the content scrolls above it.
const E = require('./40-evaluaciones-0-piezas.cjs');
const B = require('./40-evaluaciones-b-cita.cjs');
const { K, G, P, S, C, RADIO, h, tx, icon, any, L } = E;
const board = E.board('Evaluación · confirma tu cita');

// The slot as the main card: the day as its label, the hour first, then «45 minutos · Nutritionist · Branch» (EmphasisCard).
const turno = h('div', { style: `${P.HERO}padding:14px 20px 14px;display:flex;flex-direction:column;gap:2px`, 'data-c': 'tarjeta-principal' }, P.fig('plank_w.png', { top: 10, w: 112, right: -14 }),
  tx('etiqueta', 'Lunes 30 de noviembre', 'position:relative'), tx('hora-grande', '09:45', 'position:relative;margin-top:2px'), tx('compacto', '45 minutos · Gabriela Rojas · Achumani', 'position:relative;max-width:210px'));
// IconRowGroup: three facts, the line icon and the words.
// The card glyph the code uses for the price (Glyph «card»); the kit has none, so it is drawn here with the kit's stroke.
const CARD = K.ico('<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18M7 14.500h4"/>', 18);
const hecho = (ic, text) => h('div', 'display:flex;align-items:center;gap:12px;min-height:40px;padding:0 16px', ic === 'card' ? CARD : any(ic, 18), tx('titulo-fila', text, 'flex:1;min-width:0'));
const hechos = (pay) => P.card([hecho(pay ? 'card' : 'check', pay ? 'Cuesta Bs 100 · se paga por transferencia' : 'Es gratis: no usa clases de tu plan'), hecho('bell', 'Te avisamos un día y una hora antes'), hecho('undo', 'Cancela hasta 3 horas antes')]
  .flatMap((r, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 16px`), r]), 'padding:4px 0', { 'data-c': 'datos' });

// The QR card with the amount the screen names (TransferQrCard `amount`).
const qrCard = (state) => G.qrCard({ state }).replace('transfiere el monto exacto.', 'transfiere Bs 100.');
// Receipt rows: «Elegir comprobante», the upload with no photo yet, and the ready one (no big view from here: the thumbnail is a picture).
const ROW = `display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;box-sizing:border-box;color:${C.r600};text-decoration:none`;
const recibo = (st, href) => st === 'uploading' ? h('div', { style: ROW, 'data-c': 'campo-de-archivo', 'aria-busy': 'true' }, G.disco('upload'), tx('titulo-fila', 'Subiendo comprobante', 'flex:1;min-width:0'))
  : st === 'ready' ? h('div', { style: `${ROW};padding-right:4px;gap:8px`, 'data-c': 'campo-de-archivo' }, G.foto(), tx('compacto-600', 'Comprobante listo', 'flex:1;min-width:0'),
    h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 12px;box-sizing:border-box;border-radius:999px;border:1px solid ${C.r400};color:${C.r600};text-decoration:none;flex-shrink:0`, href: '#', 'data-c': 'boton' }, tx('boton-chico', 'Cambiar')),
    h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href: L.confirmaPagada, 'aria-label': 'Quitar comprobante' }, icon('x', 16)))
    : G.comprobante('empty').replace(G.L.listo, href || L.listo);
const pasos = (qr, st, href) => [P.sec('1 · Paga con el QR del estudio'), qrCard(qr), P.sec('2 · Sube tu comprobante'), P.card(recibo(st, href), 'overflow:hidden', { 'data-c': 'comprobante' })];

// FooterPanel: white, fixed at the bottom over the scrolling content, the home indicator's space under it.
const panel = (kids) => h('div', { style: `position:absolute;left:0;right:0;bottom:0;padding:12px 16px 30px;background:${C.blanco};border-top:1px solid ${C.r100};box-shadow:0 -8px 18px -14px rgba(147,97,93,.6)`, 'data-c': 'panel-de-pie' }, kids);
// confirma({ paid, qr, receipt, error, busy, down }) — `down` is the page scrolled to its end (the header stays): a paid screen with a
// failure is longer than the phone, and what the board is about is the failure above the footer.
const confirma = (o = {}) => { const st = o.receipt || 'empty';
  const foot = !o.paid ? K.pie({ label: 'Confirmar evaluación', busy: o.busy, href: L.gratis })
    : st === 'ready' ? K.pie({ note: 'El estudio revisa tu pago y te avisa por la app', label: 'Confirmar evaluación', href: 'C13t2-evaluacion-aviso-comprobante-enviado.dc.html' })
      : K.pie({ label: 'Confirmar evaluación', off: 'Adjunta tu comprobante para continuar' });
  return K.tarea({ title: 'Confirma tu cita', back: 'Evaluación nutricional', href: L.eval, gap: 7, body: [!o.down && turno, hechos(o.paid), o.paid && pasos(o.qr, st), o.error && K.alerta(o.error)], over: panel(foot) }); };

// The sheet from her appointment (C15c): the same two steps, «Volver» at its foot. Behind it, the paid appointment that needs it
// (audit 46); while the receipt uploads, that appointment's button waits too.
const hoja = (st) => B.estado('sinComprobante', { cita: { busy: st === 'uploading' }, over: S.sheet({ title: 'Sube tu comprobante', body: pasos('ok', st, L.hojaComprobante), actions: [P.link('Volver', { href: 'C13c-evaluacion-pagada-sin-comprobante.dc.html' })] }) });

const LIBRE = ['Ya tienes una evaluación reservada para ese mes.', 'Ese horario ya cerró: se puede reservar hasta 3 horas antes.', 'Necesitas un plan activo para reservar tu evaluación.', 'No pudimos reservar la evaluación. Inténtalo de nuevo.'];
const LIBRE_F = ['mes-reservado', 'horario-cerrado', 'sin-plan', 'error'];
const LIBRE_T = ['ya tiene una ese mes', 'el horario cerró', 'sin plan activo', 'falló la reserva'];

module.exports = [
  board('C14-confirma-tu-cita-gratis.dc.html', 'C14 · Confirma tu cita · gratis', confirma()),
  board('C14b-confirma-tu-cita-pagada.dc.html', 'C14b · Confirma tu cita · pagada, falta comprobante', confirma({ paid: true })),
  board('C14c-confirma-tu-cita-comprobante-listo.dc.html', 'C14c · Confirma tu cita · comprobante listo', confirma({ paid: true, receipt: 'ready' }), ['CP-D-21']),
  board('C14c2-confirma-tu-cita-horario-ocupado.dc.html', 'C14c2 · Confirma tu cita · pagada, ese horario ya no está disponible · al final de la página', confirma({ paid: true, down: true, receipt: 'ready', error: 'Ese horario ya no está disponible. Elige otro.' })),
  board('C14u-confirma-tu-cita-subiendo.dc.html', 'C14u · Confirma tu cita · subiendo el comprobante', confirma({ paid: true, receipt: 'uploading' }), ['CP-D-20']),
  board('C14q-confirma-tu-cita-qr-error.dc.html', 'C14q · Confirma tu cita · no se pudo cargar el QR · al final de la página', confirma({ paid: true, down: true, qr: 'error' }), ['CP-D-22']),
  ...LIBRE.map((t, i) => board(`C14e${i + 1}-confirma-tu-cita-${LIBRE_F[i]}.dc.html`, `C14e${i + 1} · Confirma tu cita · gratis: ${LIBRE_T[i]}`, confirma({ error: t }), ['CP-D-23'])),
  board('C14f1-confirma-tu-cita-pago-pendiente.dc.html', 'C14f1 · Confirma tu cita · pagada: ya tiene un pago pendiente · al final de la página', confirma({ paid: true, down: true, receipt: 'ready', error: 'Ya tienes un pago de evaluación pendiente.' }), ['CP-D-24']),
  board('C14f2-confirma-tu-cita-fallo-la-subida.dc.html', 'C14f2 · Confirma tu cita · pagada: falló la subida · al final de la página', confirma({ paid: true, down: true, error: 'No pudimos subir el comprobante. Inténtalo de nuevo.' }), ['CP-D-24']),
  board('C14f3-confirma-tu-cita-reservada-sin-comprobante.dc.html', 'C14f3 · Confirma tu cita · pagada: reservada, sin comprobante · al final de la página', confirma({ paid: true, down: true, receipt: 'ready', error: 'Reservamos la evaluación, pero no pudimos adjuntar el comprobante.' }), ['CP-D-24']),
  board('C15c-evaluacion-hoja-comprobante.dc.html', 'C15c · Hoja «Sube tu comprobante»', hoja('empty')),
  board('C15c2-evaluacion-hoja-comprobante-subiendo.dc.html', 'C15c2 · Hoja «Sube tu comprobante» · subiendo', hoja('uploading'), ['CP-D-19']),
];
