// Batch 11 · Marco (apps/admin-web/src/shell/, components/page/, app/): what every page shares. Start-up, loading, a page that
// failed, not found, no permission, the client search, the branch selector, the account menu, sign out, change the password,
// the coordinator kept out of money pages, and the phone's «Más» page (the rest of the menu behind the tab bar).
const W = require('./00-piezas.cjs');
const I = require('./10-inicio.cjs');
const { MARCA, P, S, C, SOMBRA, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, drawer, toast, skelList, skelHead, skelPanel, LINK, cel } = W;

const SECTION = 'Marco';
const cv = (...n) => n.map((x) => `W-A-${x}`);
// Inicio under an overlay: the same blocks as RW-inicio-con-clases.
const inicio = I.inicio().slice(0, 4);
const BOX = `position:absolute;background:${C.blanco};border-radius:${RADIO.tarjeta}px;box-shadow:${SOMBRA.flotante};border:1px solid ${C.r100};box-sizing:border-box;display:flex;flex-direction:column;color:${C.r600};`;
// A popover under or over its control (laptop). On the phone the same content is a sheet or its own screen.
const pop = (pos, kids, label) => (ctx) => h('div', { style: `${BOX}${pos};padding:8px`, role: 'dialog', 'aria-label': label, 'data-c': 'menu-emergente' }, W.R(kids, ctx));

// --- client search ------------------------------------------------------------------------------------------------------------------
const RESULTS = [['VQ', 'Valeria Quiroga', '+591 70011001 · 8 clases · 5 restantes'], ['VA', 'Valentina Arce', 'Sin teléfono · Sin plan'], ['VR', 'Valeria Rojas', '+591 60712345 · Plan vencido']];
const field = (value, focus = true) => h('div', `display:flex;align-items:center;gap:10px;min-height:48px;padding:0 12px;border-radius:${RADIO.celda}px;border:2px solid ${focus ? C.r600 : C.r400};background:${C.blanco}`, icon('search', 18), tx('cuerpo', value || 'Buscar una clienta', 'flex:1'), value && icon('x', 18));
// Inside a menu that opens, rows and links start where its title and its line start.
const alinear = (r, y) => (MARCA ? String(r).replace(/padding:\d+px var\(--lado\)|align-self:flex-start;padding:0;/, (m) => (m.startsWith('align') ? 'align-self:flex-start;padding:0 8px;' : `padding:${y}px 8px`)) : r);
const results = (state) => [state === 'results'
  ? [tx('etiqueta', 'Clientas', 'padding:10px 8px 4px'), RESULTS.map(([i, n, s]) => alinear(P.row({ initials: i, title: n, sub: s, href: 'RW-clientas-ficha.dc.html', pad: 8 }), 0)), h('div', `height:1px;background:${C.r100};margin:6px 8px`), W.pie(alinear(P.link('Ver todas las clientas con «val»', { center: false, href: 'RW-clientas.dc.html' }), 0), 6)]
  : state === 'empty' ? h('div', 'padding:16px 8px;display:flex;flex-direction:column;gap:4px', tx('compacto', 'Busca clientas por nombre, celular o correo'), tx('compacto-600', 'Ninguna clienta con «zz»'))
    : state === 'busy' ? h('div', 'padding:16px 8px;display:flex;flex-direction:column;gap:8px', tx('compacto', 'Busca clientas por nombre, celular o correo'), h('div', { style: 'display:flex;align-items:center;gap:8px', role: 'status' }, h('span', `width:16px;height:16px;border-radius:8px;border:2px solid ${C.r200};border-top-color:${C.r600};box-sizing:border-box`), tx('compacto-600', 'Buscando…')), S.boneRow(), S.boneRow())
      : h('div', { style: `padding:16px 8px;display:flex;align-items:flex-start;gap:8px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 18), tx('compacto', 'No pudimos buscar. Inténtalo de nuevo.'))];
const searchBoard = (id, title, value, state, cover) => page({ id, title: `Marco · buscar una clienta · ${title}`, section: SECTION, lot: 11, group: 'Inicio', fixed: true, covers: cover && cv(cover), phoneCovers: cover && cv(cover),
  phoneReplaces: id === 'RW-marco-buscar' ? ['RW-marco-buscar-420.dc.html'] : undefined, main: inicio, phoneHead: { title: 'Buscar una clienta', back: 'Inicio', backHref: cel(LINK.inicio) }, tab: false,
  phoneMain: [field(value), !MARCA ? P.card(results(state), 'padding:8px;display:flex;flex-direction:column') : state === 'results' ? [tx('etiqueta', 'Clientas'), P.rows(RESULTS.map(([i, n, s]) => ({ initials: i, title: n, sub: s, href: 'RW-clientas-ficha-cel.dc.html' }))), P.link('Ver todas las clientas con «val»', { center: false, href: 'RW-clientas-cel.dc.html' })] : results(state)],
  over: (ctx) => ctx.wide && [h('div', 'position:absolute;inset:0;background:rgba(147,97,93,.18)'), pop('left:292px;top:16px;width:560px', [field(value), results(state)], 'Buscar una clienta')] });

// --- branch selector ----------------------------------------------------------------------------------------------------------------
const BRANCH = { ok: [P.row({ icon: 'pin', title: 'Sucursal Achumani', sub: 'Sala única', sel: true, pad: 8, after: icon('check', 18) })],
  none: [h('div', 'padding:12px 8px;display:flex;flex-direction:column;gap:4px', tx('compacto-600', 'Sin sucursal'), tx('compacto', 'Todavía no hay sucursales activas.'))],
  error: [h('div', { style: `padding:12px 8px;display:flex;align-items:flex-start;gap:8px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 18), tx('compacto', 'No pudimos cargar las sucursales. Inténtalo de nuevo.'))],
  busy: [h('div', { style: 'padding:12px 8px;display:flex;flex-direction:column;gap:8px', role: 'status' }, tx('compacto', 'Cargando sucursales…'), S.bone('80%', 14), S.bone('60%', 14))] };
