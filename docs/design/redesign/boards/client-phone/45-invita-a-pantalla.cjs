// «Invita a una amiga» · the screen, its notices and the system share sheet (referrals-screen.tsx, referral-code-card.tsx, referral-parts.tsx,
// own-referral-code.tsx). The boards that existed (C16, C16b, C16f, C16g, C16h), redrawn, and inventory rows 25–28 (CP-D-25…28).
// Audit 47 and 48: the limits line is «Puedes invitar a una amiga por mes.». Audit 49: inside the 30 days the card says when she may
// change the code again, never «Editar código». Audit 50: «Compartir tu código» carries the share icon.
// C16s and rows 29–30 (CP-D-29, CP-D-30): «Tus invitadas» with her invited friends, drawn since the owner's decision of 2026-12-01
// (rule 34 does not apply to her own invitees). C16s is the screen scrolled to the end: the code card has gone up under the fixed
// header and the whole list is in view, one friend a month from August to November.
const I = require('./45-invita-0-piezas.cjs');
const { P, S, C, RADIO, h, tx, icon, pantalla, codigo, inactivo, como, sinInvitadas, invitadas, aviso, CODE, L } = I;
const board = I.board('Invita a una amiga');

const activo = (o = {}) => pantalla([codigo(o.card), ...como(), ...sinInvitadas()], { over: o.over });

// LoadingState («Cargando invitaciones») drawn as the shape of the page: the code card, «Cómo funciona», «Tus invitadas».
const cargando = pantalla(h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando invitaciones', 'data-c': 'cargando' },
  h('div', `height:218px;border-radius:24px;background:${C.r200};padding:20px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px`, S.bone(80, 12, 6, `background:${C.r100}`), S.bone(170, 34, 8, `background:${C.r100}`), S.bone('100%', 52, RADIO.boton, `background:${C.r100}`), S.bone(110, 14, 7, `background:${C.r100};align-self:center`)),
  S.bone(150, 18, 8, 'margin-top:6px'), P.card([S.bone('70%', 14), S.bone('80%', 14), S.bone('88%', 14), S.bone('62%', 12)], 'padding:16px;display:flex;flex-direction:column;gap:10px'),
  S.bone(130, 18, 8, 'margin-top:6px'), S.boneList(1)));
const fallo = pantalla(S.error({ icon: 'alert', text: 'No pudimos cargar tus invitaciones.', retry: 'Reintentar', retryKind: 'solid' }));

// The system share sheet (Share.share): illustrative, in the app's colours; it carries the code's message and the link. No contact
// row: those would be people from her phone.
const MSG = `Únete a Emma Pilates Studio con mi código ${CODE}: tu primera clase es gratis. https://links.emmapilatesstudio.com/client/invite/${CODE}`;
const app = (ic, label) => h('a', { style: `display:flex;flex-direction:column;align-items:center;gap:6px;min-width:64px;text-decoration:none;color:${C.r600}`, href: '#' }, h('span', `width:56px;height:56px;border-radius:16px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, icon(ic, 26)), tx('secundario', label));
const compartir = activo({ over: S.sheet({ body: [
  h('div', 'display:flex;align-items:center;gap:12px', h('span', `width:48px;height:48px;border-radius:12px;background:${C.r50};border:1px solid ${C.r100};display:inline-flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0`, h('img', { src: 'emma-logo.png', alt: '', style: 'width:44px' })),
    h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;overflow:hidden', tx('titulo-fila', 'Emma Pilates Studio'), tx('secundario', S.esc(`links.emmapilatesstudio.com/client/invite/${CODE}`).replace(/\//g, '/<wbr>'), '', { raw: true }))),
  h('div', `padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.r50}`, tx('compacto', S.esc(MSG).replace(/\//g, '/<wbr>'), '', { raw: true })),
  h('div', 'display:flex;justify-content:space-between;gap:8px', app('chat', 'WhatsApp'), app('phone', 'Mensajes'), app('mail', 'Correo'), app('share', 'Más')),
  P.rows([{ icon: 'copy', title: 'Copiar', chev: false, href: '#' }])] }) });

module.exports = [
  board('C16-invita-a-una-amiga.dc.html', 'C16 · Invita a una amiga · código activo', activo()),
  board('C16b-invita-sin-invitadas.dc.html', 'C16b · Invita a una amiga · sin invitadas', activo()),
  board('C16l-invita-cargando.dc.html', 'C16l · Invita a una amiga · cargando', cargando, ['CP-D-25']),
  board('C16l2-invita-error-al-cargar.dc.html', 'C16l2 · Invita a una amiga · no se pudieron cargar tus invitaciones', fallo, ['CP-D-26']),
  board('C16k-codigo-copiado.dc.html', 'C16k · Invita a una amiga · aviso «Código copiado»', activo({ over: aviso('Código copiado') }), ['CP-D-27']),
  board('C16f-codigo-actualizado.dc.html', 'C16f · Invita a una amiga · código actualizado', pantalla([codigo({ code: 'GILI', wait: 'dom 27 dic' }), ...como(), ...sinInvitadas()], { over: aviso('Código actualizado') })),
  board('C16f2-codigo-cambiado-hace-poco.dc.html', 'C16f2 · Invita a una amiga · código cambiado hace menos de 30 días', activo({ card: { wait: 'dom 20 dic' } }), ['CP-D-28']),
  board('C16g-compartir-enlace.dc.html', 'C16g · Invita a una amiga · hoja del sistema para compartir (ilustrativa)', compartir),
  board('C16s-invita-a-una-amiga-abajo.dc.html', 'C16s · Invita a una amiga · Tus invitadas, desplazada hasta abajo', pantalla([...como(), ...invitadas(['sofia', 'carla', 'paola', 'valeria'])], { gap: 10 }), ['CP-D-29']),
  board('C16h2-invita-inactivo-con-invitadas.dc.html', 'C16h2 · Invita a una amiga · sin plan pagado, con amigas ya invitadas', pantalla([inactivo, ...como(), ...invitadas(['carla', 'paola'])]), ['CP-D-30']),
  board('C16h-invita-sin-plan-activo.dc.html', 'C16h · Invita a una amiga · sin plan pagado activo', pantalla([inactivo, ...como()])),
];
