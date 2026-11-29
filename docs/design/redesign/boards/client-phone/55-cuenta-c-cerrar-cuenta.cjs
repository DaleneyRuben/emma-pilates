// «Cerrar mi cuenta» (apps/client-mobile/src/profile: close-account-screen.tsx, close-account-consequences.ts,
// promotions-consent.tsx): the lead, what closing does to her (only the lines that apply, then the two that always do), the card
// with the data note, the promotions consent and the password; the actions sit in the code's fixed footer panel (FooterPanel),
// pinned to the bottom while the page scrolls under it: the failure box, «Cerrar mi cuenta» in Destructivo (off, with its reason,
// until a password is written) and «Cancelar». The refused closure while a transfer is in review replaces the form (C24b).
// Sample, as the sibling boards: three bookings (lun 30, mié 2, vie 4), one waitlist place (jue 3), an evaluation booked, and
// «Trimestral 36 clases» with 35 classes left.
const K = require('./55-cuenta-0-piezas.cjs');
const { L, P, S, C, RADIO, h, tx, icon, any, tarea, tarjeta, fld, cargando, errorCarga, estado } = K;

const board = K.board('Cuenta · cerrar mi cuenta');

// --- the page ------------------------------------------------------------------------------------------------------------------
// A consequence's glyph by what it is about (consequenceIcon): calendar, card, log out, mail.
const ICON = [['Cancelamos', 'cal'], ['Sales', 'cal'], ['Tu plan', 'card'], ['Cerramos', 'out'], ['Tu correo', 'mail']];
const CARD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><rect x="3" y="6" width="18" height="12.500" rx="2.500"/><path d="M3 10.500h18M7 15h3.500"/></svg>';
const glyph = (line) => { const ic = (ICON.find(([k]) => line.startsWith(k)) || [0, 'alert'])[1]; return ic === 'card' ? CARD : any(ic, 16); };
const linea = (text, i) => h('div', `display:flex;align-items:flex-start;gap:12px;padding:10px 14px;${i ? `border-top:1px solid ${C.r100};` : ''}`,
  h('span', `width:32px;height:32px;border-radius:16px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, glyph(text)), tx('cuerpo', text, 'flex:1;min-width:0;padding-top:5px'));
const FIJAS = ['Cerramos tu sesión en todos tus dispositivos.', 'Tu correo queda libre por si quieres registrarte de nuevo.'];
const PLAN = 'Tu plan Trimestral 36 clases termina hoy. No se devuelve dinero y pierdes las 35 clases que te quedan.';
const TODO = ['Cancelamos tus 3 reservas futuras y tu evaluación nutricional pendiente. No se descuenta nada.', 'Sales de 1 lista de espera.', PLAN, ...FIJAS];
const lineas = (list) => P.card(list.map(linea), 'overflow:hidden', { 'data-c': 'lista' });

// The consent: the whole row toggles the box, which always starts unticked (PromotionsConsent).
const consentimiento = (on) => h('a', { style: `display:flex;align-items:flex-start;gap:12px;min-height:44px;padding:4px 0;color:${C.r600};text-decoration:none`, href: '#', role: 'checkbox', 'aria-checked': on ? 'true' : 'false' },
  h('span', `width:22px;height:22px;margin-top:1px;border-radius:6px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${on ? `background:${C.r600};color:${C.blanco}` : `background:${C.blanco};border:1.5px solid ${C.r400}`}`, on && icon('check', 14)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px', tx('cuerpo', 'Quiero seguir recibiendo promociones de Emma Pilates Studio'), tx('secundario', 'Guardamos solo tu nombre, correo y teléfono para enviarte promociones. Puedes pedir que paremos cuando quieras.')));
const confirmar = (o) => tarjeta([tx('secundario', 'Borramos tu nombre, correo, teléfono y foto. El estudio conserva tus pagos y tus clases sin tus datos, para su contabilidad.'),
  consentimiento(o.consent), fld({ label: 'Tu contraseña, para confirmar', placeholder: 'Tu contraseña', value: o.password ? 'x' : undefined, secret: true, error: o.error })]);

// The footer panel: a white panel cast upward, reaching the sides and the bottom edge, with the actions inside.
const panel = (o) => h('div', { style: `position:absolute;left:0;right:0;bottom:0;padding:14px 16px 30px;background:${C.blanco};border-radius:${RADIO.hoja}px ${RADIO.hoja}px 0 0;box-shadow:0 -8px 22px -12px rgba(147,97,93,.55);display:flex;flex-direction:column;gap:8px`, 'data-c': 'pie-de-accion' },
  o.failed && h('div', { style: `display:flex;align-items:flex-start;gap:10px;padding:10px 14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1.5px solid ${C.r400}`, role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:2px'), tx('cuerpo', 'No pudimos cerrar tu cuenta. Inténtalo de nuevo.', 'flex:1;min-width:0')),
  o.password ? P.btn('Cerrar mi cuenta', { kind: 'danger', href: '#' }) : [P.btn('Cerrar mi cuenta', { kind: 'off' }), tx('secundario', 'Escribe tu contraseña para confirmar', 'text-align:center')],
  P.link('Cancelar', { href: L.perfil }));
// cerrar({ lines, consent, password, error, failed, scroll }) — the page under the panel; `scroll` shows its end.
const cerrar = (o = {}) => tarea({ title: 'Cerrar mi cuenta', scroll: o.scroll, over: panel(o), gap: 10,
  body: [tarjeta(tx('titulo-fila', 'Esto pasa al cerrar tu cuenta en Emma Pilates Studio:')), lineas(o.lines || TODO), confirmar(o), h('div', `height:${o.failed ? 260 : 190}px;flex-shrink:0`)] });

const carga = tarea({ title: 'Cerrar mi cuenta', body: cargando('Cargando', [P.card([S.bone('86%', 16), S.bone('54%', 16)], 'padding:16px;display:flex;flex-direction:column;gap:8px'),
  P.card(Array.from({ length: 4 }, () => h('div', 'display:flex;gap:12px;align-items:center', S.bone(32, 32, 16), h('span', 'flex:1;display:flex;flex-direction:column;gap:7px', S.bone('92%', 13), S.bone('60%', 13)))), 'padding:14px;display:flex;flex-direction:column;gap:18px'),
  P.card([S.bone('100%', 12), S.bone('80%', 12), S.bone(130, 14, 7, 'margin-top:10px'), S.bone('100%', 52, RADIO.celda)], 'padding:16px;display:flex;flex-direction:column;gap:8px')]) });
const END = 245;

module.exports = [
  board(L.cerrar, 'C24 · Cerrar mi cuenta', cerrar()),
  board('C24a-cerrar-cuenta-cargando.dc.html', 'C24a · Cerrar mi cuenta · cargando', carga, ['CP-D-57']),
  board('C24a2-cerrar-cuenta-error.dc.html', 'C24a2 · Cerrar mi cuenta · no pudimos cargar tu cuenta', tarea({ title: 'Cerrar mi cuenta', body: errorCarga('No pudimos cargar tu cuenta.') }), ['CP-D-58']),
  board('C24n-cerrar-cuenta-nada-que-perder.dc.html', 'C24n · Cerrar mi cuenta · sin plan, reservas ni evaluaciones', cerrar({ lines: FIJAS }), ['CP-D-59']),
  board('C24p-cerrar-cuenta-plan-siguiente-pagado.dc.html', 'C24p · Cerrar mi cuenta · con el plan siguiente ya pagado', cerrar({ lines: [TODO[0], TODO[1], 'Tu plan Trimestral 36 clases termina hoy, y también tu Bimestral 24 clases, que empezaba el jue 25 feb. No se devuelve dinero y pierdes las 35 clases que te quedan.', ...FIJAS] }), ['CP-D-60']),
  board('C24c-cerrar-cuenta-lista-para-cerrar.dc.html', 'C24c · Cerrar mi cuenta · promociones marcadas y contraseña escrita', cerrar({ consent: true, password: true, scroll: END }), ['CP-D-61']),
  board('C24d-cerrar-cuenta-contrasena-incorrecta.dc.html', 'C24d · Cerrar mi cuenta · la contraseña no es correcta', cerrar({ password: true, error: 'La contraseña no es correcta.', scroll: END + 25 }), ['CP-D-62']),
  board('C24e-cerrar-cuenta-no-pudimos-cerrar.dc.html', 'C24e · Cerrar mi cuenta · no pudimos cerrar tu cuenta', cerrar({ password: true, failed: true, scroll: END + 70 }), ['CP-D-63']),
  board('C24b-cerrar-cuenta-pago-en-revision.dc.html', 'C24b · Cerrar mi cuenta · pago en revisión', tarea({ title: 'Cerrar mi cuenta', body: estado({ icon: 'hourglass', title: 'Tienes un pago en revisión', note: 'Podrás cerrar tu cuenta cuando el estudio confirme o rechace tu transferencia.', action: 'Volver al perfil' }) })),
];
