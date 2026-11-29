// The page the email-change link opens (packages/mobile-core/src/account/email-change-link-screen.tsx), signed in or not: the
// outcomes other than «Tu correo cambió» (C26). Same composition as the verification link pages (10-acceso-c): the system
// header says the outcome, the card explains it, and «Continuar» is the one button; while it confirms there is none.
const B = require('./10-acceso-0-base.cjs');
const P = require('../../kit/parts.cjs');
const board = (file, title, html, covers) => B.board(file, title, html, 'Enlace de cambio de correo', covers);
const { screen } = require('../../kit/shell.cjs');
// No branch on the ground on any of the four: it would cross the corner of the card.
const page = (title, icon, line, done = true) => screen({ deco: 'none', body: [P.title(title), B.resultado({ icon, lines: [line] }), done && P.btn('Continuar', { href: 'C01h-iniciar-sesion-hoja-con-logo.dc.html', style: 'margin-top:4px' })] });

module.exports = [
  board('C26b-cambio-de-correo-confirmando.dc.html', 'C26b · Enlace de cambio de correo · confirmando', page('Confirmando tu correo', 'mail', 'Estamos confirmando tu enlace.', false), ['CP-B-65']),
  board('C26c-cambio-de-correo-enlace-vencido.dc.html', 'C26c · Enlace de cambio de correo · vencido', page('Enlace vencido', 'clock', 'Este enlace venció o ya fue utilizado. Pide el cambio de nuevo desde Editar perfil.'), ['CP-B-66']),
  board('C26d-cambio-de-correo-enlace-no-valido.dc.html', 'C26d · Enlace de cambio de correo · no válido', page('Enlace no válido', 'alert', 'Este enlace no es válido.'), ['CP-B-67']),
  board('C26e-cambio-de-correo-no-disponible.dc.html', 'C26e · Enlace de cambio de correo · correo no disponible', page('Correo no disponible', 'mail', 'Ese correo ya está en uso. Pide el cambio con otro correo desde Editar perfil.'), ['CP-B-68']),
];
