// «Tu código de referido», the trainer's own code (profile/staff-referral-code-screen.tsx; mobile-core ShareableReferralCodeCard,
// own-referral-code.tsx, referral-code-sheet.tsx, invite-link.ts). A task route: no tab bar, back «Perfil». The code card, the
// «Editar tu código» sheet and its confirmation are the client's (45-invita-0-piezas.cjs `codigo`, `hoja`, `confirmar`): the
// same mobile-core components on the 600 card. Under it «Cómo funciona» (three numbered steps) and the 30-day note.
// Sample: Daniela's code DANIELA, editable today; she asks for EMMA-DANI. A change saved today waits until dom 27 dic.
const Y = require('./70-perfil-0-piezas.cjs');
const { IV, Q, P, S, C, RADIO, T, h, tx, icon, enlaces, tarea, toast, X } = Y;
const board = X.board('Tu código de referido');

const PASOS = ['Compartes tu código o tu enlace con tus clientas', 'Ella instala la app y crea su cuenta con tu código', 'Queda registrada como tu clienta'];
const como = () => P.card([tx('etiqueta', 'Cómo funciona', 'display:block;padding:14px 16px 2px'),
  PASOS.map((t, i) => [i > 0 && X.raya(16), h('div', 'display:flex;align-items:center;gap:12px;min-height:52px;padding:4px 16px', tx('cifra', String(i + 1), 'width:24px;flex-shrink:0'), tx('cuerpo', t, 'flex:1;min-width:0'))])], 'overflow:hidden', { 'data-c': 'como-funciona' });
const nota = () => P.card(tx('secundario', 'Puedes cambiar tu código una vez cada 30 días. Si lo cambias, el anterior deja de funcionar; las clientas que ya se registraron siguen contigo.'), 'padding:12px 16px', { 'data-c': 'nota' });
// A long code shrinks to fit its one line (ShareableReferralCodeCard): drawn in `cifra` instead of `cifra-grande`.
const tarjeta = (o = {}) => { const html = enlaces(IV.codigo({ code: o.code || 'DANIELA', wait: o.wait })).split('GILIAN').join(o.code || 'DANIELA');
  return o.long ? html.replace(`${T['cifra-grande']}flex:1`, `${T.cifra}flex:1`) : html; };
const pantalla = (o = {}) => tarea({ title: 'Tu código de referido', over: o.over, body: [tarjeta(o), como(), nota()] });

// The sheet over the screen, with the staff code in its words.
const hoja = (value, status, o = {}) => pantalla({ over: enlaces(IV.hoja({ value, status, ok: o.ok, on: o.on })) });
const confirmar = pantalla({ over: enlaces(IV.confirmar('EMMA-DANI')).split('GILIAN').join('DANIELA') });

// The system's own share sheet (Share.share), drawn plainly: the message the app passes and the system's targets.
const MENSAJE = 'Crea tu cuenta en Emma Pilates Studio con mi código DANIELA.';
const ENLACE = 'https://links.emmapilatesstudio.com/client/invite/DANIELA';
const destino = (ic, label) => h('a', { style: `display:flex;flex-direction:column;align-items:center;gap:6px;min-width:64px;text-decoration:none;color:${C.r600}`, href: '#' },
  h('span', `width:56px;height:56px;border-radius:16px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, icon(ic, 26)), tx('pestana', label));
const compartir = S.sheet({ title: 'Compartir', body: [h('div', `display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r100}`,
  h('span', `width:44px;height:44px;border-radius:12px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tx('titulo-lista', 'E')),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Emma Pilates Studio'), tx('secundario', MENSAJE), tx('secundario', ENLACE, 'word-break:break-all'))),
h('div', 'display:flex;justify-content:space-between;padding:4px 2px', destino('chat', 'Mensajes'), destino('phone', 'WhatsApp'), destino('mail', 'Correo'), destino('copy', 'Copiar'))],
actions: [P.link('Cerrar', { href: Y.F.codigo })] });

const RECIEN = '(dato de este tablero: lo cambió el sáb 21 nov)';
module.exports = [
  board('E-F13.dc.html', 'F13 · Tu código de referido', pantalla()),
  board('E-F13a.dc.html', 'F13a · Tu código de referido · no se pudo cargar', tarea({ title: 'Tu código de referido', body: [Q.errorCarga('No pudimos cargar tu código.')] }), ['EP-C-163']),
  board('E-F13b.dc.html', 'F13b · Tu código de referido · aviso «Código copiado»', pantalla({ over: toast('Código copiado') }), ['EP-C-122']),
  board('E-F13c.dc.html', `F13c · Tu código de referido · cambiado hace menos de 30 días ${RECIEN}`, pantalla({ wait: 'lun 21 dic' }), ['EP-C-118']),
  board('E-F14.dc.html', 'F14 · Hoja «Editar tu código» · disponible', hoja('EMMA-DANI', 'Disponible', { ok: true, on: true })),
  board('E-F14b.dc.html', 'F14b · Hoja «¿Cambiar tu código?» · confirmar', confirmar, ['EP-C-119']),
  board('E-F14a.dc.html', 'F14a · Hoja «Editar tu código» · ya está en uso', hoja('DANI', 'Ya está en uso'), ['EP-C-120']),
  board('E-F14c.dc.html', 'F14c · Hoja «Editar tu código» · no permitido', hoja('GRATIS', 'Ese código no está permitido'), ['EP-C-121']),
  board('E-F14d.dc.html', 'F14d · Hoja «Editar tu código» · es tu código actual (al abrirla)', hoja('DANIELA', 'Es tu código actual'), ['EP-C-121']),
  board('E-F14e.dc.html', 'F14e · Hoja «Editar tu código» · demasiado corto', hoja('DA', 'Usa de 3 a 20 letras, números o guiones'), ['EP-C-121']),
  board('E-F14f.dc.html', 'F14f · Hoja «Editar tu código» · el servidor lo rechazó: cambiado hace poco', hoja('EMMA-DANI', 'Solo puedes cambiarlo una vez cada 30 días'), ['EP-C-121']),
  board('E-F14h.dc.html', 'F14h · Hoja «Editar tu código» · error al guardar', hoja('EMMA-DANI', 'No pudimos guardar tu código. Intenta de nuevo.', { on: true }), ['EP-C-121']),
  board('E-F14g.dc.html', 'F14g · Tu código de referido · aviso «Código actualizado»', pantalla({ code: 'EMMA-DANI', wait: 'dom 27 dic', over: toast('Código actualizado') }), ['EP-C-123']),
  board('E-F21.dc.html', 'F21 · Tu código de referido · código largo', pantalla({ code: 'INSTRUCTORA-DANI', long: true })),
  board('E-F22.dc.html', 'F22 · Tu código de referido · hoja del sistema para compartir (ilustrativa)', pantalla({ over: compartir })),
];
