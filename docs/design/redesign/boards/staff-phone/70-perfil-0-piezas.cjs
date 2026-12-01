// Shared pieces of batch 9c on a phone (70-perfil-*.cjs): every role's «Perfil», «Notificaciones», «Cambiar contraseña»,
// «Envíanos tu opinión», «Tu código de referido» and the administrator's «Comentarios». It exports no boards.
// Conventions are the approved E-F01 and E-F06 (05-referencia-d-cuenta.cjs, which exports only its boards: its row, disc and
// header are rebuilt here with the same values) and the client's own versions of the shared screens (client-phone/50-perfil-*,
// 55-cuenta-*, 45-invita-*), since the staff app mounts the same mobile-core screens.
// Copy follows apps/staff-mobile/src: profile/staff-profile-screen.tsx, staff-photo-summary.tsx, payout-qr/payout-qr-copy.ts,
// staff-notifications-screen.tsx, staff-referral-code-screen.tsx, notifications/* and comments/*.
// Sample, Friday 27 November 2026 at 09:41 (batch 9a/9b): administrator Patricia Quispe; coordinator Ana Méndez (her QR has a
// problem reported, E-D31); trainers Daniela Ortiz (code DANIELA), Andrea Suárez, Camila Rojas; nutritionist Gabriela Rojas;
// assistant Lorena Choque (last salary Bs 2.800). Unread notices match each home's bell: Daniela 2, Gabriela 1, Lorena 3, Ana 2,
// Patricia 2 (Mariana Peña's receipt at 09:07 and Isabel Arce's comment at 09:20). Comments: Nuevos 3, Revisados 6, Resueltos 14.
const X = require('./05-referencia-0-piezas.cjs');
const Z = require('./65-admin-0-piezas.cjs');
const A = require('./60-admin-0-piezas.cjs');
const K = require('../client-phone/50-perfil-0-piezas.cjs');
const Q = require('../client-phone/55-cuenta-0-piezas.cjs');
const IV = require('../client-phone/45-invita-0-piezas.cjs');
const { P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen } = X;

const F = { perfil: 'E-F01.dc.html', avisos: 'E-F06.dc.html', contrasena: 'E-F09.dc.html', opinion: 'E-F11.dc.html', codigo: 'E-F13.dc.html', editar: 'E-F14.dc.html',
  comentarios: 'E-F18.dc.html', comentario: 'E-F19.dc.html', filtrar: 'E-F25.dc.html', agenda: 'E-I01.dc.html', nutri: 'E-N01.dc.html', verComo: 'E-D23.dc.html', pagos: 'E-M01.dc.html' };
// The client pieces link to the client's boards: point them at the staff ones.
const LINKS = [['C18-perfil.dc.html', F.perfil], ['C18t-perfil-contrasena-actualizada.dc.html', 'E-F05.dc.html'], ['C25b-comentario-enviado.dc.html', 'E-F12.dc.html'],
  ['C16-invita-a-una-amiga.dc.html', F.codigo], ['C16c-editar-codigo.dc.html', F.editar], ['C16e-confirmar-codigo.dc.html', 'E-F14b.dc.html'], ['C16f-codigo-actualizado.dc.html', 'E-F14g.dc.html'],
  ['C16g-compartir-enlace.dc.html', 'E-F22.dc.html'], ['C16k-codigo-copiado.dc.html', 'E-F13b.dc.html'], ['C18l-perfil-cerrar-sesion.dc.html', 'E-F28.dc.html']];
const { flat } = require('../../kit/base.cjs');
const enlaces = (html) => LINKS.reduce((s, [a, b]) => s.split(a).join(b), flat(html));

