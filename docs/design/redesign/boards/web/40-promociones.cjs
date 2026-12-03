// Batch 14 · Promociones (apps/admin-web/src/promotions/, campaigns/, oversight/referrals/): the app's home carousel, the
// campaign classes and the referrals. Clases de campaña is the Administrator's only; the Coordinator sees Carrusel and Referidos.
const W = require('./00-piezas.cjs');
const { P, S, C, SOMBRA, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, drawer, toast, search, pager } = W;

const A = (...n) => n.map((x) => `W-A-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const TABS = (on, coord) => views(coord ? ['Carrusel', 'Referidos'] : ['Carrusel', 'Clases de campaña', 'Referidos'], on);

// --- the carousel ------------------------------------------------------------------------------------------------------------------
// [title, dates line, state label, label kind, illustration or null]
const PROMOS = [
  ['Reformer en pareja', 'Del dom 15 nov al jue 31 dic', 'Activa', 'solid', 'reformer_w.png'],
  ['Clases de Barre los sábados', 'Del sáb 5 dic al jue 31 dic', 'Borrador', 'outline', 'cobra_w.png'],
  ['Navidad en Emma', 'Sin fechas todavía', 'Borrador', 'outline', null],
];
const MORE = [['Mat al amanecer', 'Desde el sáb 5 dic', 'Programada', 'outline', 'side_w.png'], ['Semana de puertas abiertas', 'Hasta el dom 15 nov', 'Finalizada', 'danger', 'plank_w.png']];
const thumb = (fig, w = 112) => (fig
  ? h('span', `flex:none;width:${w}px;height:${Math.round(w * 9 / 16)}px;border-radius:12px;background:linear-gradient(140deg,${C.r400},${C.r600});position:relative;overflow:hidden`, h('img', { src: `ill/${fig}`, alt: '', style: `position:absolute;right:-6px;bottom:-4px;width:${Math.round(w * 0.9)}px;opacity:.85` }))
  : h('span', `flex:none;width:${w}px;height:${Math.round(w * 9 / 16)}px;border-radius:12px;border:1.5px dashed ${C.r400};background:${C.r50};display:flex;align-items:center;justify-content:center`, tx('pastilla', 'Sin imagen')));
const handle = (pressed) => h('a', { style: `width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600};${pressed ? `background:${C.r200};box-shadow:inset 0 2px 4px rgba(147,97,93,.35);` : ''}`, href: '#', 'aria-label': 'Mover' },
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>');
const promoCard = (p, i, o = {}) => h('div', { style: `display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:${RADIO.tarjeta}px;${o.sel ? `background:${C.r600};color:${C.blanco};` : `background:${C.blanco};color:${C.r600};`}border:1px solid ${C.r100};box-shadow:${o.lift ? SOMBRA.flotante : SOMBRA.tarjeta};${o.lift ? 'transform:rotate(-1.2deg);' : ''}${o.sunk ? `background:${C.r100};box-shadow:none;` : ''}`, 'data-c': 'promocion', 'data-sel': o.sel ? '1' : undefined },
  handle(o.grab), h('span', `width:28px;height:28px;border-radius:14px;flex:none;display:inline-flex;align-items:center;justify-content:center;${o.sel ? `background:${C.blanco};color:${C.r600}` : `background:${C.r100}`}`, tx('pastilla', String(i + 1))),
  thumb(p[4]), h('a', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;color:inherit;text-decoration:none', href: 'RW-promos-editar-activa.dc.html' }, tx('titulo-fila', p[0]), tx('secundario', p[1])), P.pill(p[2], o.sel ? 'white' : p[3]));
const promoList = (o = {}) => (ctx) => h('div', { style: 'display:flex;flex-direction:column;gap:10px', 'data-c': 'carrusel' },
  (o.list || PROMOS).map((p, i) => [o.drop === i && h('div', `display:flex;align-items:center;gap:8px;color:${C.r600}`, h('span', `flex:1;height:3px;border-radius:2px;background:${C.r600}`), tx('pastilla', 'Soltar en posición 1'), h('span', `flex:1;height:3px;border-radius:2px;background:${C.r600}`)),
    ctx.wide ? promoCard(p, i, { sel: o.sel === i, lift: o.lift === i, grab: o.grab === i, sunk: o.grab !== undefined && o.grab !== i })
      : P.card([h('div', 'display:flex;align-items:center;gap:10px', thumb(p[4], 96), h('a', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;color:inherit;text-decoration:none', href: 'RW-promos-editar-activa-cel.dc.html' }, tx('titulo-fila', p[0]), tx('secundario', p[1])), handle(o.grab === i)), h('div', 'display:flex;align-items:center;gap:8px', tx('pastilla', `Posición ${i + 1}`, 'flex:1'), P.pill(p[2], p[3]))], 'display:flex;flex-direction:column;gap:8px;padding:12px')]));
const promoHead = (o = {}) => ({ title: 'Promociones', sub: o.empty ? 'Ninguna promoción en el carrusel' : `${(o.list || PROMOS).length} promociones · arrastra para cambiar el orden`, actions: [act('Nueva promoción', { icon: 'plus', kind: o.form ? 'outline' : 'solid', href: 'RW-promos-nueva.dc.html' })] });
// The editor: image, title, description, dates, then save / publish / end.
const IMG = (o) => (o.noImage
  ? h('div', `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:150px;border-radius:${RADIO.celda}px;border:1.5px dashed ${o.imgError ? C.destructivo : C.r400};background:${C.r50};padding:16px;text-align:center`, o.uploading ? [h('span', { style: `width:28px;height:28px;border-radius:14px;border:3px solid ${C.r200};border-top-color:${C.r600};box-sizing:border-box`, role: 'status' }), tx('compacto-600', 'Subiendo la imagen…')] : [icon('upload', 26), tx('compacto-600', 'Sube una imagen'), tx('secundario', 'Arrastra el archivo o haz clic · JPG, PNG o WEBP horizontal, mínimo 1200 × 675 px')])
  : [h('div', `position:relative;border-radius:${RADIO.celda}px;overflow:hidden;background:linear-gradient(140deg,${C.r400},${C.r600});aspect-ratio:${o.wideImg ? '21/9' : '16/9'}`, h('img', { src: `ill/${o.fig || 'reformer_w.png'}`, alt: '', style: 'position:absolute;right:4%;bottom:-6%;width:70%;opacity:.85' }),
    o.wideImg && [h('span', 'position:absolute;left:0;top:0;bottom:0;width:12%;background:rgba(80,50,48,.45)'), h('span', 'position:absolute;right:0;top:0;bottom:0;width:12%;background:rgba(80,50,48,.45)')]),
    tx('secundario', o.wideImg ? 'reformer-pareja.jpg · 2400 × 1029' : 'Imagen actual · 1500 × 1001'), tx('secundario', o.wideImg ? 'Se recorta al centro en 16:9: se pierden los bordes laterales.' : 'Se recorta al centro en 16:9: se pierden los bordes superior e inferior.'),
    h('div', 'display:flex;gap:10px;align-items:center', P.smallBtn('Cambiar imagen', 'upload'), linkBtn('Quitar', { danger: true }))]);
const editor = (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }),
  h2('Imagen'), IMG(o), o.imgError && P.note('alert', o.imgError, { danger: true }), o.imgNote && P.note('info', o.imgNote),
  S.field({ label: 'Título', value: o.title ?? 'Reformer en pareja', placeholder: '', error: o.titleErr }),
  S.field({ label: 'Descripción', value: o.desc ?? 'Ven con una amiga a Reformer los martes y jueves y cada una paga su clase a mitad de precio.', area: true, error: o.descErr }),
  h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px', S.field({ label: 'Fecha de inicio', value: o.noDates ? '' : o.start || '15/11/2026', placeholder: 'dd/mm/aaaa', icon: 'cal', error: o.startErr }), S.field({ label: 'Fecha de fin', value: o.noDates ? '' : o.end || '31/12/2026', placeholder: 'dd/mm/aaaa', icon: 'cal', error: o.endErr })),
  tx('secundario', 'Entre esas dos fechas la promoción aparece en el inicio de la app; fuera del rango se guarda pero no se muestra.'),
  o.range && P.note(o.range.startsWith('Hoy está fuera') ? 'clock' : 'check', o.range),
  o.fail && P.note('alert', o.fail, { danger: true }),
  o.published ? acts(act('Guardar cambios'), act('Dejar de publicar', { kind: 'outline' }), act('Eliminar promoción', { kind: 'danger', href: 'RW-promos-eliminar.dc.html' }))
    : acts(act('Guardar borrador', { kind: 'outline' }), act('Publicar'), !o.isNew && act('Eliminar promoción', { kind: 'danger', href: 'RW-promos-eliminar.dc.html' }))];
const editHead = (o) => h('div', 'display:flex;align-items:center;gap:10px', h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', o.isNew ? 'Nueva promoción' : 'Editar promoción'), tx('secundario', o.isNew ? 'Entrará al final del carrusel' : `Posición ${o.pos || 1} en el carrusel`)), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-promos.dc.html', 'aria-label': 'Cerrar' }, icon('x', 20)));
const promoBoard = (id, title, o = {}) => page({ id, title: `Promociones · ${title}`, section: 'Promociones · carrusel', lot: 14, group: 'Promociones', page: 'Carrusel', branch: 'Todo el estudio', role: o.coord ? 'coord' : 'admin', fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces, sideW: 460,
  head: promoHead({ ...o, form: !!o.edit }), top: [TABS(0, o.coord), o.top],
  main: o.main || [promoList(o)], side: o.edit && [panel([editHead(o.edit), editor(o.edit)])],
  phoneHead: o.edit ? { title: o.edit.isNew ? 'Nueva promoción' : 'Editar promoción', sub: o.edit.isNew ? 'Entrará al final del carrusel' : `Posición ${o.edit.pos || 1} en el carrusel`, back: 'Promociones', backHref: 'RW-promos-cel.dc.html' } : undefined,
  tab: o.edit ? false : undefined, phoneTop: o.edit ? [] : undefined, phoneMain: o.edit ? editor(o.edit) : o.phoneMain, over: o.over });
const PUB = { published: true, pos: 1, range: 'Se está mostrando ahora: hoy está dentro del rango.' };
const DRAFT = { pos: 2, fig: 'cobra_w.png', title: 'Clases de Barre los sábados', desc: 'Una hora de Barre con Lorena cada sábado a las 10:00, para todos los niveles.', start: '05/12/2026', end: '31/12/2026' };
const NOIMG = { pos: 3, noImage: true, title: 'Navidad en Emma', desc: 'Clases especiales y sorpresas del 20 al 24 de diciembre.', noDates: true };

// --- campaign classes --------------------------------------------------------------------------------------------------------------
const CAMPS = [['Campaña de noviembre', 'lun 2 nov'], ['Fin de año 2025', 'lun 29 dic 2025']];
const campList = (o = {}) => (o.empty ? P.card(S.empty({ fig: 'side.png', title: 'Aún no diste ninguna campaña.' }), 'padding:8px 16px')
  : P.rows([...(o.added ? [['Navidad 2026', 'vie 27 nov']] : []), ...CAMPS].map(([n, d]) => ({ icon: 'gift', title: n, right: d }))));
const stepBtn = (label, kids) => h('a', { style: `width:44px;height:44px;border-radius:22px;border:1px solid ${C.r400};display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': label }, kids);
const campForm = (o = {}) => {
  const n = o.n ?? 1; const people = o.none ? 0 : 41; const total = n > 4 ? null : n * people;
  return [o.summary && P.note('alert', o.summary, { danger: true }),
    S.field({ label: 'Nombre de la campaña', value: o.name ?? '', placeholder: 'Ej.: Navidad 2026', error: o.nameErr }), o.repeat && P.note('info', 'Ya diste la campaña «Campaña de noviembre» el 2 de noviembre. Si la das otra vez, cada clienta recibe las clases de nuevo.'),
    h('div', 'display:flex;flex-direction:column;gap:6px', tx('compacto-600', 'Clases para cada clienta'), h('div', 'display:flex;align-items:center;gap:10px', stepBtn('Una menos', h('span', `width:14px;height:2px;background:${C.r600};display:block`)), h('span', `min-width:64px;height:52px;border-radius:${RADIO.celda}px;border:${n > 4 ? `2px solid ${C.destructivo}` : `1px solid ${C.r400}`};background:${C.blanco};display:inline-flex;align-items:center;justify-content:center`, tx('titulo-lista', String(n))), stepBtn('Una más', icon('plus', 18))),
      n > 4 ? h('span', `display:flex;align-items:center;gap:6px;color:${C.destructivo}`, icon('alert', 16), tx('secundario', 'De 1 a 4 clases.')) : tx('secundario', 'De 1 a 4 clases.')),
    h('div', 'display:flex;flex-direction:column;gap:6px', tx('compacto-600', 'Quiénes la reciben'), h('div', 'align-self:flex-start', P.chips([`Clientas activas · ${people}`], 0, true))),
    total !== null && P.card([tx('etiqueta', 'Resumen'), tx('cifra', `Vas a regalar ${total} clases en total`), tx('compacto', `${people} clientas la recibirán. No se puede deshacer.`)], 'display:flex;flex-direction:column;gap:6px;padding:14px'),
    total === null && tx('compacto', `${people} clientas la recibirán. No se puede deshacer.`),
    o.fail && P.note('alert', o.fail, { danger: true }),
    acts(act(total === null ? 'Regalar las clases' : `Regalar ${total} clases`, { kind: people === 0 || total === null ? 'off' : 'solid' }), linkBtn('Cancelar'))];
};
const campBoard = (id, title, o = {}) => page({ id, title: `Promociones · clases de campaña · ${title}`, section: 'Promociones · clases de campaña', lot: 14, group: 'Promociones', page: 'Clases de campaña', branch: 'Todo el estudio', fixed: !!o.over || !!o.form, phoneFixed: o.form && !o.over ? false : undefined, laptopH: o.form ? 1100 : undefined, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Clases de campaña', sub: 'Clases extra para el inicio de año o las vacaciones. No cambia ningún precio.', actions: [act('Nueva campaña', { icon: 'gift', kind: o.form ? 'outline' : 'solid', href: 'RW-campana-panel.dc.html' })] }, top: [TABS(1)],
  main: o.main || [campList(o)], phoneHead: o.form ? { title: 'Nueva campaña', back: 'Clases de campaña', backHref: 'RW-campana-cel.dc.html' } : undefined, tab: o.form ? false : undefined, phoneTop: o.form ? [] : undefined, phoneMain: o.form ? campForm(o.form) : undefined,
  over: (o.form || o.over) && ((ctx) => W.R([o.form && ctx.wide && drawer({ title: 'Nueva campaña', body: campForm(o.form), w: 500 }), o.over], ctx)) });

