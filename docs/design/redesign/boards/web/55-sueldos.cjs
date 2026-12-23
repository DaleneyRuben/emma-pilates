// Batch 15 · Dinero · Sueldos (apps/admin-web/src/back-office/payroll/, staff-pay/): the month's staff pay («Personal», a table
// on the laptop), other periods with the statements to approve, and «Pagados» (the paid register, a table). Paying, approving
// and registering show the person's payment QR and need the receipt.
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, drawer, toast, filters, pager, table, cell, cell2, person } = W;

const SECTION = 'Dinero · Sueldos';
const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const TABS = (on) => views(['Personal', 'Pagados'], on);
const box = (x) => [P.card(x, 'padding:8px 16px')];
const close = (href) => h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${W.GRIS_X}`, href: href || 'RW-sueldos-personal.dc.html', 'aria-label': 'Cerrar' }, icon('x', MARCA ? 22 : 20));

// --- the month («Personal») ---------------------------------------------------------------------------------------------------------
// [initials, name, role, owed, detail, state, kind, qr state, action]
// By period (follow-up 339, RW-sueldos-por-periodo): a person has one row for each period or evaluation she is owed.
const POR_PERIODO = [
  ['DO', 'Daniela Ortiz', 'Instructora · Semana 7–13 dic', 'Bs 650', '10 clases', 'Por pagar', 'solid', 'Listo', 'pay'],
  ['AS', 'Andrea Suárez', 'Instructora · 1–15 dic', 'Bs 1.235', '19 clases', 'Falta 1 asistencia', 'outline', 'Listo', 'later'],
  ['GR', 'Gabriela Rojas', 'Nutricionista', 'Bs 50', 'Evaluación de Valeria Quiroga, mié 16 dic', 'Por pagar', 'solid', 'Listo', 'pay'],
  ['GR', 'Gabriela Rojas', 'Nutricionista', 'Bs 50', 'Evaluación de Mariana Peña, mié 16 dic', 'Por pagar', 'solid', 'Listo', 'pay'],
  ['MV', 'Mónica Vargas', 'Instructora · Miércoles 16 dic', 'Bs 130', '2 clases', 'Por pagar', 'solid', 'Sin subir', 'pay'],
  ['PR', 'Paula Rivas', 'Coordinadora · Diciembre', 'Bs 3.780', 'Base Bs 3.500 y 5 clientas nuevas; el bono se calcula el 8 ene', 'Se paga desde el 8 ene', 'outline', 'Listo', 'later'],
];
const MES_COMPLETO = [...POR_PERIODO,
  ['DO', 'Daniela Ortiz', 'Instructora · Semana 14–20 dic', 'Bs 585', '9 clases', 'Se paga desde el 21 dic', 'outline', 'Listo', 'later'],
  ['CR', 'Camila Rojas', 'Asistente · Diciembre', 'Bs 2.800', 'Sueldo mensual', 'Se paga desde el 1 ene', 'outline', 'Sin subir', 'later'],
  ['LC', 'Lorena Choque', 'Instructora · 1–15 dic', 'Bs 650', '10 clases', 'Pagado el mié 16 dic', 'outline', 'Listo', 'receipt']];
const STAFF = MARCA ? MES_COMPLETO : [
  ['DO', 'Daniela Ortiz', 'Instructora', 'Bs 1.430', '22 clases', 'Por pagar', 'solid', 'Listo', 'pay'],
  ['LC', 'Lorena Choque', 'Instructora', 'Bs 975', '15 clases', 'Pagado el mié 25 nov', 'outline', 'Listo', 'receipt'],
  ['GR', 'Gabriela Rojas', 'Nutricionista', 'Bs 450', '9 evaluaciones × Bs 50', 'Por pagar', 'solid', 'Tiene un problema', 'pay'],
  ['CR', 'Camila Rojas', 'Asistente', 'Bs 2.800', 'Sueldo mensual', 'Por pagar', 'solid', 'Sin subir', 'pay'],
  ['PR', 'Paula Rivas', 'Coordinadora', 'Bs 3.780', 'Base Bs 3.500, 6 clientas nuevas y bono', 'Se paga desde el 8 dic', 'outline', 'Listo', 'pay'],
];
const qrPill = (s, sel) => P.pill(s, sel ? 'white' : s === 'Listo' ? 'outline' : 'danger');
// The last column ends where the content of the table ends, with a button, a link or a text.
const alBorde = (kid) => (MARCA ? h('span', 'justify-self:end;display:inline-flex', kid) : kid);
const staffTable = (o = {}) => {
  const list = o.list || STAFF;
  return table({
    cols: [{ label: 'Persona', w: 'minmax(0,1.4fr)' }, { label: 'Lo que se le debe', w: 'minmax(0,1.4fr)', sorted: 'desc' }, { label: 'Estado', w: '190px' }, { label: 'QR de cobro', w: '150px' }, { label: '', w: '150px', sortable: false }],
    rows: list.map(() => ''), sel: o.sel, asRows: !!o.pay,
    tableRow: (i, sel) => { const s = list[i]; return [person(s[0], s[1], s[2]), cell2(s[3], s[4]), h('span', '', P.pill(s[5], sel ? 'white' : s[6])), h('span', '', qrPill(s[7], sel)),
      alBorde(s[8] === 'later' ? h('span', 'opacity:.4', P.smallBtn('Pagar')) : s[8] === 'pay' ? h('span', '', P.smallBtn('Pagar', null, 'RW-sueldos-personal-nutricionista.dc.html')) : s[8] === 'none' ? cell('Sin comprobante', 'secundario') : linkBtn('Ver comprobante', { style: 'enlace-secundario', href: 'RW-sueldos-comprobante.dc.html' }))]; },
    phone: (i) => { const s = list[i]; return { initials: s[0], title: s[1], sub: `${s[2]} · ${s[3]} · ${s[4]}`, sub2: `QR de cobro: ${s[7]}${MARCA && s[8] === 'none' ? ' · Sin comprobante' : ''}`, pillBelow: [s[5], s[6]], href: s[8] === 'pay' ? 'RW-sueldos-personal-nutricionista-cel.dc.html' : undefined, after: MARCA && s[8] === 'receipt' && W.alFinal(linkBtn('Ver', { center: MARCA || false, style: 'enlace-secundario', href: 'RW-sueldos-comprobante-cel.dc.html' })) }; } });
};
const summary = (o = {}) => (ctx) => h('div', `display:grid;grid-template-columns:repeat(${ctx.wide ? 3 : 1},minmax(0,1fr));gap:${ctx.wide ? 16 : 8}px`,
  (MARCA ? [['Por pagar', o.due || 'Bs 880', o.dueN || '3 personas'], ['Ya pagado', o.paid || 'Bs 650', `${o.paidN || '1 persona'} · períodos de diciembre`], ['Se paga más adelante', 'Bs 8.400', `Andrea espera 1 asistencia · ${o.enCurso || 3} períodos en curso`]] : [['Por pagar', o.due || 'Bs 4.680', o.dueN || '3 personas'], ['Ya pagado', o.paid || 'Bs 975', o.paidN || '1 persona'], ['Se paga más adelante', 'Bs 3.780', 'Paula · su bono espera las renovaciones']]).map(([l, v, s]) => P.card([tx('etiqueta', l), tx(ctx.wide ? 'cifra-grande' : 'cifra', v), tx('secundario', s)], 'display:flex;flex-direction:column;gap:6px;padding:16px')));
const enlaceCab = (text, href) => (MARCA ? P.smallBtn(text, null, href) : linkBtn(text, { href }));
const monthBar = (label = MARCA ? 'Diciembre de 2026' : 'Noviembre de 2026', other = 'Otro período') => (ctx) => h('div', 'display:flex;align-items:center;gap:10px;flex-wrap:wrap', h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': 'Mes anterior' }, icon('back', 18)), tx('titulo-lista', label), h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': 'Mes siguiente' }, icon('chev', 18)), h('span', 'flex:1'), enlaceCab(other, 'RW-sueldos-listos.dc.html'));
const PHEAD = { title: 'Sueldos', sub: 'Todo el personal del mes en un solo lugar: lo que se le debe a cada una y lo que ya pagaste.' };
// The payment QR card: big (laptop dialogs, register) or compact (the pay panel); loading pulses with no text (G-44).
const qr = (who = 'Daniela Ortiz', o = {}) => (ctx) => (o.loading
  ? h('div', { style: `height:${o.compact ? 132 : 290}px;border-radius:${RADIO.tarjeta}px;background:${C.r200}`, role: 'status', 'aria-label': 'Cargando el QR de cobro' })
  : o.error ? P.note('alert', 'No pudimos cargar su QR de cobro.', { danger: true })
    : o.none ? P.note('info', `<b style="font-weight:600">Sin QR de cobro.</b> ${who.split(' ')[0]} todavía no subió su QR de cobro. Pídele que lo suba en la app, en Perfil › Mi QR de cobro.`)
      : o.flagged ? P.note('alert', `<b style="font-weight:600">Le avisaste que su QR tiene un problema.</b> Se lo avisaste a ${who.split(' ')[0]} el vie 27 nov: «No se puede leer, la imagen está borrosa.» No mostramos este QR hasta que suba uno nuevo; cuando lo suba, aparece aquí.`, { danger: true })
        : P.card([h('div', `display:flex;gap:12px;align-items:${o.compact ? 'center' : 'flex-start'}`, h('span', `width:${o.compact ? 104 : 150}px;height:${o.compact ? 104 : 150}px;border-radius:12px;border:1px solid ${C.r200};display:inline-flex;align-items:center;justify-content:center;flex:none;background:${C.blanco}`, icon('qr', o.compact ? 60 : 96)),
          h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px', tx('compacto-600', `QR de cobro de ${who}`), tx('secundario', 'Vale hasta el jue 31 dic'), linkBtn('Ampliar', { style: 'enlace-secundario', href: 'RW-sueldos-qr-ampliado.dc.html' }), linkBtn('Guardar QR', { style: 'enlace-secundario' }), !o.noFlag && (o.flagForm ? linkBtn('Avisar que el QR tiene un problema', { style: 'enlace-secundario', href: 'RW-sueldos-qr-avisar.dc.html' }) : W.pie(linkBtn('Avisar que el QR tiene un problema', { style: 'enlace-secundario', href: 'RW-sueldos-qr-avisar.dc.html' }), ctx.wide ? 14 : 5)))),
          o.flagForm && h('div', 'display:flex;flex-direction:column;gap:10px', MARCA ? h('div', 'display:flex;align-items:center;gap:8px', tx('titulo-fila', `Avisar a ${who.split(' ')[0]} que su QR tiene un problema`, 'flex:1;min-width:0'), h('a', { style: `width:44px;height:44px;margin-right:-10px;display:inline-flex;align-items:center;justify-content:center;color:${W.GRIS_X}`, href: '#', 'aria-label': 'Cerrar' }, icon('x', 22))) : tx('titulo-fila', `Avisar a ${who.split(' ')[0]} que su QR tiene un problema`), S.field({ label: '¿Qué problema tiene? · Opcional', value: 'No se puede leer, la imagen está borrosa.', area: true, hint: 'Ej.: no se puede leer, la cuenta ya no existe. 41 / 140' }), tx('secundario', 'Le llega una notificación y lo ve en Mi QR de cobro. Hasta que suba uno nuevo, no mostramos este QR.'), o.flagError && P.note('alert', 'No pudimos avisarle. Inténtalo de nuevo.', { danger: true }), h('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap', P.smallBtn(`Avisar a ${who.split(' ')[0]}`), !MARCA && linkBtn('Cancelar')))], 'display:flex;flex-direction:column;gap:12px;padding:14px'));
// The receipt upload (required).
const receiptField = (o = {}) => h('div', 'display:flex;flex-direction:column;gap:6px', h('div', 'display:flex;gap:8px;align-items:center', tx('compacto-600', 'Comprobante'), P.pill('Obligatorio')),
  o.uploading ? h('div', { style: `display:flex;align-items:center;gap:10px;padding:14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r200}`, role: 'status' }, h('span', `width:18px;height:18px;border-radius:9px;border:2px solid ${C.r200};border-top-color:${C.r600};box-sizing:border-box`), tx('compacto-600', 'Subiendo el comprobante…'))
    : o.empty || o.error ? [h('a', { style: `display:flex;align-items:center;justify-content:center;gap:8px;min-height:64px;border-radius:${RADIO.celda}px;border:1.5px dashed ${o.error ? C.destructivo : C.r400};background:${C.r50};color:${C.r600};text-decoration:none`, href: '#' }, icon('camera', 20), tx('compacto-600', 'Subir foto del comprobante')),
      o.error ? h('span', `display:flex;gap:6px;align-items:flex-start;color:${C.destructivo}`, icon('alert', 16), tx('secundario', o.error)) : tx('secundario', `Sin comprobante no se puede ${o.verb || 'guardar'} el pago. JPG, PNG o WebP, hasta 10 MB.`)]
      : h('div', `display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r200}`, P.icoDisc('doc', 36), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column', tx('compacto-600', 'Comprobante adjunto'), tx('secundario', o.file || 'transferencia-daniela.jpg')), linkBtn('Ver', { center: MARCA || false, style: 'enlace-secundario', href: 'RW-sueldos-comprobante.dc.html' }), linkBtn('Cambiar', { center: MARCA || false, style: 'enlace-secundario' })));
// Pay one person from the month (side panel on the laptop, own screen on the phone).
const PAGO = MARCA ? {
  GR: { who: 'Gabriela Rojas', sub: 'Nutricionista · evaluación del mié 16 dic', total: 'Bs 50', what: '1 evaluación × Bs 50', rows: [['leaf', 'Mariana Peña · sin marcar', 'mié 16 dic']], amount: '50,00', calc: 'Calculado: 1 evaluación × Bs 50. Se paga con «Asistió», «Faltó» o sin marcar. Puedes cambiarlo.', file: 'comprobante-gabriela.jpg' },
  PR: { who: 'Paula Rivas', sub: 'Coordinadora · Diciembre', total: 'Bs 3.780', what: 'Base Bs 3.500 y 5 clientas nuevas', rows: [['money', 'Base', 'Bs 3.500'], ['users', 'Sofía Guzmán · 8 clases · 30 días', 'Bs 50'], ['users', 'Rocío Vargas · 4 clases · 30 días', 'Bs 50']], more: 'Ver las 6 líneas', amount: '3.780,00', calc: 'Calculado: base Bs 3.500 y 5 clientas nuevas. Puedes cambiarlo.', file: 'comprobante-paula.jpg' },
} : { GR: { who: 'Gabriela Rojas', sub: 'Nutricionista · Noviembre de 2026', total: 'Bs 450', what: '9 evaluaciones × Bs 50 (1 no vino)', rows: [['leaf', 'Carla Mendoza', 'mar 3 nov'], ['leaf', 'Mariana Quiroga · no vino', 'jue 5 nov'], ['leaf', 'Valeria Quiroga', 'lun 9 nov']], more: 'Ver las 9 evaluaciones', amount: '450,00', calc: 'Calculado: 9 evaluaciones × Bs 50. Puedes cambiarlo.', file: 'comprobante-gabriela.jpg' } };
const pagoDe = (o) => PAGO[o.who] || PAGO.GR;
const payForm = (o = {}) => { const g = pagoDe(o); return [h('div', 'display:flex;flex-direction:column;gap:2px', tx('etiqueta', 'Lo que se le debe'), tx('cifra-grande', g.total), tx('secundario', g.what)),
  P.rows(g.rows.map(([ic, n, d]) => ({ icon: ic, title: n, sub: d, pad: 6 }))), g.more && linkBtn(g.more, { style: 'enlace-secundario' }),
  qr(g.who, { compact: true, ...o.qr }),
  (ctx) => h('div', `display:grid;grid-template-columns:${ctx.wide ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr'};gap:10px`, S.field({ label: 'Monto', value: o.badAmount ? '450' : g.amount, error: o.amountErr }), S.field({ label: 'Fecha', value: o.date || (MARCA ? '17/12/2026' : '27/11/2026'), icon: 'cal', error: o.dateErr })),
  !o.amountErr && tx('secundario', g.calc),
  receiptField({ file: g.file, ...o.receipt }), o.fail && P.note('alert', o.fail, { danger: true }),
  acts(act(`Pagar ${g.total}`, { kind: o.off ? 'off' : 'solid' })), tx('secundario', `${g.who.split(' ')[0]} recibe un aviso y lo ve en Mis pagos.`)]; };