// --- people -------------------------------------------------------------------------------------------------------------------
const item = Z.item;
const NOTA = 'Tu nombre y tu correo los actualiza administración.';
const G = {
  daniela: { ini: 'DO', name: 'Daniela Ortiz', role: 'Instructora · Achumani', mail: 'daniela@ejemplo.com', phone: '🇧🇴 +591 70000002', tabs: X.TABS.trainer, on: 2, unread: '2',
    pay: [item('money', 'Historial de pagos', { href: F.pagos }), item('qr', 'Tu QR de cobro'), item('gift', 'Tu código de referido', { right: 'DANIELA', href: F.codigo })] },
  andrea: { ini: 'AS', name: 'Andrea Suárez', role: 'Instructora · Achumani', mail: 'andrea@ejemplo.com', phone: '🇧🇴 +591 70000006', tabs: X.TABS.trainer, on: 2, unread: '1',
    pay: [item('money', 'Historial de pagos', { href: F.pagos }), item('qr', 'Tu QR de cobro')] },
  lorena: { ini: 'LC', name: 'Lorena Choque', role: 'Asistente · Achumani', mail: 'lorena@ejemplo.com', phone: '🇧🇴 +591 70000005', tabs: X.TABS.assistant, on: 4, unread: '3',
    pay: [item('money', 'Historial de pagos', { right: 'Último: Bs 2.800' }), item('qr', 'Tu QR de cobro')] },
  gabriela: { ini: 'GR', name: 'Gabriela Rojas', role: 'Nutricionista · Achumani, Norte', mail: 'gabriela@ejemplo.com', phone: '🇧🇴 +591 70000003', tabs: X.TABS.nutritionist, on: 3, unread: '1',
    pay: [item('money', 'Historial de pagos'), item('qr', 'Tu QR de cobro')] },
  ana: { ini: 'AM', name: 'Ana Méndez', role: 'Coordinadora · Todas las sucursales', mail: 'ana@ejemplo.com', phone: '🇧🇴 +591 70000004', tabs: X.TABS.coordinator, on: 4, unread: '2', coord: true,
    pay: [item('money', 'Historial de pagos'), item('qr', 'Tu QR de cobro', { right: 'Tiene un problema' })] },
  patricia: { ini: 'PQ', name: 'Patricia Quispe', role: 'Administradora · Todas las sucursales', mail: 'patricia@ejemplo.com', phone: '🇧🇴 +591 70000001', tabs: P.TABS.admin, on: 3, unread: '2', admin: true,
    note: 'Tus datos se editan en la web de administración.',
    pay: [item('eye', 'Ver la app como…', { href: F.verComo }), item('chat', 'Comentarios de clientas', { href: F.comentarios }), item('qr', 'Tu QR de cobro')] },
};

// --- the identity (E-F01) and its photo states (StaffPhotoSummary) -------------------------------------------------------------
// A photo is content: a neutral figure on rosa tones, never a real face (as the client's C22).
const retrato = (size = 68) => h('span', { style: `width:${size}px;height:${size}px;border-radius:50%;background:linear-gradient(160deg,${C.r200},${C.r400});position:relative;overflow:hidden;display:block;flex-shrink:0;box-shadow:0 0 0 3px ${C.blanco}`, role: 'img', 'aria-label': 'Foto de perfil' },
  h('img', { src: 'ill/side.png', alt: '', style: `position:absolute;left:50%;top:56%;width:${Math.round(size * 1.33)}px;transform:translate(-50%,-50%);opacity:.85` }));
// PhotoUploadRing: a ring turning around the new photo while it uploads.
const anillo = (size = 68) => h('span', { style: `position:absolute;left:-7px;top:-7px;width:${size + 14}px;height:${size + 14}px;border-radius:50%;box-sizing:border-box;border:3px solid ${C.r200};border-top-color:${C.r600};border-right-color:${C.r600}`, role: 'status', 'aria-label': 'Subiendo foto' });
const identidad = (p, o = {}) => h('div', 'display:flex;align-items:center;gap:14px;margin-top:2px;padding-left:4px',
  h('span', 'position:relative;display:block;flex-shrink:0', o.photo ? retrato() : X.cara(p.ini, 68), o.uploading && anillo()),
  h('div', 'display:flex;flex-direction:column;gap:2px;min-width:0', tx('titulo-bloque', p.name), tx('compacto-600', p.role), tx('secundario', p.mail), tx('secundario', p.phone)));
// The photo's actions and the role's note. photo: { photo, uploading, removing, failed: 'subir' | 'quitar' }
const fotoAcciones = (p, o = {}) => {
  const note = tx('secundario', p.note || NOTA, 'flex:1;min-width:0');
  const acts = o.removing ? tx('secundario', 'Quitando foto…', 'min-height:44px;display:inline-flex;align-items:center') : [P.smallBtn('Cambiar foto', 'camera'), o.photo && P.link('Quitar foto', { center: false })];
  return [o.photo || o.removing ? [h('div', 'display:flex;align-items:center;gap:18px', acts), h('div', 'padding-left:4px', note)] : h('div', 'display:flex;align-items:center;gap:10px', acts, note),
    o.failed === 'subir' && P.note('alert', 'No pudimos subir tu foto.', { danger: true, action: 'Reintentar' }),
    o.failed === 'quitar' && P.note('alert', 'No pudimos quitar la foto. Inténtalo de nuevo.', { danger: true })];
};

