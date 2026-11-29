// Inicio with a plan in its other states (plan about to expire, frozen, the week used up), the guest class, the promotions
// placeholder, and loading, error and offline (home-screen.tsx, home-plan-row.tsx, home-freeze-notice.tsx, guest-pass-copy.ts).
const K = require('./15-inicio-0-piezas.cjs');
const { P, S, L, h, tx, top, home, nextClass, plan, tiles, withPlan, screen, tabs } = K;
const board = K.board('Inicio · con plan, invitada y carga');
const book = (label = 'Reservar otra clase') => P.btn(label, { href: L.reservar });

// --- Con plan -----------------------------------------------------------
const porVencer = home([...top(), nextClass(), book(), plan({ n: 6, lines: ['Esta semana te quedan 3 · vence el dom 29 nov'], pill: 'Por vencer' }), ...tiles]);
// home-plan-row.tsx: the weekly cap reached, and the gift class counted with the plan's own.
const semanaUsada = home([...top(), nextClass(), book(), plan({ n: 34, lines: ['Ya usaste tus clases de esta semana · 33 del plan + 1 de regalo · vence el mié 24 feb'], leaf: false }), ...tiles]);
// home-freeze-notice.tsx: the freeze is the main card; «Vuelves el lunes 30.» is the code's wording (audit row 13).
const congelado = home([...top(), P.hero({ ey: 'Plan congelado', title: 'Del lun 23 al dom 29 nov', textW: 318, body: tx('compacto', 'No puedes reservar esos días. Vuelves el lunes 30.', 'position:relative'), link: 'Ver mi congelamiento' }),
  book('Reservar una clase'), plan(), ...tiles]);
// promotions-carousel.tsx while it loads: one placeholder card with the shape of a promotion (read as «Cargando promociones»).
const promoBone = P.card([S.bone(72, 72, 14), h('span', 'flex:1;display:flex;flex-direction:column;gap:9px', S.bone('46%', 12, 6), S.bone('82%', 18), S.bone('60%', 12, 6))], 'display:flex;align-items:center;gap:12px;padding:10px', { 'data-c': 'cargando', role: 'status', 'aria-label': 'Cargando promociones' });
const promoCargando = home([...top(), nextClass({ compact: true }), book(), promoBone, plan({ leaf: false }), ...tiles], { gap: 10 });

// --- Clase de invitada --------------------------------------------------
// The guest card is the main card and its action the screen's solid button; no shortcuts and no booking button (home-screen.tsx).
// «Te invitó Lucía» is the card's eyebrow: a client never sees another client's initials.
const guest = (o) => P.hero({ fig: 'cobra_w.png', figO: { w: 180, bottom: 10, right: -46 }, textW: 224, compact: true, ...o });
const invitada = home([...top(''), guest({ ey: 'Te invitó Lucía', title: 'Tu clase gratis de invitada', lines: [['cal', 'Úsala antes del vie 25 dic']] }), P.btn('Reservar mi clase gratis', { href: L.reservar })]);
const invitadaUsada = home([...top(''), guest({ title: 'Clase de invitada usada', lines: [['cal', 'mié 25, 10:00']] }), P.btn('Comprar un plan', { href: '#' })]);
const invitadaConPlan = home([...top(''), guest({ ey: 'Tu plan · Trimestral 36 clases', title: 'Empieza el lun 30 nov', lines: [['info', 'Tu clase de invitada ya se usó.']], textW: 300, figO: { w: 160, bottom: 6, right: -70 } }), P.btn('Mi plan', { href: '#' })]);

// --- Cargando, error y sin conexión -------------------------------------
// While it loads and when it fails the code shows the plain title «Inicio» (ScreenHeader), not the greeting.
const cargando = screen({ tabs, on: 0, body: [P.title('Inicio'), h('div', { role: 'status', 'aria-label': 'Cargando inicio', style: 'display:flex;flex-direction:column;gap:12px' },
  S.boneHero(168), S.bone('100%', 52, 18), P.card([S.bone(72, 72, 36), h('span', 'flex:1;display:flex;flex-direction:column;gap:8px', S.bone('64%', 16), S.bone('52%', 12, 6), S.bone('44%', 12, 6))], 'display:flex;align-items:center;gap:14px;padding:14px'),
  S.bone(150, 18), h('div', 'display:grid;grid-template-columns:1fr 1fr;gap:10px', S.bone('100%', 66, 20), S.bone('100%', 66, 20)))] });
const error = screen({ tabs, on: 0, body: [P.title('Inicio'), S.error({ icon: 'alert', text: 'No pudimos cargar tu inicio.', retry: 'Reintentar', retryKind: 'solid' })] });
// offline-banner.tsx: the last saved answer stays on screen under the one «Sin conexión» notice.
const sinConexion = home([...top(), P.note('wifi', 'Sin conexión. Mostrando la última información guardada.'), nextClass(), book(), plan(), ...tiles], { gap: 10 });

module.exports = [
  board('C02s-inicio-con-plan-abajo.dc.html', 'C02s · Inicio con plan, sin promoción · hasta abajo', home(withPlan()), ['CP-A-36']),
  board('C02e-inicio-plan-por-vencer.dc.html', 'C02e · Inicio · plan por vencer', porVencer),
  board('C02m-inicio-semana-usada.dc.html', 'C02m · Inicio · clases de la semana ya usadas', semanaUsada, ['CP-A-32']),
  board('C02g-inicio-plan-congelado.dc.html', 'C02g · Inicio · plan congelado', congelado),
  board('C02p2-inicio-promociones-cargando.dc.html', 'C02p2 · Inicio · promociones cargando', promoCargando, ['CP-A-35']),
  board('C02f-inicio-clase-de-invitada.dc.html', 'C02f · Inicio · clase gratis de invitada', invitada),
  board('C02f2-inicio-clase-de-invitada-usada.dc.html', 'C02f2 · Inicio · clase de invitada usada, sin plan', invitadaUsada, ['CP-A-30']),
  board('C02f3-inicio-invitada-con-plan-por-empezar.dc.html', 'C02f3 · Inicio · clase de invitada usada y plan por empezar', invitadaConPlan, ['CP-A-31']),
  board('C02i-inicio-cargando-error.dc.html', 'C02i · Inicio · cargando', cargando),
  board('C02i2-inicio-error.dc.html', 'C02i2 · Inicio · error al cargar', error),
  board('C02i3-inicio-sin-conexion.dc.html', 'C02i3 · Inicio · sin conexión, con lo último guardado', sinConexion),
];
