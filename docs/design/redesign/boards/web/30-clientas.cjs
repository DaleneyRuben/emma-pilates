// Batch 13 · Clientas (apps/admin-web/src/people/clients/, people/contact-alerts/, oversight/freezes/): every client as rows with
// the client's file beside the list (day-to-day page, owner's decision 3), the file's tabs and actions, closed accounts that still
// get promotions, «Para contactar» and «Pausas». The Coordinator's file has no «Pagos» tab, no «¿Cómo nos conociste?» and
// no actions.
const W = require('./00-piezas.cjs');
const M = require('./01-muestra.cjs');
const { MARCA, P, S, C, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, toast, search, filters, pager } = W;

const PIEZA = require('./02-piezas-marca.cjs');
const SECTION = 'Clientas';
const A = (...n) => n.map((x) => `W-A-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const box = (x) => [P.card(x, 'padding:8px 16px')];
// «Avísame» follows «Todas» (338b): who asked to hear when the presale starts.
const FILTERS = ['Todas · 48', ...(MARCA ? ['Avísame · 3'] : []), 'Por vencer · 4', 'Sin reservar · 6', 'Con plan', 'Sin plan', 'Plan vencido', 'Fundadoras', 'Cuenta cerrada'];
const cliRow = (c, sel, wide) => ({ initials: c[0], title: c[1], sub: c[2], sub2: c[3], [wide ? 'pill' : 'pillBelow']: [c[4], c[5]], sel, href: wide ? 'RW-clientas-ficha.dc.html' : 'RW-clientas-ficha-cel.dc.html' });
const list = (selName, rows) => (ctx) => P.rows((rows || M.CLIENTS).map((c) => cliRow(c, ctx.wide && c[1] === selName, ctx.wide)));
// On the laptop the list is a table with every column of client-columns.tsx, in its order and with its words (owner, 2026-12-22). It has
// no sort icons: the web lists the clients by name and does not sort. With a file open beside it the list stays as rows.
// name → [founder number, e-mail, phone, plan, le quedan, vence, última clase, invitada por, estado, { soon, starts }]
const DATOS = {
  'Carla Mendoza': [7, 'carla.mendoza@gmail.com', '🇧🇴 +591 70000003', 'Trimestral 24 clases', '18 de 24', 'lun 8 feb', 'mar 24 nov', '—', 'Activa'],
  'Elena Paredes': [null, 'elena.paredes@gmail.com', '🇧🇴 +591 70045678', '12 clases', '9 de 12', 'mié 16 dic', '—', '—', 'Activa'],
  'Fabiola Torrez': [null, 'fabiola.torrez@gmail.com', '🇧🇴 +591 70000027', 'Sin plan', '—', '—', '—', 'Lucía Fernández', 'Sin plan'],
  'Isabel Arce': [12, 'isabel.arce@gmail.com', '🇧🇴 +591 70000013', '12 clases', '11 de 12', 'mar 22 dic', 'lun 23 nov', '—', 'Activa'],
  'Lucía Fernández': [5, 'lucia.fernandez@gmail.com', '🇧🇴 +591 70000008', '12 clases', '2 de 12', 'lun 30 nov', 'mié 25 nov', '—', 'Activa', { soon: true }],
  'Mariana Quiroga': [3, 'mariana.quiroga@gmail.com', '🇧🇴 +591 70123456', '8 clases', '5 de 8 + 1', 'vie 4 dic', 'mar 24 nov', 'Daniela Ortiz', 'Activa'],
  'Rocío Vargas': [null, 'rocio.vargas@gmail.com', '🇧🇴 +591 70000005', 'Vencido', '—', 'Venció el vie 20 nov', 'jue 19 nov', '—', 'Plan vencido'],
  'Sofía Guzmán': [18, 'sofia.guzman@gmail.com', '🇧🇴 +591 70000019', '8 clases', '6 de 8', 'lun 14 dic', 'mié 25 nov', 'Carla Mendoza', 'Activa'],
  'Gilian Torres': [null, 'gilian.torres@gmail.com', '🇧🇴 +591 70000021', 'Sin plan', '—', '—', '—', '—', 'Sin plan'],
  'Natalia Vaca': [null, 'natalia.vaca@gmail.com', '🇧🇴 +591 70000034', 'Sin plan', '—', '—', '—', '—', 'Sin plan'],
  'Jimena Soria': [null, 'jimena.soria@gmail.com', 'Sin celular', 'Sin plan', '—', '—', '—', '—', 'Sin plan'],
  'Teresa Rojas': [26, 'teresa.rojas@gmail.com', '🇧🇴 +591 70000052', '12 clases', '7 de 12', 'mar 15 dic', 'jue 26 nov', '—', 'Activa'],
  'Valeria Quiroga': [9, 'valeria.quiroga@gmail.com', '🇧🇴 +591 70011001', '8 clases', '5 de 8', 'vie 18 dic', 'mié 25 nov', '—', 'Activa'],
  'Verónica Paz': [31, 'veronica.paz@gmail.com', '🇧🇴 +591 70000063', '8 clases', '3 de 8', 'jue 10 dic', 'mar 24 nov', '—', 'Activa'],
  // Long values, and what the short sample does not show: a plan that has not started, no usable phone.
  'Ana Sofía Montaño': [null, 'anasofia@gmail.com', 'Celular incompleto', '4 clases', '1 de 4', 'dom 29 nov', 'jue 26 nov', 'Carla Mendoza', 'Activa', { soon: true }],
  'María Fernanda de los Ángeles Gutiérrez Villarroel': [21, 'maria.fernanda.delosangeles.gutierrez@universidadcatolica.example.com', '🇧🇴 +591 70000041', 'Trimestral 24 clases', '24 de 24 + 10', 'vie 26 feb', '—', 'Alejandra Valentina Montenegro Castellanos', 'Activa', { starts: 'sáb 28 nov' }],
  'Andrea Rocha': [null, 'andrea.rocha@gmail.com', '🇧🇴 +591 70066006', '12 clases', '9 de 12', 'jue 14 ene', 'lun 16 nov', '—', 'En pausa'],
  'Rosa Medina': [null, 'rosa.medina@gmail.com', 'Sin teléfono', 'Vencido', '—', 'Venció el mié 30 sep', 'mar 29 sep', '—', 'Plan vencido'],
};
const filas = (...list) => list.map((n) => (Array.isArray(n) ? n : M.CLIENTS.find((c) => c[1] === n)));
const LARGOS = filas(['AM', 'Ana Sofía Montaño'], 'Carla Mendoza', 'Elena Paredes', 'Isabel Arce', 'Lucía Fernández', ['MG', 'María Fernanda de los Ángeles Gutiérrez Villarroel'], 'Rocío Vargas', ['RM', 'Rosa Medina']);
// Under «Fundadoras» the numbers show, so the laptop lists only founders.
const FUNDADORAS = { wideRows: filas('Carla Mendoza', 'Isabel Arce', 'Lucía Fernández', 'Mariana Quiroga', 'Sofía Guzmán', ['TR', 'Teresa Rojas'], ['VQ', 'Valeria Quiroga'], ['VP', 'Verónica Paz']), widePager: 'Mostrando 8 de 48 clientas · página 1 de 4' };
const contacto = (mail, phone) => h('span', 'display:flex;flex-direction:column;gap:1px;min-width:0', tx('secundario', mail, 'overflow-wrap:anywhere'), tx('secundario', phone, 'white-space:nowrap'));
const quien = (ini, name, lines, href) => h('span', 'display:flex;align-items:center;gap:10px;min-width:0', P.avatar(ini), h('span', 'display:flex;flex-direction:column;gap:1px;min-width:0', href ? h('a', { style: 'color:inherit;text-decoration:none', href }, tx('compacto-600', name)) : tx('compacto-600', name), lines.map((l) => tx('secundario', l))));
const COLS = [['Clienta', 'minmax(0,1.5fr)'], ['Contacto', 'minmax(0,1.6fr)'], ['Plan', '126px'], ['Le quedan', '88px'], ['Vence', '84px'], ['Última clase', '90px'], ['Invitada por', 'minmax(0,.9fr)'], ['Estado', '92px']].map(([label, w]) => ({ label, w, sortable: false }));
const listTable = (rows = M.CLIENTS) => W.table({ cols: /^Pidió aviso/.test(rows[0][3]) ? COLS.map((c, k) => (k ? c : { ...c, w: '224px' })) : COLS, rows: rows.map(() => ''), phone: (i) => cliRow(rows[i], false, false),
  tableRow: (i) => { const c = rows[i]; const [n, mail, phone, plan, left, ends, last, by, state, x = {}] = DATOS[c[1]]; const aviso = /^Pidió aviso/.test(c[3]);
    return [quien(c[0], c[1], [n && `Fundadora n.º ${n}`, aviso && c[3]].filter(Boolean), 'RW-clientas-ficha.dc.html'), contacto(mail, aviso ? c[2] : phone), x.starts ? h('span', 'display:flex;flex-direction:column;gap:1px', W.cell(plan), tx('secundario', `Empieza el ${x.starts}`)) : W.cell(plan), W.cell(left), x.soon ? h('span', '', P.pill(ends, 'solid')) : W.cell(ends), W.cell(last), W.cell(by), h('span', '', P.pill(state))]; } });
const stats = (vals = [['Clientas', '48', '41 con plan activo'], ['Por vencer', '4', 'en los próximos 3 días'], ['Sin reservar', '6', 'con plan y sin clase']]) => (ctx) => h('div', `display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${ctx.wide ? 16 : 8}px`, vals.map(([l, n, s]) => P.card([tx('etiqueta', l, 'font-size:11px'), tx(ctx.wide ? 'cifra-grande' : 'cifra', n, MARCA && !ctx.wide ? 'margin-top:auto' : ''), ctx.wide && tx('secundario', s)], 'display:flex;flex-direction:column;gap:4px;padding:14px')));
const HEAD = (o = {}) => ({ title: 'Clientas', sub: o.sub || '48 clientas · 41 con plan activo · 32 fundadoras', actions: [P.smallBtn('Exportar CSV', 'download')] });

// --- the client's file ---------------------------------------------------------------------------------------------------------------
const fileTop = (o = {}) => h('div', 'display:flex;align-items:center;gap:14px', h('span', `width:64px;height:64px;border-radius:32px;${W.INICIALES}display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tx('titulo-bloque', o.ini || 'MQ')),
  h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', o.name || 'Mariana Quiroga'), tx('secundario', o.since || 'Fundadora n.º 3 · clienta desde jue 5 nov')), o.pill !== null && P.pill(...(o.pill || ['Activa'])));
