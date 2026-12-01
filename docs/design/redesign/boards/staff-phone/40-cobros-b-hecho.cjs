// The two endings of «Registrar pago» (payment-done.tsx): «¡Pago registrado!» in cash and «Comprobante enviado» by QR, each for a
// first plan and for a next one (the extra row «Empieza»). The state card, the sale's rows on their own card, «Volver a Clientas» at
// the end of the content (rule 27; the code keeps it in the footer). The back control takes the same way out, to Clientas.
const Z = require('./40-cobros-0-piezas.cjs');

const { X, N, P, S, C, h, tx, icon } = Z;
const board = X.board('Cobros · pago registrado');

// StateScreen «card»: the tick on its disc, the title, the note, centred on a white card.
const estado = (title, note) => P.card([h('span', `width:56px;height:56px;border-radius:28px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, icon('check', 28)), tx('titulo-bloque', title), tx('cuerpo', note)],
  'display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 18px 22px;text-align:center', { 'data-c': 'resultado' });
const hecho = (title, note, rows) => X.screen({ deco: 'none', bg: Z.BG, gap: 12, body: [h('div', { style: 'display:flex', 'data-c': 'encabezado' }, X.volver('Clientas', N.buscar)),
  estado(title, note), S.facts(rows), h('div', 'height:2px'), P.btn('Volver a Clientas', { href: N.buscar })] });

// Lorena Gutiérrez's first Paquete de 8 clases, paid in cash this morning: active from today, so it ends on sáb 26 dic.
const efectivo = hecho('¡Pago registrado!', 'El plan de Lorena ya está activo y el efectivo entró en la caja de hoy.', [['Plan', '8 clases'], ['Cobrado en efectivo', 'Bs 476'], ['Vence', 'sáb 26 dic']]);
// Paula Rivas's next Paquete de 4 clases (E-P04): from mar 8 dic to mié 6 ene.
const efectivoSig = hecho('¡Pago registrado!', 'El plan de Paula queda programado y el efectivo entró en la caja de hoy.', [['Plan', '4 clases'], ['Empieza', 'mar 8 dic'], ['Cobrado en efectivo', 'Bs 289'], ['Vence', 'mié 6 ene']]);
// Fabiola Torrez's first plan by QR (E-D02a, two hours ago): in review, outside today's box.
const qr = hecho('Comprobante enviado', 'Administración lo revisa y activa el plan de Fabiola. No entra en la caja de hoy.', [['Plan', '12 clases'], ['Transferencia por QR', 'Bs 697'], ['Estado', 'En revisión']]);
// Sofía Guzmán's next Trimestral 36 clases (E-D02a, an hour ago): her current plan ends on jue 3 dic.
const qrSig = hecho('Comprobante enviado', 'Administración lo revisa y programa el plan siguiente de Sofía, que empieza el vie 4 dic. No entra en la caja de hoy.', [['Plan', '36 clases'], ['Empieza', 'vie 4 dic'], ['Transferencia por QR', 'Bs 1.862'], ['Estado', 'En revisión']]);

module.exports = [
  board(N.hecho, 'P06 · Pago registrado · efectivo', efectivo),
  board('E-P06a.dc.html', 'P06a · Pago registrado · efectivo, plan siguiente', efectivoSig, ['EP-B-51']),
  board(N.enviado, 'P07 · Comprobante enviado · QR', qr),
  board('E-P07a.dc.html', 'P07a · Comprobante enviado · QR, plan siguiente', qrSig, ['EP-B-52']),
];
