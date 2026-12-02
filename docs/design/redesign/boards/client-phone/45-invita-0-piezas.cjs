// Shared pieces of «Invita a una amiga» (apps/client-mobile/src/payments: referrals-screen.tsx, referral-code-card.tsx, referral-parts.tsx;
// packages/mobile-core/src/acquisition: shareable-referral-code-card.tsx, own-referral-code.tsx, referral-code-sheet.tsx). No boards here.
// The screen is not a task route (navigation.tsx): it opens over Inicio with the tab bar in view, back control «Inicio».
// Her code is the main card (the code's 600 hero): the code with its copy control, «Compartir tu código» as the card's white button,
// and «Editar código» (or the date she may change it again) under it. The card carries no illustration: the copy control holds its
// right side next to the code and a figure would cross it.
// «Tus invitadas» lists her own invited friends by name and initial: the owner decided on 2026-12-01 that rule 34 does not apply to
// them (they are people she invited), so the list is drawn (C16s, C16h2 and their tablet versions).
// Sample: Gilian's code GILIAN; today vie 27 nov 2026, so a change today waits 30 days, until dom 27 dic.
const K = require('./30-planes-0-piezas.cjs');
const M = require('./25-mis-reservas-0-piezas.cjs');
const { P, S, C, RADIO, h, tx, icon, screen } = K;

const tabs = P.TABS.client;
const L = { inicio: 'C02-inicio-con-plan.dc.html', invita: 'C16-invita-a-una-amiga.dc.html', editar: 'C16c-editar-codigo.dc.html', confirmar: 'C16e-confirmar-codigo.dc.html',
  actualizado: 'C16f-codigo-actualizado.dc.html', compartir: 'C16g-compartir-enlace.dc.html', copiado: 'C16k-codigo-copiado.dc.html', planes: 'C08-elige-tu-plan.dc.html' };
const board = K.board;
const CODE = 'GILIAN';

const pantalla = (body, o = {}) => screen({ tabs, on: 0, deco: 'none', bg: K.BG, gap: o.gap ?? 10, over: o.over, body: [P.title('Invita a una amiga', { back: 'Inicio', href: L.inicio }), body] });

