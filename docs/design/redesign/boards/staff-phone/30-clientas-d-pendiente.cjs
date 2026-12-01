// The file of an account still pending (pending-invitation-card.tsx, invitation-menu.tsx, self-registered-notice.tsx «card»): the
// invitation card above the plan with what each action leaves inside it, the menu of the invitation and the confirmation that
// cancels it. Valentina Arce's link had lapsed (jue 26 nov) and was resent this morning, so it now lasts until vie 4 dic.
// The header's contact line is the code's: with no phone saved the file says «Celular incompleto» (isCompletePhone(null) is false).
const Z = require('./30-clientas-0-piezas.cjs');

const { X, B, P, S, C, h, tx, icon, ficha, plan, acciones, filas, sinPlan, pendiente, suave, problema, espera, reenviar, VALENTINA, verificacion, FERNANDA } = Z;
const board = X.board('Clientas · cuenta pendiente');

const VENCE = 'El enlace vence el vie 4 dic';
const NUEVO = 'valentina.arce@ejemplo.com';
// valentina({ note, kids, resend, who, over, scroll }) — her file: the card, «Reenviar enlace» (hidden while the email is edited),
// «Sin plan activo» with «Registrar pago», then her bookings and history. The card is the subject, so the file is drawn from its top; the rows continue under the bar’s fade.
const valentina = (o) => ficha({ who: o.who || VALENTINA, over: o.over, scroll: o.scroll, body: [pendiente(o.note === undefined ? VENCE : o.note, o.kids), o.resend !== false && reenviar(o.resend === 'off'), sinPlan('pendiente'), filas()] });
// Editing the email inside the card: «Nuevo correo», «Guardar correo» outlined (Reservar clase stays the solid one), «Cancelar».
const editar = (lead) => [lead, B.fld({ label: 'Nuevo correo', value: NUEVO, focus: true }), P.btn('Guardar correo', { kind: 'outline', href: '#' }), P.link('Cancelar')];

const reenviado = valentina({ kids: [suave('Enviamos un nuevo enlace de activación.')] });
const vencido = valentina({ note: 'El enlace venció el jue 26 nov' });
const reabierta = valentina({ kids: [suave('Valentina ya estaba pendiente de activación. Le enviamos un enlace nuevo y conservamos sus datos.')] });
const cambiando = valentina({ kids: editar(), resend: false });
const cambiado = valentina({ who: ['VA', 'Valentina Arce', `Celular incompleto · ${NUEVO}`], kids: [suave('Enviamos el enlace de activación al nuevo correo.')] });
const errorCorreo = valentina({ kids: editar(h('div', { role: 'alert' }, problema('Este correo ya pertenece a otra cuenta.'))), resend: false, scroll: 98 });
const limitado = valentina({ kids: [espera(false)], resend: 'off' });

// Mónica Salazar registered herself: the pending card carries the verification offer alone (no title, no «Ver clienta»).
// The offer's button is outlined here, so «Registrar pago» stays the one solid button of the file.
const sola = ficha({ who: ['MS', 'Mónica Salazar', '🇧🇴 +591 70066006 · monica.salazar@ejemplo.com'], body: [
  P.card(verificacion(), 'padding:16px;display:flex;flex-direction:column;gap:12px', { 'data-c': 'pendiente' }), sinPlan('pendiente'), filas()] });

// --- the menu and the confirmation ---------------------------------------------------------------------------------------------------
// InvitationMenu: the sheet's title, two rows split by hairlines (message and cross glyphs), «Cerrar». An option that is off keeps
// full ink, says why under it and sits on the rosa 50 inset.
const opcion = (ic, label, detail, off) => h(off ? 'div' : 'a', { style: `display:flex;align-items:center;gap:14px;min-height:64px;padding:12px ${off ? 12 : 0}px;box-sizing:border-box;text-decoration:none;color:${C.r600};${off ? `background:${C.r50};border-radius:12px;` : ''}`, href: off ? undefined : '#', 'aria-disabled': off ? 'true' : undefined, 'data-c': 'fila' },
  h('span', 'width:24px;display:inline-flex;justify-content:center', icon(ic, 20)), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', label), tx('secundario', detail)));
const menu = (first, cancellable) => S.sheet({ title: `Invitación de ${first}`, body: h('div', 'display:flex;flex-direction:column', opcion('chat', 'Cambiar correo', 'Anula los enlaces al correo anterior'), h('div', `height:1px;background:${C.r100}`),
  opcion('x', 'Cancelar invitación', cancellable ? 'Libera el correo y anula la cuenta pendiente' : 'Ya tiene pagos o reservas, así que se mantiene', !cancellable)), actions: [P.link('Cerrar')] });
const conMenu = valentina({ kids: [suave('Enviamos un nuevo enlace de activación.')], over: menu('Valentina', true) });
// Fernanda Ríos is still pending but bought «Paquete de 8 clases» on Wednesday: her invitation cannot be cancelled.
const fernanda = ficha({ who: ['FR', FERNANDA.name, `🇧🇴 +591 ${FERNANDA.phone} · ${FERNANDA.email}`], over: menu('Fernanda', false), body: [pendiente('El enlace vence el mié 2 dic'), reenviar(),
  plan({ name: 'Paquete de 8 clases', n: 8, line: '8 de 8 del plan · vence el vie 25 dic' }), acciones(true, true), filas()] });
// ConfirmationSheet: what cancelling does, «Sí, cancelar invitación» in Destructivo outline (it ends something) and «Volver».
const confirmar = valentina({ over: S.sheet({ title: '¿Cancelar la invitación de Valentina Arce?', text: 'Se anularán los enlaces enviados, se liberará el correo y la cuenta pendiente desaparecerá.',
  actions: [P.btn('Sí, cancelar invitación', { kind: 'danger', href: 'E-C01.dc.html' }), P.link('Volver')] }) });

module.exports = [
  board('E-C12.dc.html', 'C12 · Ficha · cuenta pendiente de activación', reenviado),
  board('E-C12a.dc.html', 'C12a · Ficha · se registró sola, espera verificación', sola, ['EP-B-17']),
  board('E-C12b.dc.html', 'C12b · Ficha · cuenta pendiente, el enlace venció', vencido, ['EP-B-18']),
  board('E-C12c.dc.html', 'C12c · Ficha · cuenta pendiente reabierta desde Nueva clienta', reabierta, ['EP-B-19']),
  board('E-C12d.dc.html', 'C12d · Ficha · cuenta pendiente, cambiando el correo', cambiando, ['EP-B-20']),
  board('E-C12e.dc.html', 'C12e · Ficha · cuenta pendiente, correo cambiado', cambiado, ['EP-B-21']),
  board('E-C12f.dc.html', 'C12f · Ficha · cuenta pendiente, aviso de error en la tarjeta', errorCorreo, ['EP-B-22']),
  board('E-C12g.dc.html', 'C12g · Ficha · cuenta pendiente, reenvío limitado', limitado, ['EP-B-23']),
  board('E-C13.dc.html', 'C13 · Ficha · menú de la invitación', conMenu),
  board('E-C13a.dc.html', 'C13a · Menú de la invitación · no se puede cancelar', fernanda, ['EP-B-24']),
  board('E-C13b.dc.html', 'C13b · Ficha · ¿cancelar la invitación?', confirmar, ['EP-B-25']),
];
