// Shared pieces of «Mi plan» (apps/client-mobile/src/subscription: subscription-screen.tsx, subscription-parts.tsx,
// subscription-actions.tsx, freeze-card.tsx; home/guest-pass-copy.ts). It exports no boards: the 35-mi-plan-* modules compose
// their states from `miPlan`.
// Mi plan is not a task route (navigation.tsx, `taskRoutes`): it opens on top of Inicio with the tab bar still in view, so it
// carries the back control «Inicio» and the tab bar with Inicio active.
// Composition: the plan is the main card, with the ring that says its total (the reference Inicio's plan card, on rosa profundo);
// «Renovar mi plan» or «Comprar un plan» is the one solid button, in its white card with its line; notices, the freeze, «Detalles»
// and «Tu plan» are white cards under it. The page is longer than the screen once a freeze or a notice shows: what is past the
// tab bar is what the page holds further down.
// Sample: Gilian's «Trimestral 36 clases» started on vie 27 nov and ends on mié 24 feb, 35 of 36 classes left (the reference
// Inicio). The renewal window is 28 days from the day after the end (nextPlanStartWindowDays).
const K = require('./30-planes-0-piezas.cjs');
const { P, S, C, SOMBRA, RADIO, h, tx, icon, any, screen } = K;

const tabs = P.TABS.client;
const L = { inicio: 'C02-inicio-con-plan.dc.html', miPlan: 'C12-mi-plan.dc.html', congelar: 'C12i1-congelar-plan-toca-el-primer-dia.dc.html', retirar: 'C12c2-retirar-solicitud.dc.html',
  planes: 'C08-elige-tu-plan.dc.html', reservada: 'C12c-mi-plan-congelamiento-en-revision.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// --- the plan: the main card ------------------------------------------------------------------------------------------------
// The kit's ring on a white disc, so its rosa track and its figure read on the rosa profundo card.
const anillo = (n, of) => h('span', `width:84px;height:84px;border-radius:42px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600};position:relative;box-shadow:${SOMBRA.disco}`, P.ring(n, of, 76));
// SubscriptionHero: the name and its state in words on top, the ring with what is left, then the one line with the end.
// planHero({ name, pill, n, of, label, line })
const planHero = (o) => h('div', { style: `${P.HERO}padding:18px 20px 18px;display:flex;flex-direction:column;gap:12px`, 'data-c': 'tarjeta-principal' },
  P.fig('plank_w.png', { top: 62, w: 118, right: -22 }),
  h('div', 'display:flex;align-items:flex-start;justify-content:space-between;gap:10px;position:relative', tx('titulo-seccion', o.name, 'flex:1;min-width:0'), P.pill(o.pill, 'white')),
  h('div', 'display:flex;align-items:center;gap:14px;position:relative;max-width:240px', anillo(o.n, o.of),
    h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px', tx('titulo-fila', o.label || 'clases restantes'), tx('compacto', o.line))));
const ACTIVO = { name: 'Trimestral 36 clases', pill: 'Activo', n: 35, of: 36, line: 'Vence el mié 24 feb' };
// An ended plan is a white card: «Comprar un plan» is then the screen's solid block (subscription-parts.tsx).
const vencido = (o) => P.card([h('div', 'display:flex;align-items:flex-start;justify-content:space-between;gap:10px', tx('titulo-fila', o.name, 'flex:1;min-width:0'), P.pill('Plan vencido')),
  h('div', 'display:flex;align-items:center;gap:14px', P.ring(0, o.of, 76), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px', tx('titulo-fila', 'clases disponibles'), tx('compacto', o.line)))],
'padding:16px 18px;display:flex;flex-direction:column;gap:12px', { 'data-c': 'plan' });
// EmphasisCard of a guest pass (guest-pass-copy.ts): the eyebrow when there is one, the title, the note.
const invitada = (o) => P.hero({ ey: o.ey, title: o.title, lines: [[o.icon || 'cal', o.note]], fig: 'cobra_w.png', figO: { w: 170, bottom: 4, right: -50 }, textW: 250, compact: true });

// --- what she can do ------------------------------------------------------------------------------------------------------------
// «Renovar mi plan» with its line, centred, in a white card (subscription-screen.tsx, `renew`).
const RENUEVA = 'Eliges cuándo empieza el nuevo: entre el jue 25 feb y el mié 24 mar.';
const renovar = (note = RENUEVA) => P.card([P.btn('Renovar mi plan', { href: L.planes }), tx('secundario', note, 'text-align:center')], 'padding:14px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'renovar' });
// «Elige tu próximo plan»: the studio's lowest price when it is known, then «Comprar un plan».
const comprar = (note = 'Paquetes desde Bs 560. Puedes pagar en el estudio o desde la app.') => [P.sec('Elige tu próximo plan'),
  P.card([tx('cuerpo', note), P.btn('Comprar un plan', { href: L.planes })], 'padding:16px;display:flex;flex-direction:column;gap:12px', { 'data-c': 'comprar' })];

// A row of a white card with the code's icon on a rosa disc: the title, the detail, the arrow when it opens something.
const disco = (ic) => h('span', `width:36px;height:36px;border-radius:18px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, any(ic, 18));
const fila = (o) => h(o.href ? 'a' : 'div', { style: `display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 14px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: o.href, 'data-c': 'fila', 'aria-label': o.href ? undefined : `${o.title}. ${o.sub}` },
  disco(o.icon), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', o.title), o.sub && tx('secundario', o.sub)), o.href && icon('chev', 18));
// «Tu plan»: freezing as a row; without `href` it is off and says why (ActionRow).
const tuPlan = (o = {}) => [P.sec('Tu plan'), P.card(fila({ icon: 'sun', title: o.title || 'Congelar plan', sub: o.why || 'Hasta 15 días, una vez por plan', href: o.why ? undefined : L.congelar }), 'overflow:hidden', { 'data-c': 'lista' })];
// NoticeList: a paid next plan, in one white card.
const siguiente = (date, plan = 'Trimestral 36 clases') => P.card(fila({ icon: 'cal', title: `Tu plan siguiente empieza el ${date}.`, sub: `${plan} · ya está pagado.` }), '', { 'data-c': 'avisos' });
// DetailRows «Detalles».
const detalles = (rows = [['Empezó', 'vie 27 nov'], ['Vence', 'mié 24 feb']]) => [P.sec('Detalles'), S.facts(rows)];

// --- the freeze card (freeze-card.tsx) ------------------------------------------------------------------------------------------
// The summary row: its title, «state · line» under it, the arrow down when closed and up when open; open, the rows and the note.
const kv = (k, v) => h('div', `display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px;border-top:1px solid ${C.r100}`, tx('cuerpo', k), tx('titulo-fila', v, 'text-align:right'));
const congelamiento = (o) => P.card([h('a', { style: `display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 14px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: '#', 'aria-expanded': o.open ? 'true' : 'false', 'data-c': 'fila' },
  disco('sun'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', o.title), tx('secundario', o.line)), icon(o.open ? 'down' : 'chev', 18, 'currentColor', o.open ? 'transform:rotate(180deg)' : '')),
  o.open && [o.rows.map(([k, v]) => kv(k, v)), tx('secundario', o.note, `display:block;padding:10px 14px 12px;border-top:1px solid ${C.r100}`)]], 'overflow:hidden', { 'data-c': 'congelamiento' });
// «Retirar solicitud»: a discreet link under the card, on a white capsule (owner, 2026-11-08).
const retirar = () => h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:999px;background:${C.blanco};color:${C.r600};align-self:center`, href: L.retirar, 'data-c': 'enlace' }, tx('enlace', 'Retirar solicitud'));
// The refusal of a withdrawal: a white card with the inline error (never straight on the ground).
const fallo = (text) => P.card(h('span', { style: `display:flex;align-items:flex-start;gap:8px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:1px'), tx('compacto', text, 'flex:1;min-width:0')), 'padding:12px 14px', { 'data-c': 'error' });
const F = {
  revision: (open = true) => ({ title: 'Del lun 7 al dom 13 dic', line: 'En revisión · te avisamos cuando respondan', open, rows: [['Días', '7 días'], ['Tu plan vencería el', 'mié 3 mar']], note: 'Te avisamos cuando la administración responda.' }),
  aprobado: { title: 'Congelado del lun 7 al dom 13 dic', line: 'Aprobado · esos días no puedes reservar', open: true, rows: [['Días', '7 días'], ['Ahora vence el', 'mié 3 mar']], note: 'Esos días no puedes reservar. Tus reservas de esos días se cancelaron y las clases volvieron a tu plan.' },
  unDia: { title: 'Congelado el lun 7 dic', line: 'Aprobado · esos días no puedes reservar', open: true, rows: [['Días', '1 día'], ['Ahora vence el', 'jue 25 feb']], note: 'Esos días no puedes reservar. Tus reservas de esos días se cancelaron y las clases volvieron a tu plan.' },
  ahora: { title: 'Congelado hasta el dom 29 nov', line: 'Congelado · vuelves a reservar el lun 30 nov', open: true, rows: [['Vuelves a reservar', 'lun 30 nov'], ['Ahora vence el', 'sáb 27 feb']], note: 'Tus clases y tus días quedan guardados mientras tanto.' },
  noAprobado: { title: 'Del lun 7 al dom 13 dic', line: 'No aprobado · puedes pedir otro', open: true, rows: [['Días', '7 días']], note: 'La administración no aprobó este congelamiento. Tu plan sigue igual y puedes pedir otro.' },
};

// --- the screen -------------------------------------------------------------------------------------------------------------------
const header = () => P.title('Mi plan', { back: 'Inicio', href: L.inicio });
// miPlan(body, { over }) — the back control «Inicio», the body, the tab bar with Inicio active.
const miPlan = (body, o = {}) => screen({ tabs, on: 0, deco: 'none', gap: o.gap ?? 10, over: o.over, body: [header(), body] });
// The active plan of the reference, as it stands behind sheets and notices.
const activo = (o = {}) => [planHero({ ...ACTIVO, ...(o.hero || {}) }), o.renew !== false && renovar(o.renew), o.before, o.freeze && congelamiento(o.freeze), o.after, detalles(o.rows), o.tuPlan !== false && tuPlan(o.tuPlan)];

// BrandToast: the title, a check and the × that closes it, above the tab bar.
const toast = (title, bottom = 104) => h('div', { style: `position:absolute;left:16px;right:16px;bottom:${bottom}px;display:flex;align-items:center;gap:10px;padding:6px 4px 6px 14px;border-radius:${RADIO.boton}px;background:${C.r600};color:${C.blanco};box-shadow:0 6px 14px -10px rgba(147,97,93,.6)`, 'data-c': 'aviso-breve', role: 'status' },
  icon('check', 20), tx('titulo-fila', title, 'flex:1;min-width:0'), h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.blanco}`, href: '#', 'aria-label': 'Cerrar aviso' }, icon('x', 16)));

module.exports = [];
Object.assign(module.exports, { K, L, tabs, board, anillo, planHero, ACTIVO, vencido, invitada, RENUEVA, renovar, comprar, disco, fila, tuPlan, siguiente, detalles, kv, congelamiento, retirar, fallo, F, header, miPlan, activo, toast, P, S, C, SOMBRA, RADIO, h, tx, icon, any, screen });