const TABS = (on, coord) => P.seg(coord ? ['Resumen', 'Reservas', 'Evaluaciones'] : ['Resumen', 'Reservas', 'Pagos', 'Evaluaciones'], on);
const plan = (o = {}) => (o.none ? S.facts([['Plan', 'Sin plan activo'], ...(o.expired ? [['Plan vencido', 'Último plan vencido el vie 13 nov.']] : [])])
  : [P.planCard({ n: 5, of: 8, ey: 'Plan actual', name: '8 clases', lines: [`Vigencia jue 5 nov – vie ${MARCA && o.frozen ? 11 : 4} dic`, 'Más 1 clase extra · Campaña de noviembre'], chev: false }),
    o.frozen && P.note('pausa', '<b style="font-weight:600">En pausa</b> del lun 30 nov al dom 6 dic. Vence ahora el vie 11 dic.'),
    o.next && S.facts([['Plan siguiente', '12 clases · empieza el sáb 12 dic']])]);
const howMet = (o = {}) => (o.howErr ? [h2('¿Cómo nos conociste?'), P.note('alert', 'No pudimos leer este dato.', { danger: true })]
  : o.howBusy ? [h2('¿Cómo nos conociste?'), h('div', { role: 'status' }, tx('compacto', 'Cargando…'), S.bone('70%', 14))]
    : o.correct ? [W.h2x('¿Cómo nos conociste?'), S.field({ label: 'Canal', value: o.correctErr ? '' : 'Una instructora', placeholder: 'Elige un canal', right: 'down', error: o.correctErr && 'Elige cómo nos conoció.' }), S.field({ label: 'Código (opcional)', value: o.correctErr ? 'MARIA2' : 'DANIELA', error: o.correctErr ? 'No encontramos ese código. Revísalo o déjalo vacío.' : o.correctFail, hint: o.correctErr || o.correctFail ? null : 'De una clienta o de una instructora. Si lo escribes, decide el canal.' }), acts(act('Guardar'), linkBtn('Cancelar'))]
      : [P.sec('¿Cómo nos conociste?', 'Corregir'), S.facts([['Canal', 'Una instructora'], ['Ella respondió', 'TikTok'], ['Código', 'DANIELA']]), tx('secundario', 'La trajo la instructora Daniela Ortiz')]);