// --- referrals ---------------------------------------------------------------------------------------------------------------------
const REFS = [['LF', 'Lucía Fernández', '2 referidas en total', 'Mariana Quiroga · se registró jue 5 nov · compró jue 5 nov', ['Sumada el jue 5 nov']], ['LF', 'Lucía Fernández', '2 referidas en total', 'Fabiola Torrez · se registró vie 27 nov · todavía no compró', ['Se suma con su próximo plan']], ['CM', 'Carla Mendoza', '1 referida en total', 'Valentina Arce · se registró lun 9 nov · compró mar 10 nov', ['Sumada el mar 10 nov']]];
const refBoard = (id, title, o = {}) => page({ id, title: `Promociones · referidos · ${title}`, section: 'Promociones · referidos', lot: 14, group: 'Promociones', page: 'Referidos', branch: 'Todo el estudio', role: o.coord ? 'coord' : 'admin', covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Referidos', sub: o.sub || '3 referidos' }, top: [TABS(o.coord ? 1 : 2, o.coord), search('Buscar por nombre de clienta', { value: o.q })],
  main: o.main || [(ctx) => P.rows(REFS.map(([i, n, s, d, pl]) => ({ initials: i, title: n, sub: s, sub2: d, [ctx.wide ? 'pill' : 'pillBelow']: pl }))), pager('Mostrando 1–3 de 3 referidos · página 1 de 1')] });
