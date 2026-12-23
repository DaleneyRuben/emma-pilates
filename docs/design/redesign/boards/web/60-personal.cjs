// Batch 16 · Estudio · Personal (apps/admin-web/src/people/staff/): the team as rows with the member open beside it: data, photo,
// role and branches, the instructor's code, the salary section, invitations and e-mail changes. The Coordinator sees the list and
// a read-only file, and may only change an instructor's branches and photo.
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, toast, filters, pager } = W;

const PIEZA = MARCA ? require('./02-piezas-marca.cjs') : {};
const SECTION = 'Estudio · personal';
const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const box = (x) => [P.card(x, 'padding:8px 16px')];
// [initials, name, role, e-mail, phone, branches, state label, kind]
const TEAM = [
  ['AM', 'Ana Méndez', 'Administradora', 'ana@example.com', 'Sin teléfono', 'Todas', 'Activa'],
  ['CR', 'Camila Rojas', 'Asistente', 'camila@example.com', '+591 70000001', 'Achumani', 'Activa'],
  ['DO', 'Daniela Ortiz', 'Instructora', 'daniela@example.com', '+591 70000002', 'Achumani, Norte', 'Activa'],
  ['GR', 'Gabriela Rojas', 'Nutricionista', 'gabriela@example.com', '+591 70000003', 'Achumani', 'Activa'],
  ['LC', 'Lorena Choque', 'Instructora', 'lorena@example.com', '+591 70000005', 'Achumani', 'Activa'],
  ['PR', 'Paula Rivas', 'Coordinadora', 'paula@example.com', '+591 70000004', 'Todas', 'Activa'],
  ['LM', 'Lucía Mamani', 'Instructora', 'lucia.mamani@example.com', '+591 70000009', 'Norte', 'Pendiente de activación', 'solid'],
  ['SA', 'Sara Arce', 'Instructora', 'sara@example.com', '+591 70000007', 'Norte', 'Desactivada', 'danger'],
];
const teamRows = (o = {}) => (ctx) => P.rows((o.list || TEAM).map((m, i) => ({ initials: m[0], title: m[1], sub: `${m[2]} · ${m[5]}`, sub2: o.pendingMail && m[1] === 'Camila Rojas' ? 'Por confirmar: camila.rojas@example.com' : `${m[3]} · ${m[4]}`, [ctx.wide ? 'pill' : 'pillBelow']: [m[6], m[7] || 'outline'], sel: ctx.wide && o.sel === m[1], href: ctx.wide ? 'RW-personal-editar.dc.html' : 'RW-personal-editar-cel.dc.html' })));
const head = (o = {}) => ({ title: 'Personal', sub: `Todo el estudio · ${o.count || 7} miembros activos`, actions: o.coord ? undefined : [act('Nuevo miembro', { icon: 'plus', kind: o.form ? 'outline' : 'solid', href: 'RW-personal-nuevo.dc.html' })] });
const ROLES = ['Instructora', 'Asistente', 'Administradora', 'Nutricionista', 'Coordinadora'];
const photo = (ini, o = {}) => h('div', 'display:flex;align-items:center;gap:14px', h('span', `width:64px;height:64px;border-radius:32px;${W.INICIALES}display:inline-flex;align-items:center;justify-content:center;flex:none`, tx('titulo-bloque', ini)),
  h('div', 'display:flex;flex-direction:column;gap:4px', o.photoState ? (o.photoState.startsWith('Elige') || o.photoState.startsWith('No pudimos') ? h('span', `display:flex;gap:6px;color:${C.destructivo}`, icon('alert', 16), tx('secundario', o.photoState)) : h('span', { style: 'display:flex;gap:8px;align-items:center', role: 'status' }, h('span', `width:16px;height:16px;border-radius:8px;border:2px solid ${C.r200};border-top-color:${C.r600};box-sizing:border-box`), tx('compacto-600', o.photoState)))
    : h('div', 'display:flex;gap:10px;align-items:center', P.smallBtn('Cambiar foto', 'camera'), !o.noRemove && linkBtn('Quitar foto', { danger: true, style: 'enlace-secundario' })), tx('secundario', 'JPG, PNG o WebP, hasta 5 MB.')));
