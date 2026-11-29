// «Perfil» · the switch «Entrar con Face ID» / «Entrar con huella» (packages/mobile-core/src/account/biometric-switch-row.tsx,
// auth/biometric-copy.ts): off and on on an iPhone and on Android (rows 39–41), and the system alerts it raises when the phone
// refuses biometrics to the app (rows 42–44). The page is drawn scrolled to «Ajustes», where the switch is the group's third row.
// The alert is the system's own (Alert.alert); it is drawn as the system's dialog with the code's words: the way on is the one
// solid button, «Ahora no» the link.
const K = require('./50-perfil-0-piezas.cjs');
const { perfil, alerta } = K;

const board = K.board('Perfil · entrar con Face ID o huella');
const BIO = 280;
// With a system alert open the page sits higher, so the switch row stays in view above the dialog.
const ajustes = (os, on, over) => perfil({ scroll: over ? 140 : BIO, hide: over ? 2 : 4, bio: [os, on], over });

module.exports = [
  board('C18h1-perfil-face-id-apagado.dc.html', 'C18h1 · Perfil · «Entrar con Face ID» apagado', ajustes('ios', false), ['CP-D-39']),
  board('C18h2-perfil-face-id-encendido.dc.html', 'C18h2 · Perfil · «Entrar con Face ID» encendido', ajustes('ios', true), ['CP-D-40']),
  board('C18h3-perfil-huella-apagada.dc.html', 'C18h3 · Perfil · «Entrar con huella» apagado (Android)', ajustes('android', false), ['CP-D-41']),
  board('C18h4-perfil-huella-encendida.dc.html', 'C18h4 · Perfil · «Entrar con huella» encendido (Android)', ajustes('android', true), ['CP-D-41']),
  board('C18h5-perfil-face-id-desactivado.dc.html', 'C18h5 · Perfil · aviso «Face ID está desactivado»', ajustes('ios', false, alerta('Face ID está desactivado', 'Para entrar con Face ID, permite que la app lo use en Ajustes.', 'Abrir Ajustes', 'Ahora no')), ['CP-D-42']),
  board('C18h6-perfil-face-id-no-disponible.dc.html', 'C18h6 · Perfil · aviso «Face ID no está disponible»', ajustes('ios', false, alerta('Face ID no está disponible', 'Revisa Face ID en los ajustes del iPhone e intenta de nuevo.', 'Entendido')), ['CP-D-43']),
  board('C18h7-perfil-huella-no-disponible.dc.html', 'C18h7 · Perfil · aviso «Tu huella no está disponible» (Android)', ajustes('android', false, alerta('Tu huella no está disponible', 'Para entrar con tu huella, guarda una en los ajustes de seguridad del celular.', 'Abrir ajustes', 'Ahora no')), ['CP-D-44']),
];
