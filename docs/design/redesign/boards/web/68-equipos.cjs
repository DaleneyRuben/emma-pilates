// Batch 16 · Estudio · Equipos (apps/admin-web/src/back-office/equipment/): open faults first (rows with their actions), then the
// equipment types of the branch as rows that open in place: units by number (Reformer 1, 2…) or by count (Balones 12, 1 dañado).
// Panels open beside the page on the laptop and as a screen on the phone. The Coordinator works the same without «Nuevo tipo de
// equipo» and «Editar tipo».
const W = require('./00-piezas.cjs');
const { P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, toast } = W;

const SECTION = 'Estudio · equipos';
const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const box = (x) => [P.card(x, 'padding:8px 16px')];
const FAULTS = [
  { title: 'Reformer 3', text: 'El resorte rojo se soltó.', who: 'Reportó Daniela Ortiz · jue 26 nov · 18:55', pill: ['Fuera de servicio', 'danger'], acts: ['Marcar resuelta'] },
  { title: 'Balones · 1 dañado', text: 'Uno se pinchó.', who: 'Reportó Lorena Choque · mié 25 nov · 07:40', acts: ['Dar de baja', 'Marcar resuelta'] },
];
const faultCard = (f) => P.card([h('div', 'display:flex;align-items:flex-start;gap:10px', P.icoDisc('tool', 40), h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', f.title), tx('compacto', f.text), tx('secundario', f.who)), f.pill && P.pill(...f.pill)),
  h('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-left:50px', f.acts.map((a) => (a === 'Dar de baja' ? linkBtn(a, { danger: true, style: 'enlace-secundario', href: 'RW-equipos-baja-dano.dc.html' }) : P.smallBtn(a, 'check', 'RW-equipos-resolver.dc.html'))))], 'display:flex;flex-direction:column;gap:10px;padding:14px');
const faults = (o = {}) => [h('div', 'display:flex;align-items:center;gap:10px;flex-wrap:wrap', tx('titulo-lista', o.resolved ? 'Fallas resueltas' : `Fallas abiertas · ${FAULTS.length}`, 'flex:1'), h('div', 'width:240px', P.seg(['Abiertas', 'Resueltas'], o.resolved ? 1 : 0))),
  o.faults === 'busy' ? h('div', { role: 'status' }, tx('compacto', 'Cargando fallas…'), S.boneList(2)) : o.faults === 'error' ? P.note('alert', 'No pudimos cargar las fallas.', { danger: true }) : o.faults === 'none' ? P.note('check', 'No hay fallas abiertas.')
    : o.resolved ? (o.resolvedList ? P.rows([{ icon: 'check', title: 'Reformer 2 · El asiento no se deslizaba.', sub: 'Reportó Daniela Ortiz · lun 16 nov', sub2: 'Resuelta por Ana Méndez · mar 17 nov' }, { icon: 'x', title: 'Balones · 2 dañados · Se pincharon.', sub: 'Reportó Lorena Choque · lun 9 nov', sub2: 'Dada de baja por Ana Méndez · lun 9 nov' }]) : P.note('info', 'Todavía no hay fallas resueltas.'))
      : FAULTS.map(faultCard)];
// [type, how, units, working, faults]
const TYPES = [['Reformer', 'Con número', '8', '7', '1'], ['Cadillac', 'Con número', '1', '1', '—'], ['Mat', 'Por cantidad', '10', '10', '—'], ['Balones', 'Por cantidad', '12', '11', '1']];
const UNITS = [['Reformer 1', null], ['Reformer 2', null], ['Reformer 3', ['Fuera de servicio', 'danger']], ['Reformer 4', ['Con falla', 'outline']]];
const unitRow = ([n, p], o = {}) => h('div', `display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:1px solid ${C.r100}`, tx('compacto-600', n, 'flex:1'), p && P.pill(...p), linkBtn('Registrar falla', { style: 'enlace-secundario', href: 'RW-equipos-falla.dc.html' }), linkBtn('Dar de baja', { danger: true, style: 'enlace-secundario', href: 'RW-equipos-baja.dc.html' }));
const openType = (t, o = {}) => P.card([h('div', 'display:flex;align-items:center;gap:10px;padding:12px', P.icoDisc('tool', 40), h('div', 'flex:1;display:flex;flex-direction:column', tx('titulo-fila', t[0]), tx('secundario', `${t[1]} · ${t[2]} en total · ${t[3]} funcionando`)), linkBtn('Ocultar', { style: 'enlace-secundario' })),
  t[1] === 'Con número'
    ? [h('div', 'display:flex;align-items:center;gap:10px;padding:0 12px 10px;flex-wrap:wrap', tx('secundario', 'Se lleva por unidad, con número.', 'flex:1'), P.smallBtn('Agregar', 'plus', 'RW-equipos-agregar.dc.html'), !o.coord && P.smallBtn('Editar tipo', 'pen', 'RW-equipos-editar-tipo.dc.html')), o.noUnits ? h('div', `padding:10px 12px;border-top:1px solid ${C.r100}`, tx('compacto', 'Sin unidades en esta sucursal.')) : UNITS.map((u) => unitRow(u, o))]
    : [h('div', 'display:flex;align-items:center;gap:10px;padding:0 12px 10px;flex-wrap:wrap', tx('secundario', 'Se lleva por cantidad.', 'flex:1'), !o.coord && P.smallBtn('Editar tipo', 'pen', 'RW-equipos-editar-tipo.dc.html')),
      h('div', `display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:10px 12px;border-top:1px solid ${C.r100}`, [[o.allDamaged ? '12' : '12', 'en esta sucursal'], [o.allDamaged ? '0' : '11', 'se pueden usar'], [o.allDamaged ? '12' : '1', o.allDamaged ? 'dañados' : 'dañado']].map(([n, l]) => h('div', 'display:flex;flex-direction:column', tx('cifra', n), tx('secundario', l)))),
      h('div', 'display:flex;gap:10px;align-items:center;padding:0 12px 12px', o.allDamaged ? h('span', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;border:1px dashed ${C.r400};opacity:.7`, 'aria-disabled': 'true' }, tx('boton-chico', 'Registrar daño')) : P.smallBtn('Registrar daño', null, 'RW-equipos-dano.dc.html'), P.smallBtn('Cambiar cantidad', null, 'RW-equipos-cantidad.dc.html'))]], 'overflow:hidden;padding:0');
const types = (o = {}) => [h2('Equipos de la sucursal', `${TYPES.length} tipos`), o.types === 'empty' ? P.note('info', 'Todavía no hay tipos de equipo.')
  : TYPES.map((t) => (o.open && o.open.includes(t[0]) ? openType(t, o) : P.card([P.icoDisc('tool', 40), h('div', 'flex:1;display:flex;flex-direction:column', tx('titulo-fila', t[0]), tx('secundario', `${t[1]} · ${t[2]} en total · ${t[3]} funcionando`)), t[4] !== '—' && P.pill(`${t[4]} con falla`, 'outline'), linkBtn('Ver', { style: 'enlace-secundario', href: 'RW-equipos-detalle.dc.html' })], 'display:flex;align-items:center;gap:10px;padding:12px')))];
const head = (o = {}) => ({ title: 'Equipos', sub: o.sub || `Sucursal Achumani · ${TYPES.length} tipos de equipo · ${FAULTS.length} fallas abiertas`, actions: o.coord ? undefined : [act('Nuevo tipo de equipo', { icon: 'plus', kind: o.form ? 'outline' : 'solid', href: 'RW-equipos-nuevo-tipo.dc.html' })] });
const panelHead = (t) => h('div', 'display:flex;align-items:center;gap:10px', tx('titulo-bloque', t, 'flex:1'), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-equipos.dc.html', 'aria-label': 'Cerrar' }, icon('x', 20)));
const stepper = (n, label, help, err) => h('div', 'display:flex;flex-direction:column;gap:6px', tx('compacto-600', label), h('div', 'display:flex;align-items:center;gap:10px', h('a', { style: `width:44px;height:44px;border-radius:22px;border:1px solid ${C.r400};display:inline-flex;align-items:center;justify-content:center`, href: '#', 'aria-label': 'Uno menos' }, h('span', `width:14px;height:2px;background:${C.r600};display:block`)), h('span', `min-width:64px;height:52px;border-radius:${RADIO.celda}px;border:${err ? `2px solid ${C.destructivo}` : `1px solid ${C.r400}`};background:${C.blanco};display:inline-flex;align-items:center;justify-content:center`, tx('titulo-lista', n)), h('a', { style: `width:44px;height:44px;border-radius:22px;border:1px solid ${C.r400};display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': 'Uno más' }, icon('plus', 18))), err ? h('span', `display:flex;gap:6px;color:${C.destructivo}`, icon('alert', 16), tx('secundario', err)) : tx('secundario', help));
const FORMS = {
  nuevo: (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }), S.field({ label: 'Nombre', value: o.err ? '' : 'Wunda Chair', error: o.err && 'Escribe un nombre.' }),
    tx('compacto-600', '¿Cómo lo llevas?'), S.option('Por unidad, con número', !o.count, { sub: 'Cada una tiene su número y sus fallas: Reformer 1, Reformer 2…' }), S.option('Por cantidad', !!o.count, { sub: 'Cuentas cuántas hay y cuántas están dañadas: Balones 12, 1 dañado.' }),
    o.count && S.field({ label: 'Cantidad en Sucursal Achumani', value: o.qtyErr ? '10000' : '', placeholder: 'Ej.: 0', error: o.qtyErr }), tx('secundario', 'El tipo es para todo el estudio. Cómo se lleva no se puede cambiar después.'), o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Crear tipo'))],
  editar: (o = {}) => [S.field({ label: 'Nombre', value: o.name || 'Reformer' }), tx('secundario', 'Se lleva por unidad, con número. No se puede cambiar.'), o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar')),
    h('div', 'display:flex;flex-direction:column;gap:6px;margin-top:8px', o.canRemove ? act('Quitar tipo', { kind: 'danger', href: 'RW-equipos-quitar-tipo.dc.html' })({ wide: true }) : h('span', { style: `display:inline-flex;align-self:flex-start;align-items:center;min-height:44px;padding:0 16px;border-radius:18px;border:1.5px dashed ${C.r400};opacity:.75`, 'aria-disabled': 'true' }, tx('boton-chico', 'Quitar tipo')), tx('secundario', o.canRemove ? 'Deja de aparecer en todas las sucursales. Su historial queda.' : o.count ? 'Primero deja su cantidad en 0 en todas las sucursales.' : 'Primero da de baja sus unidades en todas las sucursales.'))],
  agregar: (o = {}) => [S.field({ label: 'Número', value: o.busy ? '3' : '5', error: o.busy && 'Ya hay un Reformer 3 en esta sucursal. El primer número libre es el 5.', hint: o.busy ? null : 'Se mostrará como Reformer 5.' }), o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Agregar'))],
  falla: (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }), S.field({ label: '¿Qué pasó?', value: o.err ? '' : 'La cuerda de la caja chirría al subir.', placeholder: 'Ej.: el resorte rojo se soltó', area: true, error: o.err && 'Cuenta qué pasó.' }), S.option('No se puede usar', false, { check: true, sub: 'Márcalo si nadie debería usarlo hasta que lo arreglen.' }), o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Registrar'))],
  dano: (o = {}) => [stepper(o.n || '1', '¿Cuántos?', 'De 11 que se pueden usar.', o.err), S.field({ label: '¿Qué pasó?', value: '', placeholder: 'Ej.: uno se pinchó', area: true }), acts(act('Registrar daño'))],
  cantidad: (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }), S.field({ label: 'Cantidad en Sucursal Achumani', value: o.value || '12', error: o.err }), !o.err && tx('secundario', 'Cuenta también los dañados. Si se perdieron o se botaron, baja el número.'), acts(act('Guardar'))],
};
const board = (id, title, o = {}) => page({ id, title: `Equipos · ${title}`, section: SECTION, lot: 16, group: 'Estudio', page: 'Equipos', role: o.coord ? 'coord' : 'admin', sideW: 420, fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces,
  head: head({ ...o, form: !!o.form && o.form[0] === 'nuevo' }), main: o.main || [faults(o), types(o)],
  side: o.form && [panel([panelHead(o.form[1]), FORMS[o.form[0]](o.form[2] || {})])], phoneHead: o.form ? { title: o.form[1], back: 'Equipos', backHref: 'RW-equipos-cel.dc.html' } : undefined, tab: o.form ? false : undefined, phoneTop: o.form ? [] : undefined, phoneMain: o.form && FORMS[o.form[0]](o.form[2] || {}), over: o.over });
const confirm = (title, text, label) => dialog({ title, text, actions: [act(label, { kind: label === 'Marcar resuelta' ? 'solid' : 'danger' }), act('Volver', { kind: 'outline' })] });

module.exports = [
  ...board('RW-equipos', 'fallas y equipos', { phoneReplaces: ['RW-equipos-420.dc.html'] }),
  ...board('RW-equipos-detalle', 'Reformer y Balones abiertos', { open: ['Reformer', 'Balones'], covers: A(107) }),
  ...board('RW-equipos-sin-unidades', 'tipo sin unidades', { open: ['Cadillac'], noUnits: true, covers: A(106) }),
  ...board('RW-equipos-todo-danado', 'todas las piezas dañadas', { open: ['Balones'], allDamaged: true, covers: G(60) }),
  ...board('RW-equipos-coordinadora', 'coordinadora', { coord: true, open: ['Reformer'], covers: A(104) }),
  ...board('RW-equipos-vacio', 'sin tipos', { sub: 'Sucursal Achumani · 0 tipos de equipo · 0 fallas abiertas', faults: 'none', types: 'empty' }),
  ...board('RW-equipos-resueltas', 'fallas resueltas · ninguna', { resolved: true }),
  ...board('RW-equipos-resueltas-lista', 'fallas resueltas y dadas de baja', { resolved: true, resolvedList: true, covers: A(109) }),
  ...board('RW-equipos-fallas-estado', 'fallas cargando', { faults: 'busy', covers: A(108) }),
  ...board('RW-equipos-cargando', 'cargando', { main: [W.skelList(2), W.skelList(4)], covers: A(101) }),
  ...board('RW-equipos-error', 'error al cargar', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los equipos.', retry: 'Reintentar' })), covers: A(102) }),
  ...board('RW-equipos-sin-sucursales', 'sin sucursales activas', { main: box(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas. Crea una en Sucursales para registrar sus equipos.' })), covers: A(103) }),
  ...board('RW-equipos-aviso', 'aviso tras registrar una falla', { over: W.toast('Registramos la falla de Cadillac 1.'), covers: A(105) }),
  ...board('RW-equipos-nuevo-tipo', 'nuevo tipo de equipo', { form: ['nuevo', 'Nuevo tipo de equipo'] }),
  ...board('RW-equipos-nuevo-tipo-errores', 'nuevo tipo · por cantidad, sin nombre', { form: ['nuevo', 'Nuevo tipo de equipo', { err: true, count: true, summary: 'Falta 1 dato para guardar' }] }),
  ...board('RW-equipos-nuevo-tipo-cantidad', 'nuevo tipo · cantidad no válida', { form: ['nuevo', 'Nuevo tipo de equipo', { count: true, qtyErr: 'Escribe una cantidad del 0 al 9999.' }], covers: A(112) }),
  ...board('RW-equipos-nuevo-tipo-rechazo', 'nuevo tipo · rechazos genéricos', { form: ['nuevo', 'Nuevo tipo de equipo', { fail: 'No tienes permiso para hacer este cambio.' }], covers: G(57) }),
  ...board('RW-equipos-editar-tipo', 'editar tipo con unidades', { open: ['Reformer'], form: ['editar', 'Editar tipo · Reformer'], covers: A(111) }),
  ...board('RW-equipos-editar-tipo-rechazo', 'editar tipo · sucursal archivada', { open: ['Reformer'], form: ['editar', 'Editar tipo · Reformer', { fail: 'Esta sucursal está archivada: ya no recibe registros nuevos.' }], covers: G(58) }),
  ...board('RW-equipos-quitar-tipo', 'quitar tipo', { form: ['editar', 'Editar tipo · Cadillac', { name: 'Cadillac', canRemove: true }], over: confirm('¿Quitar el tipo Cadillac?', 'Deja de aparecer en todas las sucursales. Su historial queda.', 'Quitar tipo') }),
  ...board('RW-equipos-agregar', 'agregar unidad', { open: ['Reformer'], form: ['agregar', 'Agregar Reformer'] }),
  ...board('RW-equipos-agregar-ocupado', 'agregar · número ocupado', { open: ['Reformer'], form: ['agregar', 'Agregar Reformer', { busy: true }] }),
  ...board('RW-equipos-agregar-rechazo', 'agregar · rechazo del servidor', { open: ['Reformer'], form: ['agregar', 'Agregar Reformer', { fail: 'Ese número ya está en uso en esta sucursal.' }], covers: A(110) }),
  ...board('RW-equipos-falla', 'registrar falla', { open: ['Reformer'], form: ['falla', 'Registrar falla · Reformer 4'] }),
  ...board('RW-equipos-falla-errores', 'registrar falla · sin descripción', { open: ['Reformer'], form: ['falla', 'Registrar falla · Reformer 4', { err: true, summary: 'Falta 1 dato para guardar' }] }),
  ...board('RW-equipos-resolver', 'marcar resuelta', { over: confirm('¿Marcar resuelta la falla de Reformer 3?', 'Reformer 3 vuelve a contar como disponible si no tiene otra falla abierta que lo deje fuera de servicio.', 'Marcar resuelta') }),
  ...board('RW-equipos-baja', 'dar de baja una unidad', { open: ['Reformer'], over: confirm('¿Dar de baja Reformer 3?', 'Deja de aparecer en la lista y de contar para las clases. Sus fallas quedan en el historial.', 'Dar de baja') }),
  ...board('RW-equipos-dano', 'registrar daño', { open: ['Balones'], form: ['dano', 'Registrar daño · Balones'] }),
  ...board('RW-equipos-dano-errores', 'registrar daño · cantidad no válida', { open: ['Balones'], form: ['dano', 'Registrar daño · Balones', { n: '12', err: 'Solo hay 11 que se pueden usar.' }] }),
  ...board('RW-equipos-baja-dano', 'dar de baja lo dañado', { over: confirm('¿Dar de baja 1 dañado de Balones?', 'Salen del total de Balones en esta sucursal. La falla queda en el historial.', 'Dar de baja') }),
  ...board('RW-equipos-cantidad', 'cambiar cantidad', { open: ['Balones'], form: ['cantidad', 'Cambiar cantidad · Balones'] }),
  ...board('RW-equipos-cantidad-errores', 'cambiar cantidad · menos que los dañados', { open: ['Balones'], form: ['cantidad', 'Cambiar cantidad · Balones', { value: '0', err: 'No puede ser menor que los dañados (1).', summary: 'Falta 1 dato para guardar' }] }),
];
