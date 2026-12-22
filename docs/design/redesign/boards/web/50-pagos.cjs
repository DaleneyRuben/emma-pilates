// Batch 15 · Dinero · Pagos (apps/admin-web/src/payments/): payments to review as rows with the review beside them (owner's
// decision 3), the payment history as a sortable table on the laptop (rows on the phone), invoices, the receipt viewer, voiding.
const W = require('./00-piezas.cjs');
const M = require('./01-muestra.cjs');
const { MARCA, P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, panel, dialog, toast, filters, search, pager, table, cell, cell2, person } = W;

const SECTION = 'Dinero · Pagos';
const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const CHIPS = (on) => filters(['Por revisar · 3', 'Todos', 'Confirmados', 'Rechazados', 'Anulados', 'Factura por subir · 1'], on);
const pending = M.PAYMENTS.filter((p) => p[5] === 'Por revisar');
const payRow = (p, sel, href) => ({ initials: p[0], title: p[1], sub: p[2], sub2: p[3], amount: p[4], pill: [p[5], p[6]], sel, href: href || '#' });
const HEAD = { title: 'Pagos', sub: 'Todo el estudio · 3 por revisar', actions: [P.smallBtn('Exportar CSV', 'download')] };
const close = (href = 'RW-pagos.dc.html') => h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${MARCA ? 'rgba(74,74,74,.7)' : C.r600}`, href, 'aria-label': 'Cerrar' }, icon('x', MARCA ? 22 : 20));
const panelTitle = (t, sub) => h('div', 'display:flex;align-items:center;gap:10px', h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', t), sub && tx('secundario', sub)), close());
const box = (x) => P.card(x, 'padding:8px 16px');

// --- review --------------------------------------------------------------------------------------------------------------------------
const marcoRecibo = (kids) => (MARCA ? h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'comprobante' }, kids) : P.card(kids, 'display:flex;flex-direction:column;gap:10px;padding:16px'));
const receipt = (o = {}) => marcoRecibo([h('div', 'display:flex;align-items:center;justify-content:space-between', tx(MARCA ? 'titulo-lista' : 'titulo-fila', 'Comprobante'), !o.state && linkBtn('Ver en grande', { style: 'enlace-secundario', href: 'RW-pagos-comprobante.dc.html' })),
  o.state ? h('div', { style: `display:flex;align-items:flex-start;gap:8px;padding:12px;border-radius:${RADIO.celda}px;background:${C.r50}${MARCA ? `;border:1px solid ${C.r200}` : ''}`, role: o.state === 'error' ? 'alert' : undefined }, icon(o.state === 'error' ? 'alert' : 'doc', 18), h('span', 'display:flex;flex-direction:column;gap:6px', tx('compacto', o.state === 'error' ? 'No pudimos mostrar el comprobante.' : o.state === 'gone' ? 'El comprobante ya no está disponible.' : 'Todavía no hay comprobante.'), o.state === 'error' && P.smallBtn('Reintentar', 'refresh')))
    : h('div', `display:flex;gap:14px;align-items:center;padding:12px;border-radius:${MARCA ? 20 : RADIO.celda}px;background:${MARCA ? C.blanco : C.r50};border:1px solid ${C.r100}`,
      h('span', `width:84px;height:112px;border-radius:10px;background:${C.blanco};border:1px solid ${C.r200};display:flex;flex-direction:column;gap:6px;padding:10px 8px;box-sizing:border-box;align-items:center;flex-shrink:0`, icon('qr', 30), S.bone(56, 6, 3), S.bone(44, 6, 3), S.bone(60, 10, 3, `background:${C.r400}`)),
      h('span', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('compacto-600', 'Transferencia QR · Banco Unión'), tx('secundario', 'Bs 502,00 · vie 27 nov · 09:11'), tx('secundario', 'Comprobante · JPG')))]);
const hero = (o = {}) => (ctx) => P.hero({ ey: 'Monto a verificar', title: 'Bs 502', big: true, lines: [['user', 'Valeria Quiroga · 8 clases'], ['qr', 'QR · vie 27 nov · 09:12']], fig: 'cobra_w.png', figO: { w: ctx.wide ? 200 : 170, bottom: 18, right: -10 }, compact: true, textW: 230 });
const invoiceFacts = (o = {}) => (o.noInvoice ? S.facts([['Factura', 'Sin factura'], ['', 'No la pidió']]) : S.facts([['NIT o CI', '4567812'], ['A nombre de', 'Valeria Quiroga'], ['Estado', 'Por emitir']]));
const review = (o = {}) => [MARCA && o.decided && [P.note('info', 'Otra persona ya decidió este pago.'), S.facts([['Estado', 'Confirmado'], ['Motivo', '—']])], hero(o), o.next && S.facts([['Plan siguiente', 'Empieza el vie 4 dic']]), receipt(o), h2('Factura'), invoiceFacts(o),
  !o.decided && !o.noInvoice && P.note('info', 'Podrás subir la factura cuando confirmes el pago.'),
  o.decided ? MARCA ? '' : [P.note('info', 'Otra persona ya decidió este pago.'), S.facts([['Estado', 'Confirmado'], ['Motivo', '—']])]
    : [o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Confirmar pago', { icon: 'check', href: 'RW-pagos-confirmar.dc.html' }), act('Rechazar', { kind: 'danger', href: 'RW-pagos-rechazar.dc.html' }))]];
const reject = (o = {}) => [hero(o), receipt(), o.summary && P.note('alert', o.summary, { danger: true }),
  S.field({ label: 'Motivo del rechazo', value: o.value || '', placeholder: 'Ej.: el monto no coincide con el pago recibido.', area: true, error: o.err, hint: o.err ? null : 'La clienta verá este mensaje para corregir y volver a enviar.' }),
  acts(act('Confirmar rechazo', { kind: 'danger' }), linkBtn('Cancelar'))];
const reviewBoard = (id, title, body, o = {}) => page({ id, title: `Pagos · ${title}`, section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', sideW: 440, fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces,
  head: HEAD, top: [CHIPS(0)], main: [P.rows(pending.map((p, i) => payRow(p, i === 0)))],
  side: [panel([panelTitle('Revisar pago', 'Valeria Quiroga · 8 clases'), body])], phoneHead: { title: 'Revisar pago', sub: 'Valeria Quiroga · 8 clases', back: 'Pagos', backHref: 'RW-pagos-cel.dc.html' }, tab: false, phoneTop: [], phoneMain: body, over: o.over });

// --- history (table on the laptop, rows on the phone) ---------------------------------------------------------------------------------
const INV = { 'Factura por subir': 'Por emitir', Confirmado: 'Sin factura', Rechazado: 'Sin factura', 'Por revisar': '—' };
const HIST = M.PAYMENTS.map((p) => (p[1] === 'Lucía Fernández' ? [...p.slice(0, 5), 'Confirmado', 'outline', 'Emitida'] : p[1] === 'Carla Mendoza' ? [...p.slice(0, 5), 'Confirmado', 'outline', 'Por emitir'] : [...p.slice(0, 6), p[6] || 'outline', INV[p[5]] || 'Sin factura']));
const ANULADO = (n) => (MARCA ? HIST.map((p, i) => (i === n ? [...p.slice(0, 5), 'Anulado', 'danger', p[7]] : p)) : undefined);
const histTable = (o = {}) => table({ gap: 24,
  cols: [{ label: 'Clienta', w: 'minmax(0,1.5fr)' }, { label: 'Plan', w: 'minmax(0,1.4fr)' }, { label: 'Monto', w: '110px', align: 'right' }, { label: 'Fecha', w: '150px', sorted: 'desc' }, { label: 'Estado', w: '120px' }, { label: 'Factura', w: '110px' }, { label: '', w: '44px', sortable: false }],
  rows: (o.list || HIST).map(() => ''), sel: o.sel, asRows: o.asRows,
  tableRow: (i, sel) => { const p = (o.list || HIST)[i]; return [person(p[0], p[1]), cell(p[2]), cell(p[4], 'titulo-lista', 'text-align:right;white-space:nowrap'), cell(p[3], 'compacto', 'white-space:nowrap'), h('span', '', P.pill(p[5], sel ? 'white' : p[6])), cell(p[7] || 'Sin factura', 'secundario'), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${sel ? C.blanco : C.r600}`, href: 'RW-pagos-menu.dc.html', 'aria-label': `Opciones de la venta de ${p[1]}` }, icon('more', 20))]; },
  phone: (i) => { const p = (o.list || HIST)[i]; return payRow(p, false, 'RW-pagos-factura-cel.dc.html'); } });
