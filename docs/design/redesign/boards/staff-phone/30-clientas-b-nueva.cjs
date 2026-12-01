// «Nueva clienta» (assistant/new-client-screen.tsx, channel-grid.tsx, self-registered-notice.tsx): the form, its field errors
// and its refusals, and the notice that replaces it when the email registered itself from the app. It is a task (no tab bar); the
// end card with the hint and «Crear cuenta» scrolls with the form (walkthrough n.º 6), so the boards about its end are drawn
// scrolled, the header fixed. Field errors carry the kit's alert (Destructivo + icon); the summary is FormErrorSummary.
const Z = require('./30-clientas-0-piezas.cjs');

const { X, B, U, K, P, S, h, tx, nueva, datos, conocio, fin, FERNANDA, VACIO, verificacion } = Z;
const board = X.board('Clientas · nueva clienta');

const AMIGA = 'Código de la amiga (opcional)';
const INSTRUCTORA = 'Código de la instructora (opcional)';
const LIMITE = 'Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.';
const CUENTA = 'Enviaste muchos correos en poco tiempo. Espera un momento para enviar otro; los enlaces que ya enviaste siguen sirviendo.';

// --- completing it -----------------------------------------------------------------------------------------------------------------
// E-C05: every field written and Instagram chosen; the end card with «Crear cuenta» follows below the fold.
const completando = nueva({ body: [datos(FERNANDA), conocio({ on: 'Instagram' }), fin()] });
// A friend or a trainer hands over a code: its field opens under the grid.
const amiga = nueva({ scroll: 357, body: [datos(FERNANDA), conocio({ on: 'Recomendación de una amiga', code: [AMIGA, 'LUCIA'] }), fin()] });
const instructora = nueva({ scroll: 357, body: [datos(FERNANDA), conocio({ on: 'Una instructora', code: [INSTRUCTORA, 'DANIELA'] }), fin()] });

// --- what a save is missing --------------------------------------------------------------------------------------------------------
// «Crear cuenta» on an empty form: the summary on top names the four fields; each is marked under itself.
const ERR = { name: 'Escribe el nombre.', email: 'Escribe un correo válido.', phone: 'Escribe su celular. Lo necesitamos para escribirle por WhatsApp.' };
const resumen4 = U.resumen(['Nombre', 'Correo electrónico', 'Celular', '¿Cómo nos conoció?']);
const faltan = nueva({ body: [resumen4, datos(VACIO, ERR), conocio({ err: 'Elige cómo nos conociste.' }), fin()] });
// The same save, scrolled to the lower half: the phone's error, the channels ringed with theirs, and the end.
const faltanAbajo = nueva({ scroll: 420, body: [resumen4, datos(VACIO, ERR), conocio({ err: 'Elige cómo nos conociste.' }), fin()] });
// The email already belongs to another account: it counts as a field to fix, so the summary names it too.
const enUso = nueva({ body: [U.resumen(['Correo electrónico']), datos(FERNANDA, { email: 'Este correo ya pertenece a otra cuenta. No se creó ni se cambió nada.' }), conocio({ on: 'Instagram' }), fin()] });
// The code matches no friend: its own error under it, no summary.
const codigo = nueva({ scroll: 357, body: [datos(FERNANDA), conocio({ on: 'Recomendación de una amiga', code: [AMIGA, 'LUCIAF', 'No encontramos ese código. Revísalo o déjalo vacío.'] }), fin()] });

// --- refusals of the save ------------------------------------------------------------------------------------------------------------
// The staff account's own email budget is full: WaitNotice on top of the form; the hint stays and «Crear cuenta» waits (off).
const cuentaLimitada = nueva({ body: [B.espera(CUENTA, 'Podrás intentarlo en', { time: '0:42' }), datos(FERNANDA), conocio({ on: 'Instagram' }), fin({ off: true })] });
// That address got an email moments ago: the line and the countdown replace the hint in the end card; the button waits.
const destinataria = nueva({ scroll: 357, body: [datos(FERNANDA), conocio({ on: 'Instagram' }), fin({ failure: S.para(LIMITE, 'secundario', 'text-align:center'), line: 'Podrás intentarlo en 0:42.', off: true })] });
// Anything else: NoticeRow above the hint, the button ready to try again.
const generico = nueva({ scroll: 357, body: [datos(FERNANDA), conocio({ on: 'Instagram' }), fin({ failure: h('div', { role: 'alert' }, K.aviso('No pudimos crear la cuenta. Inténtalo de nuevo.')) })] });

// --- she registered herself --------------------------------------------------------------------------------------------------------
// The form gives way to the notice on its own white card: what happened, her email, the offer, the one solid button, «Ver clienta».
const sola = (o = {}) => nueva({ body: [P.card(verificacion({ screen: true, ...o }), 'padding:20px;display:flex;flex-direction:column;gap:12px', { 'data-c': 'verificacion' })] });

module.exports = [
  board('E-C05.dc.html', 'C05 · Nueva clienta · completando', completando),
  board('E-C05b.dc.html', 'C05b · Nueva clienta · recomendación con código', amiga),
  board('E-C05c.dc.html', 'C05c · Nueva clienta · código de una instructora', instructora, ['EP-B-4']),
  board('E-C06.dc.html', 'C06 · Nueva clienta · faltan datos', faltan),
  board('E-C06a.dc.html', 'C06a · Nueva clienta · faltan datos, mitad inferior', faltanAbajo, ['EP-B-5']),
  board('E-C06b.dc.html', 'C06b · Nueva clienta · el correo ya pertenece a otra cuenta', enUso, ['EP-B-6']),
  board('E-C06c.dc.html', 'C06c · Nueva clienta · código de referido desconocido', codigo, ['EP-B-7']),
  board('E-C06d.dc.html', 'C06d · Nueva clienta · límite de correos de tu cuenta', cuentaLimitada, ['EP-B-8']),
  board('E-C06e.dc.html', 'C06e · Nueva clienta · límite de correos de la destinataria', destinataria, ['EP-B-9']),
  board('E-C06f.dc.html', 'C06f · Nueva clienta · no se pudo crear la cuenta', generico, ['EP-B-10']),
  board('E-C07.dc.html', 'C07 · Nueva clienta · se registró sola desde la app', sola()),
  board('E-C07a.dc.html', 'C07a · Se registró sola · enlace de verificación enviado', sola({ sent: true }), ['EP-B-11']),
  board('E-C07b.dc.html', 'C07b · Se registró sola · no se pudo enviar el enlace', sola({ failure: 'No pudimos enviar el enlace. Inténtalo de nuevo.' }), ['EP-B-12']),
  board('E-C07c.dc.html', 'C07c · Se registró sola · reenvío limitado', sola({ wait: 'destinataria' }), ['EP-B-13']),
];
