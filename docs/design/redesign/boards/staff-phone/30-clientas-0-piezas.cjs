// Shared pieces of the staff's «Clientas» on a phone (30-clientas-*.cjs): «Buscar clienta», «Nueva clienta» and the client's file
// with its pending invitation and the coordinator's contact. It exports no boards. Conventions are those of the approved
// references: «Buscar clienta» (E-C02, E-C04), «Ficha · plan activo» (E-C08) in 05-referencia-*.cjs, and the pieces of batch 7.
// Copy follows apps/staff-mobile/src/assistant (client-search-*.tsx, new-client-screen.tsx, channel-grid.tsx, self-registered-notice.tsx,
// client-overview-screen.tsx, client-plan-card.tsx, client-freeze-row.tsx, state-card.tsx, pending-invitation-card.tsx,
// invitation-menu.tsx, assistant-format.ts) and coordinator/client-contact-panel.tsx; mobile-core's FormErrorSummary, PhoneField,
// WaitNotice, NoticeRow, InlineError and ConfirmationSheet.
// Sample, Friday 27 November 2026 at 09:41: the assistant works at Achumani only. Valentina Arce is the pending account of E-C02
// (invited, her link resent this morning); Mónica Salazar registered herself from the app; Fernanda Ríos is pending but already
// bought a plan; Valeria Quiroga bought «Paquete de 12 clases» today and asked to freeze 14–20 Dec (the request of E-D09); Natalia
// Cruz has never had a plan; Valeria Mendoza's plan ended on sáb 14 nov (her phone is incomplete, as in E-C02); Carolina Vega's
// freeze is approved and her next plan is paid; Carla Mendoza and Rocío Vargas are on «Para contactar» (K01).
const X = require('./05-referencia-0-piezas.cjs');
const B = require('../client-phone/10-acceso-0-base.cjs');
const U = require('../client-phone/55-cuenta-0-piezas.cjs');
const K = require('./15-instructora-0-piezas.cjs');

const { F, TABS, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen } = X;
const N = { buscar: F.buscar, coord: F.coord, ficha: F.ficha, reservar: F.reservar, nueva: 'E-C05.dc.html', reservas: 'E-R07.dc.html', historial: 'E-R10.dc.html', pendiente: 'E-C12.dc.html', menu: 'E-C13.dc.html' };

// --- the tab bars -----------------------------------------------------------------------------------------------------------------
// Clientas is the assistant's second tab, the coordinator's first (with the count of «Para contactar», K01: 4), the administrator's second.
const conBarra = (role, o) => (role === 'coord' ? X.barraCoord(screen({ ...o, tabs: TABS.coordinator, on: 0, over: [X.tabCount(4), o.over] }))
  : screen({ ...o, tabs: role === 'admin' ? P.TABS.admin : TABS.assistant, on: 1 }));

// --- Buscar clienta ---------------------------------------------------------------------------------------------------------------
const ROL = { asistente: ['Asistente · Achumani', '3'], coord: ['Coordinadora', '2'], admin: ['Administradora', '2'] };
// buscar({ role, query, body, over }) — the tab root: role header with the bell, the search field, then what the search shows.
const buscar = (o) => { const [eyebrow, bell] = ROL[o.role || 'asistente'];
  return conBarra(o.role === 'coord' ? 'coord' : o.role === 'admin' ? 'admin' : 'asistente', { gap: 12, over: o.over, body: [X.head(eyebrow, 'Buscar clienta', bell), X.buscador(o.query), ...o.body] }); };
// ClientSearchShortcuts (E-C04): «Nueva clienta» and «Facturas por subir» with the 4 invoices to upload.
const atajos = () => P.rows([{ icon: 'plus', title: 'Nueva clienta', sub: 'Crea su ficha si aún no está', href: N.nueva }, { icon: 'doc', title: 'Facturas por subir', pill: ['4'], href: '#' }]);

