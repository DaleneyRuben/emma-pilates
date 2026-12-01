// «Perfil» of every role (profile/staff-profile-screen.tsx, staff-photo-summary.tsx, payout-qr/payout-qr-copy.ts;
// mobile-core BiometricSwitchRow, LogoutCard, LogoutConfirmationSheet, ProfileFooter). The approved E-F01 (Daniela) is the model:
// the identity on the ground with «Cambiar foto» and the note, the work group («Tus pagos», or the administrator's
// «Administración»), «Ajustes», «Ayuda» (not for the administrator), «Cerrar sesión» on its own card and the footer.
// The tall pages are drawn twice: at the top and scrolled to the footer, «Perfil» pinned.
const Y = require('./70-perfil-0-piezas.cjs');
const { G, perfil, salir, toast, enlaces, K } = Y;
const board = Y.X.board('Perfil · cada rol');

// How far each page moves to show its footer above the tab bar (and how many blocks pass wholly under the title).
const ABAJO = { lorena: [330, 4], patricia: [155, 2], daniela: [389, 4], gabriela: [330, 4], ana: [330, 4] };
const abajo = (who, o = {}) => perfil(G[who], { scroll: ABAJO[who][0], hide: ABAJO[who][1], ...o });

// The photo states, on Daniela's page (E-F01): the photo is this board's data.
const FOTO = '(dato de este tablero: Daniela ya tiene foto)';
const foto = (o) => perfil(G.daniela, { photo: o });
// The switch row on Android, and the system alerts the switch raises (biometric-switch-row.tsx).
const bio = (os, on, over) => perfil(G.daniela, { bio: [os, on], over });
const alerta = (...a) => enlaces(K.alerta(...a));

// Andrea has no code of her own yet: «Tus pagos» holds two rows (BKM-017).
const andrea = perfil(G.andrea);

module.exports = [
  board('E-F02.dc.html', 'F02 · Perfil · asistente (Face ID apagado)', perfil(G.lorena, { bio: ['ios', false] }), ['EP-C-95']),
  board('E-F27.dc.html', 'F27 · Perfil · asistente · desplazado hasta abajo', abajo('lorena', { bio: ['ios', false] })),
  board('E-F03.dc.html', 'F03 · Perfil · administradora', perfil(G.patricia), ['EP-C-96', 'EP-C-102']),
  board('E-F23.dc.html', 'F23 · Perfil · administradora · desplazado hasta abajo', abajo('patricia')),
  board('E-F24.dc.html', 'F24 · Perfil · instructora · desplazado hasta abajo', abajo('daniela'), ['EP-C-94']),
  board('E-F28.dc.html', 'F28 · Perfil · instructora · ¿cerrar sesión? (desde abajo)', abajo('daniela', { over: salir('E-F24.dc.html') })),
  board('E-F29.dc.html', 'F29 · Perfil · nutricionista', perfil(G.gabriela), ['EP-C-94']),
  board('E-F30.dc.html', 'F30 · Perfil · nutricionista · desplazado hasta abajo', abajo('gabriela')),
  board('E-F05.dc.html', 'F05 · Perfil · contraseña actualizada (nutricionista, desplazado hasta abajo)', abajo('gabriela', { over: toast('Contraseña actualizada', 104) })),
  board('E-F29a.dc.html', 'F29a · Perfil · sin biometría en el celular: «Ajustes» con dos filas', perfil(G.gabriela, { bio: null }), ['EP-C-100']),
  board('E-F31.dc.html', 'F31 · Perfil · coordinadora (su QR tiene un problema)', perfil(G.ana), ['EP-C-93']),
  board('E-F32.dc.html', 'F32 · Perfil · coordinadora · desplazado hasta abajo', abajo('ana')),
  board('E-F04.dc.html', 'F04 · Perfil · coordinadora · ¿cerrar sesión?', abajo('ana', { over: salir('E-F32.dc.html') })),
  board('E-F01j.dc.html', 'F01j · Perfil · instructora sin código de referido: «Tus pagos» con dos filas (Andrea Suárez)', andrea, ['EP-C-101']),
  board('E-F01a.dc.html', `F01a · Perfil · con foto: «Cambiar foto» y «Quitar foto» ${FOTO}`, foto({ photo: true }), ['EP-C-88']),
  board('E-F01b.dc.html', 'F01b · Perfil · subiendo la foto nueva', foto({ photo: true, uploading: true }), ['EP-C-89']),
  board('E-F01c.dc.html', 'F01c · Perfil · no se pudo subir la foto', foto({ photo: true, failed: 'subir' }), ['EP-C-90']),
  board('E-F01d.dc.html', `F01d · Perfil · quitando la foto ${FOTO}`, foto({ removing: true }), ['EP-C-91']),
  board('E-F01e.dc.html', `F01e · Perfil · no se pudo quitar la foto ${FOTO}`, foto({ photo: true, failed: 'quitar' }), ['EP-C-92']),
  board('E-F01f.dc.html', 'F01f · Perfil · «Entrar con huella» apagado (Android)', bio('android', false), ['EP-C-97']),
  board('E-F01g.dc.html', 'F01g · Perfil · «Entrar con huella» encendido (Android)', bio('android', true), ['EP-C-97']),
  board('E-F01h.dc.html', 'F01h · Perfil · aviso «Face ID no está disponible»', bio('ios', false, alerta('Face ID no está disponible', 'Revisa Face ID en los ajustes del iPhone e intenta de nuevo.', 'Entendido')), ['EP-C-98']),
  board('E-F01i.dc.html', 'F01i · Perfil · aviso «Tu huella no está disponible» (Android)', bio('android', false, alerta('Tu huella no está disponible', 'Para entrar con tu huella, guarda una en los ajustes de seguridad del celular.', 'Abrir ajustes', 'Ahora no')), ['EP-C-99']),
];
