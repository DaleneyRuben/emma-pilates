// «Mi plan» in its states without a freeze: the boards that existed (C12, C12a, C12b, C12h, C12k, C12n), redrawn, and inventory
// rows 34–40 and 47 (CP-C-34…40, CP-C-47).
// Audit row 34: the old C12h combined «Renovar mi plan» with a paid next plan, a state the code never shows (a paid next plan hides
// renewing). C12h is now the plan whose next one starts the day after it ends; C12n the same plan with its next one starting later.
const M = require('./35-mi-plan-0-piezas.cjs');
const { P, S, h, tx, miPlan, activo, planHero, ACTIVO, vencido, invitada, renovar, comprar, tuPlan, siguiente, detalles, L } = M;
const board = M.board('Mi plan');

// --- Cargando y error -------------------------------------------------------
const cargando = miPlan(h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando plan', 'data-c': 'cargando' },
  S.boneHero(158), P.card([S.bone('100%', 52, 18), S.bone('80%', 12, 6, 'align-self:center')], 'padding:14px;display:flex;flex-direction:column;gap:12px'),
  S.bone(110, 18, 8, 'margin-top:6px'), P.card([S.bone('100%', 16), S.bone('100%', 16)], 'padding:16px 14px;display:flex;flex-direction:column;gap:20px')));
const error = miPlan(S.error({ icon: 'alert', text: 'No pudimos cargar tu plan.', retry: 'Reintentar', retryKind: 'solid' }));

// --- Sin plan (StateScreen, card layout): illustration, the sentence, the next step ---
const sinPlan = miPlan(P.card(S.empty({ fig: 'side.png', title: 'Aún no tienes un plan.', text: 'Elige el paquete que mejor te acomode.', action: P.btn('Comprar un plan', { href: L.planes }) }), 'padding:4px 14px 14px'));

// --- Vencido: «Último plan · …», the ended date said in the card and in «Detalles», then «Elige tu próximo plan» ---
// A 30-day «8 clases» from mar 27 oct to mié 25 nov.
const VENCIDO = { name: 'Último plan · 8 clases', of: 8, line: 'Venció el mié 25 nov' };
const vencidoPlan = (note) => miPlan([vencido(VENCIDO), detalles([['Empezó', 'mar 27 oct'], ['Venció', 'mié 25 nov']]), comprar(note)]);

// --- Clase de invitada (guest-pass-copy.ts): the pass is the main card, never a plan with 0 classes ---
// A pass lasts 30 days (open-guest-pass.ts: the guest plan's durationDays); once she buys a plan the pass ends the day before it
// starts (prisma-start-date-allocation.ts), so C12k3 ends on dom 29 nov.
const invitadaLibre = miPlan([invitada({ title: 'Tu clase gratis de invitada', note: 'Úsala antes del vie 25 dic' }), detalles([['Empezó', 'jue 26 nov'], ['Vence', 'vie 25 dic']]), comprar()]);
const invitadaUsada = miPlan([invitada({ title: 'Clase de invitada usada', note: 'mié 25, 10:00', icon: 'clock' }), detalles([['Empezó', 'lun 23 nov'], ['Vence', 'mar 22 dic']]), comprar()]);
// With a plan bought, that plan takes the card; the notice says it is paid; no renewing, no freezing, no purchase.
const invitadaConPlan = miPlan([invitada({ ey: 'Tu plan · Trimestral 36 clases', title: 'Empieza el lun 30 nov', note: 'Tu clase de invitada ya se usó.', icon: 'info' }), siguiente('lun 30 nov'),
  detalles([['Empezó', 'lun 23 nov'], ['Vence', 'dom 29 nov'], ['Siguiente plan', 'lun 30 nov']])]);