const branchBoard = (id, title, state, cover) => page({ id, title: `Marco · selector de sucursal · ${title}`, section: SECTION, lot: 11, group: 'Inicio', fixed: true, covers: cover && cv(cover), phoneCovers: cover && cv(cover),
  phoneReplaces: id === 'RW-marco-sucursal' ? ['RW-marco-sucursal-420.dc.html'] : undefined, main: inicio, tab: 0, phoneHead: null, phoneBar: false,
  over: (ctx) => (ctx.wide ? pop('right:40px;top:66px;width:320px', [tx('etiqueta', 'Sucursal', 'padding:10px 8px 6px'), BRANCH[state]], 'Sucursal') : S.sheet({ title: 'Sucursal', body: W.R(BRANCH[state], ctx) })) });

// --- account ------------------------------------------------------------------------------------------------------------------------
const who = h('div', 'display:flex;align-items:center;gap:10px;padding:10px 8px', P.avatar('AM'), h('span', 'flex:1;display:flex;flex-direction:column', tx('compacto-600', 'Ana Méndez'), tx('secundario', 'ana@example.com')), P.pill('Administradora'));
const accountRows = (wide) => [who, h('div', `height:1px;background:${C.r100};margin:4px 8px`), ...[P.row({ icon: 'lock', title: 'Cambiar contraseña', href: 'RW-marco-cambiar-contrasena.dc.html', pad: 6 }), P.row({ icon: 'out', title: 'Cerrar sesión', danger: true, href: 'RW-marco-cerrar-sesion.dc.html', pad: 6, chev: false })].map((r) => alinear(r, wide ? 0 : 6))];
const accountBoard = () => page({ id: 'RW-marco-cuenta', title: 'Marco · menú de cuenta', section: SECTION, lot: 11, group: 'Inicio', fixed: true, phoneReplaces: ['RW-marco-cuenta-420.dc.html'], phoneCovers: ['W-G-1'], main: inicio, tab: 0, phoneHead: null, phoneBar: false,
  over: (ctx) => (ctx.wide ? pop('left:28px;bottom:92px;width:320px', accountRows(true), 'Tu cuenta') : S.sheet({ title: 'Tu cuenta', body: W.R(accountRows(false), ctx) })) });