const branches = (o = {}) => (o.branches === 'busy' ? h('div', { style: 'display:flex;flex-direction:column;gap:6px', role: 'status' }, tx('compacto-600', 'Sucursales asignadas'), tx('compacto', 'Cargando sucursales…'))
  : o.branches === 'error' ? [tx('compacto-600', 'Sucursales asignadas'), P.note('alert', 'No pudimos cargar las sucursales.', { danger: true })]
    : o.role === 'Administradora' ? [tx('compacto-600', 'Sucursales asignadas'), P.note('info', 'Todas las sucursales (implícito por el rol)')]
      : h('div', 'display:flex;flex-direction:column;gap:8px', tx('compacto-600', 'Sucursales asignadas'), S.option('Achumani', o.achumani !== false, { check: true }), S.option('Norte', !!o.norte, { check: true }), o.branchErr && h('span', `display:flex;gap:6px;color:${C.destructivo}`, icon('alert', 16), tx('secundario', o.branchErr)), tx('secundario', 'Si sacas una sucursal, sus clases ya asignadas no se reasignan solas.'), o.instructor && tx('secundario', 'Cámbialas de instructora en Horario antes de guardar.')));
const rolePick = (on, err) => h('div', 'display:flex;flex-direction:column;gap:8px', tx('compacto-600', 'Rol'), h('div', 'display:flex;flex-wrap:wrap;gap:6px', W.R(P.chips(ROLES, on, true), {})), err ? h('span', `display:flex;gap:6px;color:${C.destructivo}`, icon('alert', 16), tx('secundario', err)) : tx('secundario', 'Un solo rol por persona: define qué app abre.'));
const genderPick = (on, err) => h('div', 'display:flex;flex-direction:column;gap:8px', tx('compacto-600', 'Género'), P.seg(['Femenino', 'Masculino'], on ?? -1), err ? h('span', `display:flex;gap:6px;color:${C.destructivo}`, icon('alert', 16), tx('secundario', err)) : tx('secundario', 'Para nombrar su rol: Coordinadora o Coordinador.'));
// Salary of the member (the three kinds the code has: monthly, base + bonuses, per evaluation).
const SAL = {
  asistente: { label: 'Sueldo mensual', value: 'Bs 2.800', since: 'Desde nov 2026', field: 'Nuevo sueldo mensual', fieldValue: '3.000,00', ex: 'Ej.: 2.800,00', keep: 'Noviembre y los meses anteriores se siguen pagando con Bs 2.800.', hist: [['Bs 2.800', 'desde nov 2026'], ['Bs 2.600', 'ago – oct 2026']], foot: 'Con este sueldo calculamos lo que se le debe en Sueldos › Personal. Al pagar, puedes ajustar el monto.' },
  coordinadora: { label: 'Sueldo base', value: 'Bs 3.500', since: 'Desde ago 2026', note: 'Además de la base, cada mes se suman Bs 50 u 80 por cada clienta nueva y el bono de Bs 400 si se cumple la meta de renovaciones.', change: 'Cambiar sueldo base', hist: [['Bs 3.500', 'desde ago 2026']] },
  nutricionista: { label: 'Pago por evaluación', value: 'Bs 50', since: 'Desde ago 2026', field: 'Nuevo pago por evaluación', fieldValue: '60,00', ex: 'Ej.: 50,00', keep: 'Las evaluaciones de noviembre y de antes se siguen pagando a Bs 50.', hist: [['Bs 50 por evaluación', 'desde ago 2026']], foot: 'Su pago del mes es este monto por cada evaluación. Cuenta también cuando la clienta faltó y no avisó. Al pagar, puedes ajustar el monto.' },
};
const salary = (k, o = {}) => { const s = SAL[k];
  if (o.unread) return [h2('Sueldo'), P.note('alert', 'No pudimos leer su sueldo.', { danger: true })];
  return [h2('Sueldo'), o.none ? P.note('info', 'Todavía no tiene sueldo mensual. Escríbelo para que Sueldos › Personal calcule lo que se le debe.') : P.card([tx('etiqueta', s.label), tx('cifra-grande', s.value), tx('secundario', s.since)], 'display:flex;flex-direction:column;gap:4px;padding:14px'),
    s.note && tx('secundario', s.note), s.change && P.smallBtn(s.change, 'pen'),
    s.field && ((ctx) => h('div', `display:grid;grid-template-columns:${ctx.wide ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr'};gap:10px`, S.field({ label: s.field, value: o.err ? '0' : s.fieldValue, placeholder: s.ex, error: o.err }), S.field({ label: 'Desde', value: 'Diciembre de 2026', right: 'down' }))),
    s.keep && !(o.none && MARCA) && tx('secundario', s.keep), !(o.none && MARCA) && h2('Historial'), !(o.none && MARCA) && P.rows(s.hist.map(([v, d]) => ({ icon: 'money', title: v, sub: d, pad: 6 }))), s.foot && tx('secundario', s.foot)]; };
