// The administrator's «Comentarios» from her Perfil (comments/comments-screen.tsx, comments-list.tsx, comments-filter-sheet.tsx,
// comment-screen.tsx, comment-words.ts). The list keeps the tab bar (Perfil open) with the back control «Perfil»; one comment is a
// task (no tab bar) whose «Guardar» ends the form. The tabs say their count only on the open one; «Filtrar» fills once a filter
// is on, and one chip with × sums the filters up. Sample: Nuevos 3 (Isabel Arce today 09:20, Valeria Quiroga and Daniela Ortiz
// yesterday), Revisados 6, Resueltos 14; the notices on E-F20 quote the same three.
const Y = require('./70-perfil-0-piezas.cjs');
const { G, P, S, C, h, tx, icon, tarea, Q, X } = Y;
const board = X.board('Administradora · comentarios');

const TAG = (size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8z"/><circle cx="8.500" cy="8.500" r="1.300"/></svg>`;
const ISABEL = { ini: 'IA', name: 'Isabel Arce', time: 'hoy 09:20', kind: 'Problema · App de clientas', text: 'No encuentro dónde ver mi lista de espera desde Inicio. Tengo que entrar a Mis reservas cada vez.', cut: 'No encuentro dónde ver mi lista de espera desde Inicio. Tengo…' };
const VALERIA = { ini: 'VQ', name: 'Valeria Quiroga', time: 'ayer 20:15', kind: 'Sugerencia · App de clientas', text: 'Me gustaría poder elegir mi máquina de Reformer al reservar.' };
const DANIELA = { ini: 'DO', name: 'Daniela Ortiz', time: 'ayer 18:05', kind: 'Sugerencia · App del personal', text: 'Sería útil ver en la agenda cuántas clientas nuevas vienen a cada clase.', cut: 'Sería útil ver en la agenda cuántas clientas…' };
const REVISADOS = [
  { ini: 'LF', name: 'Lucía Fernández', time: 'mié 25 nov', kind: 'Problema · App de clientas', text: 'La app se cerró cuando subí la foto de mi comprobante.' },
  { ini: 'CR', name: 'Camila Rojas', time: 'mar 24 nov', kind: 'Otro · App del personal', text: '¿Se puede cambiar el sonido de las notificaciones?' },
  { ini: 'SG', name: 'Sofía Guzmán', time: 'lun 23 nov', kind: 'Sugerencia · App de clientas', text: 'Estaría bien recibir un recordatorio el día antes de la clase.', cut: 'Estaría bien recibir un recordatorio el día antes de la…' },
  { ini: 'MP', name: 'Mariana Peña', time: 'dom 22 nov', kind: 'Problema · App de clientas', text: 'No me llegó el correo para cambiar mi contraseña.' },
];

// CommentRow: initials, the name with its time, type and app, two lines of the text (cut as the clamp cuts it), the chevron.
const fila = (c) => h('a', { style: `display:flex;align-items:flex-start;gap:12px;padding:12px 14px;text-decoration:none;color:${C.r600}`, href: Y.F.comentario, 'data-c': 'fila' }, P.avatar(c.ini),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', h('span', 'display:flex;justify-content:space-between;align-items:baseline;gap:8px', tx('titulo-fila', c.name, 'flex:1;min-width:0'), tx('secundario', c.time)),
    tx('secundario', c.kind), tx('cuerpo', c.cut || c.text)), icon('chev', 18, 'currentColor', 'margin-top:12px'));
const lista = (list) => P.card(list.map((c, i) => [i > 0 && X.raya(14), fila(c)]), 'overflow:hidden', { 'data-c': 'lista' });
const filtrar = (n) => h('a', { style: `display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;text-decoration:none;flex-shrink:0;${n ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r400}`}`, href: Y.F.filtrar, 'data-sel': n ? '1' : undefined, 'data-c': 'boton' }, TAG(), tx('boton-chico', n ? `Filtrar · ${n}` : 'Filtrar'));
const chip = (text) => h('span', `display:inline-flex;align-items:center;gap:6px;align-self:flex-start;min-height:32px;padding:0 4px 0 12px;border-radius:999px;background:${C.r50};border:1px solid ${C.r200}`, tx('compacto', text),
  h('a', { style: `width:44px;height:44px;margin:-6px -6px -6px -10px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: Y.F.comentarios, 'aria-label': 'Quitar filtro' }, h('span', `width:24px;height:24px;border-radius:12px;background:${C.blanco};border:1px solid ${C.r200};display:inline-flex;align-items:center;justify-content:center`, icon('x', 12))));
