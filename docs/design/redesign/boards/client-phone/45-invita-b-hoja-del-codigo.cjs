// «Invita a una amiga» · the «Editar tu código» sheet and its confirmation (packages/mobile-core/src/acquisition/referral-code-sheet.tsx,
// own-referral-code.tsx). The boards that existed (C16c, C16d, C16e), redrawn, and inventory rows 31–35 (CP-D-31…35).
// «Guardar código» is on only for «Disponible» and after a save that failed; otherwise it is off and the status line says why.
// «Cancelar» only closes the sheet (it ends nothing), so it is a link.
const I = require('./45-invita-0-piezas.cjs');
const { pantalla, codigo, como, sinInvitadas, hoja, confirmar, CODE } = I;
const board = I.board('Invita a una amiga · tu código');

const con = (over) => pantalla([codigo(), ...como(), ...sinInvitadas()], { over });

module.exports = [
  board('C16c-editar-codigo.dc.html', 'C16c · Hoja «Editar tu código» · disponible', con(hoja({ value: 'GILI', status: 'Disponible', ok: true, on: true }))),
  board('C16d-codigo-en-uso.dc.html', 'C16d · Hoja «Editar tu código» · ya está en uso', con(hoja({ value: 'EMMA', status: 'Ya está en uso' }))),
  board('C16e-confirmar-codigo.dc.html', 'C16e · Hoja «¿Cambiar tu código?»', con(confirmar())),
  board('C16c2-codigo-no-permitido.dc.html', 'C16c2 · Hoja «Editar tu código» · no permitido', con(hoja({ value: 'GRATIS', status: 'Ese código no está permitido' })), ['CP-D-31']),
  board('C16c3-codigo-actual.dc.html', 'C16c3 · Hoja «Editar tu código» · es tu código actual (al abrirla)', con(hoja({ value: CODE, status: 'Es tu código actual' })), ['CP-D-32']),
  board('C16c4-codigo-formato.dc.html', 'C16c4 · Hoja «Editar tu código» · demasiado corto', con(hoja({ value: 'GI', status: 'Usa de 3 a 20 letras, números o guiones' })), ['CP-D-33']),
  board('C16c5-codigo-muy-pronto.dc.html', 'C16c5 · Hoja «Editar tu código» · el servidor lo rechazó: cambiado hace poco', con(hoja({ value: 'GILI', status: 'Solo puedes cambiarlo una vez cada 30 días' })), ['CP-D-34']),
  board('C16c6-codigo-error-al-guardar.dc.html', 'C16c6 · Hoja «Editar tu código» · error al guardar', con(hoja({ value: 'GILI', status: 'No pudimos guardar tu código. Intenta de nuevo.', on: true })), ['CP-D-35']),
];
