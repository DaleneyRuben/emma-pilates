// Staff tablet, batch 10b · Perfil of the other four roles and the screens it opens (ET-A-55 … ET-A-58, ET-A-60 … ET-A-63). Words and
// sample as the phone boards E-F29, E-F02, E-F31, E-F03 (staff-phone/70-perfil-a-perfil.cjs), E-F09, E-F11 (70-perfil-c-cuenta.cjs),
// E-F13 (70-perfil-d-codigo.cjs) and E-M09 (75-pagos-d-qr.cjs), read with `fone()`.
// F29T, F02T, F31T, F03T · profile/staff-profile-screen.tsx:58 and :264 only stretch the phone layout, as the reference F01T: the whole
//   page fits the tablet's height (Ayuda, Cerrar sesión and the footer too), each role's own tabs with Perfil open. The assistant's
//   «Tus pagos» holds «Historial de pagos · Último: Bs 2.800» (role-tabs.tsx:208); the administrator's group is «Administración» with
//   «Ver la app como…» and «Comentarios de clientas» (role-tabs.tsx:306-311), and she has no «Ayuda».
// F09T · profile/staff-change-password-screen.tsx:12: mobile-core's 480 column (change-password-screen.tsx:86) has no effect in the staff
//   app, so the form stretches between the margins. A task: back control «Perfil», no tab bar.
// F11T · mobile-core account/feedback-screen.tsx:186-187: the form in a centred column of 560.
// F13T · profile/staff-referral-code-screen.tsx:40 and M09T · profile/payout-qr/payout-qr-screen.tsx:34: stretched.
const Q = require('./15-0-piezas.cjs');

const { Y, P, fone, abrir, estirada, enColumna } = Q;
const board = Y.board('Equipo en tablet · perfil de cada rol y lo que abre');

// Perfil as a tab root: the phone's whole page between the margins (F01T's gap and ground).
const perfil = (file, tabs, on, o = {}) => { const html = Y.raiz({ tabs, on, deco: 'plank', gap: 10, over: o.over, body: fone(file).kids });
  return o.coord ? Y.barraCoord(html) : html; };

module.exports = [
  board('E-F29T-perfil-nutricionista.dc.html', 'F29T · Perfil · nutricionista (estirado)', perfil('E-F29', Y.TABS.nutritionist, 3), ['ET-A-55']),
  board('E-F02T-perfil-asistente.dc.html', 'F02T · Perfil · asistente, con «Historial de pagos» (estirado)', perfil('E-F02', Y.TABS.assistant, 4), ['ET-A-56']),
  board('E-F31T-perfil-coordinadora.dc.html', 'F31T · Perfil · coordinadora (estirado)', perfil('E-F31', Y.TABS.coordinator, 4, { over: Y.tabCount(4), coord: true }), ['ET-A-57']),
  board('E-F03T-perfil-administradora.dc.html', 'F03T · Perfil · administradora, con «Ver la app como…» y «Comentarios» (estirado)', perfil('E-F03', P.TABS.admin, 3), ['ET-A-58']),
  board('E-F09T-cambiar-contrasena.dc.html', 'F09T · Cambiar contraseña · formulario (estirado)', estirada(abrir('E-F09')), ['ET-A-60']),
  board('E-F11T-envianos-tu-opinion.dc.html', 'F11T · Envíanos tu opinión · formulario (columna de 560)', enColumna(abrir('E-F11'), 560), ['ET-A-61']),
  board('E-F13T-tu-codigo-de-referido.dc.html', 'F13T · Tu código de referido · código (estirado)', estirada(abrir('E-F13')), ['ET-A-62']),
  board('E-M09T-mi-qr-de-cobro.dc.html', 'M09T · Mi QR de cobro · guardado (estirado)', estirada(fone('E-M09').kids), ['ET-A-63']),
];
