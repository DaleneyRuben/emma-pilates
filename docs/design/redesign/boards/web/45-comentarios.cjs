// Batch 14 · Comentarios (apps/admin-web/src/feedback/): what clients and staff send from «Enviar comentarios» in both apps.
// A day-to-day list of rows (owner's decision 3) with the comment open beside it; the Coordinator sees the same page.
const W = require('./00-piezas.cjs');
const { P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, panel, toast, filters, pager } = W;

const A = (...n) => n.map((x) => `W-A-${x}`);
// [initials, sender, role, text, type, app line, date, state]
const COMMENTS = [
  ['LF', 'Lucía Fernández', 'Clienta', 'Me gustaría ver en la app en qué puesto de la lista de espera estoy.', 'Sugerencia', 'App de clientas · 1.1.0 (1) · iOS 26.2', 'vie 27 nov · 08:12', 'Nuevo'],
  ['DO', 'Daniela Ortiz', 'Instructora', 'La lista de asistencia tarda en cargar en la clase de las 07:00.', 'Problema', 'App del personal · 1.0.4 (3) · Android 15', 'jue 26 nov · 21:40', 'Nuevo'],
  ['MQ', 'Mariana Quiroga', 'Clienta', '¿Pueden abrir Mat Pilates los domingos por la mañana?', 'Sugerencia', 'App de clientas · 1.1.0 (1) · Android 14', 'jue 26 nov · 18:03', 'Revisado'],
  ['CR', 'Camila Rojas', 'Asistente', 'Al cerrar la caja no me dejaba adjuntar la foto del arqueo.', 'Problema', 'App del personal · 1.0.4 (3) · iOS 26.2', 'mié 25 nov · 20:15', 'Resuelto'],
  ['SG', 'Sofía Guzmán', 'Clienta', 'Me encanta poder reprogramar sin tener que escribir al estudio.', 'Otro', 'App de clientas · 1.1.0 (1) · iOS 26.2', 'mar 24 nov · 12:47', 'Nuevo'],
];
const kind = { Nuevo: 'solid', Revisado: 'outline', Resuelto: 'outline' };
const stats = (o = {}) => (ctx) => h('div', `display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${ctx.wide ? 16 : 8}px`, [['chat', 'Sin leer', '19'], ['eye', 'Revisados', '6'], ['check', 'Resueltos', '4']].map(([ic, l, n]) => P.card([h('div', 'display:flex;align-items:center;gap:8px', ctx.wide && P.icoDisc(ic, 36), tx('etiqueta', l, 'font-size:11px')), tx(ctx.wide ? 'cifra-grande' : 'cifra', o.zero ? '0' : n)], 'display:flex;flex-direction:column;gap:6px;padding:14px')));
const list = (sel, st) => (ctx) => P.rows(COMMENTS.map((c) => (st ? [...c.slice(0, 7), st] : c)).map((c, i) => ({ initials: c[0], title: c[3], sub: `${c[1]} · ${c[4]} · ${c[6]}`, sub2: c[5], pill: [c[7], kind[c[7]]], sel: ctx.wide && sel === i, href: ctx.wide ? 'RW-comentarios-panel.dc.html' : 'RW-comentarios-panel-cel.dc.html' })));
const STATUS = ['Todos', 'Nuevo', 'Revisado', 'Resuelto'];
const top = (o = {}) => [stats(o), filters(o.tabs || STATUS, o.on ?? 0), filters(['Las dos', 'App de clientas', 'App del personal'], 0)];
const detail = (o = {}) => {
  const c = COMMENTS[0];
  return [h('div', 'display:flex;flex-direction:column;gap:2px', tx('etiqueta', `${c[4]} · App de clientas`)),
    P.card(tx('cuerpo', `«${c[3]}»`), `padding:14px;background:${C.r50}`),
    h2('Datos'), S.facts([['Fecha', 'vie 27 nov · 08:12'], ['App', 'App de clientas'], ['Enviado por', c[1]], ['Rol', c[2]], ['Correo', 'lucia.fernandez@gmail.com'], ['Versión', '1.1.0 (1)'], ['Sistema', 'iOS 26.2']]),
    h('div', 'display:flex;flex-direction:column;gap:6px', tx('compacto-600', 'Estado'), P.seg(['Nuevo', 'Revisado', 'Resuelto'], o.resolved ? 2 : 0)),
    S.field({ label: 'Qué cambiamos', value: o.resolved ? 'Mostramos el puesto en la lista de espera desde la versión 1.2.0.' : '', placeholder: 'Ej.: Arreglamos la lista de reservas en la versión 1.0.2.', area: true, hint: 'Nota interna: la clienta o el equipo no la ven. Va en el CSV.' }),
    o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar'))];
};
const head = { title: 'Comentarios', sub: 'Desde las dos apps', actions: [P.smallBtn('Exportar CSV', 'download')] };
const board = (id, title, o = {}) => page({ id, title: `Comentarios · ${title}`, section: 'Comentarios', lot: 14, group: 'Comentarios', page: 'Comentarios', branch: 'Todo el estudio', role: o.coord ? 'coord' : 'admin', fixed: !!o.over, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces, sideW: 440,
  head, top: top(o), main: o.main || [list(o.panel ? 0 : null), pager(`Mostrando ${COMMENTS.length} de 29 comentarios · página 1 de 6`)],
  side: o.panel && [panel([h('div', 'display:flex;align-items:center;justify-content:space-between', tx('titulo-bloque', 'Comentario'), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-comentarios.dc.html', 'aria-label': 'Cerrar' }, icon('x', 20))), detail(o.panel)])],
  phoneHead: o.panel ? { title: 'Comentario', back: 'Comentarios', backHref: 'RW-comentarios-cel.dc.html' } : undefined, tab: o.panel ? false : undefined, phoneTop: o.panel ? [] : undefined, phoneMain: o.panel ? detail(o.panel) : undefined, over: o.over });
const box = (x) => [P.card(x, 'padding:8px 16px')];

module.exports = [
  ...board('RW-comentarios', 'lista', { phoneReplaces: ['RW-comentarios-420.dc.html'] }),
  ...board('RW-comentarios-coordinadora', 'coordinadora', { coord: true }),
  ...board('RW-comentarios-pestana', 'otra pestaña elegida', { on: 2, main: [list(null, 'Revisado'), pager('Mostrando 5 de 6 comentarios · página 1 de 2')], covers: A(126) }),
  ...board('RW-comentarios-panel', 'comentario', { panel: {} }),
  ...board('RW-comentarios-panel-resuelto', 'comentario resuelto con nota', { panel: { resolved: true } }),
  ...board('RW-comentarios-panel-error', 'comentario · no se guardó', { panel: { fail: 'No pudimos guardar. Inténtalo de nuevo.' } }),
  ...board('RW-comentarios-panel-ya-no-existe', 'comentario que ya no existe', { panel: { fail: 'Este comentario ya no existe. Cierra el panel y vuelve a abrir la lista.' }, covers: A(123) }),
  ...board('RW-comentarios-guardado', 'tras guardar', { over: toast('Guardamos el comentario.') }),
  ...board('RW-comentarios-exportar-error', 'exportar CSV · error', { main: [P.note('alert', 'No pudimos exportar los comentarios. Inténtalo de nuevo.', { danger: true }), list(null)] }),
  ...board('RW-comentarios-vacio', 'sin comentarios', { zero: true, main: box(S.empty({ fig: 'side.png', title: 'Todavía no hay comentarios.', text: 'Llegan desde «Enviar comentarios», en el Perfil de las dos apps.' })) }),
  ...board('RW-comentarios-filtro-vacio', 'filtro sin comentarios', { on: 3, main: box(S.empty({ fig: 'side.png', title: 'Ningún comentario con estos filtros.', text: 'Llegan desde «Enviar comentarios», en el Perfil de las dos apps.' })) }),
  ...board('RW-comentarios-error', 'error de carga', { covers: A(122), main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los comentarios.', retry: 'Reintentar' })) }),
];
