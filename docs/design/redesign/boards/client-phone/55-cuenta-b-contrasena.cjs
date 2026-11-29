// «Cambiar contraseña» (packages/mobile-core/src/account/change-password-screen.tsx; apps/client-mobile/src/profile/
// change-password-screen.tsx): the form as built (three secret fields on one card, «Guardar contraseña» always on at the end of
// the form, walkthrough n.º 6 and 15) and its errors. The fields validate while she types (mode onChange): «Mínimo 8
// caracteres.» under the new password and «Las contraseñas no coinciden.» under the confirmation; the server's refusal of the
// current password goes under «Contraseña actual»; any other failure is the sentence inside the card. Saving returns to Perfil
// with «Contraseña actualizada» (C18t).
const K = require('./55-cuenta-0-piezas.cjs');
const { L, contrasena } = K;

const board = K.board('Cuenta · cambiar contraseña');
const ALL = ['x', 'x', 'x'];
// The new password with 5 characters: its dots say so (the access flow's field always draws ten).
const corta = (html) => { const d = '••••••••••'; const i = html.indexOf(d, html.indexOf(d) + 1); return html.slice(0, i) + '•••••' + html.slice(i + d.length); };

module.exports = [
  board(L.contrasena, 'C23 · Cambiar contraseña · al llegar, «Guardar contraseña» siempre activo', contrasena(), ['CP-D-56']),
  board('C23a-cambiar-contrasena-actual-incorrecta.dc.html', 'C23a · Cambiar contraseña · la contraseña actual no es correcta', contrasena({ v: ALL, e: ['La contraseña actual no es correcta.'] }), ['CP-D-53']),
  board('C23b-cambiar-contrasena-no-coinciden.dc.html', 'C23b · Cambiar contraseña · las contraseñas no coinciden', contrasena({ v: ALL, e: [undefined, undefined, 'Las contraseñas no coinciden.'] }), ['CP-D-54']),
  board('C23c-cambiar-contrasena-no-pudimos-guardar.dc.html', 'C23c · Cambiar contraseña · no pudimos cambiar la contraseña', contrasena({ v: ALL, failed: true }), ['CP-D-55']),
  board('C23d-cambiar-contrasena-nueva-corta.dc.html', 'C23d · Cambiar contraseña · la nueva tiene menos de 8 caracteres', corta(contrasena({ v: ['x', 'x'], e: [undefined, 'Mínimo 8 caracteres.'] }))),
];
