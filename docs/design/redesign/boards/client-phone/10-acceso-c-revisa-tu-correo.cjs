// After signing up: «Revisa tu correo» with its notices and sheets, «Cambiar correo», the lapsed registration and the page the
// verification link opens. Copy: packages/mobile-core/src/auth/pending-registration-screens.tsx, check-email-sheet.tsx,
// unconfirmed-email-card.tsx (bounced), verify-email-screen.tsx and request-limit-copy.ts.
const { h, tx } = require('../../kit/base.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');
const B = require('./10-acceso-0-base.cjs');

const { A } = B;
const SEC = 'Acceso · revisa tu correo';
const MAIL = 'gilian@ejemplo.com';
const bd = (file, title, html, covers) => B.board(file, title, html, SEC, covers);

// --- Revisa tu correo -------------------------------------------------------------------------------------------------------
// check({ after, wait, over }) — the address, one line of what to do, and the three actions; notices go under the card.
const sent = h('div', 'display:flex;flex-direction:column;gap:2px', tx('cuerpo', 'Te enviamos un enlace a'), tx('titulo-fila', MAIL));
const check = (o = {}) => B.outcome({ title: 'Revisa tu correo', icon: 'mail', body: sent, lines: ['Ábrelo para activar tu cuenta y después inicia sesión.'], after: o.after, over: o.over,
  actions: [P.btn('Iniciar sesión', { href: A.login }), P.btn(o.wait ? 'Reenviar en 0:30' : 'Reenviar correo', { kind: o.wait ? 'off' : 'outline' }), P.link('¿Correo equivocado? Ver opciones', { href: A.opciones })] });
const bounced = B.outcome({ title: 'Revisa tu correo', icon: 'mail', own: 'El correo rebotó', lines: ['No pudimos entregar el correo a gilian@ejmplo.com. Revisa la dirección.'],
  actions: [P.btn('Cambiar correo', { href: A.cambiar }), P.link('Volver a iniciar sesión', { href: A.login })] });
const lapsed = B.outcome({ title: 'El registro venció', icon: 'clock', lines: ['Pasaron 7 días sin verificar el correo, así que eliminamos el registro pendiente. Puedes registrarte de nuevo.'],
  actions: [P.btn('Registrarme de nuevo', { href: A.registro }), P.link('Volver a iniciar sesión', { href: A.login })] });

const options = S.sheet({ title: 'Opciones', body: [P.rows([{ icon: 'mail', title: 'Cambiar correo', sub: 'Si lo escribiste mal', href: A.cambiar }, { icon: 'x', title: 'Cancelar registro', sub: 'Libera el correo para empezar de nuevo', href: A.cancelar }]),
  S.para('El enlace vence en 24 horas. Si no lo abres en 7 días, borramos el registro.', 'secundario')], actions: [P.link('Cerrar', { href: A.revisa })] });
const cancel = S.sheet({ title: '¿Cancelar tu registro?', text: 'El enlace deja de funcionar y el correo queda libre para registrarte de nuevo.', actions: [P.btn('Sí, cancelar registro', { kind: 'danger', href: A.login }), P.link('Volver', { href: A.revisa })] });

// --- Cambiar correo ---------------------------------------------------------------------------------------------------------
const change = (o = {}) => B.form({ title: 'Cambiar correo', back: 'Revisa tu correo', backHref: A.revisa, body: [S.para('Escribe el correo correcto y te enviamos un enlace nuevo.'),
  B.fld({ label: 'Correo electrónico', value: o.value || MAIL, error: o.error }), o.after, h('div', 'height:2px'), P.btn('Enviar enlace', o.off ? { kind: 'off' } : { href: A.revisa }), P.link('Volver', { href: A.revisa })] });

// --- the verification link --------------------------------------------------------------------------------------------------
const toLogin = (kind) => P.btn('Ir a iniciar sesión', { kind, href: A.login });
const verify = (title, icon, line, actions) => B.outcome({ title, icon, lines: [line], actions });