const signOut = (o = {}) => dialog({ title: '¿Cerrar sesión?', text: 'Se descartará cualquier panel sin guardar.', body: o.error ? [P.note('alert', 'No pudimos cerrar la sesión. Inténtalo de nuevo.', { danger: true })] : [], actions: [W.act('Cerrar sesión', { kind: 'danger', busy: o.busy }), W.act('Cancelar', { kind: 'outline' })] });
const signOutBoard = (id, title, o, cover) => page({ id, title: `Marco · ¿cerrar sesión?${title}`, section: SECTION, lot: 11, group: 'Inicio', fixed: true, covers: cover && cv(cover), phoneCovers: cover && cv(cover), main: inicio, tab: 0, phoneHead: null, phoneBar: false, over: signOut(o) });

// --- change password ----------------------------------------------------------------------------------------------------------------
const pwd = (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }),
  S.field({ label: 'Contraseña actual', value: o.filled ? '••••••••' : '', icon: 'lock', right: 'eye', error: o.cur }),
  S.field({ label: 'Contraseña nueva', value: o.filled ? '••••••••••' : '', icon: 'lock', right: 'eye', error: o.nw, hint: o.nw ? null : 'Mínimo 8 caracteres.' }),
  S.field({ label: 'Confirmar contraseña', value: o.filled ? '••••••••••' : '', icon: 'lock', right: 'eye', error: o.conf }),
  o.error && P.note('alert', o.error, { danger: true }), P.note('info', 'Tu sesión seguirá abierta en este navegador.'),
  W.acts(W.act('Guardar contraseña', { busy: o.busy }), W.linkBtn('Cancelar'))];
const pwdBoard = (id, title, o, cover) => page({ id, title: `Marco · cambiar contraseña${title}`, section: SECTION, lot: 11, group: 'Inicio', fixed: !o.saved, covers: cover && cv(cover), phoneCovers: cover && cv(cover),
  main: inicio, phoneBar: MARCA && o.saved ? false : undefined, phoneHead: MARCA && o.saved ? null : { title: 'Cambiar contraseña', back: 'Inicio', backHref: cel(LINK.inicio) }, tab: MARCA && o.saved ? undefined : false,
  phoneMain: o.saved && MARCA ? undefined : o.saved ? [P.note('check', 'Tu contraseña se actualizó. Cerramos tus otras sesiones abiertas.')] : pwd(o),
  over: (ctx) => (ctx.wide ? (o.saved ? toast('Tu contraseña se actualizó. Cerramos tus otras sesiones abiertas.')(ctx) : drawer({ title: 'Cambiar contraseña', body: pwd(o), w: 480 })(ctx)) : o.saved && toast('Tu contraseña se actualizó. Cerramos tus otras sesiones abiertas.', { tabs: MARCA })(ctx)) });

// --- pages that could not show ------------------------------------------------------------------------------------------------------
const horarioHead = { title: 'Horario', sub: 'Sucursal Achumani · sala única' };
const horarioTop = [views(['Clases', 'Nutrición'], 0)];
const failed = S.error({ icon: 'alert', title: 'Algo salió mal', text: 'No pudimos mostrar esta página. Inténtalo de nuevo; si vuelve a pasar, recarga la página.', retry: 'Reintentar' });
const notFound = S.empty({ fig: 'side.png', title: 'Página no encontrada', text: 'La dirección que abriste no existe o cambió.', action: W.act('Volver al inicio', { href: LINK.inicio })({ wide: false }) });
const noPermission = S.error({ icon: 'lock', text: 'No tienes permiso para ver esta sección.' });
const card = (kids) => P.card(kids, 'padding:24px 16px');

