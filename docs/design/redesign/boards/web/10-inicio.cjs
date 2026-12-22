// Batch 11 · Inicio (apps/admin-web/src/home/): the administrator's day and the coordinator's, with every state of its cards.
const W = require('./00-piezas.cjs');
const M = require('./01-muestra.cjs');
const { MARCA, P, S, C, h, tx, icon, page, h2, LINK, cel } = W;

const SECTION = 'Inicio';
const cv = (...n) => n.map((x) => `W-A-${x}`);
const href = (ctx, k) => (ctx.wide ? LINK[k] : cel(LINK[k]));
// «Por resolver» (home-pending.ts): only what waits; the payments tile stays (owner's decision 5).
const PENDING = {
  pagos: { icon: 'money', n: '3', label: 'Pagos por revisar', sub: 'Por QR, desde la app', k: 'pagos' },
  congelamientos: { icon: 'snow', n: '2', label: 'Congelamientos por decidir', sub: 'Pedidos desde la app', k: 'congelamientos' },
  contactar: { icon: 'users', n: '5', label: 'Clientas para contactar', sub: 'Primeros 90 días sin reservar', k: 'contactar' },
  sueldos: { icon: 'doc', n: '1', label: 'Sueldo por aprobar', sub: 'noviembre de 2026', k: 'sueldos' },
  comentarios: { icon: 'chat', n: '19', label: 'Comentarios nuevos', sub: 'Desde las apps', k: 'comentarios' },
  insumos: { icon: 'box', n: '2', label: 'Insumos con stock bajo', sub: 'Sucursal Achumani', k: 'insumos' },
};
const tile = (r) => (ctx) => P.card([h('div', 'display:flex;align-items:center;justify-content:space-between', P.icoDisc(r.icon, 40), icon('chev', 18)), tx('cifra-grande', r.n, 'margin-top:10px'), tx('compacto-600', r.label), tx('secundario', r.sub)], 'display:flex;flex-direction:column;gap:4px;padding:16px', { href: href(ctx, r.k), 'data-c': 'por-resolver' });
const tilesOf = (keys) => (ctx) => (keys.length
  ? h('div', `display:grid;grid-template-columns:repeat(${ctx.wide ? (keys.length <= 4 ? keys.length : 3) : 2},minmax(0,1fr));gap:${ctx.wide ? 16 : 10}px`, W.R(keys.map((k) => tile(PENDING[k])), ctx))
  : P.note('check', 'Todo al día: nada espera tu respuesta.'));