// How often an Instructora is paid (follow-ups 339 and 339a).
const PERIODOS = ['Diario', 'Semanal', 'Quincenal', 'Mensual'];
const DIAS = 'Diario, semanal (lunes a domingo), quincenal (1–15 y 16–fin de mes) o mensual.';
const cobra = (label, on) => h('div', 'display:flex;flex-direction:column;gap:8px', tx('compacto-600', label), h('div', 'display:flex;flex-wrap:wrap;gap:6px', W.R(P.chips(PERIODOS, on, true), {})));
const payPeriod = (o = {}) => [h2('Período de pago'), o.unread ? P.note('alert', 'No pudimos leer su período de pago.', { danger: true })
  : [cobra('Cada cuánto cobra', o.on ?? 2), o.change !== false && tx('secundario', 'Hoy cobra por semana. Quincenal empieza el vie 1 ene; del lun 21 al jue 31 dic se le paga como un período corto.'), tx('secundario', `${DIAS} Se elige al crearla y empieza en mensual si no se cambia.`), o.fail && P.note('alert', 'No pudimos guardar el período de pago. Inténtalo de nuevo.', { danger: true })]];
// The member's panel (laptop side, phone screen).
const member = (o = {}) => { const m = o.m || TEAM[1]; const first = m[1].split(' ')[0];
  return [o.banner, h2('Datos'), photo(m[0], o),
    S.field({ label: 'Nombre', value: m[1] }),
    o.invite ? [h('div', 'display:flex;flex-direction:column;gap:6px', h('div', 'display:flex;gap:8px;align-items:center', tx('compacto-600', 'Correo electrónico'), P.pill('Pendiente de activación', 'solid')), tx('compacto', m[3]), o.newMail ? [S.field({ label: 'Nuevo correo', value: 'lucia.mamani.p@gmail.com' }), tx('secundario', `Los enlaces enviados a ${m[3]} dejarán de funcionar; enviaremos uno nuevo de 7 días.`), P.smallBtn('Guardar correo')] : linkBtn('Cambiar correo', { center: false, style: 'enlace-secundario' })),
      o.expired ? P.note('alert', 'El último enlace ya no es válido; envía uno nuevo.', { danger: true }) : P.note('info', 'El enlace vence el jue 3 dic. Si no activa su cuenta en 30 días desde el último envío o cambio, la invitación se elimina. Es distinto de los 7 días de cada enlace.'),
      o.limit && P.note('clock', 'Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo. Podrás reenviarlo en 0:42.'), P.smallBtn('Reenviar enlace', 'mail')]
      : [S.field({ label: 'Correo electrónico', value: o.mail || m[3] }), o.pending && P.card([tx('titulo-fila', `Esperando que ${first} confirme`), tx('compacto', `Enviamos un enlace a camila.rojas@example.com. Hasta que lo abra, sigue entrando con ${m[3]}.`), tx('secundario', 'El enlace vence el sáb 28 de noviembre a las 11:40.'), o.pendingNote && P.note(o.pendingNote.startsWith('Podrás') ? 'clock' : 'check', o.pendingNote), h('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap', P.smallBtn('Reenviar enlace', 'mail'), linkBtn('Cancelar cambio', { danger: true, style: 'enlace-secundario' }))], `display:flex;flex-direction:column;gap:8px;padding:14px;background:${C.r50}`)],
    MARCA ? PIEZA.celular({ value: m[4].replace(/^\+591 /, '') }) : S.field({ label: 'Celular', value: m[4] }),
    h2('Rol y sucursales'), genderPick(0), rolePick(ROLES.indexOf(o.role || m[2])), branches({ role: o.role || m[2], norte: m[5].includes('Norte'), achumani: m[5].includes('Achumani'), instructor: (o.role || m[2]) === 'Instructora', ...o.br }),
    MARCA && (o.role || m[2]) === 'Instructora' && !o.invite && payPeriod(o.period || { on: 1, change: false }),
    o.code && [h2('Código de invitación'), o.code === 'unread' ? P.note('alert', 'No pudimos leer su código personal.', { danger: true }) : S.field({ label: 'Código personal', value: o.codeValue || 'DANIELA', placeholder: 'Ej.: CARLA', error: o.code === true ? null : o.code, hint: o.code === true ? 'Las clientas que se registran con este código quedan como traídas por ella.' : null })],
    o.salary && salary(o.salary, o.salaryOpts || {}),
    o.fail && P.note('alert', o.fail, { danger: true }),
    acts(act('Guardar cambios'), o.invite ? act('Cancelar invitación', { kind: 'danger' }) : act('Desactivar cuenta', { kind: 'danger', href: 'RW-personal-desactivar.dc.html' }))];
};
const readOnly = (o = {}) => { const m = o.m || TEAM[2];
  return [o.photoEdit ? photo(m[0]) : h('div', 'display:flex;align-items:center;gap:14px', h('span', `width:64px;height:64px;border-radius:32px;${W.INICIALES}display:inline-flex;align-items:center;justify-content:center`, tx('titulo-bloque', m[0])), tx('titulo-bloque', m[1])),
    P.note(o.noteIcon || 'lock', o.note), S.facts([['Nombre', m[1]], ['Correo', m[3]], ['Teléfono', m[4]], ...(o.branchEdit ? [] : [['Rol', m[2]], ['Sucursales asignadas', m[5]]])]),
    o.branchEdit && [branches({ norte: true, instructor: true }), acts(act('Guardar'))]]; };