module.exports = [
  bd(A.revisa, 'C01c · Revisa tu correo (registro) · en reposo', check(), ['CP-A-16']),
  bd('C01c4-revisa-tu-correo-reenviado.dc.html', 'C01c4 · Revisa tu correo · después de reenviar', check({ after: B.aviso('check', 'Te enviamos otro correo. Usa el enlace más reciente.') }), ['CP-A-17']),
  bd('C01c5-revisa-tu-correo-espera.dc.html', 'C01c5 · Revisa tu correo · espera para reenviar', check({ wait: true, after: B.espera('Ya te enviamos uno hace poco. El enlace que tienes sigue sirviendo.', 'Podrás reenviarlo en') }), ['CP-A-18']),
  bd('C01c6-revisa-tu-correo-error-al-reenviar.dc.html', 'C01c6 · Revisa tu correo · no pudimos reenviar', check({ after: B.alerta('No pudimos reenviar el correo. Inténtalo de nuevo.') }), ['CP-A-19']),
  bd('C01c7-revisa-tu-correo-error-al-cancelar.dc.html', 'C01c7 · Revisa tu correo · no pudimos cancelar el registro', check({ after: B.alerta('No pudimos cancelar el registro. Inténtalo de nuevo.') }), ['CP-A-19']),
  bd('C01c3-revisa-tu-correo-rebotado.dc.html', 'C01c3 · Revisa tu correo · el correo rebotó', bounced),
  bd(A.opciones, 'C01o · Hoja «Opciones»', check({ over: options })),
  bd(A.cancelar, 'C01x · Hoja «¿Cancelar tu registro?»', check({ over: cancel })),
  bd('C01v-registro-vencio.dc.html', 'C01v · El registro venció', lapsed),
  bd(A.cambiar, 'C01m · Cambiar correo (registro)', change()),
  bd('C01m2-cambiar-correo-no-valido.dc.html', 'C01m2 · Cambiar correo · correo no válido', change({ value: 'gilian.ejemplo.com', error: 'Escribe un correo electrónico válido.' }), ['CP-A-20']),
  bd('C01m3-cambiar-correo-error-del-servidor.dc.html', 'C01m3 · Cambiar correo · no pudimos cambiarlo', change({ value: 'gilian.tejada@ejemplo.com', after: B.alerta('No pudimos cambiar el correo. Inténtalo de nuevo.') }), ['CP-A-21']),
  bd('C01m4-cambiar-correo-demasiadas-solicitudes.dc.html', 'C01m4 · Cambiar correo · demasiadas solicitudes', change({ value: 'gilian.tejada@ejemplo.com', off: true, after: B.espera('Demasiadas solicitudes. Intenta de nuevo en un momento; el enlace que ya tienes sigue sirviendo.', 'Podrás intentarlo en') }), ['CP-A-22']),
  bd('C01k0-verificando-correo.dc.html', 'C01k0 · Verificar enlace · cargando', verify('Verificando correo', 'mail', 'Estamos verificando tu enlace.', [h('div', { role: 'status', 'aria-label': 'Cargando', 'data-c': 'cargando' }, B.boneBtn())]), ['CP-A-23']),
  bd('C01k-correo-verificado.dc.html', 'C01k · Correo verificado (enlace)', verify('Correo verificado', 'check', 'Tu cuenta está lista. Ahora puedes iniciar sesión.', [toLogin()])),
  bd('C01k2-no-pudimos-verificar-enlace.dc.html', 'C01k2 · Verificar enlace · falló la conexión', verify('No pudimos verificar tu enlace', 'mail', 'Revisa tu conexión e inténtalo de nuevo.', [P.btn('Reintentar'), toLogin('outline')])),
  bd('C01k3-enlace-ya-utilizado.dc.html', 'C01k3 · Verificar enlace · enlace ya utilizado', verify('Enlace ya utilizado', 'mail', 'Si ya verificaste tu correo, puedes iniciar sesión.', [toLogin()])),
  bd('C01k4-enlace-no-valido.dc.html', 'C01k4 · Verificar enlace · enlace vencido en el primer uso', verify('Enlace no válido', 'mail', 'Este enlace venció o ya fue utilizado.', [toLogin()]), ['CP-A-24']),
];