// --- the groups ------------------------------------------------------------------------------------------------------------------
// o: { unread, bio: [os, on] | null } — the switch shows only where the phone has biometrics (staff-profile-screen.tsx:203).
const grupos = (p, o = {}) => {
  const bio = o.bio === undefined ? ['ios', true] : o.bio;
  const unread = o.unread === undefined ? p.unread : o.unread;
  return [P.sec(p.admin ? 'Administración' : 'Tus pagos'), P.rows(o.pay || p.pay),
    P.sec('Ajustes'), P.rows([item('bell', 'Notificaciones', { pill: unread ? [unread, 'solid'] : undefined, href: F.avisos }), item('lock', 'Cambiar contraseña', { href: F.contrasena }), bio && K.bioRow(...bio)].filter(Boolean)),
    !p.admin && [P.sec('Ayuda'), P.rows([item('chat', 'Envíanos tu opinión', { href: F.opinion }), item('mail', 'Preguntas frecuentes')])]];
};
const cuerpo = (p, o = {}) => [identidad(p, o.photo), fotoAcciones(p, o.photo), grupos(p, o), enlaces(K.cerrarSesion()), Z.pieApp()].flat(3).filter(Boolean);
// perfil(p, { photo, unread, bio, pay, scroll, hide, over }) — Perfil is a tab root: no back control, the role's bar on Perfil.
// A scrolled page keeps «Perfil» pinned and moves what is under it (as the client's C18s).
const perfil = (p, o = {}) => {
  const kids = cuerpo(p, o);
  const html = screen({ tabs: p.tabs, on: p.on, deco: o.scroll ? 'none' : 'plank', gap: 8, over: [p.coord && X.tabCount(4), o.over],
    body: [P.title('Perfil'), o.scroll ? K.desliza(kids, o.scroll, o.hide) : kids] });
  return p.coord ? X.barraCoord(html) : html;
};
// LogoutConfirmationSheet, as the client's C18l: «Cerrar sesión» ends the session, so it is Destructivo; «Cancelar» a link.
const salir = (back) => S.sheet({ title: '¿Cerrar sesión?', text: 'Vuelves al inicio de sesión y tendrás que entrar de nuevo con tu correo y contraseña.',
  actions: [P.btn('Cerrar sesión', { kind: 'danger', href: 'E-A01.dc.html' }), P.link('Cancelar', { href: back })] });