const histBoard = (id, title, o = {}) => page({ id, title: `Pagos · ${title}`, section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', sideW: 440, fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces,
  head: HEAD, top: [CHIPS(o.chip ?? 1), search('Buscar por clienta', { value: o.q }), o.top], main: o.main || [histTable({ ...o, asRows: !!o.side }), pager('Mostrando 8 de 31 pagos · página 1 de 4')],
  side: o.side && [panel(o.side)], phoneHead: o.side ? { title: o.phoneTitle || 'Factura', sub: o.phoneSub || (MARCA && o.sel !== undefined ? `${HIST[o.sel][1]} · ${HIST[o.sel][2].split(' · ')[0]}` : undefined), back: 'Pagos', backHref: 'RW-pagos-todos-cel.dc.html' } : undefined, tab: o.side ? false : undefined, phoneTop: o.side ? [] : undefined, phoneMain: o.side ? o.side.slice(1) : undefined, over: o.over });

// --- invoice panel -------------------------------------------------------------------------------------------------------------------
const payFacts = (o = {}) => S.facts([['Qué compró', o.what || '12 clases'], ['Monto', o.amount || 'Bs 697'], ['Cómo pagó', o.how || 'QR'], [o.voided ? 'Estado' : 'Confirmado', o.voided ? 'Anulado' : o.when || 'lun 23 nov · 08:31']]);
const fileCard = (o = {}) => P.card([h('div', 'display:flex;align-items:center;gap:12px', P.icoDisc('doc', 44), h('div', 'flex:1;min-width:0;display:flex;flex-direction:column', tx('compacto-600', 'factura-000123.pdf'), tx('secundario', 'PDF · 760 KB · subida por Ana Méndez · mar 24 nov · 10:20'))),
  h('div', 'display:flex;gap:10px;flex-wrap:wrap;align-items:center', P.smallBtn('Descargar', 'download'), !o.readOnly && [P.smallBtn('Reemplazar', 'upload'), linkBtn('Quitar factura', { danger: true, href: 'RW-pagos-factura-quitar.dc.html' })])], 'display:flex;flex-direction:column;gap:10px;padding:14px');
