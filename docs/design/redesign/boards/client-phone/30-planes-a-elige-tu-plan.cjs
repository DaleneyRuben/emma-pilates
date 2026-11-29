// «Elige tu plan» (apps/client-mobile/src/plans/plans-screen.tsx, plan-renewal-hero.tsx): the boards that existed (C08–C08x),
// redrawn, and inventory rows 1–2 (CP-C-1, CP-C-2). Opened on top from Inicio, Reservar, Perfil or Mi plan: back control, no tab bar.
// The code singles out two things in its strong tone, and only one at a time: the plan to renew, or the launch offer once few
// places are left. Each is the screen's main card in its board; everywhere else the offer is an informative line.
const K = require('./30-planes-0-piezas.cjs');
const { P, S, L, C, h, tx, any, tarea, bs, strike, cargando, fallo, PLANES, TRI, lista, oferta, OFERTA } = K;
const board = K.board('Elige tu plan');

const pantalla = (body, gap = 10) => tarea({ title: 'Elige tu plan', back: 'Inicio', href: L.inicio, gap, body });
// scarcityLine: the count only while ten or fewer places are left; the strong tone is the screen's main card.
const escasez = (text) => h('div', { style: `${P.HERO}padding:14px 18px;display:flex;align-items:center;gap:12px`, 'data-c': 'tarjeta-principal', role: 'note' },
  h('span', `width:44px;height:44px;border-radius:22px;background:${C.blanco};color:${C.r600};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, any('flame', 22)),
  tx('titulo-lista', text, 'flex:1;min-width:0'));
// PlanRenewalHero: her plan, its terms, its price and «Renovar este plan» (white: the main card holds the screen's action).
const renovar = (p, o = {}) => { const pct = o.offer ? Math.round((1 - p.price / p.list) * 100) : 0;
  return h('div', { style: `${P.HERO}padding:20px 18px 16px 20px;display:flex;flex-direction:column;gap:4px`, 'data-c': 'tarjeta-principal' },
    tx('etiqueta', pct > 0 ? `Renueva tu plan · ${pct} % menos` : 'Renueva tu plan'), tx('titulo-seccion', p.name, 'margin-top:2px'),
    tx('compacto', `${p.days} días${p.cap ? ` · hasta ${p.cap} por semana` : ''}`),
    h('div', 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px',
      h('span', 'display:flex;flex-direction:column;gap:2px', tx('cifra-grande', bs(o.offer ? p.price : p.list)), o.offer && strike(bs(p.list))),
      P.btn('Renovar este plan', { kind: 'white', small: true, href: o.offer ? L.renovacion : '#', style: 'width:auto;flex-shrink:0' }))); };
const otros = PLANES.filter((p) => p !== TRI);

const normal = pantalla([oferta(OFERTA), lista(PLANES)]);
const pocos = (text) => pantalla([escasez(text), lista(PLANES)]);
// With a plan to renew the offer stays quiet and goes under the list (C3 A).
const renovacion = pantalla([renovar(TRI, { offer: true }), P.sec('Otros planes'), lista(otros), oferta(OFERTA)], 8);
// Without the launch offer no plan has a list price: no «· 15 % menos», no struck price, no offer line.
const renovacionSinDescuento = pantalla([renovar(TRI), P.sec('Otros planes'), lista(otros, { full: true })]);

// --- Cargando, sin planes y error ---------------------------------------
const bonePlan = () => h('div', 'display:flex;align-items:center;gap:10px;padding:11px 14px', h('span', 'flex:1;display:flex;flex-direction:column;gap:7px', S.bone('46%', 14), S.bone('64%', 12)), S.bone(64, 20, 8));
const cargandoPlanes = pantalla(cargando('Cargando planes', [S.bone('100%', 40, 14), P.card(Array.from({ length: 6 }, (_, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 12px`), bonePlan()]), 'overflow:hidden')]));
// StateScreen in the code is a single sentence; it has no action to offer.
const vacio = pantalla(S.empty({ fig: 'side.png', title: 'Por ahora no hay planes disponibles.' }));
const error = pantalla(fallo('No pudimos cargar los planes.'));

module.exports = [
  board('C08-elige-tu-plan.dc.html', 'C08 · Elige tu plan', normal),
  board('C08b-elige-tu-plan-pocos-lugares.dc.html', 'C08b · Elige tu plan · pocos lugares con descuento', pocos('¡Quedan solo 7 lugares con 15 % de descuento!')),
  board('C08b2-elige-tu-plan-queda-un-lugar.dc.html', 'C08b2 · Elige tu plan · queda un solo lugar con descuento', pocos('¡Queda solo 1 lugar con 15 % de descuento!'), ['CP-C-1']),
  board('C08r-elige-tu-plan-renovar.dc.html', 'C08r · Elige tu plan · renovar', renovacion),
  board('C08r2-elige-tu-plan-renovar-sin-descuento.dc.html', 'C08r2 · Elige tu plan · renovar sin descuento', renovacionSinDescuento, ['CP-C-2']),
  board('C08x-elige-tu-plan-cargando-vacio-error.dc.html', 'C08x · Elige tu plan · cargando', cargandoPlanes),
  board('C08x2-elige-tu-plan-sin-planes.dc.html', 'C08x2 · Elige tu plan · sin planes', vacio),
  board('C08x3-elige-tu-plan-error.dc.html', 'C08x3 · Elige tu plan · error al cargar', error),
];