const newMember = (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }),
  S.field({ label: 'Nombre', value: o.v ? 'Lorena Paz' : '', error: o.err && 'Escribe el nombre.' }),
  S.field({ label: 'Correo electrónico', value: o.v ? 'lorena.paz@gmail.com' : '', error: o.err && 'Escribe un correo válido.', hint: o.err ? null : 'Le enviaremos un enlace de activación a este correo. Vence en 7 días.' }),
  o.paises ? PIEZA.campo(PIEZA.celular({}), PIEZA[o.paises], 'left') : (MARCA ? PIEZA.celular : S.field)({ label: 'Celular', value: MARCA ? (o.v ? '70000011' : '') : o.v ? '+591 70000011' : '+591', placeholder: '8 dígitos', error: o.err && 'Escribe su celular. Lo necesitamos para escribirle por WhatsApp.', hint: o.err ? null : 'La asistente lo usa para escribirle por WhatsApp.' }),
  genderPick(o.v ? 0 : undefined, o.err && 'Elige el género.'), rolePick(o.v ? (o.admin ? 2 : 0) : -1, o.err && 'Elige un rol.'), branches({ role: o.admin ? 'Administradora' : 'Instructora', achumani: !o.noBranch, branchErr: o.noBranch && 'Elige al menos una sucursal.', ...o.br }), MARCA && !o.admin && (o.v || o.period) && [cobra('Período de pago', 3), tx('secundario', `Solo para instructoras. ${DIAS} Puedes cambiarlo después en su perfil.`)],
  o.fail && P.note('alert', o.fail, { danger: true }), o.wait && tx('compacto-600', o.wait), acts(act('Guardar', { kind: o.wait ? 'off' : 'solid' }))];