const drop = (o = {}) => h('div', `display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 16px;border-radius:${RADIO.celda}px;border:1.5px dashed ${o.error ? C.destructivo : C.r400};background:${C.r50};text-align:center`,
  o.uploading ? [h('div', { style: 'width:100%;display:flex;flex-direction:column;gap:6px', role: 'progressbar', 'aria-label': 'Subiendo la factura' }, tx('compacto-600', 'factura-000124.pdf'), h('span', `height:8px;border-radius:4px;background:${C.r100};display:block`, h('span', `display:block;height:100%;width:62%;border-radius:4px;background:${C.r600}`)))]
    : [icon('upload', 26), tx('compacto-600', 'Arrastra aquí la factura o elige un archivo'), tx('secundario', 'PDF, JPG o PNG, hasta 10 MB'), h('span', '', P.smallBtn('Elegir archivo', 'upload'))]);
const invoice = (o = {}) => [panelTitle('Factura', o.who || 'Lucía Fernández · 12 clases'), o.loading ? [S.bone('60%', 16), S.boneList(3)] : o.gone ? P.note('alert', 'Este pago ya no existe. Cierra el panel y vuelve a abrir la lista.', { danger: true }) : [
  h2('Pago'), payFacts(o), o.voided && P.note('info', 'Pago anulado'), (o.replace && MARCA ? W.h2x : h2)('Factura'),
  o.noInvoice ? S.facts([['Factura', 'Sin factura'], ['', 'La clienta no la pidió al pagar.']]) : S.facts([['NIT o CI', o.nit || '6712345'], ['A nombre de', o.name || 'Lucía Fernández'], ['Estado', o.state || 'Emitida']]),
  o.noFile && h('div', '', P.pill('Emitida · sin archivo')),
  o.file && fileCard(o), o.drop && [drop(o), o.replace && !MARCA && linkBtn('Volver a la factura actual'), o.error ? P.note('alert', o.error, { danger: true }) : !o.uploading && tx('secundario', `Al subirla, el pago queda como factura emitida y ${o.name ? o.name.split(' ')[0] : 'Lucía'} la ve en su app.`)], o.fail && P.note('alert', o.fail, { danger: true })]];
const CARLA = { who: 'Carla Mendoza · Trimestral 24 clases', what: 'Trimestral 24 clases', amount: 'Bs 1.352', how: 'Efectivo', when: 'jue 26 nov · 10:14', nit: '3489201', name: 'Carla Mendoza', state: 'Por emitir', drop: true };