const refEmpty = (title, text) => [P.card(S.empty({ fig: 'side.png', title, text }), 'padding:8px 16px')];

module.exports = [
  // Carousel.
  ...promoBoard('RW-promos', 'carrusel', { covers: G(34), phoneReplaces: ['RW-promos-420.dc.html'] }),
  ...promoBoard('RW-promos-estados', 'programada y finalizada', { list: [...PROMOS, ...MORE], covers: A(110) }),
  ...promoBoard('RW-promos-coordinadora', 'coordinadora (sin Clases de campaña)', { coord: true, covers: A(116) }),
  ...promoBoard('RW-promos-vacio', 'carrusel vacío', { empty: true, main: [P.card(S.empty({ fig: 'side.png', title: 'Todavía no hay promociones.', text: 'Crea la primera con «Nueva promoción»; las clientas la verán en el inicio de la app cuando la publiques.' }), 'padding:8px 16px')] }),
  ...promoBoard('RW-promos-error', 'error de carga', { covers: A(106), main: [P.card(S.error({ icon: 'alert', text: 'No pudimos cargar las promociones.', retry: 'Reintentar' }), 'padding:8px 16px')] }),
  ...promoBoard('RW-promos-arrastre', 'arrastrando', { lift: 1, drop: 0 }),
  ...page({ id: 'RW-promos-teclado', title: 'Promociones · tarjeta tomada con el teclado', section: 'Promociones · carrusel', lot: 14, only: 'laptop', group: 'Promociones', page: 'Carrusel', branch: 'Todo el estudio', covers: G(33), head: promoHead(), top: [TABS(0)], main: [promoList({ grab: 1 })] }),
  ...promoBoard('RW-promos-orden-error', 'orden no guardado: la lista cambió', { top: P.note('alert', 'No pudimos guardar el orden: la lista cambió. Vuelve a intentarlo.', { danger: true }), covers: G(32) }),
  ...promoBoard('RW-promos-orden-fallo', 'orden no guardado', { top: P.note('alert', 'No pudimos guardar el orden. Vuelve a intentarlo.', { danger: true }) }),
  ...promoBoard('RW-promos-guardada', 'tras publicar', { over: toast('Promoción «Clases de Barre los sábados» publicada.') }),
  ...promoBoard('RW-promos-guardada-borrador', 'tras guardar el borrador', { over: toast('Promoción «Navidad en Emma» guardada como borrador.'), covers: A(107) }),
  ...promoBoard('RW-promos-despublicada', 'tras dejar de publicar', { over: toast('Promoción «Reformer en pareja» ya no se publica en la app.'), covers: A(108) }),
  ...promoBoard('RW-promos-eliminada', 'tras eliminar', { list: PROMOS.slice(0, 2), over: toast('Promoción «Navidad en Emma» eliminada.'), covers: A(109) }),
  // The editor.
  ...promoBoard('RW-promos-nueva', 'nueva promoción', { edit: { isNew: true, noImage: true, title: '', desc: '', noDates: true } }),
  ...promoBoard('RW-promos-nueva-errores', 'nueva · sin título ni descripción', { edit: { isNew: true, noImage: true, title: '', desc: '', noDates: true, summary: 'Faltan 2 datos para guardar', titleErr: 'Escribe el título.', descErr: 'Escribe la descripción.' } }),
  ...promoBoard('RW-promos-largos', 'textos demasiado largos y fechas al revés', { edit: { ...DRAFT, title: 'Clases de Barre los sábados con Lorena Choque en la Sucursal Achumani para todas las clientas', titleErr: 'Escribe hasta 80 caracteres.', descErr: 'Escribe hasta 280 caracteres.', start: '31/12/2026', end: '05/12/2026', endErr: 'La fecha de fin no puede ser anterior a la de inicio.' }, covers: A(114) }),
  ...promoBoard('RW-promos-editar-borrador', 'editar · borrador', { edit: DRAFT }),
  ...promoBoard('RW-promos-editar-activa', 'editar · publicada', { edit: PUB, phoneReplaces: ['RW-promos-panel-420.dc.html'] }),
  ...promoBoard('RW-promos-fuera-de-rango', 'publicada fuera de rango, aviso al cambiar la imagen', { edit: { ...PUB, start: '01/12/2026', range: 'Hoy está fuera del rango: se guarda pero no se muestra.', imgNote: 'Al cambiar la imagen, la promoción deja de publicarse al guardar; publícala de nuevo cuando la nueva imagen esté lista.' }, covers: A(113) }),
  ...promoBoard('RW-promos-recorte', 'imagen que no es 16:9', { edit: { ...PUB, wideImg: true }, covers: G(35) }),
  ...promoBoard('RW-promos-editar-sin-imagen', 'editar · borrador sin imagen', { edit: NOIMG }),
  ...promoBoard('RW-promos-subiendo', 'subiendo la imagen', { edit: { ...NOIMG, uploading: true }, covers: A(111) }),
  ...promoBoard('RW-promos-imagen-rechazada', 'imagen rechazada', { edit: { ...NOIMG, imgError: 'La imagen debe medir al menos 1200 × 675 píxeles.' }, covers: A(112) }),
  ...promoBoard('RW-promos-imagen-quitada', 'publicada sin imagen · aviso', { edit: { ...PUB, noImage: true, imgNote: 'Sin imagen, la promoción deja de publicarse al guardar; publícala de nuevo cuando subas otra.' } }),
  ...promoBoard('RW-promos-publicar-sin-fechas', 'publicar · faltan fechas', { edit: { ...NOIMG, noImage: false, fig: 'side_w.png', summary: 'Faltan 2 datos para guardar', startErr: 'Elige la fecha de inicio.', endErr: 'Elige la fecha de fin.' } }),
  ...promoBoard('RW-promos-publicar-rechazado', 'publicación rechazada', { edit: { ...NOIMG, fail: 'Sube una imagen antes de publicar.' }, covers: A(126) }),
  ...promoBoard('RW-promos-rechazo-servidor', 'rechazo del servidor', { edit: { ...PUB, fail: 'La imagen todavía se está procesando. Espera un momento y vuelve a intentarlo.' }, covers: A(115) }),
  ...promoBoard('RW-promos-rechazo-otro', 'otros rechazos al guardar', { edit: { ...DRAFT, fail: 'Ya guardamos esta promoción con otros datos. Cierra el panel y vuelve a abrir la lista.' }, covers: G(31) }),
  ...promoBoard('RW-promos-eliminar', 'eliminar promoción', { edit: DRAFT, over: dialog({ title: '¿Eliminar la promoción «Clases de Barre los sábados»?', text: 'Se quita del carrusel y de esta lista, y su imagen se borra. Esta acción no se puede deshacer.', actions: [act('Eliminar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  // Campaign classes.
  ...campBoard('RW-campana', 'lista', { phoneReplaces: ['RW-campana-420.dc.html'] }),
  ...campBoard('RW-campana-vacia', 'sin campañas', { empty: true }),
  ...campBoard('RW-campana-error', 'error de carga', { covers: A(117), main: [P.card(S.error({ icon: 'alert', text: 'No pudimos cargar las clientas de la campaña.', retry: 'Reintentar' }), 'padding:8px 16px')] }),
  ...campBoard('RW-campana-panel', 'nueva campaña', { form: {}, phoneReplaces: ['RW-campana-panel-420.dc.html'] }),
  ...campBoard('RW-campana-errores', 'nueva · sin nombre', { form: { summary: 'Falta 1 dato para guardar', nameErr: 'Escribe el nombre de la campaña.' } }),
  ...campBoard('RW-campana-clases-fuera', 'nueva · 5 clases', { form: { name: 'Navidad 2026', n: 5, summary: 'Falta 1 dato para guardar' } }),
  ...campBoard('RW-campana-nombre-largo', 'nueva · nombre de más de 80 caracteres (fallo: texto en inglés)', { form: { name: 'Navidad 2026 para todas las clientas activas de la Sucursal Achumani y de la Sucursal Norte', nameErr: 'Too big: expected string to have <=80 characters' }, covers: G(36) }),
  ...campBoard('RW-campana-sin-clientas', 'nueva · ninguna clienta activa', { form: { name: 'Navidad 2026', none: true }, covers: G(37) }),
  ...campBoard('RW-campana-repetida', 'nueva · nombre ya dado', { form: { name: 'Campaña de noviembre', n: 2, repeat: true } }),
  ...campBoard('RW-campana-fallo', 'nueva · no se pudieron dar las clases', { form: { name: 'Navidad 2026', fail: 'No pudimos dar las clases. Inténtalo de nuevo.' }, covers: A(118) }),
  ...campBoard('RW-campana-confirmar', 'confirmar campaña', { form: { name: 'Navidad 2026' }, over: dialog({ title: '¿Dar las clases de campaña?', text: 'Cada clienta activa recibe las clases: en su plan vigente o, si no tiene uno, en su próximo plan. Ningún precio cambia.', actions: [act('Confirmar campaña'), act('Volver', { kind: 'outline' })] }) }),
  ...campBoard('RW-campana-dada', 'campaña dada', { added: true, over: toast('41 clientas recibieron 1 clase extra.') }),
  ...campBoard('RW-campana-dada-sin-plan', 'campaña dada con clientas sin plan', { added: true, over: toast('41 clientas recibieron 1 clase extra. 2 sin plan: se les suma en su próximo plan (Fabiola Torrez, Rocío Vargas).'), covers: A(119) }),
  // Referrals.
  ...refBoard('RW-referidos', 'lista', { covers: A(121), phoneReplaces: ['RW-referidos-420.dc.html'] }),
  ...refBoard('RW-referidos-coordinadora', 'coordinadora', { coord: true }),
  ...refBoard('RW-referidos-vacio', 'ninguno', { sub: 'Todavía no hay referidos en el estudio', main: refEmpty('Todavía no hay referidos.', 'Un referido nace cuando una clienta se registra con el código de otra.') }),
  ...refBoard('RW-referidos-sin-resultados', 'búsqueda sin resultados', { q: 'zzzz', main: refEmpty('No se encontró ningún referido.', 'Revisa cómo escribiste el nombre de la clienta. Un referido nace cuando una clienta se registra con el código de otra.') }),
  ...refBoard('RW-referidos-error', 'error de carga', { covers: A(120), main: [P.card(S.error({ icon: 'alert', text: 'No pudimos cargar los referidos.', retry: 'Reintentar' }), 'padding:8px 16px')] }),
];
