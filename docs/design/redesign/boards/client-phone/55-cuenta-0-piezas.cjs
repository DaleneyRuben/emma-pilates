// Shared pieces of the account screens opened from «Perfil»: «Editar perfil» with its photo, «Cambiar contraseña», «Cerrar mi
// cuenta» and «Envíanos tu opinión» (apps/client-mobile/src/profile; packages/mobile-core/src/account; uploads/image-upload.ts).
// It exports no boards: the 55-cuenta-* modules compose their states from these functions.
// The four are task routes (navigation.tsx, `taskRoutes`): no tab bar, the back control «Perfil». They are forms (rule 27): the
// code puts the fields on one white card and the button after it, at the end of the form, so it scrolls with it; a field's
// error goes under the field with its icon. A form longer than the screen is drawn at the scroll position where the state shows.
// The form layout is the access flow's (10-acceso-0-base.cjs: `form`, `fld`, `tel`, `aviso`, `fieldError`, `teclado`).
const B = require('./10-acceso-0-base.cjs');
const { any } = require('./30-planes-0-piezas.cjs');
const { C, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const L = { perfil: 'C18-perfil.dc.html', editar: 'C22-editar-perfil.dc.html', pais: 'C22k-editar-perfil-elige-el-pais.dc.html', contrasena: 'C23-cambiar-contrasena.dc.html',
  cerrar: 'C24-cerrar-mi-cuenta.dc.html', opinion: 'C25-enviar-comentarios.dc.html', gracias: 'C25b-comentario-enviado.dc.html', actualizada: 'C18t-perfil-contrasena-actualizada.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// tarea({ title, body, scroll, end, keyboard, over }) — the task screen: the back control «Perfil», the title, the form. A scrolled
// form keeps the header pinned (the code's top bar sits outside the scroll view); only the form under it moves, clipped at its foot.
const desliza = (kids, scroll) => h('div', 'clip-path:inset(0 -40px -4000px -40px);display:flex;flex-direction:column', h('div', `display:flex;flex-direction:column;gap:12px;margin-top:-${scroll}px`, kids));
// A scrolled form drops the ground's corner blob, as the access flow's moved forms do, so text passing under the header never
// stands on a mid tone.
const BLOB = 'background-image:radial-gradient(242px 169px at 100% 0,rgba(231,204,191,.95),rgba(231,204,191,0) 72%);';
const tarea = (o) => { const html = B.form({ back: 'Perfil', backHref: L.perfil, ...o, scroll: undefined, body: o.scroll ? desliza(o.body, o.scroll) : o.body });
  return o.scroll ? html.replace(BLOB, '') : html; };
// The fields on one white card (C22, C23, C25).
const tarjeta = (kids, gap = 14) => P.card(kids, `padding:16px;display:flex;flex-direction:column;gap:${gap}px`, { 'data-c': 'formulario' });
// A request failure inside the form (InlineError, `cuerpo`): the sentence in Destructivo with the alert icon, as the access and
// payment flows draw a request's failure.
const fallo = (text, extra = '') => h('span', { style: `display:flex;align-items:flex-start;gap:8px;color:${C.destructivo};${extra}`, role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:2px'), tx('cuerpo', text, 'flex:1;min-width:0'));
// A field's error: the system's field error under the field, Destructivo with the alert icon (rule 27).
const linea = (text) => B.fieldError(text);
const fld = (o) => B.fld(o);
// A failure above the button (feedback-screen.tsx, close-account-screen.tsx): the system's notice in Destructivo.
const caja = (text) => B.alerta(text, { hoja: false });
// Loading draws the form's shape under the real header: a card of field shapes and the button's shape.
const boneCampos = (n) => P.card(Array.from({ length: n }, () => h('div', 'display:flex;flex-direction:column;gap:8px', S.bone(110, 14), S.bone('100%', 52, RADIO.celda))), 'padding:16px;display:flex;flex-direction:column;gap:16px');
const cargando = (label, kids) => h('div', { style: 'display:flex;flex-direction:column;gap:12px', role: 'status', 'aria-label': label, 'data-c': 'cargando' }, kids);
const errorCarga = (text) => S.error({ icon: 'alert', text, retry: 'Reintentar', retryKind: 'solid' });

// --- Editar perfil · the photo's card (profile-photo-section.tsx) ------------------------------------------------------------------
// The circle shows the initials, or the photo she chose at once; while it uploads a ring turns around it (PhotoUploadRing). A photo
// is content: drawn as a neutral portrait (a figure on rosa tones), never a real face.
const FOTO = 96;
const retrato = () => h('span', { style: `width:${FOTO}px;height:${FOTO}px;border-radius:50%;background:linear-gradient(160deg,${C.r200},${C.r400});position:relative;overflow:hidden;display:block`, role: 'img', 'aria-label': 'Foto de perfil' },
  h('img', { src: 'ill/side.png', alt: '', style: 'position:absolute;left:50%;top:56%;width:128px;transform:translate(-50%,-50%);opacity:.85' }));
const iniciales = () => h('span', `width:${FOTO}px;height:${FOTO}px;border-radius:50%;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center`, tx('cifra-grande', 'GT'));
const anillo = () => h('span', { style: `position:absolute;left:-7px;top:-7px;width:${FOTO + 14}px;height:${FOTO + 14}px;border-radius:50%;box-sizing:border-box;border:3px solid ${C.r200};border-top-color:${C.r600};border-right-color:${C.r600}`, role: 'status', 'aria-label': 'Subiendo foto' });
const enlace = (text, href, off) => h('a', { style: `display:inline-flex;align-items:center;min-height:44px;color:${C.r600}`, href: href || '#', 'aria-disabled': off ? 'true' : undefined }, tx('enlace', text));
// foto({ photo, uploading, removable, failed: 'subir' | 'quitar' })
const foto = (o = {}) => P.card([
  h('span', 'position:relative;display:block;margin:6px 0 2px', o.photo ? retrato() : iniciales(), o.uploading && anillo()),
  h('div', 'display:flex;gap:20px;justify-content:center', enlace('Cambiar foto', '#', o.uploading), (o.photo || o.removable) && enlace('Quitar foto', '#', o.uploading)),
  o.failed === 'subir' && [h('div', { style: `align-self:stretch;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r200};color:${C.destructivo}`, role: 'alert' }, icon('alert', 20), tx('compacto', 'No pudimos subir tu foto. Tus otros cambios sí se guardaron.', `flex:1;min-width:0;color:${C.r600}`)),
    enlace('Reintentar')],
  o.failed === 'quitar' && fallo('No pudimos quitar la foto. Inténtalo de nuevo.', 'align-self:stretch')],
'display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px 16px 12px', { 'data-c': 'foto' });

// --- Editar perfil · the fields -------------------------------------------------------------------------------------------------
// The phone field of the access flow, without its helper line: «Editar perfil» passes none (phone-field.tsx), and its country
// prefix opens this screen's «Elige el país».
const HELPER = tx('secundario', 'Te escribimos por WhatsApp si hace falta.');
const tel = (o = {}) => B.tel(o).replace(HELPER, '').replace(`href="${B.A.pais}"`, `href="${L.pais}"`);
// The pending email change (email-change-section.tsx), on the soft inset inside the fields' card, with its two links and the line
// the last tap left under them.
const NUEVO = 'gilian.tejada@ejemplo.com';
const pendiente = (notice) => h('div', { style: `display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r200}`, 'aria-label': 'Cambio de correo pendiente', 'data-c': 'aviso' },
  tx('titulo-fila', 'Revisa tu correo nuevo'), tx('cuerpo', `Te enviamos un enlace a ${NUEVO}. Ábrelo dentro de 24 horas para confirmar el cambio; hasta entonces sigues entrando con tu correo actual.`),
  h('div', 'display:flex;gap:20px;margin-top:-4px', enlace('Reenviar correo'), enlace('Cancelar cambio')), notice && (/^No pudimos/.test(notice) ? fallo(notice, 'margin-top:-4px') : tx('secundario', notice, 'margin-top:-6px')));
const V = { name: 'Gilian Tejada', email: 'gilian@ejemplo.com', phone: '62300013' };
// campos({ v, e, pending, failed }) — v: values, e: errors by field.
const campos = (o = {}) => { const v = { ...V, ...(o.v || {}) }; const e = o.e || {};
  return tarjeta([fld({ label: 'Nombre', value: v.name, error: e.name }), fld({ label: 'Correo electrónico', value: v.email, error: e.email }), o.pending !== undefined && pendiente(o.pending),
    tel({ value: v.phone, error: e.phone }), o.failed && fallo('No pudimos guardar los cambios. Inténtalo de nuevo.')]); };
// «Falta 1 dato para guardar» / «Faltan N datos para guardar» with the fields' labels (FormErrorSummary), in the access flow's summary box.
const resumen = (labels) => B.aviso('alert', S.esc(labels.join(' · ')), { danger: true, title: labels.length === 1 ? 'Falta 1 dato para guardar' : `Faltan ${labels.length} datos para guardar` });
// editar({ photo, v, e, labels, pending, failed, scroll, over }) — the summary, the photo's card, the fields, «Guardar cambios».
const editar = (o = {}) => tarea({ title: 'Editar perfil', scroll: o.scroll, over: o.over,
  body: [o.labels && resumen(o.labels), foto(o.photo), campos(o), P.btn('Guardar cambios', { href: L.perfil })] });

// --- Cambiar contraseña (change-password-screen.tsx) ----------------------------------------------------------------------------
// The three secret fields on one card, the failure inside it, then «Guardar contraseña», always on.
// contrasena({ v:[actual, nueva, confirmar], e:[…], failed })
const contrasena = (o = {}) => { const v = o.v || []; const e = o.e || [];
  return tarea({ title: 'Cambiar contraseña', body: [tarjeta([fld({ label: 'Contraseña actual', value: v[0], secret: true, error: e[0] }), fld({ label: 'Contraseña nueva', value: v[1], secret: true, error: e[1] }),
    fld({ label: 'Confirmar contraseña', value: v[2], secret: true, error: e[2] }), o.failed && fallo('No pudimos cambiar la contraseña. Inténtalo de nuevo.')]), h('div', 'height:2px'), P.btn('Guardar contraseña', { href: L.actualizada })] }); };

// A state that replaces the form (StateScreen): the icon on its disc, the short title, the note, the one action.
const estado = (o) => P.card([h('span', `width:64px;height:64px;border-radius:32px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, any(o.icon, 28)),
  tx('titulo-bloque', o.title), tx('cuerpo', o.note), h('div', 'align-self:stretch;margin-top:6px', P.btn(o.action, { href: o.href || L.perfil }))],
'display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:24px 18px 20px', { 'data-c': 'resultado' });

module.exports = [];
Object.assign(module.exports, { fld, linea, desliza, B, L, board, tarea, tarjeta, fallo, caja, boneCampos, cargando, errorCarga, foto, tel, pendiente, NUEVO, V, campos, resumen, editar, contrasena, estado, enlace, any, P, S, C, RADIO, h, tx, icon });