const panelHead = (t, sub) => h('div', 'display:flex;align-items:center;gap:10px', h('div', 'flex:1;display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', t), sub && tx('secundario', sub)), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${W.GRIS_X}`, href: 'RW-personal.dc.html', 'aria-label': 'Cerrar' }, icon('x', MARCA ? 22 : 20)));
const board = (id, title, o = {}) => page({ id, title: `Personal · ${title}`, section: SECTION, lot: 16, group: 'Estudio', page: 'Personal', branch: 'Todo el estudio', role: o.coord ? 'coord' : 'admin', sideW: 460, fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces,
  head: head({ ...o, form: !!o.side && !o.coord }), top: [filters(['Todos los roles', 'Instructoras', 'Asistentes', 'Nutricionistas', 'Coordinadoras', 'Administradoras'], o.filter || 0)],
  main: o.main || [teamRows(o), pager(`Mostrando 1–${(o.list || TEAM).length} de ${(o.list || TEAM).length} miembros · página 1 de 1`)],
  side: o.side && [panel([panelHead(o.sideTitle || 'Editar miembro', o.sideSub), o.side])],
  phoneHead: o.side ? { title: o.sideTitle || 'Editar miembro', sub: o.sideSub, back: 'Personal', backHref: 'RW-personal-cel.dc.html' } : undefined, tab: o.side ? false : undefined, phoneTop: o.side ? [] : undefined, phoneMain: o.side, over: o.over });
const INVITED = TEAM[6]; const OFF = TEAM[7];

module.exports = [
  ...board('RW-personal', 'lista', { phoneReplaces: ['RW-personal-420.dc.html'] }),
  ...board('RW-personal-cargando', 'cargando', { main: [W.skelList(6)], covers: A(67) }),
  ...board('RW-personal-error', 'error al cargar', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar al personal.', retry: 'Reintentar' })), covers: A(68) }),
  ...board('RW-personal-filtro-vacio', 'filtro de rol vacío', { filter: 2, main: box(S.empty({ fig: 'side.png', title: 'No hay miembros con este rol.' })), covers: A(69) }),
  ...board('RW-personal-correo-fila', 'fila con cambio de correo esperando', { pendingMail: true, covers: A(70) }),
  ...board('RW-personal-coordinadora', 'coordinadora · solo lectura', { coord: true, sel: 'Camila Rojas', side: readOnly({ m: TEAM[1], note: 'Solo administración invita y cambia roles.' }), sideTitle: 'Camila Rojas', covers: A(71) }),
  ...board('RW-personal-sucursales', 'coordinadora · sucursales de una instructora', { coord: true, sel: 'Daniela Ortiz', side: readOnly({ m: TEAM[2], photoEdit: true, branchEdit: true, noteIcon: 'info', note: 'Puedes cambiar sus sedes y su foto. Invitar y cambiar roles lo hace Administración.' }), sideTitle: 'Daniela Ortiz' }),
  ...board('RW-personal-invitada', 'aviso de invitación enviada', { over: toast('Invitación enviada a lorena.paz@gmail.com: tiene 7 días para activar su cuenta.'), covers: A(72) }),
  ...board('RW-personal-ya-invitada', 'aviso: ya tenía invitación pendiente', { over: toast('Lucía Mamani ya tenía una invitación pendiente. La abrimos y enviamos un enlace nuevo; su rol, su género y sus sucursales no cambiaron.'), covers: A(73) }),
  ...board('RW-personal-guardado', 'aviso de cambios guardados', { over: toast('Guardamos los cambios de Camila Rojas.'), covers: A(79) }),
  ...board('RW-personal-desactivada-aviso', 'aviso tras desactivar', { list: TEAM.map((m) => (m[1] === 'Camila Rojas' ? [...m.slice(0, 6), 'Desactivada', 'danger'] : m)), over: toast('Camila Rojas ya no tiene acceso: cerramos todas sus sesiones.'), covers: A(81) }),
  // New member.
  ...board('RW-personal-nuevo', 'nuevo miembro', { side: newMember(), sideTitle: 'Nuevo miembro' }),
  ...board('RW-personal-nuevo-errores', 'nuevo · faltan datos', { side: newMember({ summary: 'Faltan 5 datos para guardar', err: true }), sideTitle: 'Nuevo miembro' }),
  ...board('RW-personal-nuevo-limite', 'nuevo · límite de correos', { side: newMember({ v: true, fail: 'Enviaste muchos correos en poco tiempo. Espera un momento para enviar otro; los enlaces que ya enviaste siguen sirviendo.', wait: 'Podrás intentarlo en 1:30.' }), sideTitle: 'Nuevo miembro', covers: A(74) }),
  ...board('RW-personal-nuevo-reciente', 'nuevo · correo enviado hace poco', { side: newMember({ v: true, fail: 'Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.' }), sideTitle: 'Nuevo miembro', covers: G(54) }),
  ...board('RW-personal-nuevo-rechazo', 'nuevo · rechazo del servidor', { side: newMember({ v: true, fail: 'Este correo pertenece a una cuenta de clienta. No se creó ni se cambió nada; usa otro correo.' }), sideTitle: 'Nuevo miembro', covers: A(75) }),
  ...board('RW-personal-nuevo-sin-sucursal', 'nuevo · sin sucursal', { side: newMember({ v: true, noBranch: true }), sideTitle: 'Nuevo miembro', covers: A(76) }),
  ...board('RW-personal-nuevo-administradora', 'nuevo · rol administradora', { side: newMember({ v: true, admin: true }), sideTitle: 'Nuevo miembro', covers: A(77) }),
  ...board('RW-personal-nuevo-sucursales', 'nuevo · sucursales cargando', { side: newMember({ br: { branches: 'busy' } }), sideTitle: 'Nuevo miembro', covers: A(78) }),
  // Edit a member.
  ...board('RW-personal-editar', 'editar miembro', { sel: 'Camila Rojas', side: member(), phoneReplaces: ['RW-personal-editar-420.dc.html'] }),
  ...board('RW-personal-instructora', 'instructora con código', { sel: 'Daniela Ortiz', side: member({ m: TEAM[2], code: true }) }),
  ...board('RW-personal-codigo-error', 'código personal con error', { sel: 'Daniela Ortiz', side: member({ m: TEAM[2], code: 'Ese código ya lo tiene otra clienta o instructora.', codeValue: 'CARLA' }), covers: A(87) }),
  ...board('RW-personal-codigo-rol', 'código rechazado: ya no es instructora', { sel: 'Daniela Ortiz', side: member({ m: TEAM[2], code: true, fail: 'Solo una instructora tiene código personal.' }), covers: G(55) }),
  ...board('RW-personal-foto', 'foto subiendo', { sel: 'Camila Rojas', side: member({ photoState: 'Subiendo foto…' }), covers: A(86) }),
  ...board('RW-personal-foto-error', 'foto con error', { sel: 'Camila Rojas', side: member({ photoState: 'Elige una foto JPG, PNG o WebP de hasta 5 MB.' }) }),
  ...board('RW-personal-a-medias', 'guardado a medias', { sel: 'Camila Rojas', side: member({ banner: P.note('alert', 'Guardamos el nombre, el teléfono, el rol y las sucursales, pero no el correo.', { danger: true }) }), covers: A(80) }),
  ...board('RW-personal-sucursales-error', 'sucursales con error', { sel: 'Camila Rojas', side: member({ br: { branches: 'error' } }) }),
  ...board('RW-personal-correo', 'correo nuevo', { sel: 'Camila Rojas', side: member({ mail: 'camila.rojas@example.com' }), over: dialog({ title: '¿Cambiar el correo de Camila?', text: 'Le enviaremos un enlace a camila.rojas@example.com. El correo cambia cuando Camila lo abra; hasta entonces sigue entrando con camila@example.com. También le avisamos a camila@example.com.', actions: [act('Enviar enlace'), act('Volver', { kind: 'outline' })] }), covers: G(53) }),
  ...board('RW-personal-correo-pendiente', 'cambio de correo esperando', { sel: 'Camila Rojas', side: member({ pending: true }) }),
  ...board('RW-personal-correo-reenviado', 'cambio de correo · enlace reenviado', { sel: 'Camila Rojas', side: member({ pending: true, pendingNote: 'Enviamos otro enlace. Solo sirve el más reciente.' }), covers: A(82) }),
  ...board('RW-personal-correo-rechazo', 'cambio de correo · rechazo', { sel: 'Camila Rojas', side: member({ pending: true, fail: 'Ya no hay un cambio de correo esperando. Cierra el panel y vuelve a abrirlo.' }), covers: A(154) }),
  ...board('RW-personal-desactivar', 'desactivar cuenta', { sel: 'Camila Rojas', side: member(), over: dialog({ title: '¿Desactivar a Camila Rojas?', text: 'Cerramos todas sus sesiones y ya no podrá entrar. Su historial se conserva.', actions: [act('Desactivar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...board('RW-personal-desactivada', 'cuenta desactivada', { sel: 'Sara Arce', side: readOnly({ m: OFF, noteIcon: 'lock', note: 'Esta cuenta está desactivada: ya no puede entrar.' }) }),
  ...board('RW-personal-propia', 'tu propia cuenta', { sel: 'Ana Méndez', side: readOnly({ m: TEAM[0], photoEdit: true, noteIcon: 'info', note: 'Es tu cuenta: no puedes cambiar tu rol ni desactivarla desde aquí.' }) }),
  // Invitation pending.
  ...board('RW-personal-invitacion', 'invitación pendiente', { sel: 'Lucía Mamani', side: member({ m: INVITED, invite: true }) }),
  ...board('RW-personal-invitacion-correo', 'invitación · cambiar correo', { sel: 'Lucía Mamani', side: member({ m: INVITED, invite: true, newMail: true }), covers: A(83) }),
  ...board('RW-personal-invitacion-vencida', 'invitación · enlace vencido', { sel: 'Lucía Mamani', side: member({ m: INVITED, invite: true, expired: true }), covers: A(84) }),
  ...board('RW-personal-invitacion-rechazo', 'invitación · ya activó su cuenta', { sel: 'Lucía Mamani', side: member({ m: INVITED, invite: true, fail: 'Esta persona ya activó su cuenta; no hace falta otro enlace.' }), covers: A(85) }),
  ...board('RW-personal-reenvio-limitado', 'invitación · reenvío limitado', { sel: 'Lucía Mamani', side: member({ m: INVITED, invite: true, limit: true }) }),
  ...board('RW-personal-invitacion-cancelar', 'cancelar invitación', { sel: 'Lucía Mamani', side: member({ m: INVITED, invite: true }), over: dialog({ title: '¿Cancelar la invitación de Lucía Mamani?', text: 'Se anularán los enlaces enviados, se liberará el correo y el miembro pendiente dejará de aparecer en Personal. Esto no desactiva a nadie que ya haya activado su cuenta.', actions: [act('Sí, cancelar invitación', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  // Salary section.
  ...board('RW-personal-sueldo', 'sueldo mensual de la asistente', { sel: 'Camila Rojas', side: member({ salary: 'asistente' }), phoneCovers: G(56) }),
  ...board('RW-personal-sueldo-coordinadora', 'sueldo base de la coordinadora', { sel: 'Paula Rivas', side: member({ m: TEAM[5], salary: 'coordinadora' }) }),
  ...board('RW-personal-sueldo-nutricionista', 'pago por evaluación', { sel: 'Gabriela Rojas', side: member({ m: TEAM[3], salary: 'nutricionista' }) }),
  ...board('RW-personal-sueldo-sin', 'todavía sin sueldo', { sel: 'Camila Rojas', side: member({ salary: 'asistente', salaryOpts: { none: true } }), covers: A(88) }),
  ...board('RW-personal-sueldo-error', 'errores del sueldo', { sel: 'Camila Rojas', side: member({ salary: 'asistente', salaryOpts: { err: 'Escribe un monto mayor a cero, como 2.800,00.' } }), covers: A(89) }),
  // Boards of follow-up 339 and states the code has that no board drew.
  ...(MARCA ? [
    ...board('RW-personal-periodo', 'instructora · cambiar cada cuánto cobra', { sel: 'Daniela Ortiz', side: member({ m: TEAM[2], code: true, period: { on: 2 } }) }),
    ...board('RW-personal-periodo-sin-leer', 'instructora · período de pago y código sin leer', { sel: 'Daniela Ortiz', side: member({ m: TEAM[2], code: 'unread', period: { unread: true } }) }),
    ...board('RW-personal-periodo-sin-guardar', 'instructora · período de pago sin guardar', { sel: 'Daniela Ortiz', side: member({ m: TEAM[2], code: true, period: { on: 2, fail: true } }) }),
    ...board('RW-personal-sueldo-sin-leer', 'asistente · sueldo sin leer', { sel: 'Camila Rojas', side: member({ m: TEAM[1], salary: 'asistente', salaryOpts: { unread: true } }) }),
    ...board('RW-personal-nuevo-periodo', 'nuevo miembro · instructora con período de pago', { side: newMember({ v: true }), sideTitle: 'Nuevo miembro' }),
  ] : []),
  ...(MARCA ? [
    ...board('RW-personal-nuevo-paises', 'nuevo miembro · lista de países', { side: newMember({ v: true, paises: 'countries' }), sideTitle: 'Nuevo miembro' }),
    ...board('RW-personal-nuevo-pais-sin-resultado', 'nuevo miembro · país que no está', { side: newMember({ v: true, paises: 'sinPais' }), sideTitle: 'Nuevo miembro' }),
  ] : []),
];
