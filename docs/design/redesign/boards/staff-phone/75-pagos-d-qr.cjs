// «Mi QR de cobro» (profile/payout-qr/payout-qr-screen.tsx, payout-qr-card.tsx, payout-qr-copy.ts, use-save-payout-qr.ts), opened
// here from «Mis pagos». A task: no tab bar, the way back, and the action at the end of the content (the code pins it in a footer).
// In order, the white intro card and the QR with the day it was uploaded, «Cambiar QR» as an outline button; flagged, the problem
// as the push says it, the QR dimmed with «Administración no lo está usando», «Subir un QR nuevo»; none yet, the dashed box that
// opens the gallery and «Subir mi QR». While a photo goes up, «Subir mi QR» is unavailable with its reason under it.
const Y = require('./75-pagos-0-piezas.cjs');
const { M, board, tareaQr, intro, problema, tarjetaQr, cajaVacia, subiendo, fallo, pieQr, subir, esperando, A, I, G, P } = Y;

// Ana's QR, flagged by administration while paying her October (E-D31), with the reason they wrote, then without one.
const conMotivo = tareaQr({ href: M.ana, body: [problema('No se puede leer, la imagen está borrosa.'), tarjetaQr('Administración no lo está usando', { flagged: true }), subir('Subir un QR nuevo')] });
const sinMotivo = tareaQr({ href: M.ana, body: [problema(null), tarjetaQr('Administración no lo está usando', { flagged: true }), subir('Subir un QR nuevo')] });
// Daniela's, in order since she uploaded it on lun 5 oct.
const guardado = tareaQr({ body: [intro(), tarjetaQr('Subido el lun 5 oct'), pieQr(P.btn('Cambiar QR', { kind: 'outline', href: M.subiendo }))] });
// The newcomer of M04 (no QR yet): the dashed box; the photo being prepared, then going up; saving failed; saved (BrandToast).
const nueva = (body, over) => tareaQr({ href: M.nueva, body, over });
const sinSubir = nueva([intro(), cajaVacia(), subir()]);
const preparando = nueva([intro(), subiendo(true), esperando()]);
const subiendoQr = nueva([intro(), subiendo(), esperando()]);
const noGuardado = nueva([intro(), cajaVacia(), fallo('No pudimos guardar tu QR. Inténtalo de nuevo.'), subir()]);
const recienGuardado = nueva([intro(), tarjetaQr('Subido el vie 27 nov'), pieQr(P.btn('Cambiar QR', { kind: 'outline', href: M.subiendo }))], A.toast('Guardamos tu QR.', 34));
// Tapping the QR: FullScreenImage «light», «Tu QR de cobro» with «Cerrar», the QR whole, the day under it.
const grande = G.visor({ title: 'Tu QR de cobro', back: M.qr, media: G.qr(300).replace('Código QR del estudio', 'Tu QR de cobro'), note: 'Subido el lun 5 oct' });
// Loading it failed: QueryFailure under the header, no footer.
const error = tareaQr({ body: [I.falla('No pudimos cargar tu QR.')] });

const DA = 'dato de este tablero:';
module.exports = [
  board(M.qrMal, 'M08 · Mi QR de cobro · administración avisó un problema (Ana Méndez)', conMotivo),
  board('E-M08a.dc.html', `M08a · Mi QR de cobro · problema avisado sin motivo (${DA} administración no escribió el motivo del QR de Ana)`, sinMotivo, ['EP-C-160']),
  board(M.qr, 'M09 · Mi QR de cobro · guardado (Daniela)', guardado),
  board('E-M09a.dc.html', `M09a · Mi QR de cobro · aviso breve tras guardar (${DA} la instructora nueva de M04 acaba de subir su QR)`, recienGuardado, ['EP-C-157']),
  board(M.grande, 'M09b · Mi QR de cobro · QR ampliado a pantalla completa (Daniela)', grande, ['EP-C-161']),
  board('E-M09c.dc.html', 'M09c · Mi QR de cobro · no se pudo cargar', error, ['EP-C-165']),
  board(M.sinQr, `M10 · Mi QR de cobro · sin subir (${DA} la instructora nueva de M04)`, sinSubir),
  board('E-M10a.dc.html', `M10a · Mi QR de cobro · no se pudo guardar (${DA} la instructora nueva de M04)`, noGuardado, ['EP-C-159']),
  board(M.subiendo, `M11 · Mi QR de cobro · subiendo (${DA} la instructora nueva de M04)`, subiendoQr),
  board('E-M11a.dc.html', `M11a · Mi QR de cobro · preparando la foto elegida (${DA} la instructora nueva de M04)`, preparando, ['EP-C-158']),
];