// Follow-up 347: «Pausa por salud» is the first action, and the only one the Coordinator has.
const PAUSA_SALUD = () => act('Pausa por salud', { kind: 'outline', icon: 'pausa', href: 'RW-pausa-salud-fechas.dc.html' });
const actions = (o = {}) => [h2('Acciones'), acts(...(o.daPausa ? [PAUSA_SALUD()] : []), ...(o.pending ? [] : [act('Devolver una clase', { kind: 'outline', href: 'RW-clientas-devolver.dc.html' })]), act('Editar perfil', { kind: 'outline', icon: 'pen', href: 'RW-clientas-ficha-editar.dc.html' }), act('Cerrar cuenta', { kind: 'danger', href: 'RW-clientas-cerrar-cuenta.dc.html' }))];
const contact = (o = {}) => [h2('Contacto'), S.facts([['Correo', o.mail || 'mariana.quiroga@gmail.com'], ['Teléfono', o.phone || '🇧🇴 +591 70123456']])];
const referrals = (o = {}) => [h2('Referidos'), S.facts([['Clientas referidas', 'Ninguna todavía'], ['Código', o.code || 'MARIANA']])];
const resumen = (o = {}) => [o.banner, o.edit ? editProfile(o.edit) : contact(o), h2('Plan'), o.planHtml || plan(o), o.salud, !o.none && !o.sinClase && [h2('Próxima clase'), P.rows([{ type: 'Reformer', top: '09:00', title: 'Reformer Pilates · sáb 28 nov', sub: 'Daniela Ortiz · Sucursal Achumani', href: '#' }])], referrals(o), !o.coord && howMet(o), !o.coord && actions(o), o.coord && o.daPausa && [h2('Acciones'), acts(PAUSA_SALUD())]];
const editProfile = (e = {}) => [MARCA && W.h2x('Contacto'), e.summary && P.note('alert', e.summary, { danger: true }), S.field({ label: 'Nombre', value: e.nameErr ? '' : 'Mariana Quiroga', error: e.nameErr }), MARCA ? PIEZA.celular({ value: e.phoneErr ? '7012' : '70123456', error: e.phoneErr }) : S.field({ label: 'Celular', value: e.phoneErr ? '🇧🇴 +591 7012' : '🇧🇴 +591 70123456', error: e.phoneErr }),
  h2('Correo'), S.facts([['Correo', 'mariana.quiroga@gmail.com']]), tx('secundario', 'La clienta cambia su correo desde su app.'), e.fail && P.note('alert', e.fail, { danger: true }), acts(act('Guardar cambios'), linkBtn('Cancelar'))];
const tabError = (what) => box(S.error({ icon: 'alert', text: `No pudimos cargar ${what}.`, retry: 'Reintentar' }));
const reservas = (o = {}) => (o.error ? tabError('sus reservas') : o.empty ? [h2('Próximas'), P.note('info', 'No tiene clases reservadas.'), h2('Historial'), P.note('info', 'Todavía no tomó ninguna clase.')]
  : [h2('Próximas'), P.rows([{ type: 'Reformer', top: '09:00', title: 'Reformer Pilates · sáb 28 nov', sub: 'Daniela Ortiz · Sucursal Achumani' }, { type: 'Mat', top: '19:00', title: 'Mat Pilates · lun 30 nov', sub: 'Lorena Choque · Sucursal Achumani', pill: ['En espera'] }]), h2('Historial'), P.rows([{ type: 'Reformer', top: '18:00', title: 'Reformer Pilates · mar 24 nov', sub: 'Daniela Ortiz · Sucursal Achumani', pill: ['Asistió'] }, { type: 'Mat', top: '07:00', title: 'Mat Pilates · jue 19 nov', sub: 'Lorena Choque · Sucursal Achumani', pill: [MARCA ? 'Faltó' : 'No vino', 'danger'] }])]);
const pagos = (o = {}) => (o.error ? tabError('sus pagos') : o.empty ? [h2('Pagos'), P.note('info', 'Todavía no tiene pagos.')]
  : [h2('Pagos'), P.rows([{ icon: 'money', title: '8 clases', sub: 'jue 5 nov · 17:52 · QR', amount: 'Bs 502', pill: ['Confirmado'] }]), (ctx) => (ctx.wide ? W.pie(linkBtn('Ver en Dinero', { href: 'RW-pagos-todos.dc.html' })) : linkBtn('Ver en Dinero', { href: 'RW-pagos-todos.dc.html' }))]);
const evaluaciones = (o = {}) => (o.error ? tabError('sus evaluaciones') : o.with ? [h2('Evaluaciones'), P.rows([{ icon: 'leaf', title: 'Seguimiento', sub: 'Gabriela Rojas · mié 9 dic · 09:45', pill: ['Próxima', 'solid'] }, { icon: 'leaf', title: 'Primera evaluación', sub: 'Gabriela Rojas · lun 9 nov · 10:30' }])]
  : [h2('Evaluaciones'), P.note('info', 'Todavía no reservó ninguna evaluación.')]);
const pendingBlock = (o = {}) => P.card([h('div', 'display:flex;align-items:center;gap:8px', P.pill(o.bounced ? 'El correo rebotó' : 'Pendiente de activación', o.bounced ? 'danger' : 'solid')),
  tx('compacto', o.bounced ? 'No pudimos entregar el correo de activación a paola@exmaple.com: esa dirección no existe. Confirma el correo con la clienta y corrígelo en Editar perfil; al guardarlo le enviamos un enlace nuevo.' : 'Todavía no abrió el enlace del correo para crear su contraseña.'),
  !o.bounced && (o.check ? [P.note('alert', 'No pudimos comprobar su enlace de activación.', { danger: true }), P.smallBtn('Reintentar', 'refresh')]
    : [tx('secundario', o.expired ? 'El enlace venció el mar 24 nov.' : 'El enlace vence el jue 26 nov.'), o.sent && P.note('check', 'Enviamos un nuevo enlace de activación.'), o.fail && P.note('alert', o.fail, { danger: true }), o.wait ? [P.note('clock', 'Enviaste muchos correos en poco tiempo. Espera un momento para enviar otro; los enlaces que ya enviaste siguen sirviendo.'), tx('compacto-600', 'Podrás enviarlo en 0:42.'), h('span', { style: `display:inline-flex;align-self:flex-start;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;border:1px dashed ${C.r400};opacity:.7`, 'aria-disabled': 'true' }, tx('boton-chico', 'Reenviar enlace'))] : P.smallBtn('Reenviar enlace', 'mail')])], 'display:flex;flex-direction:column;gap:8px;padding:14px');