const tiles = tilesOf(['pagos', 'contactar', 'sueldos', 'comentarios']);
const cardHead = (ic, label) => h('div', 'display:flex;align-items:center;gap:10px', P.icoDisc(ic, 40), tx('etiqueta', label));
const lines = (list) => h('div', 'display:flex;flex-direction:column', list.map(([k, v], i) => h('div', `display:flex;justify-content:space-between;gap:10px;padding:10px 0;${i ? `border-top:1px solid ${C.r100}` : ''}`, tx('compacto', k), tx('compacto-600', v))));
const failLine = (text) => h('div', { style: `display:flex;align-items:flex-start;gap:8px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 18), tx('compacto', text));
// «Cobrado hoy»: the day's confirmed money by method; a QR still to review is said apart, it does not count yet.
const cobrado = (o = {}) => (ctx) => P.card([cardHead('money', 'Cobrado hoy'),
  o.error ? failLine('No pudimos cargar lo cobrado.') : o.cardLoading ? [tx('compacto', 'Cargando lo cobrado…'), S.bone('50%', 34, 8), S.bone('80%', 12)] : [tx('cifra-grande', o.total || 'Bs 1.199', 'margin-top:4px'), lines([['Efectivo', o.cash || 'Bs 697'], ['QR', o.qr || 'Bs 502']]), o.pendingQr && P.note('clock', o.pendingQr)],
  MARCA && ctx.wide && h('span', 'flex:1'), W.pie(W.linkBtn('Ver pagos', { href: href(ctx, 'pagos') }), 4)], 'display:flex;flex-direction:column;gap:6px;padding:18px 18px 8px');
// The coordinator's «Clientas»: counts only (ADR-0102).
const clientas = (o = {}) => (ctx) => P.card([cardHead('users', 'Clientas'),
  o.error ? failLine('No pudimos cargar las clientas.') : o.cardLoading ? [tx('compacto', 'Cargando las clientas…'), S.bone('80%', 34, 8)] : h('div', 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:6px', [['41', 'activas'], ['3', 'nuevas este mes'], ['86 %', 'renovación']].map(([n, l]) => h('div', 'display:flex;flex-direction:column;gap:2px', tx('cifra', n), tx('secundario', l)))),
  MARCA && ctx.wide && o.error && h('span', 'flex:1'), W.pie(W.linkBtn('Ver clientas', { href: href(ctx, 'clientas') }), 4)], 'display:flex;flex-direction:column;gap:8px;padding:18px 18px 8px');
const hoy = (o = {}) => (ctx) => (o.none
  ? P.hero({ ey: 'Hoy', title: 'Sin clases hoy.', lines: [['pin', 'Sucursal Achumani']], fig: 'side_w.png', figO: ctx.wide ? { w: 300, bottom: 66, right: 0 } : { w: 170, bottom: 50, right: -18 }, foot: MARCA, link: 'Ver horario', linkHref: href(ctx, 'horario'), textW: ctx.wide ? 420 : 220 })
  : P.hero({ ey: 'Hoy · 4 clases', title: '22 reservas', lines: [['users', '73 % de ocupación'], ['clock', 'De 07:00 a 20:00']], fig: 'reformer_w.png', figO: ctx.wide ? { w: 330, bottom: MARCA ? 66 : 76, right: 0 } : { w: 180, bottom: 56, right: -18 }, foot: true, link: 'Ver horario', linkHref: href(ctx, 'horario'), textW: ctx.wide ? 420 : 220 }));
const RECOS = [
  { t: 'Revisa el horario de Daniela Ortiz', s: '6 días de la semana: lunes, martes, miércoles, jueves, viernes y sábado', a: 'Ver horario', k: 'horario' },
  { t: 'Contacta a 3 clientas con plan vigente que no reservaron', s: 'Carla Mendoza, Rocío Vargas y Sofía Guzmán', a: 'Ver clientas', k: 'clientas' },
];
const reco = (r) => (ctx) => P.card([h('div', 'display:flex;gap:12px;align-items:flex-start', P.icoDisc('star', 40), h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', r.t), tx('secundario', r.s))),
  h('div', 'display:flex;align-items:center;gap:8px;padding-left:52px;flex-wrap:wrap', P.smallBtn(r.a, null, href(ctx, r.k)), W.linkBtn('Descartar', { style: 'enlace-secundario' }))], 'display:flex;flex-direction:column;gap:10px;padding:16px');
const recos = (o = {}) => (ctx) => W.R(o.state === 'empty' ? [h2('Recomendaciones'), P.card([P.note('check', 'Nada que revisar este mes.'), W.pie(W.linkBtn('Ir a Informes', { href: href(ctx, 'informes') }), 10)], 'padding:8px 12px')]
  : o.state === 'error' ? [h2('Recomendaciones'), P.card(S.error({ icon: 'alert', text: 'No pudimos cargar las recomendaciones.', retry: 'Reintentar' }), 'padding:8px 16px')]
    : o.state === 'loading' ? [h2('Recomendaciones'), S.boneList(2)]
      : [h2('Recomendaciones', 'Ver las 9'), o.dismissError && P.note('alert', 'No pudimos descartar la recomendación.', { danger: true }), RECOS.map(reco)], ctx);
const classes = (ctx) => P.rows(M.TODAY.map((c) => ({ type: c.type, top: c.hour, title: c.type, sub: c.who, pill: c.st, href: href(ctx, 'horario') })));
const classesBlock = (o = {}) => (ctx) => W.R(o.none ? [] : [h2('Clases de hoy', '4 clases'), classes], ctx);
// The greeting; on the phone the branch selector and the avatar (account) sit above it, the only screen with the avatar (rule 1).
const greet = (o = {}) => (ctx) => {
  const day = o.day || 'Viernes 27 de noviembre'; const branch = o.noBranch ? '' : ' · Sucursal Achumani'; const name = o.coord ? 'Paula' : 'Ana';
  return ctx.wide ? h('div', 'display:flex;flex-direction:column;gap:6px', tx('compacto-600', `${day}${branch}`), P.greeting(`Buenos días, ${name}`).replace('margin:10px 0 0', 'margin:0'))
    : [h('div', 'display:flex;align-items:center;gap:10px;min-height:44px', P.select(o.noBranch ? 'Elige una sucursal' : 'Sucursal Achumani'), h('span', 'flex:1'), P.disc(null, { dark: true, text: o.coord ? 'PR' : 'AM', href: 'RW-marco-cuenta-cel.dc.html', label: 'Tu cuenta' })),
      tx('compacto-600', day), P.greeting(`Buenos días, ${name}`).replace('margin:10px 0 0', 'margin:0')];
};
const top = (o = {}) => (ctx) => { const second = o.coord ? clientas(o)(ctx) : cobrado(o)(ctx);
  if (o.noBranch) return ctx.wide ? h('div', 'max-width:420px', second) : second;
  return ctx.wide ? h('div', 'display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:20px;align-items:stretch', hoy(o)(ctx), second) : [hoy(o)(ctx), second]; };
const bottom = (o = {}) => (ctx) => (ctx.wide && !o.none
  ? h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:4px', h('div', 'display:flex;flex-direction:column;gap:12px', W.R(classesBlock(o), ctx)), h('div', 'display:flex;flex-direction:column;gap:12px', W.R(recos(o), ctx)))
  : W.R([classesBlock(o), recos(o)], ctx));
const inicio = (o = {}) => [greet(o), top(o), h2('Por resolver'), o.pending ? tilesOf(o.pending) : o.coord ? tilesOf(['contactar', 'comentarios']) : tiles, bottom(o)];
const board = (id, title, o = {}, extra = {}) => page({ id, title: `Inicio · ${title}`, section: SECTION, lot: 11, group: 'Inicio', role: o.coord ? 'coord' : 'admin', tab: 0, phoneHead: null, phoneBar: false,
  covers: [...(o.cover ? cv(...o.cover) : []), ...(o.gap || []).map((n) => `W-G-${n}`)], phoneCovers: o.cover && cv(...o.cover), main: inicio(o), ...extra });
const loading = [(ctx) => (ctx.wide ? h('div', 'display:flex;flex-direction:column;gap:6px', S.bone(260, 14), S.bone(300, 30, 8)) : [S.bone(180, 44, 22), S.bone(220, 30, 8)]),
  (ctx) => (ctx.wide ? h('div', 'display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:20px', S.boneHero(240), S.boneHero(240).replace(`background:${C.r200}`, `background:${C.blanco}`)) : [S.boneHero(190)]),
  W.skelTiles(4), W.skelList(4)];

module.exports = [
  ...board('RW-inicio-con-clases', 'con clases hoy'),
  ...board('RW-inicio', 'sin clases hoy', { none: true, day: 'Domingo 29 de noviembre', total: 'Bs 0', cash: 'Bs 0', qr: 'Bs 0' }, { phoneReplaces: ['RW-inicio-420.dc.html'] }),
  ...board('RW-inicio-coordinadora', 'coordinadora (sin Dinero)', { coord: true }, { phoneReplaces: ['RW-inicio-coordinadora-420.dc.html'] }),
  ...page({ id: 'RW-inicio-cargando', title: 'Inicio · cargando', section: SECTION, lot: 11, group: 'Inicio', tab: 0, phoneHead: null, phoneBar: false, main: loading }),
  ...board('RW-inicio-al-dia', 'por resolver vacío', { pending: [], cover: [35] }),
  ...board('RW-inicio-por-resolver-todo', 'por resolver con todas las filas', { pending: ['pagos', 'congelamientos', 'contactar', 'sueldos', 'comentarios', 'insumos'], cover: [36] }),
  ...board('RW-inicio-qr-por-revisar', 'cobrado hoy con QR por revisar', { total: 'Bs 697', cash: 'Bs 697', qr: 'Bs 0', pendingQr: '3 QR por revisar, aún no cuentan', cover: [37] }),
  ...board('RW-inicio-cobrado-error', 'cobrado hoy · error', { error: true, cover: [38] }),
  ...board('RW-inicio-coordinadora-clientas-error', 'coordinadora · clientas · error', { coord: true, error: true, cover: [39] }),
  ...board('RW-inicio-recomendaciones-vacias', 'recomendaciones vacías', { state: 'empty', cover: [40] }),
  ...board('RW-inicio-recomendaciones-error', 'recomendaciones · error de carga', { state: 'error', cover: [41] }),
  ...board('RW-inicio-descartar-error', 'descartar · error', { dismissError: true, cover: [42] }),
  ...board('RW-inicio-cobrado-cargando', 'cobrado hoy cargando', { cardLoading: true, gap: [4] }),
  ...board('RW-inicio-coordinadora-clientas-cargando', 'coordinadora · clientas cargando', { coord: true, cardLoading: true }),
  ...board('RW-inicio-recomendaciones-cargando', 'recomendaciones cargando', { state: 'loading', gap: [5] }),
  ...board('RW-inicio-sin-sucursal', 'sin sucursal elegida', { noBranch: true, none: true, cover: [43] }),
];
Object.assign(module.exports, { PENDING, tile, tilesOf, tiles, cobrado, clientas, hoy, RECOS, reco, recos, classes, greet, top, inicio });