// --- receipt viewer ------------------------------------------------------------------------------------------------------------------
const viewer = (ctx) => (ctx.wide
  ? [h('div', { style: `position:absolute;inset:0;background:${MARCA ? 'rgba(74,74,74,.8)' : 'rgba(60,40,38,.72)'}`, 'data-c': 'velo' }), h('div', 'position:absolute;left:0;right:0;top:60px;display:flex;flex-direction:column;align-items:center;gap:12px',
    h('div', `width:420px;height:640px;border-radius:16px;background:${C.blanco};display:flex;flex-direction:column;align-items:center;${MARCA ? 'justify-content:center;' : ''}gap:16px;padding:40px 30px;box-sizing:border-box`, tx('titulo-bloque', 'Banco Unión'), icon('qr', 72), tx('cifra-grande', 'Bs 502,00'), S.bone('70%', 10), S.bone('60%', 10), S.bone('80%', 10), tx('secundario', 'Transferencia QR · vie 27 nov · 09:11')),
    h('div', `display:flex;align-items:center;gap:12px;color:${C.blanco}`, tx('compacto-600', 'Comprobante · JPG'), h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};color:${C.r600};display:inline-flex;align-items:center;justify-content:center`, href: 'RW-pagos-revisar.dc.html', 'aria-label': 'Cerrar' }, icon('x', 20))))]
  : MARCA ? h('div', `position:absolute;inset:0;background:${C.r50};display:flex;flex-direction:column;gap:12px;padding:22px 16px 34px;box-sizing:border-box`, // the light full-screen viewer of the staff app (E-D29T)
    h('div', 'display:flex;align-items:center;gap:8px;margin:0 -8px', h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-pagos-revisar-cel.dc.html', 'aria-label': 'Cerrar' }, icon('x', 22)), tx('titulo-fila', 'Comprobante · JPG', 'flex:1;text-align:center'), h('span', 'width:44px')),
    h('div', `flex:1;border-radius:8px;border:1px solid ${C.r400};background:${C.blanco};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px 20px;box-sizing:border-box`, tx('titulo-bloque', 'Banco Unión'), icon('qr', 64), tx('cifra-grande', 'Bs 502,00'), S.bone('70%', 10), S.bone('60%', 10), tx('secundario', 'Transferencia QR · vie 27 nov · 09:11')))
  : [h('div', { style: 'position:absolute;inset:0;background:rgba(60,40,38,.92)', 'data-c': 'velo' }), h('div', `position:absolute;left:0;right:0;top:0;height:60px;display:flex;align-items:center;gap:10px;padding:0 12px 0 16px;background:${C.r600};color:${C.blanco}`, tx('compacto-600', 'Comprobante · JPG', 'flex:1'), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${C.blanco}`, href: 'RW-pagos-revisar-cel.dc.html', 'aria-label': 'Cerrar' }, icon('x', 22))),
    h('div', `position:absolute;left:24px;right:24px;top:90px;bottom:40px;border-radius:14px;background:${C.blanco};display:flex;flex-direction:column;align-items:center;gap:14px;padding:30px 20px;box-sizing:border-box`, tx('titulo-bloque', 'Banco Unión'), icon('qr', 64), tx('cifra-grande', 'Bs 502,00'), S.bone('70%', 10), S.bone('60%', 10), tx('secundario', 'Transferencia QR · vie 27 nov · 09:11'))]);

const menu = (items, top = 450) => (ctx) => ctx.wide && h('div', { style: `position:absolute;right:56px;top:${top}px;width:240px;background:${C.blanco};border-radius:${RADIO.tarjeta}px;box-shadow:0 8px 22px -8px rgba(147,97,93,.55);border:1px solid ${C.r100};padding:6px;display:flex;flex-direction:column`, role: 'menu', 'data-c': 'menu-emergente' }, items.map(([ic, t, danger, href]) => h('a', { style: `display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border-radius:12px;text-decoration:none;color:${danger ? C.destructivo : C.r600}`, href: href || '#', role: 'menuitem' }, icon(ic, 18), tx('compacto-600', t))));
const anular = (o = {}) => dialog({ title: '¿Anular la venta de Carla Mendoza?', text: 'El plan termina y las reservas futuras se cancelan. El dinero no se devuelve: una anulación corrige un error.', body: [S.field({ label: 'Motivo', value: o.value || '', area: true, placeholder: 'Ej.: se registró dos veces.', error: o.fieldErr }), o.fail && P.note('alert', o.fail, { danger: true })], actions: [act('Anular venta', { kind: 'danger' }), act('Volver', { kind: 'outline' })] });
const emptyRev = (title, text) => [box(S.empty({ fig: 'side.png', title, text })), !MARCA && P.note('info', 'Las clientas pagan por QR desde la app y la asistente registra el efectivo; aquí se revisan y se marcan las facturas.')];