const PAOLA = { ini: 'PQ', name: 'Paola Quiroga', since: 'Clienta desde jue 19 nov', pill: null, mail: 'paola@example.com', phone: '🇧🇴 +591 70654321', code: 'PAOLA', none: true };
const ficha = (o = {}) => {
  const tab = o.tab || 0; const coord = !!o.coord;
  const body = o.gone ? [P.note('alert', 'Esta clienta ya no existe.', { danger: true })] : o.error ? tabError('la ficha de la clienta')
    : tab === 0 ? resumen(o) : tab === 1 ? reservas(o.tabO) : (tab === 2 && !coord) ? pagos(o.tabO) : evaluaciones(o.tabO);
  return [o.error || o.gone ? '' : fileTop(o), o.toast, o.pendingO && pendingBlock(o.pendingO), o.disabled && P.note('lock', '<b style="font-weight:600">Cuenta desactivada.</b>'), !(o.error || o.gone) && TABS(coord && tab === 3 ? 2 : tab, coord), body];
};
const board = (id, title, o = {}) => page({ id, title: `Clientas · ${title}`, section: o.section || 'Clientas · ficha', lot: 13, group: 'Clientas', page: 'Todas', branch: 'Todo el estudio', role: o.coord ? 'coord' : 'admin', sideW: 460, fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces,
  head: HEAD(o), top: [o.noStats ? '' : stats(o.stats), search('Buscar por nombre, correo o teléfono', { value: o.q }), filters(o.filters || FILTERS, o.avisame ? 1 : (o.chip || 0) + (MARCA && o.chip ? 1 : 0)), o.top],
  main: o.main || [MARCA && !o.f ? (ctx) => listTable((ctx.wide && o.wideRows) || o.rows)(ctx) : list(o.f ? (o.f.name || 'Mariana Quiroga') : null, o.rows), (ctx) => pager((ctx.wide && o.widePager) || o.pager || 'Mostrando 8 de 48 clientas · página 1 de 6')(ctx)],
  side: o.f && [panel(ficha(o.f))], phoneHead: o.f ? { title: o.f.name || 'Mariana Quiroga', back: 'Clientas', backHref: 'RW-clientas-cel.dc.html' } : undefined, tab: o.f ? false : undefined, phoneTop: o.f ? [] : undefined, phoneMain: o.f ? ficha(o.f).slice(1) : undefined, badges: o.badges, over: o.over, only: o.only });
const listBoard = (id, title, o = {}) => board(id, title, { section: 'Clientas', ...o });
const PAOLA_ROW = ['PQ', 'Paola Quiroga', 'Sin plan · pendiente de activación', 'Clienta desde jue 19 nov', 'Pendiente', 'solid'];
const closeDialog = (o = {}) => dialog({ w: 520, title: '¿Cerrar la cuenta de Mariana Quiroga?', text: 'Su plan 8 clases termina hoy, sin reembolso; pierde las 5 clases que le quedan. Se cierra su sesión en todos sus dispositivos y su correo queda libre. Se borran su nombre, correo, teléfono y foto. Sus pagos y clases se conservan sin sus datos, para la contabilidad del estudio. Esta acción no se puede deshacer.',
  body: [o.more && P.note('info', 'Se cancelan sus 2 reservas futuras y su evaluación nutricional, sin descontar nada. Sale de 1 lista de espera. Su próximo plan 12 clases, ya pagado, que empezaba el sáb 12 dic, también se cancela.'), o.blocked && [P.note(MARCA ? 'info' : 'alert', 'No se puede cerrar todavía: tiene un pago por QR en revisión.', { danger: !MARCA }), !MARCA && linkBtn('Ir a Pagos', { href: 'RW-pagos-revisar.dc.html' })], o.fail && P.note('alert', o.fail, { danger: true })],
  actions: [o.blocked && MARCA ? act('Ir a Pagos', { kind: 'outline', href: 'RW-pagos-revisar.dc.html' }) : act('Cerrar cuenta', { kind: o.blocked ? 'off' : 'danger' }), act('Volver', { kind: 'outline' })] });
const giveBack = (o = {}) => dialog({ title: '¿Registrar una clase devuelta?', text: 'La clase vuelve al plan vigente.', body: [S.field({ label: 'Clases', value: '1' }), o.fail && P.note('alert', o.fail, { danger: true })], actions: [act('Registrar devolución'), act('Volver', { kind: 'outline' })] });
// Closed accounts that still receive promotions.
const CLOSED = [['GA', 'Gabriela Antezana', 'gabriela.antezana@gmail.com · 🇧🇴 +591 70123499', 'Recibe promociones desde 02/11/2026'], ['NR', 'Natalia Ríos', 'natalia.rios@gmail.com · —', 'Recibe promociones desde 28/10/2026']];
// Same columns as closed-account-columns.tsx on the laptop.
const closedTable = (l) => W.table({ cols: [['Nombre', 'minmax(0,1.2fr)'], ['Contacto', 'minmax(0,1.4fr)'], ['Recibe promociones desde', '210px'], ['Estado', '130px'], ['', '130px']].map(([label, w]) => ({ label, w, sortable: false })), rows: l.map(() => ''),
  tableRow: (i) => { const [ini, n, c, s] = l[i]; return [quien(ini, n, []), contacto(...c.split(' · ')), W.cell(s.replace('Recibe promociones desde ', '')), h('span', '', P.pill('Cuenta cerrada')), h('span', 'justify-self:end;display:inline-flex', linkBtn('Dejar de enviar', { danger: true, style: 'enlace-secundario', href: 'RW-clientas-dejar-de-enviar.dc.html' }))]; } });
const closedRows = (l = CLOSED) => (ctx) => (MARCA && ctx.wide ? closedTable(l)(ctx) : P.rows(l.map(([i, n, c, s]) => ({ initials: i, title: n, sub: c, sub2: s, [ctx.wide ? 'pill' : 'pillBelow']: ['Cuenta cerrada'], after: W.alFinal(linkBtn('Dejar de enviar', { center: MARCA || false, danger: true, style: 'enlace-secundario', href: 'RW-clientas-dejar-de-enviar.dc.html' })) }))));
const closedMain = (o = {}) => [P.note('info', 'Exclientas que cerraron su cuenta y pidieron seguir recibiendo promociones. No tienen ficha.'), o.fail, o.empty ? box(S.empty({ fig: 'side.png', title: o.emptyTitle || 'Nadie cerró su cuenta pidiendo seguir recibiendo promociones.', text: o.emptyText })) : closedRows(o.list), tx('secundario', o.empty ? 'Mostrando 0 de 0 exclientas' : `Mostrando ${o.list ? '1 de 1 exclienta' : '2 de 2 exclientas'}`)];

