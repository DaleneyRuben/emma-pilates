// «Cambiar contraseña» and «Envíanos tu opinión» from the team's Perfil (profile/staff-change-password-screen.tsx and
// staff-feedback-screen.tsx mount mobile-core's ChangePasswordScreen and FeedbackScreen, the same screens the client app mounts).
// Both are task routes (role-tabs.tsx `taskRoutes`): no tab bar, the back control «Perfil». The form is the client's C23 / C25
// (55-cuenta-0-piezas.cjs `contrasena`, `tarea`, `tarjeta`, `linea`, `estado`); the feedback form's type and comment are rebuilt
// here with C25's values, since 55-cuenta-d-opinion.cjs exports only its boards. Saving the password returns to Perfil (E-F05).
const Y = require('./70-perfil-0-piezas.cjs');
const { Q, P, C, RADIO, h, tx, icon, enlaces, tarea } = Y;
const board = Y.X.board('Cuenta · contraseña y opinión');

// --- Cambiar contraseña -----------------------------------------------------------------------------------------------------------
const ALL = ['x', 'x', 'x'];
const clave = (o) => enlaces(Q.contrasena(o));
// The new password with 5 characters: its dots say so (the field always draws ten).
const corta = (html) => { const d = '••••••••••'; const i = html.indexOf(d, html.indexOf(d) + 1); return html.slice(0, i) + '•••••' + html.slice(i + d.length); };

// --- Envíanos tu opinión -----------------------------------------------------------------------------------------------------------
const TIPOS = ['Problema', 'Sugerencia', 'Otro'];
const TEXTO = 'Sería útil ver en la agenda cuántas clientas nuevas vienen a cada clase.';
const tipo = (on, missing) => h('div', { style: 'display:flex;flex-direction:column;gap:8px', role: 'radiogroup', 'aria-label': 'Tipo' }, tx('etiqueta', 'Tipo'),
  h('div', 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px', TIPOS.map((t, i) => h('a', { style: `display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:999px;box-sizing:border-box;text-decoration:none;${i === on ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:${missing ? 2 : 1.5}px solid ${missing ? C.r600 : C.r400}`}`, href: '#', role: 'radio', 'aria-checked': i === on ? 'true' : 'false', 'data-sel': i === on ? '1' : undefined }, tx('compacto', t)))),
  missing && h('span', { style: 'display:flex;align-items:center;gap:8px', role: 'alert' }, icon('alert', 16), tx('titulo-fila', 'Elige el tipo de comentario')));
const comentario = (text, short) => h('div', 'display:flex;flex-direction:column;gap:8px',
  h('label', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo' }, tx('compacto-600', 'Comentario'),
    h('span', `display:block;min-height:160px;padding:12px 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r400}`, tx('cuerpo', text || 'Escribe aquí tu comentario', text ? '' : 'font-style:italic'))),
  h('div', 'display:flex;justify-content:space-between;gap:8px', tx('secundario', 'Mínimo 10 caracteres.'), tx('secundario', `${(text || '').length} / 2000`)),
  short && Q.linea('Escribe al menos 10 caracteres.'));
const caja = (text) => h('div', { style: `display:flex;align-items:flex-start;gap:10px;padding:10px 14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1.5px solid ${C.r400}`, role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:2px'), tx('cuerpo', text, 'flex:1;min-width:0'));
// opinion({ on, text, missing, short, failure, off })
const opinion = (o = {}) => tarea({ title: 'Envíanos tu opinión',
  body: [Q.tarjeta([tx('cuerpo', 'Cuéntanos qué falló o qué mejorarías. Lo lee el equipo de Emma Pilates Studio.'), tipo(o.on, o.missing), comentario(o.text, o.short)], 12),
    h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:4px', 'data-c': 'pie-de-accion' }, o.failure && caja(o.failure), P.btn('Enviar comentario', o.off ? { kind: 'off' } : { href: 'E-F12.dc.html' }))] });
const gracias = tarea({ title: 'Envíanos tu opinión', body: Q.estado({ icon: 'check', title: '¡Gracias por tu comentario!', note: 'Lo recibió el equipo de Emma Pilates Studio y lo vamos a revisar.', action: 'Volver al perfil', href: Y.F.perfil }) });

module.exports = [
  board('E-F09.dc.html', 'F09 · Cambiar contraseña · al llegar', clave()),
  board('E-F09c.dc.html', 'F09c · Cambiar contraseña · la nueva tiene menos de 8 caracteres', corta(clave({ v: ['x', 'x'], e: [undefined, 'Mínimo 8 caracteres.'] }))),
  board('E-F10.dc.html', 'F10 · Cambiar contraseña · la actual no es correcta', clave({ v: ALL, e: ['La contraseña actual no es correcta.'] })),
  board('E-F09a.dc.html', 'F09a · Cambiar contraseña · las contraseñas no coinciden', clave({ v: ALL, e: [undefined, undefined, 'Las contraseñas no coinciden.'] }), ['EP-C-111']),
  board('E-F09b.dc.html', 'F09b · Cambiar contraseña · no pudimos cambiar la contraseña', clave({ v: ALL, failed: true }), ['EP-C-112']),
  board('E-F11.dc.html', 'F11 · Envíanos tu opinión', opinion({ on: 1, text: TEXTO })),
  board('E-F11a.dc.html', 'F11a · Envíanos tu opinión · al llegar, sin tipo ni comentario', opinion(), ['EP-C-113']),
  board('E-F11b.dc.html', 'F11b · Envíanos tu opinión · falta el tipo', opinion({ text: TEXTO, missing: true }), ['EP-C-114']),
  board('E-F11c.dc.html', 'F11c · Envíanos tu opinión · comentario demasiado corto', opinion({ on: 1, text: 'Muy útil', short: true }), ['EP-C-115']),
  board('E-F11d.dc.html', 'F11d · Envíanos tu opinión · no pudimos enviar tu comentario', opinion({ on: 1, text: TEXTO, failure: 'No pudimos enviar tu comentario. Inténtalo de nuevo.' }), ['EP-C-116']),
  board('E-F11e.dc.html', 'F11e · Envíanos tu opinión · límite del día', opinion({ on: 1, text: TEXTO, failure: 'Ya enviaste 10 comentarios hoy. Puedes enviar otro mañana.', off: true }), ['EP-C-117']),
  board('E-F12.dc.html', 'F12 · Envíanos tu opinión · gracias', gracias),
];