// --- Nueva clienta -----------------------------------------------------------------------------------------------------------------
const tarjeta = (label, kids) => P.card([tx('etiqueta', label), ...kids], 'padding:16px;display:flex;flex-direction:column;gap:12px', { 'data-c': 'formulario' });
// PhoneField without a helper line (the staff form passes none); the prefix opens the country list.
const tel = (o = {}) => B.tel(o).replace(tx('secundario', 'Te escribimos por WhatsApp si hace falta.'), '').replace(`href="${B.A.pais}"`, 'href="#"');
// ChannelGrid: two columns of tiles, the chosen one in rosa profundo; with the error every other tile is ringed in Destructivo.
const CANALES = ['Instagram', 'TikTok', 'Facebook', 'Google', 'Recomendación de una amiga', 'Una instructora', 'Pasé por el estudio', 'Otro'];
const canal = (text, on, err) => h('a', { style: `display:flex;align-items:center;min-height:48px;padding:8px 12px;box-sizing:border-box;border-radius:12px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:${err ? `2px solid ${C.destructivo}` : `1.5px solid ${C.r400}`};`}`, href: '#', role: 'radio', 'aria-checked': on ? 'true' : 'false', 'data-sel': on ? '1' : undefined }, tx('compacto', text));
const canales = (on, err) => [h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px', role: 'radiogroup', 'aria-label': '¿Cómo nos conoció?' }, CANALES.map((c) => canal(c, c === on, err))), err && B.fieldError(err)];
const VACIO = { name: '', email: '', phone: '' };
// datos({ v, e }) — the «Datos» card; `e` holds each field's error under it.
const datos = (v = {}, e = {}) => tarjeta('Datos', [B.fld({ label: 'Nombre', value: v.name, error: e.name }), B.fld({ label: 'Correo electrónico', value: v.email, hint: 'Ej.: lucia@gmail.com', error: e.email }), tel({ value: v.phone, error: e.phone })]);
// conocio({ on, err, code: [label, value, error] }) — the channel card, with the referral code under the grid for a friend or a trainer.
const conocio = (o = {}) => tarjeta('¿Cómo nos conoció?', [...canales(o.on, o.err), o.code && B.fld({ label: o.code[0], value: o.code[1], error: o.code[2] })]);
const AVISO = 'Le enviaremos un enlace de activación al correo. Vence en 7 días.';
// The end card (rule 27, the code scrolls it with the form): a failure or the wait above the hint, then «Crear cuenta».
const fin = (o = {}) => P.card([o.failure, U.S.para(o.line || AVISO, 'secundario', 'text-align:center'), P.btn('Crear cuenta', o.off ? { kind: 'off' } : { href: N.ficha })], 'padding:16px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'pie-de-accion' });
const cabezaNueva = () => P.title('Nueva clienta', { back: 'Clientas', href: N.buscar });
// nueva({ body, scroll, headH }) — a task (no tab bar). Scrolled, the header stays fixed and the form passes under it.
const nueva = (o) => (o.scroll ? K.desplazada({ head: cabezaNueva(), headH: 108, scroll: o.scroll, gap: 12, content: o.body, over: o.over })
  : screen({ deco: 'none', bg: X.K.BG, gap: 12, over: o.over, body: [cabezaNueva(), ...o.body] }));
const FERNANDA = { name: 'Fernanda Ríos', email: 'fernanda.rios@ejemplo.com', phone: '71234567' };

// --- La ficha ---------------------------------------------------------------------------------------------------------------------------
// The header of E-C08: the way back, her initials, her name and her contact line.
const fichaHead = (ini, name, contact) => h('div', { style: 'display:flex;flex-direction:column;gap:10px', 'data-c': 'encabezado' }, X.volver('Clientas', N.buscar),
  h('div', 'display:flex;align-items:center;gap:14px;padding-left:3px', X.cara(ini), h('div', 'min-width:0;display:flex;flex-direction:column;gap:4px', X.h1(name), tx('secundario', contact))));
// ficha({ who: [ini, name, contact], role, body, over, scroll }) — her file keeps the tab bar (it is not a task). `scroll` draws the
// body moved up under the fixed header (ScreenHeader stays, the ScrollView moves).
const ficha = (o) => { const head = fichaHead(...o.who);
  if (!o.scroll) return conBarra(o.role, { gap: 12, deco: 'none', over: o.over, body: [head, ...o.body] });
  return conBarra(o.role, { gap: 0, deco: 'none', bg: `background-color:${C.r50};`, over: [h('div', `position:absolute;left:0;right:0;top:0;padding:62px 16px 24px;background:linear-gradient(${C.r50} calc(100% - 14px),rgba(254,246,242,0))`, head), o.over],
    body: [h('div', 'height:120px;flex-shrink:0'), h('div', `display:flex;flex-direction:column;gap:12px;margin-top:${12 - o.scroll}px`, o.body)] }); };
// ClientPlanCard (E-C08): the plan as the main card — name and state, the classes she can still book, where they come from, the next plan.
const plan = (o) => X.main([X.entre(tx('etiqueta', o.name), P.pill(o.state || 'Activa', 'white')),
  h('div', 'display:flex;align-items:baseline;gap:10px;margin-top:6px', tx('cifra-grande', String(o.n)), tx('destacado', o.unit || 'clases disponibles')),
  tx('compacto', o.line), o.next && h('div', `height:1px;background:${C.r400};margin-top:8px`), o.next && tx('compacto', o.next, 'margin-top:6px')], { pad: '16px 20px 18px', tall: !!o.next });
// ClientFreezeRow: the snowflake and the freeze on its own white card.
const congelado = (title, note) => P.card([icon('snow', 22), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', title), tx('secundario', note))], 'display:flex;align-items:center;gap:12px;padding:14px 16px', { 'data-c': 'congelamiento' });
// StateCard `display` (E-C10): the line icon alone, titulo-bloque, the note, the optional solid action.
const estado = (ic, title, note, action) => P.card([h('div', 'display:flex;align-items:flex-start;gap:12px', h('span', 'padding-top:4px;display:inline-flex', icon(ic, 22)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px', tx('titulo-bloque', title), tx('cuerpo', note))), action && P.btn(action, { href: '#' })], 'padding:18px;display:flex;flex-direction:column;gap:14px', { 'data-c': 'estado' });
// The pair of E-C08 (Reservar clase solid, Registrar pago outlined), or the one that applies.
const acciones = (book, buy) => (book && buy ? h('div', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px', P.btn('Reservar clase', { href: N.reservar }), P.btn('Registrar pago', { kind: 'outline', href: '#' }))
  : P.btn(book ? 'Reservar clase' : 'Registrar pago', { href: book ? N.reservar : '#' }));
// PlainRowGroup: «Reservas» (with the next booking) and «Historial de clases».
const filas = (proxima) => P.menu([{ icon: 'cal', label: 'Reservas', sub: proxima && `Próxima: ${proxima}`, href: N.reservas }, { icon: 'clock', label: 'Historial de clases', href: N.historial }]);
const SIN_PLAN = { asistente: 'Registra un pago para activar un plan y poder reservarle clases.', pendiente: 'Puede comprar su plan ahora, aunque todavía no haya activado su cuenta.', coord: 'La clienta necesita un plan activo para reservar.' };
const sinPlan = (kind) => estado('money', 'Sin plan activo', SIN_PLAN[kind], kind === 'coord' ? undefined : 'Registrar pago');

// --- the pending account ----------------------------------------------------------------------------------------------------------------
// The menu's way in: a 40 pt circle ringed in 400 with the three dots of «⋯» (44 pt touch area).
const mas = () => h('a', { style: 'width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin:-6px -6px 0 0', href: N.menu, 'aria-label': 'Más opciones de la invitación' },
  h('span', `width:40px;height:40px;border-radius:20px;box-sizing:border-box;border:1.5px solid ${C.r400};display:inline-flex;align-items:center;justify-content:center`, `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>`));
// pendiente({ note, kids }) — StateCard «Cuenta pendiente de activación» with the clock, the link's date, the menu and what rides inside.
const pendiente = (note, kids = []) => P.card([h('div', 'display:flex;align-items:flex-start;gap:12px', h('span', 'padding-top:1px;display:inline-flex', icon('clock', 22)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px', tx('titulo-fila', 'Cuenta pendiente de activación'), note && tx('secundario', note)), mas()), ...kids], 'padding:16px;display:flex;flex-direction:column;gap:12px', { 'data-c': 'pendiente' });
// SoftNote on the card (check), NoticeRow (the alert in Destructivo), WaitNotice on a card (the clock, white box ringed in 400).
const suave = (text) => B.aviso('check', S.esc(text), { hoja: true });
const problema = (text) => K.aviso(text);
const espera = (accountLimited, time = '0:42') => B.espera(accountLimited ? 'Enviaste muchos correos en poco tiempo. Espera un momento para enviar otro; los enlaces que ya enviaste siguen sirviendo.' : 'Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.',
  accountLimited ? 'Podrás enviarlo en' : 'Podrás reenviarlo en', { time }).replace(`border:1px solid ${C.r200}`, `border:1px solid ${C.r400}`);
const reenviar = (off) => P.btn('Reenviar enlace', off ? { kind: 'off' } : { kind: 'outline', href: '#' });
const VALENTINA = ['VA', 'Valentina Arce', 'Celular incompleto · valentina@ejemplo.com'];
// The self-registered offer (SelfRegisteredNotice): «screen» on Nueva clienta (its own card, the alert glyph on top, «Ver clienta»)
// or «card» inside the pending card. `sent`, `failure` and `wait` are its three outcomes.
const verificacion = (o = {}) => [o.screen && icon('alert', 26),
  tx('cuerpo', 'Este correo ya se registró desde la app y espera verificación. No cambiamos sus datos ni su contraseña.'), tx('titulo-fila', 'monica.salazar@ejemplo.com'),
  tx('cuerpo', 'Puedes enviarle un enlace de verificación nuevo, válido por 24 horas. Los anteriores dejan de funcionar.'),
  o.sent && tx('cuerpo', 'Enviamos un enlace de verificación nuevo.'), o.failure && U.fallo(o.failure), o.wait && espera(o.wait === 'cuenta'),
  P.btn('Enviar enlace de verificación', o.wait ? { kind: 'off', small: !o.screen } : { kind: o.screen ? 'solid' : 'outline', small: !o.screen, href: '#' }),
  o.screen && P.link('Ver clienta', { href: 'E-C12a.dc.html' })];

module.exports = [];
Object.assign(module.exports, { X, B, U, K, N, conBarra, buscar, atajos, tarjeta, tel, canales, VACIO, datos, conocio, AVISO, fin, nueva, FERNANDA, fichaHead, ficha, plan, congelado, estado, acciones, filas, sinPlan,
  mas, pendiente, suave, problema, espera, reenviar, VALENTINA, verificacion, F, TABS, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen });
