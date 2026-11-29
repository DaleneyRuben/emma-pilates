// «Crea tu cuenta» of the client app on a phone: the form, its field errors, the referral code and the sheets over it.
// The form is longer than the screen, so a state is drawn at the scroll position where it shows (top, or the end of the form).
// Copy: packages/mobile-core/src/auth/registration-screen.tsx, clipboard-invite.tsx, acquisition/acquisition-channel-field.tsx,
// ui/phone-field.tsx, ui/country-picker.tsx and packages/phone-number.
const { C, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');
const B = require('./10-acceso-0-base.cjs');

const { A } = B;
const SEC = 'Acceso · crea tu cuenta';
const LIMIT = 'Demasiadas solicitudes. Intenta de nuevo en un momento; si ya recibiste un enlace, sigue sirviendo.';
const FULL = { name: 'Gilian Tejada', email: 'gilian@ejemplo.com', phone: '62300013', pass: 1, again: 1 };
const CHANNELS = ['Instagram', 'TikTok', 'Facebook', 'Google', 'Recomendación de una amiga', 'Una instructora', 'Pasé por el estudio', 'Otro'];

// «¿Cómo nos conociste?»: a radio group of chips. A valid code marks the answer and locks the rest (dashed, not tappable).
const chip = (text, state) => { const base = 'display:inline-flex;align-items:center;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;text-decoration:none;';
  return state === 'on' ? h('a', { style: `${base}background:${C.r600};color:${C.blanco};border:1px solid ${C.r600}`, href: '#', 'data-sel': '1', role: 'radio', 'aria-checked': 'true' }, tx('pastilla', text))
    : state === 'locked' ? h('span', { style: `${base}background:${C.blanco};color:${C.r600};border:1px dashed ${C.r400}`, role: 'radio', 'aria-disabled': 'true' }, tx('pastilla', text))
      : h('a', { style: `${base}background:${C.blanco};color:${C.r600};border:1px solid ${C.r400}`, href: '#', role: 'radio' }, tx('pastilla', text)); };
const channel = (o = {}) => h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo', role: 'radiogroup', 'aria-label': '¿Cómo nos conociste?' }, tx('compacto-600', '¿Cómo nos conociste?'),
  h('div', 'display:flex;flex-wrap:wrap;gap:6px', CHANNELS.map((c, i) => chip(c, i === o.on ? 'on' : o.note ? 'locked' : ''))),
  o.note && h('span', 'display:flex;align-items:center;gap:6px', icon('check', 16), tx('secundario', o.note)), o.error && B.fieldError(o.error));
// The referral row and, when open, its field. code: { value, focus, error, holder }.
const referral = (code) => [h('a', { style: `display:flex;align-items:center;gap:12px;min-height:44px;color:${C.r600};text-decoration:none`, href: '#', 'aria-expanded': code ? 'true' : 'false' }, tx('titulo-fila', '¿Tienes un código de referido?', 'flex:1'), icon('down', 18, 'currentColor', code ? 'transform:rotate(180deg)' : '')),
  code && h('div', 'display:flex;flex-direction:column;gap:6px', B.fld({ label: 'Código de referido', value: code.value, focus: code.focus, hint: 'Ej.: LUCIA', error: code.error }),
    code.holder ? h('span', 'display:flex;align-items:center;gap:6px', icon('check', 18), tx('compacto-600', `Código de ${code.holder}`)) : tx('secundario', 'De una amiga o de tu instructora.'))];
const summary = (labels) => B.aviso('alert', S.esc(labels.join(' · ')), { danger: true, title: labels.length === 1 ? 'Revisa 1 dato antes de seguir' : `Revisa ${labels.length} datos antes de seguir` });

// reg({ v, e, top, labels, on, note, code, off }) — v: field values, e: field errors by key, top: notices above the form.
const reg = (o = {}) => { const v = o.v || {}; const e = o.e || {};
  return [o.top, o.labels && summary(o.labels),
    B.fld({ label: 'Nombre', value: v.name, hint: 'Ej.: Lucía Mendoza', error: e.name }), B.fld({ label: 'Correo electrónico', value: v.email, hint: 'Ej.: tu@correo.com', error: e.email }), B.tel({ value: v.phone, error: e.phone }),
    B.fld({ label: 'Contraseña', value: v.pass, secret: true, hint: 'Mínimo 8 caracteres', error: e.pass }), B.fld({ label: 'Confirmar contraseña', value: v.again, secret: true, error: e.again }),
    channel({ on: o.on, note: o.note, error: e.channel }), referral(o.code),
    P.btn('Crear cuenta', o.off ? { kind: 'off' } : { href: A.revisa }), B.prompt('¿Ya tienes una cuenta?', 'Inicia sesión', A.login)]; };
const page = (o = {}, f = {}) => B.form({ title: 'Crea tu cuenta', back: 'Iniciar sesión', backHref: A.login, body: reg(o), ...f });

const ALL = { name: 'Escribe tu nombre', email: 'Escribe un correo válido', phone: 'Escribe tu número', pass: 'Usa al menos 8 caracteres', again: 'Repite la contraseña', channel: 'Elige una opción' };
const ALL_LABELS = ['Nombre', 'Correo electrónico', 'Celular', 'Contraseña', 'Confirmar contraseña', '¿Cómo nos conociste?'];
const friend = { v: FULL, on: 4, note: 'La marcamos por el código de Lucía.', code: { value: 'LUCIA', holder: 'Lucía' } };
const trainer = { v: FULL, on: 5, note: 'La marcamos por el código de Daniela.', code: { value: 'DANIELA', holder: 'Daniela' } };

// --- sheets ---------------------------------------------------------------------------------------------------------------
const invite = (name, code, note) => S.sheet({ icon: 'gift', title: `¿Te invitó ${name}?`, text: note, center: true, actions: [P.btn(`Usar código ${code}`, { href: 'C01b5-registrate-codigo-de-una-amiga.dc.html' }), P.link('No, gracias', { href: A.registro })] });
const country = (flag, name, dial, sel) => h('a', { style: `display:flex;align-items:center;gap:12px;min-height:48px;padding:0 12px;border-radius:${RADIO.celda}px;text-decoration:none;${sel ? `background:${C.r600};color:${C.blanco}` : `color:${C.r600}`}`, href: A.registro, 'data-sel': sel ? '1' : undefined, 'aria-label': `${name}, +${dial}` },
  tx('destacado', flag), tx('cuerpo', name, 'flex:1;min-width:0'), tx('cuerpo', `+${dial}`), sel && icon('check', 18));
const group = (text) => tx('etiqueta', text, 'padding:10px 12px 2px');
const countries = S.sheet({ body: [h('div', 'display:flex;align-items:center;justify-content:space-between;gap:12px', tx('titulo-bloque', 'Elige el país'), P.link('Cancelar', { href: A.registro })),
  h('label', { style: 'display:flex', 'data-c': 'campo', 'aria-label': 'Buscar país o código' }, h('span', `flex:1;display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r400}`, icon('search', 18), tx('cuerpo', 'Buscar país o código', 'font-style:italic'))),
  h('div', 'display:flex;flex-direction:column;gap:2px;margin:0 -12px', country('🇧🇴', 'Bolivia', '591', true), group('Frecuentes'), country('🇦🇷', 'Argentina', '54'), country('🇧🇷', 'Brasil', '55'), country('🇨🇱', 'Chile', '56'), country('🇵🇪', 'Perú', '51'), country('🇵🇾', 'Paraguay', '595'),
    group('Todos los países'), country('🇦🇫', 'Afganistán', '93'), country('🇦🇱', 'Albania', '355'), country('🇩🇪', 'Alemania', '49'))] });

const bd = (file, title, html, covers) => B.board(file, title, html, SEC, covers);
module.exports = [
  bd('C01b-registrate.dc.html', 'C01b · Crea tu cuenta', page({ v: FULL, on: 0 })),
  bd('C01b2-registrate-errores.dc.html', 'C01b2 · Crea tu cuenta · datos por revisar', page({ v: { email: 'gilian.ejemplo.com', pass: 1, again: 1 }, e: { name: ALL.name, email: ALL.email, phone: ALL.phone, channel: ALL.channel }, labels: ['Nombre', 'Correo electrónico', 'Celular', '¿Cómo nos conociste?'] })),
  bd('C01b2a-registrate-todos-los-errores.dc.html', 'C01b2a · Crea tu cuenta · todos los datos por revisar (inicio del formulario)', page({ e: ALL, labels: ALL_LABELS }), ['CP-A-8']),
  bd('C01b2b-registrate-todos-los-errores-final.dc.html', 'C01b2b · Crea tu cuenta · todos los datos por revisar (final del formulario)', page({ e: ALL, labels: ALL_LABELS }, { end: true }), ['CP-A-8']),
  bd('C01b2c-registrate-codigo-rechazado.dc.html', 'C01b2c · Crea tu cuenta · el servidor rechaza el código', page({ v: FULL, on: 4, code: { value: 'EMMA-20', error: 'Revisa el código de referido' } }, { end: true })),
  bd('C01b2d-registrate-contrasenas-no-coinciden.dc.html', 'C01b2d · Crea tu cuenta · las contraseñas no coinciden', page({ v: FULL, on: 0, e: { again: 'Las contraseñas no coinciden' }, labels: ['Confirmar contraseña'] }, { scroll: 100 }), ['CP-A-9']),
  bd('C01b2e-registrate-celular-no-valido.dc.html', 'C01b2e · Crea tu cuenta · el celular no es de Bolivia', page({ v: { ...FULL, phone: '22300013' }, on: 0, e: { phone: 'Ese número no parece un celular de Bolivia.' }, labels: ['Celular'] }), ['CP-A-10']),
  bd('C01b2f-registrate-error-del-servidor.dc.html', 'C01b2f · Crea tu cuenta · no pudimos crear la cuenta', page({ v: FULL, on: 0, top: B.alerta('No pudimos crear la cuenta. Inténtalo de nuevo.') }), ['CP-A-11']),
  bd('C01b2g-registrate-demasiadas-solicitudes.dc.html', 'C01b2g · Crea tu cuenta · demasiadas solicitudes (aviso de espera)', page({ v: FULL, on: 0, off: true, top: B.espera(LIMIT, 'Podrás intentarlo en') }), ['CP-A-12']),
  bd('C01b2h-registrate-demasiadas-solicitudes-final.dc.html', 'C01b2h · Crea tu cuenta · demasiadas solicitudes («Crear cuenta» desactivado)', page({ v: FULL, on: 0, off: true, top: B.espera(LIMIT, 'Podrás intentarlo en') }, { end: true }), ['CP-A-12']),
  bd('C01b3-registrate-teclado.dc.html', 'C01b3 · Crea tu cuenta · teclado abierto en el código', page({ v: FULL, on: 0, code: { focus: true } }, { end: true, keyboard: true, below: 132 })),
  bd('C01b4-registrate-teclado-final.dc.html', 'C01b4 · Crea tu cuenta · teclado abierto, al final', page({ v: FULL, on: 0, code: { focus: true } }, { end: true, keyboard: true })),
  bd('C01b5-registrate-codigo-de-una-amiga.dc.html', 'C01b5 · Crea tu cuenta · código válido de una amiga', page(friend, { end: true })),
  bd('C01b5b-registrate-codigo-de-una-instructora.dc.html', 'C01b5b · Crea tu cuenta · código válido de una instructora', page(trainer, { end: true }), ['CP-A-13']),
  bd('C01b6-registrate-codigo-no-existe.dc.html', 'C01b6 · Crea tu cuenta · código que no existe', page({ v: FULL, on: 0, code: { value: 'LUCIAA', error: 'No encontramos el código LUCIAA. Revisa cómo lo escribiste.' } }, { end: true })),
  bd('C01b8-codigo-copiado-de-una-amiga.dc.html', 'C01b8 · Crea tu cuenta · «¿Te invitó Lucía?»', page({}, { over: invite('Lucía', 'LUCIA', 'Usa su código y tu primera clase es gratis.') })),
  bd('C01b8b-codigo-copiado-de-una-instructora.dc.html', 'C01b8b · Crea tu cuenta · «¿Te invitó Daniela?» (código de una instructora)', page({}, { over: invite('Daniela', 'DANIELA', 'Usa su código al crear tu cuenta.') }), ['CP-A-14']),
  bd(A.pais, 'C01b9 · Crea tu cuenta · hoja «Elige el país»', page({ v: { name: FULL.name, email: FULL.email } }, { over: countries }), ['CP-A-15']),
];
// The end of the form with a friend's code already in place: the invite page's Android board shows it (10-acceso-e).
module.exports.formEnd = [channel({ on: friend.on, note: friend.note }), referral(friend.code), P.btn('Crear cuenta', { href: A.revisa }), B.prompt('¿Ya tienes una cuenta?', 'Inicia sesión', A.login)];
