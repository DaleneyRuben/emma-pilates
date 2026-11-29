// Shared pieces of «Perfil» of the client app on a phone (apps/client-mobile/src/profile: profile-screen.tsx, profile-rows.tsx;
// packages/mobile-core/src/account: biometric-switch-row.tsx, logout-card.tsx, logout-confirmation.tsx, profile-footer.tsx;
// packages/mobile-core/src/auth/biometric-copy.ts). It exports no boards: the 50-perfil-* modules compose their states from `perfil`.
// Composition of the reference C18 (00-referencia.cjs): the title, the identity on the ground with «Editar», the plan as the
// ring card «Plan actual», then the groups «Tu plan», «Ajustes» and «Ayuda» (follow-up 293: no group holds a single row), the
// «Cerrar sesión» card in Destructivo and the two quiet footer lines last. Perfil is a tab root: no back control, the tab bar
// with Perfil active. A state lower on the page is drawn scrolled: the page moves up under a strip of ground that keeps the
// status bar clear (rule 4); the header stays in the page, above the fold.
// Sample: Gilian Tejada, «Trimestral 36 clases» with 35 of 36 left until mié 24 feb, 3 notifications unread, version 1.3.0.
const { C, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');
const { interruptor } = require('./31-pago-0-piezas.cjs');
const M = require('./35-mi-plan-0-piezas.cjs');

const tabs = P.TABS.client;
const L = { perfil: 'C18-perfil.dc.html', abajo: 'C18s-perfil-abajo.dc.html', salir: 'C18l-perfil-cerrar-sesion.dc.html', editar: 'C22-editar-perfil.dc.html', contrasena: 'C23-cambiar-contrasena.dc.html',
  cerrar: 'C24-cerrar-mi-cuenta.dc.html', opinion: 'C25-enviar-comentarios.dc.html', miPlan: 'C12-mi-plan.dc.html', avisos: 'C19-notificaciones.dc.html', facturas: 'C17-mis-facturas.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// The code's «card» glyph, which the kit does not carry, drawn with its stroke.
const tarjeta = (size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><rect x="3" y="6" width="18" height="12.500" rx="2.500"/><path d="M3 10.500h18M7 15h3.500"/></svg>`;

// --- the identity, as the reference: the initials disc, the name, the email, the phone when she has one ------------------------
const identidad = (o = {}) => h('div', 'display:flex;align-items:center;gap:14px;margin-top:4px',
  h('span', `width:68px;height:68px;border-radius:34px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 0 0 4px ${C.blanco}`, tx('cifra', 'GT')),
  h('div', 'display:flex;flex-direction:column;gap:2px;min-width:0', tx('titulo-bloque', 'Gilian Tejada'), tx('secundario', 'gilian@ejemplo.com'), o.phone !== false && tx('secundario', '🇧🇴 +591 62300013')));

// --- «Plan actual»: the reference's ring card; the state of the plan as Mi plan names it, as a label (profile-screen.tsx, planPill)
// plan({ n, of, line, pill:[text, kind] }) · plan({ none: true }) — without a plan the code shows the row alone, with no value.
const ACTIVO = { n: 35, of: 36, line: 'Vence el mié 24 feb' };
const POR_VENCER = { n: 6, of: 36, line: 'Vence el dom 29 nov', pill: ['Por vencer'] };
const VENCIDO = { n: 0, of: 36, line: 'Venció el mié 25 nov', pill: ['Plan vencido'] };
const plan = (o = ACTIVO) => {
  if (o.none) return P.card([h('span', `width:40px;height:40px;border-radius:50%;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tarjeta(20)), tx('titulo-fila', 'Plan actual', 'flex:1;min-width:0'), icon('chev', 18)],
    'display:flex;align-items:center;gap:12px;padding:12px 14px;min-height:64px;box-sizing:border-box', { href: L.miPlan, 'data-c': 'plan', 'aria-label': 'Plan actual' });
  if (!o.pill) return P.planCard({ n: o.n, of: o.of, ey: 'Plan actual', name: 'Trimestral 36 clases', lines: [o.line], leaf: false, href: L.miPlan });
  return P.card([P.ring(o.n, o.of),
    h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('etiqueta', 'Plan actual'), tx('titulo-fila', 'Trimestral 36 clases'), tx('secundario', o.line), h('span', 'margin-top:5px;align-self:flex-start', P.pill(o.pill[0], o.pill[1] || 'outline'))),
    icon('chev', 18)], 'display:flex;align-items:center;gap:14px;padding:14px;min-height:72px', { href: L.miPlan, 'data-c': 'plan', 'aria-label': `Plan actual, ${o.pill[0]}` });
};

