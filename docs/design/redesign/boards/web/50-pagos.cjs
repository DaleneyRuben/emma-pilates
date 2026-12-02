// Batch 15 · Dinero · Pagos (apps/admin-web/src/payments/): payments to review as rows (owner's decision 3), the history as a table.
const W = require('./00-piezas.cjs');
const M = require('./01-muestra.cjs');
const { P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, search, filters, pager } = W;

const SECTION = 'Dinero · Pagos';
const CHIPS = ['Por revisar · 3', 'Todos', 'Confirmados', 'Rechazados', 'Anulados', 'Factura por subir · 1'];
const payRow = (p, sel, href) => ({ initials: p[0], title: p[1], sub: p[2], sub2: p[3], amount: p[4], pill: [p[5], p[6]], sel, href: href || '#' });
const pending = M.PAYMENTS.filter((p) => p[5] === 'Por revisar');
const receipt = () => P.card([h('div', 'display:flex;align-items:center;justify-content:space-between', tx('titulo-fila', 'Comprobante'), linkBtn('Ver en grande', { style: 'enlace-secundario', href: 'RW-pagos-comprobante.dc.html' })),
  h('div', `display:flex;gap:14px;align-items:center;padding:12px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r100}`,
    h('span', `width:84px;height:112px;border-radius:10px;background:${C.blanco};border:1px solid ${C.r200};display:flex;flex-direction:column;gap:6px;padding:10px 8px;box-sizing:border-box;align-items:center;flex-shrink:0`, icon('qr', 30), S.bone(56, 6, 3), S.bone(44, 6, 3), S.bone(60, 10, 3, `background:${C.r400}`)),
    h('span', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('compacto-600', 'Transferencia QR · Banco Unión'), tx('secundario', 'Bs 502,00 · vie 27 nov · 09:11'), tx('secundario', 'Comprobante · JPG')))], 'display:flex;flex-direction:column;gap:10px;padding:16px');
const revisar = () => [
  (ctx) => P.hero({ ey: 'Monto a verificar', title: 'Bs 502', big: true, lines: [['user', 'Valeria Quiroga · 8 clases'], ['qr', 'QR · vie 27 nov · 09:12']], fig: 'cobra_w.png', figO: { w: ctx.wide ? 200 : 170, bottom: 18, right: -10 }, compact: true, textW: 230 }),
  receipt(), h2('Factura'), S.facts([['NIT o CI', '4567812'], ['A nombre de', 'Valeria Quiroga'], ['Estado', 'Por emitir']]),
  P.note('info', 'Podrás subir la factura cuando confirmes el pago.'),
  acts(act('Confirmar pago', { icon: 'check' }), act('Rechazar', { kind: 'danger' })),
];
const closeBtn = h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-pagos.dc.html', 'aria-label': 'Cerrar' }, icon('x', 20));

module.exports = [
  ...page({ id: 'RW-pagos-revisar', title: 'Pagos · revisar pago', section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio',
    head: { title: 'Pagos', sub: 'Todo el estudio · 3 por revisar', actions: [P.smallBtn('Exportar CSV', 'share')] },
    top: [filters(CHIPS, 0)],
    main: [P.rows(pending.map((p, i) => payRow(p, i === 0)))],
    side: [panel([h('div', 'display:flex;align-items:center;justify-content:space-between', tx('titulo-bloque', 'Revisar pago'), closeBtn), revisar()])],
    phoneHead: { title: 'Revisar pago', back: 'Pagos', backHref: 'RW-pagos-cel.dc.html' }, tab: false, phoneTop: [], phoneMain: revisar() }),
];
Object.assign(module.exports, { CHIPS, payRow, pending, receipt, revisar, closeBtn });