module.exports = [
  // Payments to review.
  ...page({ id: 'RW-pagos', title: 'Pagos · por revisar', section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', head: HEAD, top: [CHIPS(0)], main: [P.rows(pending.map((p) => payRow(p, false, 'RW-pagos-revisar.dc.html')))], phoneMain: [P.rows(pending.map((p) => payRow(p, false, 'RW-pagos-revisar-cel.dc.html')))] }),
  ...page({ id: 'RW-pagos-al-dia', title: 'Pagos · por revisar vacío', section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', phoneReplaces: ['RW-pagos-vacio-420.dc.html'], head: { ...HEAD, sub: 'Todo el estudio · nada por revisar' }, top: [filters(['Por revisar', 'Todos', 'Confirmados', 'Rechazados', 'Anulados', 'Factura por subir · 1'], 0)], main: emptyRev('No hay pagos pendientes. Todo al día.', 'Cuando una clienta envíe un comprobante, aparece aquí.') }),
  ...page({ id: 'RW-pagos-cargando', title: 'Pagos · cargando', section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', covers: A(1), phoneCovers: A(1), head: HEAD, top: [CHIPS(0)], main: [W.skelList(5)] }),
  ...reviewBoard('RW-pagos-revisar', 'revisar pago', review(), { phoneReplaces: ['RW-pagos-revisar-420.dc.html'] }),
  ...reviewBoard('RW-pagos-revisar-cargando', 'revisar · panel cargando', [S.boneHero(150), S.boneList(3)], { covers: A(10) }),
  ...reviewBoard('RW-pagos-revisar-no-existe', 'revisar · el pago ya no existe', [P.note('alert', 'Este pago ya no existe. Cierra el panel y vuelve a abrir la lista.', { danger: true })], { covers: A(11) }),
  ...reviewBoard('RW-pagos-revisar-decidido', 'revisar · otra persona ya lo decidió', review({ decided: true }), { covers: A(12) }),
  ...reviewBoard('RW-pagos-revisar-rechazo', 'revisar · rechazo al confirmar', review({ fail: 'No se puede confirmar: la clienta ya tiene un plan activo. Si el pago no corresponde, recházalo con el motivo.' }), { covers: A(13) }),
  ...reviewBoard('RW-pagos-revisar-ya-no-existe', 'revisar · ya no existe al confirmar', review({ fail: 'Este pago ya no existe. Cierra el panel y vuelve a abrir la lista.' }), { covers: G(38) }),
  ...reviewBoard('RW-pagos-revisar-siguiente', 'revisar · plan siguiente', review({ next: true }), { covers: A(14) }),
  ...reviewBoard('RW-pagos-revisar-sin-factura', 'revisar · sin datos de factura', review({ noInvoice: true }), { covers: A(15) }),
  ...reviewBoard('RW-pagos-revisar-sin-comprobante', 'revisar · comprobante que no se pudo mostrar', review({ state: 'error' }), { covers: A(16) }),
  ...reviewBoard('RW-pagos-confirmar', 'confirmar pago', review(), { over: dialog({ title: '¿Confirmar el pago de Valeria Quiroga?', text: 'Verifica que Bs 502 llegó a la cuenta del estudio. Al confirmar, su plan 8 clases empieza hoy y le avisamos.', actions: [act('Confirmar pago', { icon: 'check' }), act('Volver', { kind: 'outline' })] }) }),
  ...reviewBoard('RW-pagos-rechazar', 'rechazar · motivo', reject({ value: 'El monto no coincide: llegaron Bs 402.' })),
  ...reviewBoard('RW-pagos-rechazar-error', 'rechazar · sin motivo', reject({ summary: 'Falta 1 dato para guardar', err: 'Escribe el motivo del rechazo.' })),
  ...reviewBoard('RW-pagos-rechazar-largo', 'rechazar · motivo demasiado largo', reject({ value: 'El monto no coincide con el pago recibido: llegaron Bs 402 en lugar de Bs 502. Por favor revisa el comprobante del banco y vuelve a enviarlo desde la app con el monto completo del plan de 8 clases, o habla con la asistente en recepción para completar la diferencia en efectivo antes de tu próxima clase del sábado.', err: 'Escribe hasta 300 caracteres.' }), { covers: A(17) }),
  ...reviewBoard('RW-pagos-comprobante', 'comprobante ampliado', review(), { over: viewer, phoneCovers: G(40) }),
  ...page({ id: 'RW-pagos-confirmado', title: 'Pagos · aviso tras confirmar', section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', fixed: true, covers: A(7), phoneCovers: A(7), head: { ...HEAD, sub: 'Todo el estudio · 2 por revisar' }, top: [filters(['Por revisar · 2', 'Todos', 'Confirmados', 'Rechazados', 'Anulados', 'Factura por subir · 2'], 0)], main: [P.rows(pending.slice(1).map((p) => payRow(p)))], over: toast('Pago de Valeria Quiroga confirmado: su plan 8 clases empieza hoy.') }),
  ...page({ id: 'RW-pagos-rechazado', title: 'Pagos · aviso tras rechazar', section: SECTION, lot: 15, group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', fixed: true, covers: A(8), phoneCovers: A(8), head: { ...HEAD, sub: 'Todo el estudio · 2 por revisar' }, top: [filters(['Por revisar · 2', 'Todos', 'Confirmados', 'Rechazados', 'Anulados', 'Factura por subir · 1'], 0)], main: [P.rows(pending.slice(1).map((p) => payRow(p)))], over: toast('Pago de Valeria Quiroga rechazado: le avisamos el motivo.') }),
  // History.
  ...histBoard('RW-pagos-todos', 'todos', { phoneReplaces: ['RW-pagos-420.dc.html'] }),
  ...histBoard('RW-pagos-error', 'error al cargar', { covers: A(2), main: [box(S.error({ icon: 'alert', text: 'No pudimos cargar los pagos.', retry: 'Reintentar' }))] }),
  ...histBoard('RW-pagos-sin-resultados', 'búsqueda sin resultados', { q: 'Zoe', covers: A(3), main: [box(S.empty({ fig: 'side.png', title: 'No se encontró ningún pago.', text: 'Revisa cómo escribiste el nombre de la clienta.' }))] }),
  ...histBoard('RW-pagos-factura-vacio', 'factura por subir vacío', { chip: 5, covers: A(4), main: [box(S.empty({ fig: 'side.png', title: 'No hay facturas pendientes.', text: 'Cuando una venta con datos de factura se confirma, aparece aquí.' }))] }),
  ...histBoard('RW-pagos-filtro-vacio', 'filtro sin pagos', { chip: 4, covers: A(5), main: [box(S.empty({ fig: 'side.png', title: 'Todavía no hay ventas anuladas.' }))] }),
  ...histBoard('RW-pagos-exportar-error', 'error al exportar', { covers: A(6), top: P.note('alert', 'No pudimos exportar los pagos. Inténtalo de nuevo.', { danger: true }) }),
  ...histBoard('RW-pagos-menu', 'menú de una venta', { sel: 5, fixed: true, over: menu([['doc', 'Ver factura', false, 'RW-pagos-factura.dc.html'], ['x', 'Anular venta', true, 'RW-pagos-anular.dc.html']], MARCA ? 624 : 450) }).filter((b) => !MARCA || b.w === 1440),
  ...page({ id: 'RW-pagos-menu-revisar', title: 'Pagos · menú de una venta por revisar', section: SECTION, lot: 15, only: 'laptop', group: 'Dinero', page: 'Pagos', branch: 'Todo el estudio', fixed: true, covers: A(9), head: HEAD, top: [CHIPS(1), search('Buscar por clienta')], main: [histTable({ sel: 0 })], over: menu([['eye', 'Revisar comprobante', false, 'RW-pagos-revisar.dc.html'], !MARCA && ['upload', 'Subir factura', false, 'RW-pagos-factura-subir.dc.html']].filter(Boolean), MARCA ? 408 : 450) }),
  ...histBoard('RW-pagos-anular', 'anular venta', { sel: 5, fixed: true, over: anular({ value: 'Se registró dos veces: el pago real es el de QR.' }) }),
  ...histBoard('RW-pagos-anular-rechazo', 'anular · rechazo en el diálogo', { sel: 5, fixed: true, covers: A(18), over: anular({ value: 'Se registró dos veces: el pago real es el de QR.', fail: 'Esta venta ya fue anulada.' }) }),
  // Invoices.
  ...histBoard('RW-pagos-factura', 'factura emitida', { sel: 7, side: invoice({ file: true }), phoneSub: 'Lucía Fernández · 12 clases' }),
  ...histBoard('RW-pagos-factura-subir', 'factura por emitir · subir', { sel: 5, side: invoice(CARLA), phoneSub: 'Carla Mendoza · Trimestral 24 clases' }),
  ...histBoard('RW-pagos-factura-quitar', 'quitar factura', { sel: 7, side: invoice({ file: true }), fixed: true, over: dialog({ title: '¿Quitar la factura?', text: 'Lucía dejará de verla en Mis facturas y el pago vuelve a quedar por emitir. Queda registrado quién la quitó.', actions: [act('Quitar factura', { kind: 'danger' }), act('Cancelar', { kind: 'outline' })] }) }),
  ...histBoard('RW-pagos-factura-cargando', 'factura · panel cargando', { sel: 7, side: invoice({ loading: true }), covers: A(19) }),
  ...histBoard('RW-pagos-factura-no-pidio', 'factura · la clienta no la pidió', { sel: 3, side: invoice({ noInvoice: true, who: 'Valentina Arce · 8 clases', what: '8 clases', amount: 'Bs 502', when: 'vie 27 nov · 07:50' }), covers: A(20) }),
  ...histBoard('RW-pagos-factura-anulado', 'factura · pago anulado', { sel: 6, list: ANULADO(6), side: invoice({ voided: true, state: 'Por emitir', who: 'Sofía Guzmán · 4 clases', what: '4 clases', amount: 'Bs 247', nit: '5590312', name: 'Sofía Guzmán' }), covers: A(21) }),
  ...histBoard('RW-pagos-factura-anulada-emitida', 'factura · venta anulada con factura', { sel: 7, list: ANULADO(7), side: invoice({ voided: true, file: true, readOnly: true }), covers: G(39) }),
  ...histBoard('RW-pagos-factura-sin-archivo', 'factura · emitida sin archivo', { sel: 7, side: invoice({ noFile: true }), covers: A(22) }),
  ...histBoard('RW-pagos-factura-subiendo', 'factura · subiendo', { sel: 5, side: invoice({ ...CARLA, uploading: true }), covers: A(23) }),
  ...histBoard('RW-pagos-factura-invalida', 'factura · archivo no válido', { sel: 5, side: invoice({ ...CARLA, error: 'Este archivo no sirve. Sube un PDF, JPG o PNG de hasta 10 MB.' }), covers: A(24) }),
  ...histBoard('RW-pagos-factura-conflicto', 'factura · conflicto al subir', { sel: 5, side: invoice({ ...CARLA, error: 'Este pago fue anulado y ya no recibe factura.' }), covers: A(25) }),
  ...histBoard('RW-pagos-factura-reemplazar', 'factura · reemplazar', { sel: 7, side: invoice({ drop: true, replace: true }), covers: A(26) }),
  ...histBoard('RW-pagos-factura-quitar-error', 'factura · error al quitar', { sel: 7, side: invoice({ file: true, fail: 'No pudimos quitar la factura. Inténtalo de nuevo.' }), covers: A(27) }),
  // The receipt that is gone and the row's menu on the phone.
  ...(MARCA ? [
    ...reviewBoard('RW-pagos-revisar-comprobante-no-disponible', 'revisar · comprobante que ya no está', review({ state: 'gone' })),
    ...histBoard('RW-pagos-menu', 'menú de una venta', { over: S.sheet({ title: 'Carla Mendoza', text: 'Trimestral 24 clases · Bs 1.352', closeHref: 'RW-pagos-todos-cel.dc.html', body: P.rows([{ icon: 'doc', title: 'Ver factura', href: 'RW-pagos-factura-cel.dc.html' }, { icon: 'x', title: 'Anular venta', danger: true, href: 'RW-pagos-anular-cel.dc.html' }]) }) }).filter((b) => b.w === 390),
  ] : []),
];
Object.assign(module.exports, { payRow, pending, receipt, review, hero, viewer });