const resumen = (count, n, filter) => P.card([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', tx('titulo-fila', count), filtrar(n)), filter && chip(filter)], 'padding:8px 8px 8px 16px;display:flex;flex-direction:column;gap:6px', { 'data-c': 'resumen' });
const TABS = (on, n) => P.seg(['Nuevos', 'Revisados', 'Resueltos'].map((t, i) => (i === on ? `${t} · ${n}` : t)), on);
// comentarios({ on, n, count, filters, filter, body, over, scroll, hide })
const comentarios = (o) => screen(o);
function screen(o) {
  const kids = [TABS(o.on || 0, o.n ?? 3), resumen(o.count, o.filters || 0, o.filter), ...o.body];
  return Y.screen({ tabs: G.patricia.tabs, on: 3, gap: 12, deco: 'none', over: o.over, body: [P.title('Comentarios', { back: 'Perfil', href: 'E-F03.dc.html' }), o.scroll ? Y.K.desliza(kids, o.scroll, o.hide) : kids] });
}
const nuevos = (o = {}) => comentarios({ count: '3 comentarios', body: [lista([ISABEL, VALERIA, DANIELA])], ...o });

// The filter sheet: «Tipo» and «App» as chips (radio), the count it would show on the one solid button, «Quitar filtros».
const opciones = (label, list, on) => h('div', 'display:flex;flex-direction:column;gap:8px', tx('titulo-fila', label), P.chips(list, on, true));
const hoja = (button) => S.sheet({ title: 'Filtrar comentarios', body: [opciones('Tipo', ['Todos', 'Problema', 'Sugerencia', 'Otro'], 1), opciones('App', ['Las dos', 'Clientas', 'Personal'], 0)],
  actions: [P.btn(button, { href: 'E-F26.dc.html' }), P.link('Quitar filtros', { href: Y.F.comentarios })] });
const vacio = S.empty({ fig: 'side.png', title: 'No hay comentarios aquí.', text: 'Cuando llegue un comentario, lo verás aquí.' });

// --- one comment ----------------------------------------------------------------------------------------------------------------
const hecho = (k, v) => h('div', 'display:flex;flex-direction:column;gap:2px;padding:12px 16px', tx('cuerpo', k), tx('titulo-fila', v));
// detalle({ c, line, app, sent, status, note, saved, failed, scroll })
const detalle = (o) => tarea({ title: 'Comentario', back: 'Comentarios', href: Y.F.comentarios, scroll: o.scroll, body: [
  P.card([P.avatar(o.c.ini), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', o.c.name), tx('secundario', o.line)), P.pill(o.c.kind.split(' · ')[0], 'solid')], 'display:flex;align-items:center;gap:12px;padding:12px 14px'),
  P.card(tx('cuerpo', o.c.text), 'padding:14px 16px'),
  P.card([hecho('App', o.app), X.raya(16), hecho('Enviado', o.sent)], 'overflow:hidden', { 'data-c': 'datos' }),
  P.card([tx('etiqueta', 'Estado'), P.seg(['Nuevo', 'Revisado', 'Resuelto'], o.status || 0),
    S.field({ label: 'Qué cambiamos', area: true, value: o.note, placeholder: 'Ej.: Arreglamos la lista de reservas en la versión 1.0.2.', hint: 'Nota interna: la clienta o el equipo no la ven.' }),
    o.failed && Q.fallo('No pudimos guardar. Inténtalo de nuevo.'), o.saved && tx('secundario', 'Guardado.')], 'padding:14px 16px;display:flex;flex-direction:column;gap:12px'),
  P.btn('Guardar', { href: '#' })] });
const isabel = (o = {}) => detalle({ c: ISABEL, line: 'Clienta · isabel@ejemplo.com', app: 'App de clientas · 1.3.0 · iOS 26.1', sent: 'vie 27 nov · 09:20', ...o });
const NOTA = 'Le mostramos dónde ver su lista de espera desde Mis reservas.';

module.exports = [
  board('E-F18.dc.html', 'F18 · Comentarios · nuevos', nuevos()),
  board('E-F18c.dc.html', 'F18c · Comentarios · «Revisados» abierta: el conteo pasa a ella', comentarios({ on: 1, n: 6, count: '6 comentarios', body: [lista(REVISADOS)] }), ['EP-C-126']),
  board('E-F18a.dc.html', 'F18a · Comentarios · pestaña vacía (Nuevos con el filtro «Otro»)', comentarios({ count: '0 comentarios', filters: 1, filter: 'Otro', body: [vacio] }), ['EP-C-124']),
  board('E-F18b.dc.html', 'F18b · Comentarios · más de 50: «Ver más comentarios» al final (dato de este tablero: 64 resueltos)', comentarios({ on: 2, n: 64, count: '64 comentarios', scroll: 136, hide: 2, body: [lista(REVISADOS.slice(1)), P.btn('Ver más comentarios', { kind: 'outline', href: '#' })] }), ['EP-C-125']),
  board('E-F25.dc.html', 'F25 · Comentarios · hoja Filtrar', nuevos({ over: hoja('Ver 1 comentario') })),
  board('E-F25a.dc.html', 'F25a · Comentarios · hoja Filtrar con el conteo aún cargando', nuevos({ over: hoja('Ver comentarios') }), ['EP-C-127']),
  board('E-F26.dc.html', 'F26 · Comentarios · con filtro «Problema»', comentarios({ count: '1 comentario', filters: 1, filter: 'Problema', body: [lista([ISABEL])] })),
  board('E-F19.dc.html', 'F19 · Comentario · detalle', isabel()),
  board('E-F19a.dc.html', 'F19a · Comentario · guardado', isabel({ status: 1, note: NOTA, saved: true, scroll: 250 }), ['EP-C-128']),
  board('E-F19b.dc.html', 'F19b · Comentario · no se pudo guardar', isabel({ status: 1, note: NOTA, failed: true, scroll: 250 }), ['EP-C-129']),
  board('E-F19c.dc.html', 'F19c · Comentario · desde la app del personal (Android)', detalle({ c: DANIELA, line: 'Instructora · daniela@ejemplo.com', app: 'App del personal · 1.3.0 · Android 15', sent: 'jue 26 nov · 18:05' }), ['EP-C-130']),
  board('E-F19d.dc.html', 'F19d · Comentario · no se pudo cargar', tarea({ title: 'Comentario', back: 'Comentarios', href: Y.F.comentarios, body: [Q.errorCarga('No pudimos cargar el comentario.')] }), ['EP-C-170']),
];