// --- the phone's «Más» page ---------------------------------------------------------------------------------------------------------
const MORE = [['Horario', [['clock', 'Nutrición', 'nutricion']]], ['Clientas', [['users', 'Para contactar', 'contactar', '5'], ['snow', 'Congelamientos', 'congelamientos']]],
  ['Promociones', [['gift', 'Carrusel', 'promos'], ['star', 'Clases de campaña', 'campana'], ['heart', 'Referidos', 'referidos']]], ['Comentarios', [['chat', 'Comentarios', 'comentarios']]],
  ['Dinero', [['lock', 'Caja', 'caja'], ['doc', 'Sueldos', 'sueldos'], ['money', 'Gastos', 'gastos']]], ['Estudio', [['users', 'Personal', 'personal'], ['box', 'Insumos', 'insumos', '2'], ['tool', 'Equipos', 'equipos']]],
  ['Informes', [['chart', 'El mes', 'informes'], ['money', 'Dinero', 'informes-dinero'], ['star', 'Simulador', 'simulador']]],
  ['Ajustes', [['flag', 'Tipos de clase', 'tipos'], ['doc', 'Planes', 'planes'], ['pin', 'Sucursales', 'sucursales'], ['gear', 'Reglas del estudio', 'reglas'], ['qr', 'QR del estudio', 'qr']]]];
const more = (coord) => [W.R(MORE.filter(([g]) => !coord || !['Dinero'].includes(g)).map(([g, items]) => [g, coord ? items.filter(([, l]) => !['Clases de campaña', 'Dinero', 'Simulador', 'Tipos de clase', 'Planes', 'Sucursales', 'QR del estudio'].includes(l)) : items]).map(([g, items]) => [h2(g), P.menu(items.map(([ic, l, k, b]) => ({ icon: ic, label: l, href: cel(LINK[k]), pill: b && [b, 'solid'] })))]), { wide: false }),
  h2('Tu cuenta'), P.menu([{ icon: 'lock', label: 'Cambiar contraseña', href: 'RW-marco-cambiar-contrasena-cel.dc.html' }]), W.act('Cerrar sesión', { kind: 'danger', icon: 'out' })];