const monthBoard = (id, title, o = {}) => page({ id, title: `Sueldos · ${title}`, section: SECTION, lot: 15, group: 'Dinero', page: 'Sueldos', branch: 'Todo el estudio', sideW: 440, fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces,
  head: PHEAD, top: [TABS(0), monthBar(o.mes)], main: o.main || [summary(o), staffTable(o)],
  side: o.pay && [panel([h('div', 'display:flex;align-items:center;gap:10px', h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', `Pagar a ${pagoDe(o.pay).who}`), tx('secundario', pagoDe(o.pay).sub)), close()), payForm(o.pay)])],
  phoneHead: o.pay ? { title: `Pagar a ${pagoDe(o.pay).who}`, sub: pagoDe(o.pay).sub, back: 'Sueldos', backHref: 'RW-sueldos-personal-cel.dc.html' } : undefined, tab: o.pay ? false : undefined, phoneTop: o.pay ? [] : undefined, phoneMain: o.pay ? payForm(o.pay) : undefined, over: o.over });

// --- other period: statements to approve --------------------------------------------------------------------------------------------
const statement = (o = {}) => (ctx) => P.card([h('div', 'display:flex;align-items:flex-start;gap:12px', P.avatar(o.ini || 'DO'), h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', o.name || 'Daniela Ortiz'), tx('secundario', o.sub || 'Instructora · Del dom 1 nov al jue 26 nov')), tx('cifra', o.total || 'Bs 1.534,90')),
  // On the phone both lists are flat: the second one starts on the last line of the first.
  h('div', `display:flex;flex-direction:column;gap:${MARCA && !ctx.wide ? 0 : 10}px`, S.facts(o.lines || [['Clases dictadas (22 × Bs 65,00)', 'Bs 1.430'], ['Comisiones de primer plan (2)', 'Bs 104,90']]),
    o.open && P.rows(o.open.map(([n, v]) => ({ title: n, right: v, pad: 6 })), MARCA && !ctx.wide ? 'margin-top:-1px;' : '')),
  linkBtn(o.open ? 'Ocultar las líneas' : o.more || 'Ver las 24 líneas', { style: 'enlace-secundario' }),
  o.wait ? P.note('clock', o.wait) : act(`Aprobar ${o.total || 'Bs 1.534,90'}`, { href: 'RW-sueldos-aprobar.dc.html' })({ wide: true })], 'display:flex;flex-direction:column;gap:10px;padding:16px');
const PAULA = { ini: 'PR', name: 'Paula Rivas', sub: 'Coordinadora · Noviembre de 2026', total: 'Bs 3.780', lines: [['Base mensual', 'Bs 3.500'], ['Clientas nuevas (4 × Bs 50 · 1 × Bs 80)', 'Bs 280']], more: 'Ver las 6 líneas', wait: 'Su bono espera las renovaciones: se aprueba desde el 8 de diciembre.' };
const OHEAD = (form) => ({ title: 'Sueldos', sub: 'Todo el estudio · instructoras y coordinadora, con las tarifas vigentes.', actions: [act('Volver a calcular', { icon: 'refresh', kind: form || MARCA ? 'outline' : 'solid' })] });
const range = (o = {}) => (ctx) => h('div', `display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap`, enlaceCab('Volver al mes', 'RW-sueldos-personal.dc.html'), h('span', 'flex:1'), h('div', `display:grid;grid-template-columns:repeat(2,minmax(0,${ctx.wide ? '180px' : '1fr'}));gap:10px;${ctx.wide ? '' : 'width:100%'}`, S.field({ label: 'Desde', value: o.from || '01/11/2026', icon: 'cal' }), S.field({ label: 'Hasta', value: o.to || '26/11/2026', icon: 'cal', error: o.rangeErr })));
const otherBoard = (id, title, o = {}) => page({ id, title: `Sueldos · otro período · ${title}`, section: SECTION, lot: 15, group: 'Dinero', page: 'Sueldos', branch: 'Todo el estudio', layout: o.layout || 'half', fixed: !!o.over, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: OHEAD(o.over), top: [TABS(0), o.pick || range(o), o.note], main: o.main || [statement(o.a)], side: o.side === undefined ? [statement(PAULA)] : o.side, over: o.over });
const approve = (o = {}) => dialog({ w: 560, title: `¿Aprobar ${o.total || 'Bs 1.534,90'} a ${o.who || 'Daniela Ortiz'} ${(o.period || 'Del dom 1 nov al jue 26 nov').replace('Del', 'del')}?`, body: [qr(o.who || 'Daniela Ortiz', { noFlag: true }), S.facts([['Período', o.period || 'Del dom 1 nov al jue 26 nov'], ['Líneas', o.lines || '24 líneas'], ['Se registra', 'Pago de sueldo con fecha de hoy']]), tx('secundario', 'Después de aprobarlo ya no cambia aunque vuelvas a calcular.'), receiptField({ verb: 'aprobar', file: o.who && 'transferencia-andrea.jpg', ...o.receipt }), tx('secundario', 'La instructora lo ve en su app.'), o.fail && P.note('alert', o.fail, { danger: true })], actions: [act(`Aprobar ${o.total || 'Bs 1.534,90'}`, { kind: o.off ? 'off' : 'solid' }), act('Volver', { kind: 'outline' })] });

// --- paid register («Pagados») -------------------------------------------------------------------------------------------------------
const PAID = [['DO', 'Daniela Ortiz', 'Bs 1.534,90', 'vie 27 nov', 'Ver'], ['LC', 'Lorena Choque', 'Bs 975', 'mié 25 nov', 'Ver'], ['PR', 'Paula Rivas', 'Bs 3.500', 'mié 28 oct', 'Adjuntar']];
const paidTable = (list = PAID) => table({ cols: [{ label: 'Persona', w: 'minmax(0,1.5fr)' }, { label: 'Monto', w: '140px', align: 'right' }, { label: 'Fecha', w: '140px', sorted: 'desc' }, { label: 'Comprobante', w: '140px', align: MARCA ? 'right' : undefined, sortable: false }],
  rows: list.map(() => ''), tableRow: (i) => { const p = list[i]; return [person(p[0], p[1]), cell(p[2], 'titulo-lista', 'text-align:right'), cell(p[3]), alBorde(linkBtn(p[4], { style: 'enlace-secundario', href: p[4] === 'Ver' ? 'RW-sueldos-comprobante.dc.html' : 'RW-sueldos-editar-sin-comprobante.dc.html' }))]; },
  phone: (i) => { const p = list[i]; return { initials: p[0], title: p[1], sub: p[3], amount: p[2], after: W.alFinal(linkBtn(p[4], { center: MARCA || false, style: 'enlace-secundario' })) }; } });
const regForm = (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }),
  o.people === 'busy' ? h('div', { style: 'display:flex;flex-direction:column;gap:6px', role: 'status' }, tx('compacto-600', 'Persona'), tx('compacto', 'Cargando al personal…'), S.bone('100%', 52, 14))
    : o.people === 'error' ? [tx('compacto-600', 'Persona'), P.note('alert', 'No pudimos cargar al personal', { danger: true })]
      : S.field({ label: 'Persona', value: o.who === '' ? '' : o.who || 'Daniela Ortiz', placeholder: 'Elige a una persona', right: 'down', error: o.whoErr }),
  o.who !== '' && o.people === undefined && qr(o.who || 'Daniela Ortiz', o.qr || {}),
  S.field({ label: 'Monto', value: o.amount ?? '1.534,90', placeholder: 'Ej.: 3.500,00', error: o.amountErr }),
  S.field({ label: 'Fecha', value: o.date ?? '27/11/2026', placeholder: 'dd/mm/aaaa', icon: 'cal', error: o.dateErr }),
  receiptField(o.receipt || {}), o.edit && tx('secundario', 'Cambiarlo guarda el anterior en el registro.'), !o.edit && tx('secundario', 'La instructora lo ve en su app.'),
  o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar', { kind: o.off ? 'off' : 'solid' }))];
const paidBoard = (id, title, o = {}) => page({ id, title: `Sueldos · pagados · ${title}`, section: SECTION, lot: 15, group: 'Dinero', page: 'Sueldos', branch: 'Todo el estudio', fixed: !!o.over || !!o.form, phoneFixed: o.form && !o.over ? false : undefined, laptopH: o.form ? 1240 : undefined, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Sueldos', sub: 'Todo el estudio · solo registra que el pago se hizo, no cómo se calculó.', actions: [act('Registrar pago', { icon: 'plus', kind: o.form ? 'outline' : 'solid', href: 'RW-sueldos-registrar-qr.dc.html' })] },
  top: [TABS(1), P.select(o.personFilter || 'Persona: Todos', 'user')], main: o.main || [paidTable(o.list), pager('Mostrando 1–3 de 3 pagos · página 1 de 1')],
  phoneHead: o.form ? { title: o.form.edit ? 'Editar pago' : 'Registrar pago', back: 'Sueldos', backHref: 'RW-sueldos-pagados-cel.dc.html' } : undefined, tab: o.form ? false : undefined, phoneTop: o.form ? [] : undefined, phoneMain: o.form ? regForm(o.form) : undefined,
  over: (o.form || o.over) && ((ctx) => W.R([o.form && ctx.wide && drawer({ title: o.form.edit ? 'Editar pago' : 'Registrar pago', body: regForm(o.form), w: 520 }), o.over], ctx)) });
const qrBig = (ctx) => [h('div', { style: `position:absolute;inset:0;background:${MARCA ? 'rgba(74,74,74,.8)' : 'rgba(60,40,38,.72)'}`, 'data-c': 'velo' }), h('div', `position:absolute;left:0;right:0;top:${ctx.wide ? 100 : 120}px;display:flex;justify-content:center`, P.card([h('div', 'display:flex;align-items:center;gap:10px', h('div', 'flex:1;display:flex;flex-direction:column', tx('titulo-bloque', 'QR de cobro de Daniela Ortiz'), tx('secundario', 'Vale hasta el jue 31 dic')), close('RW-sueldos-listos.dc.html')), h('span', `width:${ctx.wide ? 360 : 300}px;height:${ctx.wide ? 360 : 300}px;border-radius:16px;border:1px solid ${C.r200};display:flex;align-items:center;justify-content:center;align-self:center`, icon('qr', ctx.wide ? 240 : 200)), act('Guardar QR', { kind: 'outline', icon: 'download' })(ctx)], `width:${ctx.wide ? 440 : 350}px;display:flex;flex-direction:column;gap:14px;padding:20px`))];
const receiptBig = (ctx) => (MARCA && !ctx.wide ? h('div', `position:absolute;inset:0;background:${C.r50};display:flex;flex-direction:column;gap:12px;padding:22px 16px 34px;box-sizing:border-box`,
    h('div', 'display:flex;align-items:center;gap:8px;margin:0 -8px', h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-sueldos-personal-cel.dc.html', 'aria-label': 'Cerrar' }, icon('x', 22)), tx('titulo-fila', 'Comprobante · JPG', 'flex:1;text-align:center'), h('span', 'width:44px')),
    h('div', `flex:1;border-radius:8px;border:1px solid ${C.r400};background:${C.blanco};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px 20px;box-sizing:border-box`, RECIBO)) : receiptOscuro(ctx));
const RECIBO = [tx('titulo-bloque', 'Banco Unión'), icon('qr', 64), tx('cifra-grande', MARCA ? 'Bs 650' : 'Bs 1.534,90'), S.bone('70%', 10), S.bone('60%', 10), tx('secundario', MARCA ? 'Transferencia a Lorena Choque · mié 16 dic' : 'Transferencia a Daniela Ortiz · vie 27 nov')];
const receiptOscuro = (ctx) => [h('div', { style: `position:absolute;inset:0;background:${MARCA ? 'rgba(74,74,74,.8)' : `rgba(60,40,38,${ctx.wide ? '.72' : '.92'})`}`, 'data-c': 'velo' }), ctx.wide ? '' : h('div', `position:absolute;left:0;right:0;top:0;height:60px;display:flex;align-items:center;padding:0 12px 0 16px;background:${C.r600};color:${C.blanco}`, tx('compacto-600', 'Comprobante · JPG', 'flex:1'), h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${C.blanco}`, href: '#', 'aria-label': 'Cerrar' }, icon('x', 22))),
  h('div', `position:absolute;left:0;right:0;top:${ctx.wide ? 60 : 90}px;display:flex;flex-direction:column;align-items:center;gap:12px`, h('div', `width:${ctx.wide ? 420 : 340}px;height:${ctx.wide ? 620 : 600}px;border-radius:16px;background:${C.blanco};display:flex;flex-direction:column;align-items:center;${MARCA ? 'justify-content:center;' : ''}gap:14px;padding:36px 26px;box-sizing:border-box`, RECIBO), ctx.wide && h('div', `display:flex;align-items:center;gap:12px;color:${C.blanco}`, tx('compacto-600', 'Comprobante · JPG'), h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};color:${C.r600};display:inline-flex;align-items:center;justify-content:center`, href: '#', 'aria-label': 'Cerrar' }, icon('x', 20))))];
const dayPicker = (week) => (ctx) => { const pasos = [h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': week ? 'Semana anterior' : 'Día anterior' }, icon('back', 18)), tx('titulo-lista', MARCA && !ctx.wide ? (week ? 'Lun 23 – dom 29 nov' : 'Lun 23 nov') : week ? 'Semana del lun 23 al dom 29 nov de 2026' : 'Lunes 23 de noviembre de 2026', MARCA && !ctx.wide ? 'flex:1;text-align:center' : ''), h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': week ? 'Semana siguiente' : 'Día siguiente' }, icon('chev', 18))];
  return MARCA && !ctx.wide ? [enlaceCab('Volver al mes', 'RW-sueldos-personal-cel.dc.html'), h('div', 'display:flex;align-items:center;gap:10px', pasos)]
    : h('div', 'display:flex;align-items:center;gap:10px;flex-wrap:wrap', enlaceCab('Volver al mes', 'RW-sueldos-personal.dc.html'), h('span', 'flex:1'), pasos); };