// --- Notificaciones (E-F06) -------------------------------------------------------------------------------------------------------
const cabeza = (back, href, markAll) => h('div', { style: 'display:flex;flex-direction:column;gap:8px', 'data-c': 'encabezado' },
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px', X.volver(back, href), markAll && P.smallBtn('Marcar todo leído', 'check')), X.h1('Notificaciones'));
const disco = (ic, unread, size = 40) => h('span', `width:${size}px;height:${size}px;border-radius:${size / 2}px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${unread ? `background:${C.r600};color:${C.blanco}` : `background:${C.r100};color:${C.r600}`}`, icon(ic, size / 2));
const punto = () => h('span', { style: `width:8px;height:8px;border-radius:4px;background:${C.r600};flex-shrink:0`, role: 'img', 'aria-label': 'Sin leer' });
const ARRIBA = 'transform:rotate(180deg)';
// aviso({ icon, text, when, unread, group, open, indent, chev }) — a notice or a group's row (PlainRow), E-F06's look.
const aviso = (n) => h('a', { style: `display:flex;align-items:flex-start;gap:12px;padding:12px 14px 12px ${n.indent ? 66 : 14}px;min-height:44px;text-decoration:none;color:${C.r600}`, href: n.href || '#', 'data-c': 'fila', 'aria-label': n.unread ? `${n.text}, sin leer` : n.text },
  !n.indent && disco(n.icon, n.unread),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px', tx(n.group ? 'titulo-fila' : 'compacto-600', n.text), tx('secundario', n.when)),
  h('span', 'display:inline-flex;align-items:center;gap:8px;flex-shrink:0;min-height:40px', n.unread && punto(), n.group && icon('down', 16, 'currentColor', n.open ? ARRIBA : ''), n.chev && icon('chev', 16)));
const lista = (rows) => P.card(rows.map((r, i) => [i > 0 && X.raya(14), typeof r === 'string' ? r : aviso(r)]), 'overflow:hidden', { 'data-c': 'lista' });
// DeniedNotice: a white card above the list with the way to the system settings.
const denegado = () => P.note('bell', 'Las notificaciones están desactivadas en este dispositivo. Actívalas para enterarte a tiempo de cambios y recordatorios.', { action: 'Abrir Ajustes' });
// avisos(p, { back, href, markAll, body, over, scroll }) — the inbox keeps the bar of the tab it was opened from.
const avisos = (p, o) => {
  const html = screen({ tabs: p.tabs, on: o.on ?? p.on, gap: 12, deco: 'none', over: [p.coord && X.tabCount(4, false), o.over],
    body: [cabeza(o.back, o.href, o.markAll), o.scroll ? K.desliza(o.body, o.scroll, o.hide) : o.body] });
  return p.coord ? X.barraCoord(html) : html;
};
// The administrator's receipts and freezes (ReviewSections): «Por revisar» on a white card, «Ya revisados» on the soft one.
const pendiente = (n) => h('a', { style: `display:flex;align-items:flex-start;gap:12px;padding:12px 14px;text-decoration:none;color:${C.r600}`, href: n.href || '#', 'data-c': 'fila' }, disco(n.icon, n.unread),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', n.title), tx('secundario', n.detail), tx('secundario', n.when)),
  h('span', 'display:inline-flex;align-items:center;gap:8px;flex-shrink:0;min-height:40px', n.unread && punto(), icon('chev', 16)));
const decidido = (n) => h('div', { style: 'display:flex;align-items:flex-start;gap:12px;padding:12px 14px', 'data-c': 'fila' },
  h('span', `width:28px;height:28px;border-radius:14px;background:${C.blanco};border:1px solid ${C.r200};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px`, icon('check', 14)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('cuerpo', n.title), tx('secundario', n.detail)));
const seccion = (label, list, fn, soft) => h('div', { style: `${P.CARD}overflow:hidden;${soft ? `background:${C.crema};box-shadow:none;` : ''}`, 'data-c': 'lista' }, tx('etiqueta', label, 'display:block;padding:14px 14px 2px'), list.map((n, i) => [i > 0 && X.raya(14), fn(n)]));
const REV = {
  mariana: { icon: 'money', unread: true, title: 'Mariana Peña · Paquete de 8 clases · Bs 476', detail: 'Comprobante por revisar', when: 'Hace 34 minutos', href: 'E-D04.dc.html' },
  sofia: { icon: 'money', title: 'Sofía Guzmán · Trimestral 36 clases · Bs 1.862', detail: 'Comprobante por revisar', when: 'Hace 1 hora', href: 'E-D04.dc.html' },
  fabiola: { icon: 'money', title: 'Fabiola Torrez · Paquete de 12 clases · Bs 697', detail: 'Comprobante por revisar', when: 'Hace 2 horas', href: 'E-D04.dc.html' },
  valeria: { icon: 'snow', title: 'Valeria Quiroga · Paquete de 12 clases', detail: 'Congelamiento por revisar · Del lun 14 al dom 20 dic', when: 'Ayer, 18:10', href: 'E-D09.dc.html' },
};
const HECHO = {
  pago: { title: 'Pago de Valeria Quiroga aprobado por Patricia · hace 1 hora', detail: 'Paquete de 12 clases · Bs 697' },
  lucia: { title: 'Congelamiento de Lucía Fernández retirado por la clienta · ayer 19:40', detail: 'Del mar 1 al jue 3 dic' },
  carolina: { title: 'Congelamiento de Carolina Vega aprobado por Patricia · hace 2 días', detail: 'Del lun 30 nov al sáb 5 dic' },
};
// Comment notices (feedbackLine): who wrote it, its type and how it begins; the app and when.
const COMENTARIOS = [
  { unread: true, text: 'Isabel Arce · Problema: «No encuentro dónde ver mi lista de espera desde Inicio…»', when: 'App de clientas · Hace 21 minutos', href: F.comentario },
  { text: 'Valeria Quiroga · Sugerencia: «Me gustaría poder elegir mi máquina de Reformer al…»', when: 'App de clientas · Ayer, 20:15', href: F.comentario },
  { text: 'Daniela Ortiz · Sugerencia: «Sería útil ver en la agenda cuántas clientas nuevas…»', when: 'App del personal · Ayer, 18:05', href: F.comentario },
];

// --- tasks (no tab bar) -------------------------------------------------------------------------------------------------------------
// tarea({ title, back, href, body, scroll, over }) — the client's task frame (55-cuenta-0-piezas.cjs) with the staff links.
const tarea = (o) => enlaces(Q.tarea({ ...o, back: o.back || 'Perfil', backHref: o.href || F.perfil }));
const toast = (title, bottom = 34) => A.toast(title, bottom);

module.exports = [];
Object.assign(module.exports, { X, Z, A, K, Q, IV, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen, F, enlaces, item, NOTA, G, retrato, anillo, identidad, fotoAcciones, grupos, cuerpo, perfil, salir,
  cabeza, disco, punto, ARRIBA, aviso, lista, denegado, avisos, pendiente, decidido, seccion, REV, HECHO, COMENTARIOS, tarea, toast });