// The code card. o: { code, wait } — `wait` replaces «Editar código» with the line of the 30 days.
const copiar = h('a', { style: `width:44px;height:44px;border-radius:12px;border:1.5px solid ${C.blanco};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.blanco}`, href: L.copiado, 'aria-label': 'Copiar código' }, icon('copy', 20));
const HERO = (kids) => h('div', { style: `${P.HERO}background-image:none;padding:20px 20px 12px;display:flex;flex-direction:column;gap:12px`, 'data-c': 'tarjeta-principal' }, kids);
const codigo = (o = {}) => HERO([tx('etiqueta', 'Tu código'), h('div', 'display:flex;align-items:center;gap:12px', tx('cifra-grande', o.code || CODE, 'flex:1;min-width:0;white-space:nowrap'), copiar),
  P.btn('Compartir tu código', { kind: 'white', icon: 'share', href: L.compartir }),
  h('div', 'display:flex;justify-content:center;min-height:44px;align-items:center', o.wait ? tx('secundario', `Podrás cambiarlo de nuevo el ${o.wait}`) : h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 8px;color:${C.blanco}`, href: L.editar }, tx('enlace', 'Editar código')))]);
// Without a paid Plan the code does not work yet: it says so and offers the Plans instead of sharing (C16h).
const inactivo = HERO([tx('etiqueta', 'Tu código'), tx('cifra-grande', CODE), tx('cuerpo', 'Se activa cuando compres un plan.'), h('div', 'margin-bottom:8px', P.btn('Comprar un plan', { kind: 'white', href: L.planes }))]);

const como = () => [P.sec('Cómo funciona'), P.card([h('div', 'display:flex;flex-direction:column;gap:8px', ['1. Compartes tu código.', '2. Tu amiga toma una clase gratis.', '3. Si compra su primer plan, tú ganas una clase.'].map((t) => tx('cuerpo', t))),
  tx('secundario', 'Puedes invitar a una amiga por mes.')], 'padding:14px 16px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'como-funciona' })];
// «Tus invitadas» shows whenever the code is active (referrals-screen.tsx): with nobody invited, the code's quiet sentence on a white
// card; the next step is the share button above it. With friends invited, `invitadas()` draws the list (owner's decision 2).
const sinInvitadas = () => [P.sec('Tus invitadas'), P.card(tx('cuerpo', 'Aún no invitaste a nadie. Cuando una amiga use tu código, la verás aquí.'), 'padding:14px 16px', { 'data-c': 'vacio' })];

// ReferredList (referral-parts.tsx): one white card, a row per friend: her initial on a 36 pt disc, the name with the invitation's
// status at the end, and the next step (or «No recibió la clase gratis.») under them. One friend a month, August to November.
const AMIGAS = {
  sofia: ['Sofía G.', 'Compró su plan', 'Ganaste 1 clase. Ya está en tu plan.'],
  carla: ['Carla M.', 'Clase reservada', 'Si compra su primer plan, ganas una clase.'],
  paola: ['Paola V.', 'Registrada', 'No recibió la clase gratis.'],
  valeria: ['Valeria T.', 'Registrada', 'Todavía no reservó su clase gratis.'],
};
const amiga = ([name, status, next]) => h('div', { style: 'display:flex;align-items:center;gap:12px;min-height:56px;padding:10px 16px', 'data-c': 'fila' },
  h('span', { style: `width:36px;height:36px;border-radius:18px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, 'aria-hidden': 'true' }, tx('compacto-600', name[0])),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', h('span', 'display:flex;align-items:baseline;justify-content:space-between;gap:8px', tx('titulo-fila', name), tx('secundario', status, 'white-space:nowrap')), tx('secundario', next)));
const invitadas = (list = ['sofia', 'carla', 'paola']) => [P.sec('Tus invitadas'), P.card(list.map((k, i) => [i ? h('div', `height:1px;background:${C.r100};margin:0 16px`) : '', amiga(AMIGAS[k])]), 'overflow:hidden;padding:0', { 'data-c': 'invitadas' })];

// The one-line notice (BrandToast without its note) over the tab bar.
const aviso = (title) => M.toast(title).replace(M.L.reservas, L.invita);

// --- «Editar tu código» (ReferralCodeSheet) ---------------------------------------------------------------------------------
// The status under the field (StatusLine): only «Disponible» carries an icon, the check; every other status is the line alone.
const estado = (text, ok) => h('div', { style: 'display:flex;align-items:center;gap:6px', 'aria-live': 'polite' }, ok && icon('check', 16), tx('secundario', text));
// hoja({ value, status, ok, on }) — `on` keeps «Guardar código» on (available, or a save that failed).
const hoja = (o) => S.sheet({ title: 'Editar tu código', body: [h('div', 'display:flex;flex-direction:column;gap:8px', S.field({ label: 'Tu nuevo código', value: o.value, focus: true }), o.status && estado(o.status, o.ok)),
  tx('secundario', 'Usa de 3 a 20 letras, números o guiones. Puedes cambiarlo una vez cada 30 días.', 'text-align:center')],
actions: [P.btn('Guardar código', { kind: o.on ? 'solid' : 'off', href: o.on ? L.confirmar : undefined }), P.link('Cancelar', { href: L.invita })] });
// The confirmation opens inside the same sheet (C16e).
const confirmar = (code = 'GILI') => S.sheet({ title: `¿Cambiar tu código a ${code}?`, text: `Tu código anterior ${CODE} dejará de funcionar. Las amigas que ya se registraron con él siguen contando para ti.`,
  actions: [P.btn('Cambiar código', { href: L.actualizado }), P.link('Volver', { href: L.editar })] });

module.exports = [];
Object.assign(module.exports, { K, P, S, C, RADIO, h, tx, icon, screen, tabs, L, board, CODE, pantalla, codigo, inactivo, como, sinInvitadas, invitadas, AMIGAS, aviso, estado, hoja, confirmar });