// --- Por vencer con el siguiente ya pagado: the plan ends sáb 28 nov ---
// The status reads «Por vencer»; a paid next plan hides «Renovar mi plan»; a 90-day plan keeps «Tu plan».
const POR_VENCER = { name: 'Trimestral 36 clases', pill: 'Por vencer', n: 6, of: 36, line: 'Vence el sáb 28 nov' };
const conSiguiente = (next, why) => miPlan([planHero(POR_VENCER), siguiente(next), detalles([['Empezó', 'lun 31 ago'], ['Vence', 'sáb 28 nov'], ['Siguiente plan', next]]), tuPlan({ why })]);

// --- Plan de menos de 90 días: no «Tu plan» (canRequestFreeze is false); «8 clases» from mar 17 nov to mié 16 dic ---
const corto = miPlan([planHero({ name: '8 clases', pill: 'Activo', n: 6, of: 8, line: 'Vence el mié 16 dic' }), renovar('Eliges cuándo empieza el nuevo: entre el jue 17 dic y el mié 13 ene.'), detalles([['Empezó', 'mar 17 nov'], ['Vence', 'mié 16 dic']])]);

module.exports = [
  board('C12-mi-plan.dc.html', 'C12 · Mi plan · activo', miPlan(activo())),
  board('C12l-mi-plan-cargando.dc.html', 'C12l · Mi plan · cargando', cargando, ['CP-C-34']),
  board('C12l2-mi-plan-error.dc.html', 'C12l2 · Mi plan · error al cargar', error, ['CP-C-35']),
  board('C12r-mi-plan-renovacion-con-descuento.dc.html', 'C12r · Mi plan · renovar manteniendo el descuento (plazo: fin del plan + 7 días de gracia + 1)', miPlan(activo({ renew: 'Renueva antes del jue 4 mar y mantienes tu 15 % de descuento.' })), ['CP-C-36']),
  board('C12m-mi-plan-plan-de-menos-de-90-dias.dc.html', 'C12m · Mi plan · plan de menos de 90 días, sin «Tu plan»', corto, ['CP-C-37']),
  board('C12a-mi-plan-sin-plan.dc.html', 'C12a · Mi plan · sin plan', sinPlan),
  board('C12b-mi-plan-vencido.dc.html', 'C12b · Mi plan · vencido', vencidoPlan()),
  board('C12b2-mi-plan-vencido-sin-precio.dc.html', 'C12b2 · Mi plan · vencido o invitada, sin el precio más bajo del estudio', vencidoPlan('Puedes pagar en el estudio o desde la app.'), ['CP-C-38']),
  board('C12k-mi-plan-clase-de-invitada.dc.html', 'C12k · Mi plan · clase gratis de invitada', invitadaLibre),
  board('C12k2-mi-plan-invitada-usada.dc.html', 'C12k2 · Mi plan · clase de invitada usada, sin plan', invitadaUsada, ['CP-C-39']),
  board('C12k3-mi-plan-invitada-usada-con-plan.dc.html', 'C12k3 · Mi plan · clase de invitada usada y un plan ya pagado', invitadaConPlan, ['CP-C-40']),
  board('C12n-mi-plan-siguiente-pagado.dc.html', 'C12n · Mi plan · por vencer con el siguiente ya pagado', conSiguiente('lun 7 dic')),
  board('C12h-mi-plan-no-se-puede-congelar.dc.html', 'C12h · Mi plan · congelar no disponible: el siguiente empieza al día siguiente', conSiguiente('dom 29 nov', 'Tu plan siguiente empieza el dom 29 nov, al día siguiente de que vence este: ya no se puede congelar.')),
  board('C12h2-mi-plan-congelar-no-disponible-fin-del-plan.dc.html', 'C12h2 · Mi plan · «Congelar plan» apagado por el fin del plan', miPlan(activo({ hero: { pill: 'Por vencer', n: 2, line: 'Vence el jue 26 nov' }, renew: 'Eliges cuándo empieza el nuevo: entre el vie 27 nov y el jue 24 dic.', rows: [['Empezó', 'sáb 29 ago'], ['Vence', 'jue 26 nov']], tuPlan: { why: 'Tu plan vence el jue 26 nov: el congelamiento tiene que terminar ese día o antes.' } })), ['CP-C-47']),
];