// --- to contact ----------------------------------------------------------------------------------------------------------------------
const CONTACT = [['VA', 'Valentina Arce', '🇧🇴 +591 70000012', '7 días sin reservar', 'lun 9 nov'], ['EP', 'Elena Paredes', '🇧🇴 +591 70045678', 'Menos de 2 clases a los 15 días', 'mié 11 nov'], ['IA', 'Isabel Arce', '🇧🇴 +591 70000013', 'Menos de 4 clases en su primer mes', 'jue 29 oct'], ['RV', 'Rocío Vargas', '🇧🇴 +591 70000005', '7 días sin reservar', 'vie 6 nov'], ['JF', 'Julia Flores', 'Sin teléfono', '7 días sin reservar', 'jue 5 nov']];
const contactRows = (o = {}) => (ctx) => { const list = CONTACT.filter((c) => !(o.marked && c[1] === 'Julia Flores'));
  const btns = (ph) => [ph !== 'Sin teléfono' && P.smallBtn('Abrir WhatsApp', 'chat'), P.smallBtn('Contactada', 'check')];
  return ctx.wide ? P.rows(list.map(([i, n, ph, why, since]) => ({ initials: i, title: n, sub: `${why} · empezó el ${since}`, sub2: ph, after: h('span', 'display:flex;gap:8px;align-items:center', btns(ph)) })))
    : (MARCA ? P.rows : (l) => h('div', 'display:flex;flex-direction:column;gap:10px', l))(list.map(([i, n, ph, why, since]) => (MARCA ? (k, st) => h('div', st.replace('padding:12px', 'padding:12px var(--lado)'), k) : P.card)([h('div', 'display:flex;align-items:center;gap:10px', P.avatar(i), h('span', 'flex:1;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', n), tx('secundario', `${why} · empezó el ${since}`), tx('secundario', ph))), h('div', 'display:flex;gap:8px;flex-wrap:wrap', btns(ph))], 'display:flex;flex-direction:column;gap:10px;padding:12px'))); };
const contactBoard = (id, title, o = {}) => page({ id, title: `Clientas · para contactar · ${title}`, section: 'Clientas · para contactar', lot: 13, group: 'Clientas', page: 'Para contactar', branch: 'Todo el estudio', fixed: !!o.over, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Para contactar', sub: `${o.n ?? 5} clientas${o.sinDatos && MARCA ? '' : ' · seguimiento de sus primeros 90 días'}` }, top: [P.note('info', MARCA ? 'Salen solas de la lista cuando reservan una clase.' : 'Escríbeles por WhatsApp y márcalas como contactadas. Salen solas de la lista cuando reservan una clase.'), o.top],
  main: o.main || [contactRows(o)], badges: o.marked ? { contactar: '4' } : undefined, over: o.over });