// --- the groups -------------------------------------------------------------------------------------------------------------------
const item = (ic, label, o = {}) => ({ pad: 6, icon: ic, title: label, pill: o.pill, href: o.href || '#', chev: true });
// The switch row «Entrar con Face ID» / «Entrar con huella» (BiometricSwitchRow): its line under the label says what it does
// while off and which faces or fingerprints count while on; the switch says its state by the knob's side and its fill.
const BIO = {
  ios: { ic: 'face', label: 'Entrar con Face ID', on: 'Sirve cualquier cara guardada en el Face ID de este iPhone' },
  android: { ic: 'huella', label: 'Entrar con huella', on: 'Sirve cualquier huella guardada en este celular' },
};
const bioRow = (os, on) => { const b = BIO[os]; return P.row({ pad: 8, icon: b.ic, title: b.label, sub: on ? b.on : 'Sin escribir tu contraseña', after: interruptor(on, b.label), chev: false }); };
// grupos({ unread, bio:[os, on] }) — «Tu plan», «Ajustes» (Notificaciones with the unread count, Cambiar contraseña, the switch
// where the phone has biometrics) and «Ayuda».
const grupos = (o = {}) => [P.sec('Tu plan'), P.menu([{ icon: 'leaf', label: 'Evaluación nutricional' }, { icon: 'heart', label: 'Invita a una amiga' }, { icon: 'doc', label: 'Facturas', href: L.facturas }]),
  P.sec('Ajustes'), P.rows([item('bell', 'Notificaciones', { pill: o.unread === null ? undefined : [o.unread || '3 sin leer', 'solid'], href: L.avisos }), item('lock', 'Cambiar contraseña', { href: L.contrasena }), o.bio && bioRow(...o.bio)].filter(Boolean)),
  P.sec('Ayuda'), P.menu([{ icon: 'chat', label: 'Envíanos tu opinión', href: L.opinion }, { icon: 'mail', label: 'Preguntas frecuentes' }])];

// «Cerrar sesión» on a white card of its own, centred in Destructivo (LogoutCard), 24 pt under the groups; it opens «¿Cerrar sesión?».
const cerrarSesion = () => h('a', { style: `display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;margin-top:12px;border-radius:${RADIO.tarjeta}px;background:${C.blanco};border:1px solid ${C.r100};box-shadow:0 4px 14px -8px rgba(147,97,93,.35);color:${C.destructivo};text-decoration:none`, href: L.salir, 'data-c': 'boton' },
  icon('out', 20), tx('boton', 'Cerrar sesión'));
// The two quiet lines that end the page (ProfileFooter): the studio and its version, then the links split by a dot.
const pie = () => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:0;margin-top:4px', 'data-c': 'pie' }, tx('secundario', 'Emma Pilates Studio · versión 1.3.0', 'text-align:center'),
  h('div', 'display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 6px', h('a', { style: `display:inline-flex;align-items:center;min-height:44px;color:${C.r600}`, href: '#' }, tx('enlace-secundario', 'Política de privacidad')), tx('secundario', '·'),
    h('a', { style: `display:inline-flex;align-items:center;min-height:44px;color:${C.r600}`, href: L.cerrar }, tx('enlace-secundario', 'Cerrar mi cuenta'))));

// --- the screen ------------------------------------------------------------------------------------------------------------------
// A scrolled page keeps its header pinned (profile-screen.tsx: the header sits outside the ScrollView); only what is under it
// moves up, clipped at the header's foot.
// `hide` blocks have scrolled wholly under the header: they keep their place but are not painted.
const oculto = (html) => html.replace('style="', 'style="visibility:hidden;');
const desliza = (kids, scroll, hide = 0) => h('div', 'clip-path:inset(0 -40px -4000px -40px);display:flex;flex-direction:column', h('div', `display:flex;flex-direction:column;gap:10px;margin-top:-${scroll || 0}px`, kids.flat().map((k, i) => (i < hide ? oculto(k) : k))));
// perfil({ plan, phone, unread, bio, scroll, over }) — the whole page; `scroll` moves the content under the title up by that many px.
const cuerpo = (o = {}) => [identidad({ phone: o.phone }), P.smallBtn('Editar', 'pen', L.editar), plan(o.plan), grupos(o), cerrarSesion(), pie()];
const perfil = (o = {}) => screen({ tabs, on: 3, deco: o.scroll ? 'none' : 'plank', gap: 10, over: o.over,
  body: [P.title('Perfil'), o.scroll ? desliza(cuerpo(o), o.scroll, o.hide) : cuerpo(o)] });

// The system's alert, in the system's dialog: the title, the sentence, the way on as the one solid button, «Ahora no» as a link.
const alerta = (title, text, action, dismiss) => S.dialog({ title, text, actions: [P.btn(action, { href: '#' }), dismiss && P.link(dismiss, { href: L.perfil })] });

module.exports = [];
Object.assign(module.exports, { oculto, desliza, tabs, L, board, tarjeta, identidad, ACTIVO, POR_VENCER, VENCIDO, plan, BIO, bioRow, grupos, cerrarSesion, pie, perfil, alerta, toast: M.toast, P, S, C, RADIO, h, tx, icon, screen });