module.exports = [
  ...page({ id: 'RW-marco-arranque', title: 'Marco · arranque', section: SECTION, lot: 11, bare: true, covers: cv(22), phoneCovers: cv(22), fixed: true,
    main: [h('div', { style: `flex:1;min-height:900px;display:flex;align-items:center;justify-content:center;background:${C.crema}`, role: 'status', 'aria-label': 'Cargando' }, h('img', { src: W.MARCA ? 'emma-logo-marca.png' : 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:260px' }))],
    phoneMain: [h('div', { style: `flex:1;min-height:844px;margin:-22px -16px -34px;display:flex;align-items:center;justify-content:center;background:${C.crema}`, role: 'status', 'aria-label': 'Cargando' }, h('img', { src: W.MARCA ? 'emma-logo-marca.png' : 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:220px' }))] }),
  ...page({ id: 'RW-marco-cargando', title: 'Marco · cargando la página', section: SECTION, lot: 11, group: 'Horario', page: 'Clases', fixed: true, head: horarioHead, top: horarioTop, main: [skelList(7)] }),
  ...page({ id: 'RW-marco-panel-cargando', title: 'Marco · panel lateral cargando', section: SECTION, lot: 11, group: 'Clientas', page: 'Todas', branch: 'Todo el estudio', fixed: true, covers: cv(23), phoneCovers: cv(23),
    head: { title: 'Clientas', sub: '48 clientas · 41 con plan activo · 32 fundadoras' }, main: [skelList(7)], side: [skelPanel()], phoneHead: { title: 'Mariana Quiroga', back: 'Clientas' }, tab: false, phoneMain: [skelPanel()] }),
  ...page({ id: 'RW-marco-algo-salio-mal', title: 'Marco · algo salió mal', section: SECTION, lot: 11, group: 'Horario', page: 'Clases', head: horarioHead, top: horarioTop, main: [card(failed)] }),
  ...page({ id: 'RW-marco-404', title: 'Marco · página no encontrada', section: SECTION, lot: 11, group: null, phoneReplaces: ['RW-marco-404-420.dc.html'], head: { title: 'Página no encontrada' }, main: [card(notFound)], tab: 4 }),
  ...page({ id: 'RW-marco-sin-permiso', title: 'Marco · sección sin permiso', section: SECTION, lot: 11, group: 'Informes', page: 'El mes', role: 'coord', covers: cv(24), phoneCovers: cv(24), head: { title: 'Informes' }, main: [card(noPermission)] }),
  ...searchBoard('RW-marco-buscar', 'resultados', 'val', 'results'),
  ...searchBoard('RW-marco-buscar-vacio', 'sin resultados', 'zz', 'empty'),
  ...searchBoard('RW-marco-buscar-buscando', 'buscando', 'mar', 'busy', 28),
  ...searchBoard('RW-marco-buscar-error', 'error', 'mar', 'error', 29),
  ...branchBoard('RW-marco-sucursal', 'abierto', 'ok'),
  ...branchBoard('RW-marco-sucursal-ninguna', 'sin sucursales', 'none', 25),
  ...branchBoard('RW-marco-sucursal-error', 'error de carga', 'error', 26),
  ...branchBoard('RW-marco-sucursal-cargando', 'cargando', 'busy', 27),
  ...accountBoard(),
  ...signOutBoard('RW-marco-cerrar-sesion', '', {}),
  ...signOutBoard('RW-marco-cerrar-sesion-error', ' · error', { error: true }, 30),
  ...pwdBoard('RW-marco-cambiar-contrasena', '', {}),
  ...pwdBoard('RW-marco-cambiar-contrasena-errores', ' · errores', { summary: 'Faltan 3 datos para guardar', cur: 'Escribe tu contraseña.', nw: 'Mínimo 8 caracteres.', conf: 'Escribe tu contraseña.' }),
  ...pwdBoard('RW-marco-cambiar-contrasena-incorrecta', ' · contraseña actual incorrecta', { filled: true, cur: 'La contraseña actual no es correcta.' }, 31),
  ...pwdBoard('RW-marco-cambiar-contrasena-guardada', ' · guardada', { saved: true }, 32),
  ...pwdBoard('RW-marco-cambiar-contrasena-fallo', ' · no se pudo guardar', { filled: true, error: 'No pudimos guardar la contraseña. Inténtalo de nuevo.' }, 33),
  ...page({ id: 'RW-marco-coordinadora-sin-acceso', title: 'Marco · coordinadora en una página de dinero', section: SECTION, lot: 11, group: 'Horario', page: 'Clases', role: 'coord', fixed: true, covers: cv(34), phoneCovers: cv(34),
    head: { title: 'Horario', sub: 'Sucursal Achumani · sala única · 20 clases esta semana' }, top: horarioTop, main: [skelList(5)],
    over: (ctx) => toast('«Dinero · Pagos» es solo para administración.', { icon: 'lock' })(ctx) }),
  ...page({ id: 'RW-marco-menu', title: 'Marco · Más (menú del celular)', section: SECTION, lot: 11, only: 'phone', group: null, tab: 4, phoneReplaces: ['RW-marco-menu-420.dc.html'], phoneHead: { title: 'Más' }, phoneBar: false, phoneMain: more(false) }),
  ...page({ id: 'RW-marco-menu-coordinadora', title: 'Marco · Más (menú del celular) · coordinadora', section: SECTION, lot: 11, only: 'phone', group: null, role: 'coord', tab: 4, phoneCovers: ['W-G-2'], phoneHead: { title: 'Más' }, phoneBar: false, phoneMain: more(true) }),
  ...page({ id: 'RW-marco-saltar', title: 'Marco · saltar al contenido (teclado)', section: SECTION, lot: 11, only: 'laptop', group: 'Inicio', fixed: true, covers: ['W-G-3'], main: inicio,
    over: () => h('a', { style: `position:absolute;left:16px;top:16px;display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:${C.r600};color:${C.blanco};outline:3px solid ${C.r300};outline-offset:2px;text-decoration:none`, href: '#contenido' }, tx('boton-chico', 'Saltar al contenido')) }),
];