// --- freezes -------------------------------------------------------------------------------------------------------------------------
const REQS = [['SG', 'Sofía Guzmán', 'lun 30 nov al dom 6 dic · 7 días', 'Vencería lun 21 dic'], ['IA', 'Isabel Arce', 'sáb 5 al lun 7 dic · 3 días', 'Vencería vie 25 dic']];
const DECIDED = [['CM', 'Carla Mendoza', 'Trimestral 24 clases · vie 20 al dom 22 nov · 3 días', 'Decidida por Ana Méndez · mié 18 nov · 13:48', ['Aprobada'], 'Vence lun 8 feb (antes vie 5 feb)'], ['LF', 'Lucía Fernández', '12 clases · lun 16 al mié 18 nov · 3 días', 'Decidida por Ana Méndez · vie 13 nov · 10:02', ['Rechazada', 'danger'], 'Motivo enviado: «El plan vence antes de esas fechas.»'], ['RV', 'Rocío Vargas', '4 clases · lun 9 al mar 10 nov · 2 días', 'Retirada por la clienta · dom 8 nov · 21:15', ['Retirada']]];
const PEDIDO = [['Pide', 'lun 30 nov al dom 6 dic (7 días)'], ['Plan', '8 clases · 6 restantes'], ['Vencería', 'lun 21 dic (antes lun 14 dic)'], ['Motivo', 'Viaje de trabajo a Santa Cruz.']];
// 348: the icon rows of the health pause, among the facts: the next plan and the booking it no longer covers.
const SIGUE = [['cal', 'Su próximo plan empieza el lun 21 dic', 'Antes, el mar 15 dic'], ['x', 'Se cancela 1 reserva', 'mié 16 dic · 18:00 · vuelve a su plan']].map(([ico, title, sub]) => h('div', { style: `display:flex;align-items:center;gap:10px;padding:10px var(--lado);min-height:48px;color:${C.plomo}`, 'data-c': 'fila' },
  h('span', 'width:40px;height:40px;border-radius:50%;background:#EFE1DD;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0', icon(ico, 20)), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', title), tx('secundario', sub))));
const freezeView = (o = {}) => [h('div', 'display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', 'Sofía Guzmán · pausa'), tx('secundario', 'Solicitud de la clienta')),
  S.facts(o.sigue ? [['Pide', 'lun 30 nov al sáb 5 dic (6 días)'], PEDIDO[1], ['Vencería', 'dom 20 dic (antes lun 14 dic)'], ...SIGUE.map((x) => [0, 0, x]), PEDIDO[3]] : PEDIDO),
  S.field({ label: 'Motivo si rechazas (opcional)', area: true, hint: 'Se lo enviamos a Sofía' }), o.fail && P.note('alert', o.fail, { danger: true }),
  acts(act('Aprobar'), act('Rechazar', { kind: 'danger', href: 'RW-clientas-rechazar-congelamiento.dc.html' }))];
const freezeBoard = (id, title, o = {}) => page({ id, title: `Clientas · pausas · ${title}`, section: 'Clientas · pausas', lot: 13, group: 'Clientas', page: 'Pausas', branch: 'Todo el estudio', sideW: 440, fixed: !!o.over, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Pausas', sub: o.decided ? 'Solicitudes aprobadas, rechazadas o retiradas.' : 'Solicitudes pendientes de una clienta.' }, top: [views([`Por decidir · ${o.n ?? 2}`, 'Decididas'], o.decided ? 1 : 0)],
  main: o.main || (o.decided ? [(ctx) => P.rows(DECIDED.map(([i, n, s, d, pl, v]) => ({ initials: i, title: n, sub: s, sub2: [d, v].filter(Boolean).join(' · '), [ctx.wide ? 'pill' : 'pillBelow']: pl })))]
    : [(ctx) => P.rows((o.reqs || REQS).slice(0, o.n ?? 2).map(([i, n, s, v], k) => ({ initials: i, title: n, sub: s, sub2: v, sel: ctx.wide && o.view && k === 0, href: ctx.wide ? 'RW-clientas-revisar-congelamiento.dc.html' : 'RW-clientas-revisar-congelamiento-cel.dc.html' }))), !MARCA && P.note('info', 'Aprobar o rechazar se hace dentro de cada solicitud; rechazar pide confirmación.')]),
  side: o.view && [panel(freezeView(o.view))], phoneHead: o.view ? { title: 'Revisar pausa', back: 'Pausas', backHref: 'RW-clientas-congelamientos-pendiente-cel.dc.html' } : undefined, tab: o.view ? false : undefined, phoneTop: o.view ? [] : undefined, phoneMain: o.view ? freezeView(o.view) : undefined, over: o.over });

// Before the presale nobody has a plan yet.
const ANTES = { sub: '3 clientas · ninguna con plan todavía', stats: [['Clientas', '3', 'ninguna con plan activo'], ['Por vencer', '0', 'en los próximos 3 días'], ['Sin reservar', '0', 'con plan y sin clase']],
  filters: ['Todas · 3', 'Avísame · 3', 'Por vencer · 0', 'Sin reservar · 0', 'Con plan', 'Sin plan', 'Plan vencido', 'Fundadoras', 'Cuenta cerrada'] };

module.exports = [
  // All clients.
  ...listBoard('RW-clientas', 'todas', { phoneReplaces: ['RW-clientas-420.dc.html'] }),
  ...listBoard('RW-clientas-exportado', 'tras exportar CSV'),
  ...listBoard('RW-clientas-exportar-error', 'exportar CSV · error', { top: P.note('alert', 'No pudimos exportar las clientas. Inténtalo de nuevo.', { danger: true }), covers: A(82) }),
  ...listBoard('RW-clientas-error', 'error de carga', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar las clientas.', retry: 'Reintentar' })), covers: A(79) }),
  ...listBoard('RW-clientas-sin-clientas', 'estudio sin clientas', { noStats: true, sub: '0 clientas', badges: { contactar: null }, filters: MARCA ? FILTERS.map((f) => f.replace(/· \d+/, '· 0')) : undefined, main: box(S.empty({ fig: 'side.png', title: 'Todavía no hay clientas.', text: 'Las cuentas se crean desde la app del personal o cuando la clienta se registra.' })), covers: A(80) }),
  ...listBoard('RW-clientas-sin-resultados', 'búsqueda sin resultados', { q: 'zzzz', main: [box(S.empty({ fig: 'side.png', title: 'No se encontró ninguna clienta.', text: 'Revisa cómo escribiste el nombre o el teléfono. Las cuentas se crean desde la app del personal o cuando la clienta se registra.' })), tx('secundario', 'Mostrando 0 de 48 clientas')] }),
  ...listBoard('RW-clientas-plan-vencido', 'chip sin clientas', { chip: 5, main: [box(S.empty({ fig: 'side.png', title: 'Ninguna clienta con el plan vencido.' })), tx('secundario', 'Mostrando 0 de 48 clientas')] }),
  ...listBoard('RW-clientas-chip-vacio', 'chip Con plan sin clientas', { chip: 3, main: [box(S.empty({ fig: 'side.png', title: 'Ninguna clienta con plan activo.' }))], covers: G(21) }),
  ...listBoard('RW-clientas-sin-reservar-vacio', 'todas reservaron', { chip: 2, main: [box(S.empty({ fig: 'side.png', title: 'Todas las clientas con plan tienen una clase reservada.' }))], covers: G(22) }),
  ...listBoard('RW-clientas-fundadoras', 'chip Fundadoras', { ...FUNDADORAS, chip: 6, top: P.note('star', '32 de 40 lugares de fundadora otorgados') }),
  ...listBoard('RW-clientas-fundadoras-coordinadora', 'chip Fundadoras · coordinadora', { ...FUNDADORAS, coord: true, chip: 6, covers: G(23) }),
  ...listBoard('RW-clientas-cuenta-cerrada', 'chip Cuenta cerrada', { chip: 7, main: closedMain() }),
  ...listBoard('RW-clientas-cuenta-cerrada-vacia', 'cuenta cerrada vacía', { chip: 7, main: closedMain({ empty: true }) }),
  ...listBoard('RW-clientas-cuenta-cerrada-sin-resultados', 'cuenta cerrada · búsqueda sin resultados', { chip: 7, q: 'Zoe', main: closedMain({ empty: true, emptyTitle: 'No se encontró ninguna exclienta.', emptyText: 'Revisa cómo escribiste el nombre, el correo o el teléfono.' }), covers: A(81) }),
  ...listBoard('RW-clientas-dejar-de-enviar', 'dejar de enviar promociones', { chip: 7, main: closedMain(), over: dialog({ title: '¿Dejar de enviar promociones a Gabriela Antezana?', text: 'Borramos su nombre, correo y teléfono de esta lista. Usa esto cuando la persona te pida que paremos. Esta acción no se puede deshacer.', actions: [act('Borrar contacto', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...listBoard('RW-clientas-dejar-de-enviar-error', 'dejar de enviar · error', { chip: 7, main: closedMain({ fail: P.note('alert', 'No pudimos borrar el contacto. Inténtalo de nuevo.', { danger: true }) }), covers: A(84) }),
  ...listBoard('RW-clientas-contacto-borrado', 'aviso tras dejar de enviar', { chip: 7, main: closedMain({ list: CLOSED.slice(0, 1) }), over: toast('Borramos el contacto de Natalia Ríos.'), covers: A(83) }),
  ...listBoard('RW-clientas-cuenta-cerrada-aviso', 'aviso tras cerrar una cuenta', { rows: M.CLIENTS.filter((c) => c[1] !== 'Mariana Quiroga'), over: toast('Cuenta de Mariana Quiroga cerrada.'), covers: A(85) }),
  // The client's file.
  ...board('RW-clientas-ficha', 'ficha · resumen', { f: {}, phoneReplaces: ['RW-clientas-ficha-420.dc.html'] }),
  ...board('RW-clientas-ficha-coordinadora', 'ficha · coordinadora', { coord: true, f: { coord: true }, covers: A(86) }),
  ...board('RW-clientas-ficha-congelado', 'ficha · pausa aprobada que todavía no empieza y plan siguiente', { rows: MARCA ? M.CLIENTS.map((c) => (c[1] === 'Mariana Quiroga' ? [...c.slice(0, 3), 'Vence vie 11 dic', ...c.slice(4)] : c)) : undefined, f: { frozen: true, next: true }, covers: A(89) }),
  ...board('RW-clientas-ficha-error', 'ficha · error de carga', { f: { error: true }, covers: A(87) }),
  ...board('RW-clientas-ficha-no-existe', 'ficha · la clienta ya no existe', { f: { gone: true }, covers: A(88) }),
  ...board('RW-clientas-ficha-reservas', 'ficha · reservas', { f: { tab: 1 } }),
  ...board('RW-clientas-ficha-reservas-vacia', 'ficha · reservas vacía', { f: { tab: 1, tabO: { empty: true } } }),
  ...board('RW-clientas-ficha-reservas-error', 'ficha · pestaña con error', { f: { tab: 1, tabO: { error: true } }, covers: A(91) }),
  ...board('RW-clientas-ficha-pagos', 'ficha · pagos', { f: { tab: 2 } }),
  ...board('RW-clientas-ficha-pagos-vacia', 'ficha · pagos vacía', { f: { tab: 2, tabO: { empty: true } }, covers: A(90) }),
  ...board('RW-clientas-ficha-evaluaciones', 'ficha · evaluaciones vacía', { f: { tab: 3 } }),
  ...board('RW-clientas-ficha-evaluaciones-con', 'ficha · con evaluaciones', { f: { tab: 3, tabO: { with: true } }, covers: A(92) }),
  ...board('RW-clientas-ficha-editar', 'ficha · editar perfil', { f: { edit: {} } }),
  ...board('RW-clientas-ficha-editar-errores', 'ficha · editar · falta el nombre', { f: { edit: { summary: 'Falta 1 dato para guardar', nameErr: 'Escribe el nombre de la clienta.' } } }),
  ...board('RW-clientas-ficha-editar-celular', 'ficha · editar · celular no válido', { f: { edit: { phoneErr: 'Ese número no parece un celular de Bolivia.' } }, covers: G(24) }),
  ...board('RW-clientas-ficha-editar-fallo', 'ficha · editar · no se pudo guardar', { f: { edit: { fail: 'No pudimos guardar los cambios. Inténtalo de nuevo.' } }, covers: A(96) }),
  ...board('RW-clientas-ficha-guardada', 'ficha · perfil guardado', { f: { toast: P.note('check', 'Guardamos los cambios del perfil.') } }),
  ...board('RW-clientas-ficha-corregir', 'ficha · corregir cómo nos conoció', { f: { correct: true } }),
  ...board('RW-clientas-ficha-corregir-errores', 'ficha · corregir · errores', { f: { correct: true, correctErr: true } }),
  ...board('RW-clientas-ficha-corregir-rechazo', 'ficha · corregir · rechazo', { f: { correct: true, correctFail: 'Es el código de la misma clienta.' }, covers: A(127) }),
  ...board('RW-clientas-ficha-conocio-error', 'ficha · cómo nos conoció · no se pudo leer', { f: { howErr: true }, covers: A(97) }),
  ...board('RW-clientas-ficha-conocio-cargando', 'ficha · cómo nos conoció · cargando', { f: { howBusy: true }, covers: G(25) }),
  ...board('RW-clientas-ficha-pendiente', 'ficha · pendiente de activación', { rows: [...M.CLIENTS.slice(0, 5), PAOLA_ROW, ...M.CLIENTS.slice(5, 7)], f: { ...PAOLA, pendingO: {}, pending: true } }),
  ...board('RW-clientas-ficha-reenviado', 'ficha · enlace reenviado', { rows: [...M.CLIENTS.slice(0, 5), PAOLA_ROW, ...M.CLIENTS.slice(5, 7)], f: { ...PAOLA, pendingO: { sent: true }, pending: true }, covers: A(93) }),
  ...board('RW-clientas-ficha-reenvio-rechazado', 'ficha · reenvío rechazado', { rows: [...M.CLIENTS.slice(0, 5), PAOLA_ROW, ...M.CLIENTS.slice(5, 7)], f: { ...PAOLA, pendingO: { fail: 'Ya activó su cuenta o la invitación ya no existe; vuelve a abrir la ficha.' }, pending: true }, covers: A(94) }),
  ...board('RW-clientas-ficha-enlace-sin-comprobar', 'ficha · no se pudo comprobar el enlace', { rows: [...M.CLIENTS.slice(0, 5), PAOLA_ROW, ...M.CLIENTS.slice(5, 7)], f: { ...PAOLA, pendingO: { check: true }, pending: true }, covers: A(95) }),
  ...board('RW-clientas-ficha-enlace-vencido', 'ficha · enlace de activación vencido', { rows: [...M.CLIENTS.slice(0, 5), PAOLA_ROW, ...M.CLIENTS.slice(5, 7)], f: { ...PAOLA, pendingO: { expired: true }, pending: true }, covers: G(26) }),
  ...board('RW-clientas-ficha-reenvio-limitado', 'ficha · reenvío limitado', { rows: [...M.CLIENTS.slice(0, 5), PAOLA_ROW, ...M.CLIENTS.slice(5, 7)], f: { ...PAOLA, pendingO: { wait: true }, pending: true }, covers: G(27) }),
  ...board('RW-clientas-ficha-correo-rebotado', 'ficha · correo rebotado', { rows: [...M.CLIENTS.slice(0, 5), PAOLA_ROW, ...M.CLIENTS.slice(5, 7)], f: { ...PAOLA, mail: 'paola@exmaple.com', pendingO: { bounced: true }, pending: true } }),
  ...board('RW-clientas-ficha-desactivada', 'ficha · cuenta desactivada', { f: { ...PAOLA, since: 'Clienta desde lun 5 oct', disabled: true, expired: true, coord: false } }),
  ...board('RW-clientas-ficha-vencida', 'ficha · plan vencido', { f: { ...PAOLA, since: 'Clienta desde lun 5 oct', pill: ['Plan vencido'], expired: true } }),
  ...board('RW-clientas-devolver', 'devolver una clase', { f: {}, over: giveBack() }),
  ...board('RW-clientas-devolver-error', 'devolver una clase · error', { f: {}, over: giveBack({ fail: 'No pudimos registrar la clase. Inténtalo de nuevo.' }), covers: A(98) }),
  ...board('RW-clientas-cerrar-cuenta', 'cerrar cuenta', { f: {}, over: closeDialog() }),
  ...board('RW-clientas-cerrar-cuenta-reservas', 'cerrar cuenta con reservas y próximo plan', { f: {}, over: closeDialog({ more: true }), covers: A(99) }),
  ...board('RW-clientas-cerrar-cuenta-bloqueada', 'cerrar cuenta bloqueada', { f: {}, over: closeDialog({ blocked: true }) }),
  ...board('RW-clientas-cerrar-cuenta-error', 'cerrar cuenta · error', { f: {}, over: closeDialog({ fail: 'No pudimos cerrar la cuenta. Inténtalo de nuevo.' }), covers: A(100) }),
  // To contact.
  ...contactBoard('RW-clientas-contactar', 'lista', { covers: G(28), phoneReplaces: ['RW-clientas-contactar-420.dc.html'] }),
  ...contactBoard('RW-clientas-contactar-marcada', 'marcada', { n: 4, marked: true, over: toast('Marcaste a Julia Flores como contactada.') }),
  ...contactBoard('RW-clientas-contactar-marcar-error', 'no se pudo marcar', { top: P.note('alert', 'No pudimos marcar a Julia Flores. Inténtalo de nuevo.', { danger: true }), covers: A(102) }),
  ...contactBoard('RW-clientas-contactar-vacio', 'vacía', { n: 0, main: box(S.empty({ fig: 'side.png', title: 'Nadie para contactar por ahora.', text: 'Aquí aparecen las clientas nuevas que dejan de reservar o toman pocas clases en sus primeros 90 días.' })) }),
  ...contactBoard('RW-clientas-contactar-error', 'error de carga', { sinDatos: true, main: box(S.error({ icon: 'alert', text: 'No pudimos cargar la lista.', retry: 'Reintentar' })), covers: A(101) }),
  // Freezes.
  ...freezeBoard('RW-clientas-congelamientos', 'por decidir vacío', { n: 0, main: box(S.empty({ fig: 'side.png', title: 'No hay solicitudes pendientes.' })), phoneReplaces: ['RW-clientas-congelamientos-420.dc.html'] }),
  ...freezeBoard('RW-clientas-congelamientos-pendiente', 'dos solicitudes', { phoneReplaces: ['RW-clientas-congelamientos-pendiente-420.dc.html'] }),
  ...freezeBoard('RW-clientas-congelamientos-decididos', 'decididas', { decided: true, covers: G(29) }),
  ...freezeBoard('RW-clientas-congelamientos-decididos-vacio', 'decididas vacío', { decided: true, main: box(S.empty({ fig: 'side.png', title: 'Todavía no hay pausas decididas.' })), covers: A(104) }),
  ...freezeBoard('RW-clientas-congelamientos-error', 'error de carga', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar las pausas.', retry: 'Reintentar' })), covers: A(103) }),
  ...freezeBoard('RW-clientas-congelamientos-decidido', 'aviso tras decidir', { n: 1, main: [(ctx) => P.rows(REQS.slice(1).map(([i, n, s, v]) => ({ initials: i, title: n, sub: s, sub2: v, href: '#' })))], over: toast('Pausa aprobada'), covers: A(105) }),
  ...freezeBoard('RW-clientas-revisar-congelamiento', 'revisar', { view: {} }),
  ...freezeBoard('RW-clientas-revisar-pausa-proximo-plan', 'revisar · con el próximo plan ya pagado y una reserva que se cancela', { view: { sigue: true }, reqs: [['SG', 'Sofía Guzmán', 'lun 30 nov al sáb 5 dic · 6 días', 'Vencería dom 20 dic'], REQS[1]] }), // 348
  ...freezeBoard('RW-clientas-revisar-congelamiento-error', 'revisar · ya empezó', { view: { fail: 'La pausa ya empezó. Recházala y dile que pida otra desde mañana.' } }),
  ...freezeBoard('RW-clientas-revisar-congelamiento-rechazo', 'revisar · otros rechazos', { view: { fail: 'Esta pausa ya fue decidida.' }, covers: G(30) }),
  ...freezeBoard('RW-clientas-rechazar-congelamiento', 'rechazar', { view: {}, over: dialog({ title: '¿Rechazar la pausa de Sofía Guzmán?', text: 'Su plan sigue corriendo esas fechas. No se puede deshacer.', actions: [act('Sí, rechazar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  // States of the table with no approved board: loading, as in Sueldos, and long values.
  ...(MARCA ? [
    ...listBoard('RW-clientas-cargando', 'cargando', { only: 'laptop', noStats: true, sub: ' ', filters: FILTERS.map((f) => f.replace(/ · \d+/, '')), main: [W.skelList(6)] }),
    ...listBoard('RW-clientas-textos-largos', 'textos largos', { only: 'laptop', rows: LARGOS }),
  ] : []),
  // «Avísame» (338b) and the phone that cannot be used (finding 74).
  ...(MARCA ? [
    ...listBoard('RW-clientas-avisame', 'chip Avísame', { avisame: true, ...ANTES, top: P.note('info', '3 clientas pidieron que les avisemos cuando empiece la preventa. Les llega una notificación cuando hagas visibles los planes.'),
      rows: [['GT', 'Gilian Torres', '🇧🇴 +591 70000021', 'Pidió aviso el jue 17 dic', 'Sin plan'], ['NV', 'Natalia Vaca', '🇧🇴 +591 70000034', 'Pidió aviso el mar 15 dic', 'Sin plan'], ['JS', 'Jimena Soria', 'Sin celular', 'Pidió aviso el lun 14 dic', 'Sin plan']], pager: 'Mostrando 3 de 3 clientas' }),
    ...listBoard('RW-clientas-avisame-vacio', 'chip Avísame sin clientas', { avisame: true, filters: FILTERS.map((f) => (f === 'Avísame · 3' ? 'Avísame · 0' : f)), main: [box(S.empty({ fig: 'side.png', title: 'Ninguna clienta pidió aviso de la preventa.' }))] }),
    ...listBoard('RW-clientas-avisame-celular-incompleto', 'chip Avísame con un celular incompleto', { avisame: true, ...ANTES, top: P.note('info', '3 clientas pidieron que les avisemos cuando empiece la preventa. Les llega una notificación cuando hagas visibles los planes.'),
      rows: [['GT', 'Gilian Torres', 'Celular incompleto', 'Pidió aviso el jue 17 dic', 'Sin plan'], ['NV', 'Natalia Vaca', '🇧🇴 +591 70000034', 'Pidió aviso el mar 15 dic', 'Sin plan'], ['JS', 'Jimena Soria', 'Sin celular', 'Pidió aviso el lun 14 dic', 'Sin plan']], pager: 'Mostrando 3 de 3 clientas' }),
    ...board('RW-clientas-ficha-celular-incompleto', 'ficha · celular incompleto', { f: { phone: 'Celular incompleto' } }),
  ] : []),
];
Object.assign(module.exports, { FILTERS, cliRow, list, ficha, resumen, board, listBoard, freezeBoard, filas, DECIDED });