const SEMANA = { sub: 'Instructora · Semana del lun 7 al dom 13 dic', total: 'Bs 650', lines: [['Clases dictadas (10 × Bs 65,00)', 'Bs 650'], ['Período de pago', 'Semanal']], more: 'Ver las 10 líneas' };
const QUINCENA = { ini: 'AS', name: 'Andrea Suárez', sub: 'Instructora · Quincena del 1 al 15 dic', total: 'Bs 1.235', lines: [['Clases dictadas (19 × Bs 65,00)', 'Bs 1.235'], ['Período de pago', 'Quincenal']], more: 'Ver las 19 líneas', wait: 'Falta guardar la asistencia de Reformer del mar 15 dic, 19:00: se aprueba cuando se guarde.' };
const ES_PERIODO = { section: SECTION, lot: 15, group: 'Dinero', page: 'Sueldos', branch: 'Todo el estudio', sideW: 440, head: PHEAD, top: [TABS(0), monthBar()] };
const panelPago = () => [panel([h('div', 'display:flex;align-items:center;gap:10px', h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', 'Pagar a Gabriela Rojas'), tx('secundario', PAGO.GR.sub)), close()), payForm()])];

module.exports = [
  // The month.
  ...monthBoard('RW-sueldos-personal', 'personal del mes', { phoneCovers: A(40) }),
  ...monthBoard('RW-sueldos-personal-sin-comprobante', 'fila pagada sin comprobante', { list: MARCA ? [...STAFF.slice(0, 8), [...STAFF[8].slice(0, 8), 'none']] : [STAFF[0], [...STAFF[1].slice(0, 8), 'none'], ...STAFF.slice(2)], covers: G(41) }),
  ...monthBoard('RW-sueldos-personal-nutricionista', 'pagar a la nutricionista', { sel: MARCA ? 3 : 2, pay: {}, phoneCovers: G(42) }),
  ...monthBoard('RW-sueldos-pagar-avisar', 'pagar · avisar que el QR tiene un problema', { sel: MARCA ? 3 : 2, pay: { qr: { flagForm: true } }, covers: G(43) }),
  ...monthBoard('RW-sueldos-pagar-avisar-error', 'pagar · error al avisar', { sel: MARCA ? 3 : 2, pay: { qr: { flagForm: true, flagError: true } }, covers: A(39) }),
  ...monthBoard('RW-sueldos-pagar-qr-cargando', 'pagar · QR cargando', { sel: MARCA ? 3 : 2, pay: { qr: { loading: true } }, covers: G(44) }),
  ...monthBoard('RW-sueldos-pagar-qr-error', 'pagar · QR que no cargó', { sel: MARCA ? 3 : 2, pay: { qr: { error: true } }, covers: A(38) }),
  ...monthBoard('RW-sueldos-pagar-errores', 'pagar · errores de validación', { sel: MARCA ? 3 : 2, pay: { badAmount: true, amountErr: 'Escribe un monto como 450,00.', date: MARCA ? '30/12/2026' : '30/11/2026', dateErr: 'La fecha no puede ser posterior a hoy.' }, covers: A(35) }),
  ...monthBoard('RW-sueldos-pagar-rechazo', 'pagar · rechazo del servidor', { sel: MARCA ? 5 : 4, pay: { who: MARCA && 'PR', fail: `Todavía no se puede pagar: su sueldo se paga desde el ${MARCA ? '8 ene' : '8 dic'}.` }, covers: A(36) }),
  ...monthBoard('RW-sueldos-pagar-generico', 'pagar · rechazos genéricos', { sel: MARCA ? 3 : 2, pay: { fail: 'No tienes permiso para hacer este cambio.' }, covers: G(46) }),
  ...monthBoard('RW-sueldos-pagar-subiendo', 'pagar · comprobante subiéndose', { sel: MARCA ? 3 : 2, pay: { receipt: { uploading: true }, off: true }, covers: A(37) }),
  ...monthBoard('RW-sueldos-pagar-comprobante-error', 'pagar · comprobante que no se subió', { sel: MARCA ? 3 : 2, pay: { receipt: { error: 'La imagen pesa más de 10 MB.' }, off: true }, covers: G(45) }),
  ...monthBoard('RW-sueldos-personal-pagado', 'después de pagar', { list: MARCA ? [...STAFF.slice(0, 3), [...STAFF[3].slice(0, 5), 'Pagado el jue 17 dic', 'outline', 'Listo', 'receipt'], ...STAFF.slice(4)] : [STAFF[0], STAFF[1], [...STAFF[2].slice(0, 5), 'Pagado el vie 27 nov', 'outline', 'Listo', 'receipt'], ...STAFF.slice(3)], due: MARCA ? 'Bs 830' : 'Bs 4.230', dueN: MARCA ? '3 personas' : '2 personas', paid: MARCA ? 'Bs 700' : 'Bs 1.425', paidN: '2 personas', over: toast(`Pagaste ${MARCA ? 'Bs 50' : 'Bs 450'} a Gabriela Rojas. Le avisamos y ya lo ve en Mis pagos.`) }),
  ...monthBoard('RW-sueldos-cargando', 'cargando', { covers: A(32), main: [W.skelTiles(3), W.skelList(5)] }),
  ...monthBoard('RW-sueldos-error', 'error al cargar', { covers: A(33), main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los sueldos.', retry: 'Reintentar' })) }),
  ...monthBoard('RW-sueldos-mes-vacio', 'mes sin nadie', { mes: MARCA ? 'Enero de 2027' : undefined, covers: A(34), main: box(S.empty({ fig: 'side.png', title: `${MARCA ? 'Enero de 2027' : 'Diciembre de 2026'}: nadie tiene un sueldo por pagar ni pagado.` })) }),
  ...monthBoard('RW-sueldos-comprobante', 'comprobante del sueldo', { over: receiptBig }),
  // Other period.
  ...otherBoard('RW-sueldos-listos', 'uno para aprobar', {}),
  ...otherBoard('RW-sueldos-lineas', 'líneas abiertas', { main: [statement({ ...PAULA, open: [['Base', 'Bs 3.500'], ['Sofía Guzmán · 8 clases · 30 días', 'Bs 50'], ['Rocío Vargas · 4 clases · 30 días', 'Bs 50'], ['Valeria Quiroga · 8 clases · 30 días', 'Bs 50'], ['Carla Mendoza · Trimestral 24 clases · 90 días', 'Bs 80'], ['Elena Paredes · 12 clases · 30 días', 'Bs 50']] })], side: [] }),
  ...otherBoard('RW-sueldos-aprobar', 'aprobar con comprobante', { over: approve() }),
  ...otherBoard('RW-sueldos-aprobar-sin-comprobante', 'aprobar sin comprobante', { over: approve({ receipt: { empty: true }, off: true }) }),
  ...otherBoard('RW-sueldos-aprobar-rechazo', 'aprobar · rechazo en el diálogo', { over: approve({ fail: 'Sube el comprobante para aprobar el pago.' }), covers: A(47) }),
  ...otherBoard('RW-sueldos-aprobado', 'después de aprobar', { main: [statement(PAULA)], side: [], over: toast('Aprobamos Bs 1.534,90 a Daniela Ortiz con su comprobante. Quedó en Pagados y Daniela lo verá en su app.') }),
  ...otherBoard('RW-sueldos-otro-periodo', 'todo aprobado', { to: '19/11/2026', main: [P.note('check', 'Del dom 1 nov al jue 19 nov: todos los sueldos están aprobados. Están en <b style="font-weight:600">Pagados</b>.')], side: [] }),
  ...otherBoard('RW-sueldos-hasta-hoy', 'tarjeta que todavía no se puede aprobar', { to: '30/11/2026', a: { wait: 'El rango llega hasta el 30 de noviembre: se aprueba desde el 1 de diciembre.' }, covers: G(48) }),
  ...otherBoard('RW-sueldos-periodo-cargando', 'cargando', { main: [W.skelList(3)], side: [], covers: A(41) }),
  ...otherBoard('RW-sueldos-periodo-error', 'error al cargar', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los pagos.', retry: 'Reintentar' })), side: [], covers: A(42) }),
  ...otherBoard('RW-sueldos-periodo-vacio', 'sin pagos calculados', { from: '01/12/2026', to: '05/12/2026', main: box(S.empty({ fig: 'side.png', title: 'Del mar 1 dic al sáb 5 dic: sin pagos calculados.' })), side: [], covers: A(43) }),
  ...otherBoard('RW-sueldos-periodo-fechas', 'fechas al revés', { from: '26/11/2026', to: '01/11/2026', rangeErr: 'La fecha final no puede ser anterior a la inicial.', main: [], side: [], covers: A(44) }),
  ...otherBoard('RW-sueldos-recalculado', 'aviso tras volver a calcular', { over: toast('Del dom 1 nov al jue 26 nov: cambió 1 sueldo: Daniela Ortiz pasó de Bs 1.469,90 a Bs 1.534,90.'), covers: A(45) }),
  ...otherBoard('RW-sueldos-recalcular-error', 'error al volver a calcular', { note: P.note('alert', 'No pudimos calcular el período.', { danger: true }), covers: A(46) }),
  ...otherBoard('RW-sueldos-dia', 'un día abierto por dirección', { pick: dayPicker(false), main: [statement({ sub: 'Instructora · Lunes 23 de noviembre', total: 'Bs 195', lines: [['Clases dictadas (3 × Bs 65,00)', 'Bs 195']], more: 'Ver las 3 líneas' })], side: [], covers: G(49) }),
  ...otherBoard('RW-sueldos-semana', 'una semana abierta por dirección', { pick: dayPicker(true), main: [statement({ sub: 'Instructora · Semana del lun 23 al dom 29 nov', total: 'Bs 650', lines: [['Clases dictadas (10 × Bs 65,00)', 'Bs 650']], more: 'Ver las 10 líneas' })], side: [] }),
  ...otherBoard('RW-sueldos-qr-ampliado', 'QR de cobro ampliado', { over: qrBig }),
  // Paid register.
  ...paidBoard('RW-sueldos-pagados', 'lista', { phoneReplaces: ['RW-sueldos-pagados-420.dc.html'] }),
  ...paidBoard('RW-sueldos-pagados-cargando', 'cargando', { main: [W.skelList(4)], covers: A(48) }),
  ...paidBoard('RW-sueldos-pagados-error', 'error al cargar', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar la nómina.', retry: 'Reintentar' })), covers: A(49) }),
  ...paidBoard('RW-sueldos-pagados-vacio', 'persona sin pagos', { personFilter: 'Persona: Gabriela Rojas', main: box(S.empty({ fig: 'side.png', title: 'No hay pagos registrados para esta persona.' })), covers: A(50) }),
  ...paidBoard('RW-sueldos-pagados-registrado', 'aviso tras registrar', { over: toast('Pago de Bs 1.534,90 a Daniela Ortiz registrado.'), covers: A(51) }),
  ...paidBoard('RW-sueldos-registrar-qr', 'registrar pago con QR', { form: {}, phoneReplaces: ['RW-sueldos-registrar-420.dc.html'] }),
  ...paidBoard('RW-sueldos-registrar-errores', 'registrar · faltan datos', { form: { summary: 'Faltan 3 datos para guardar', who: '', whoErr: 'Elige a quién le pagaste.', amount: '', amountErr: 'Escribe un monto como 3.500,00.', date: '', dateErr: 'Elige la fecha del pago.' } }),
  ...paidBoard('RW-sueldos-qr-avisar', 'registrar · avisar que el QR tiene un problema', { form: { qr: { flagForm: true } } }),
  ...paidBoard('RW-sueldos-registrar', 'registrar · le avisaste del problema', { form: { qr: { flagged: true }, amount: '', date: '', receipt: { empty: true }, off: true } }),
  ...paidBoard('RW-sueldos-registrar-personas', 'registrar · personal cargando', { form: { people: 'busy', amount: '', date: '', receipt: { empty: true }, off: MARCA }, covers: A(52) }),
  ...paidBoard('RW-sueldos-registrar-rechazo', 'registrar · rechazo del servidor', { form: { fail: 'Esta persona ya no está en el personal. Elige otra.' }, covers: A(53) }),
  ...paidBoard('RW-sueldos-editar', 'editar pago sin QR de cobro', { form: { edit: true, who: 'Paula Rivas', qr: { none: true }, amount: '3.500,00', date: '28/10/2026', receipt: { file: 'transferencia-paula.jpg' } } }),
  ...paidBoard('RW-sueldos-editar-sin-comprobante', 'editar · pago antiguo sin comprobante', { form: { edit: true, who: 'Paula Rivas', qr: { none: true }, amount: '3.500,00', date: '28/10/2026', receipt: { empty: true }, off: true }, covers: G(47) }),
  // By period (follow-up 339) and what the code refuses while an attendance is missing.
  ...(MARCA ? [
    ...page({ ...ES_PERIODO, id: 'RW-sueldos-por-periodo', title: 'Sueldos · por período', main: [summary({ paid: 'Bs 1.065', paidN: '3 personas', enCurso: 5 }), staffTable({ list: POR_PERIODO, sel: 3, pay: true })], side: panelPago(), phoneMain: [summary({ paid: 'Bs 1.065', paidN: '3 personas', enCurso: 5 }), staffTable({ list: POR_PERIODO })] }),
    ...page({ ...ES_PERIODO, only: 'phone', id: 'RW-sueldos-por-periodo-nutricionista', title: 'Sueldos · por período · pagar una evaluación', phoneHead: { title: 'Pagar a Gabriela Rojas', sub: PAGO.GR.sub, back: 'Sueldos', backHref: 'RW-sueldos-por-periodo-cel.dc.html' }, tab: false, phoneTop: [], phoneMain: payForm() }),
    ...monthBoard('RW-sueldos-asistencia-en-revision', 'período con una asistencia en revisión', { list: [STAFF[0], [...STAFF[1].slice(0, 5), 'Asistencia en revisión', 'outline', 'Listo', 'later'], ...STAFF.slice(2)] }),
    ...otherBoard('RW-sueldos-periodo-falta-asistencia', 'falta guardar una asistencia', { from: '01/12/2026', to: '16/12/2026', main: [statement(SEMANA)], side: [statement(QUINCENA)] }),
    ...otherBoard('RW-sueldos-aprobar-falta-asistencia', 'aprobar · clases sin asistencia', { from: '01/12/2026', to: '16/12/2026', main: [statement(SEMANA)], side: [statement({ ...QUINCENA, wait: undefined })],
      over: approve({ who: 'Andrea Suárez', total: 'Bs 1.235', period: 'Del mar 1 dic al mar 15 dic', lines: '19 líneas', fail: 'Andrea tiene clases sin asistencia. Vuelve a calcular cuando la tome.' }) }),
  ] : []),
];
