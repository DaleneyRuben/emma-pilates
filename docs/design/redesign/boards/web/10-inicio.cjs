// Batch 11 · Inicio (apps/admin-web/src/home/): the administrator's day and the coordinator's.
const W = require('./00-piezas.cjs');
const M = require('./01-muestra.cjs');
const { P, C, h, tx, icon, page, act, acts, linkBtn, h2, LINK, cel } = W;

const SECTION = 'Inicio';
const resolver = (wide) => [
  { icon: 'money', n: '3', label: 'Pagos por revisar', sub: 'Por QR, desde la app', href: wide ? LINK.pagos : cel(LINK.pagos) },
  { icon: 'users', n: '5', label: 'Clientas para contactar', sub: 'Primeros 90 días sin reservar', href: wide ? LINK.contactar : cel(LINK.contactar) },
  { icon: 'doc', n: '1', label: 'Sueldo por aprobar', sub: 'noviembre de 2026', href: wide ? LINK.sueldos : cel(LINK.sueldos) },
  { icon: 'chat', n: '19', label: 'Comentarios nuevos', sub: 'Desde las apps', href: wide ? LINK.comentarios : cel(LINK.comentarios) },
];
const tile = (r) => P.card([h('div', 'display:flex;align-items:center;justify-content:space-between', P.icoDisc(r.icon, 40), icon('chev', 18)), tx('cifra-grande', r.n, 'margin-top:10px'), tx('compacto-600', r.label), tx('secundario', r.sub)], 'display:flex;flex-direction:column;gap:4px;padding:16px', { href: r.href || '#', 'data-c': 'por-resolver' });
const tiles = (ctx) => h('div', `display:grid;grid-template-columns:repeat(${ctx.wide ? 4 : 2},minmax(0,1fr));gap:${ctx.wide ? 16 : 10}px`, resolver(ctx.wide).map(tile));
const cobrado = (ctx) => P.card([h('div', 'display:flex;align-items:center;gap:10px', P.icoDisc('money', 40), tx('etiqueta', 'Cobrado hoy')), tx('cifra-grande', 'Bs 1.199', 'margin-top:4px'),
  h('div', 'display:flex;flex-direction:column', [['Efectivo', 'Bs 697'], ['QR', 'Bs 502']].map(([k, v], i) => h('div', `display:flex;justify-content:space-between;padding:10px 0;${i ? `border-top:1px solid ${C.r100}` : ''}`, tx('compacto', k), tx('compacto-600', v)))),
  linkBtn('Ver pagos', { href: ctx.wide ? LINK.pagos : cel(LINK.pagos) })], 'display:flex;flex-direction:column;gap:6px;padding:18px 18px 8px');
const hoy = (ctx) => P.hero({ ey: 'Hoy · 4 clases', title: '22 reservas', lines: [['users', '73 % de ocupación'], ['clock', 'De 07:00 a 20:00']], fig: 'reformer_w.png', figO: ctx.wide ? { w: 330, bottom: 40, right: 0 } : { w: 180, bottom: 56, right: -18 }, link: 'Ver horario', linkHref: ctx.wide ? LINK.horario : cel(LINK.horario), textW: ctx.wide ? 420 : 220 });
const recos = [
  { t: 'Revisa el horario de Daniela Ortiz', s: '6 días de la semana: lunes, martes, miércoles, jueves, viernes y sábado', a: 'Ver horario', k: 'horario' },
  { t: 'Contacta a 3 clientas con plan vigente que no reservaron', s: 'Carla Mendoza, Rocío Vargas y Sofía Guzmán', a: 'Ver clientas', k: 'clientas' },
];
const reco = (r) => (ctx) => P.card([h('div', 'display:flex;gap:12px;align-items:flex-start', P.icoDisc('star', 40), h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', r.t), tx('secundario', r.s))),
  h('div', 'display:flex;align-items:center;gap:8px;padding-left:52px;flex-wrap:wrap', P.smallBtn(r.a, null, ctx.wide ? LINK[r.k] : cel(LINK[r.k])), linkBtn('Descartar', { style: 'enlace-secundario' }))], 'display:flex;flex-direction:column;gap:10px;padding:16px');
const classes = (ctx) => P.rows(M.TODAY.map((c) => ({ type: c.type, top: c.hour, title: c.type, sub: c.who, pill: c.st, href: ctx.wide ? LINK.horario : cel(LINK.horario) })));
const greet = (ctx) => (ctx.wide ? h('div', 'display:flex;flex-direction:column;gap:6px', tx('compacto-600', 'Viernes 27 de noviembre · Sucursal Achumani'), P.greeting('Buenos días, Ana').replace('margin:10px 0 0', 'margin:0'))
  : [P.topHome({ date: 'vie 27 nov · Sucursal Achumani', initials: 'AM', avatarHref: 'RW-marco-cuenta-cel.dc.html' }), P.greeting('Buenos días, Ana')]);

module.exports = [
  ...page({ id: 'RW-inicio-con-clases', title: 'Inicio · con clases hoy', section: SECTION, lot: 11, group: 'Inicio', tab: 0, phoneHead: null, phoneBar: false,
    main: [greet, (ctx) => (ctx.wide ? h('div', 'display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:20px;align-items:stretch', hoy(ctx), cobrado(ctx)) : [hoy(ctx), cobrado(ctx)]),
      h2('Por resolver'), tiles,
      (ctx) => (ctx.wide ? h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:4px',
        h('div', 'display:flex;flex-direction:column;gap:12px', h2('Clases de hoy', '4 clases'), classes(ctx)), h('div', 'display:flex;flex-direction:column;gap:12px', h2('Recomendaciones', 'Ver las 9'), W.R(recos.map(reco), ctx)))
        : [h2('Clases de hoy', '4 clases'), classes(ctx), h2('Recomendaciones', 'Ver las 9'), W.R(recos.map(reco), ctx)])] }),
];
Object.assign(module.exports, { resolver, tile, tiles, cobrado, hoy, recos, reco, classes, greet });
