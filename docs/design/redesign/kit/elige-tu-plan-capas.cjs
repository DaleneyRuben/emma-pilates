// «Elige tu plan» as approved on 2026-12-24 («capas»): the friend on her circle, the big title and one layer per plan.
// Redraws every C08* and 08T* board and adds the approved cases without one. The sheets over the screen stay as each
// board has them, and so do its links. It may run again: the result is the same.
// Usage: node elige-tu-plan-capas.cjs [design folder]   (the drawing comes from the apps' own copy, assets/ill/friend.png)
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || path.join(__dirname, '../../../../design');
const [PHONE, TABLET] = ['client/phone', 'client/tablet'];
const once = (s, re, from) => {
  const all = [...s.matchAll(new RegExp(re.source, 'g'))];
  if (all.length !== 1) throw new Error(`${from} has ${all.length} times ${re}`);
  return all[0];
};

// ── Pieces
const n = (x) => +x.toFixed(2);
const type = (size, weight = 400, line = 1.3, family = "'Fira Sans',sans-serif") => `font-family:${family};font-size:${n(size)}px;font-weight:${weight};line-height:${line}`;
const CRIMSON = "'Crimson Pro',serif";
const TITLE = 'Oranienbaum,serif';
const icon = (d, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;display:block">${d}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  alert: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.200v.3"/>',
};
const bs = (x) => `Bs ${String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '.')}`;

// ── The app's own ground (packages/mobile-core/src/ui/ground.tsx): both blobs and the branch, the same on every board.
const GROUND = 'radial-gradient(74% 24% at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(84% 26% at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%)';
/** The branch top right, [scale, top, right]; smaller where the drawing needs the room. It stays put while the screen scrolls. */
const branch = ([scale, top, right]) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rama-app" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.7843 0 0 0 0 0.6275 0 0 0 0 0.6157 0 0 0 1 0"/></filter></svg><img src="ill/rama.png" alt="" style="position:absolute;right:${right}px;top:${top}px;width:${+(112 * scale).toFixed(1)}px;opacity:.9;pointer-events:none;filter:url(#rama-app)" data-c="rama">`;

// ── Measures in points from the top of the screen (medidas.md). `top` is where the offer and the durations start.
const SIZES = {
  phone: { w: 390, h: 844, back: 62, px: 24, title: [112, 52], soon: 33, friend: [372, 18, 120], branch: [0.62, 34, -12], top: 341, foot: 34 },
  narrow: { w: 320, h: 568, back: 22, px: 16, title: [68, 40], soon: 27, friend: [256, 64, 80], branch: [0.42, 14, -8], top: 230, foot: 16, narrow: true },
  tablet: { w: 834, h: 1194, back: 34, px: 56, title: [112, 92], soon: 62, friend: [720, 114, 150], branch: [0.9, 30, -18], top: 579, foot: 24, big: true },
  android: { w: 800, h: 1280, back: 34, px: 56, title: [112, 92], soon: 62, friend: [690, 110, 146], branch: [0.9, 30, -18], top: 557, foot: 24, big: true },
  wide: { w: 1194, h: 834, back: 34, px: 40, title: [108, 80], soon: 42, friend: [530, 30, 392], branch: [1.3, 39, -26], top: 46, foot: 24, big: true, panel: 590 },
};
SIZES.large = { ...SIZES.phone, scale: 1.5 };

// ── What each board shows. A plan is [classes, price, tag, times a week].
const MONTHLY = [[4, 290, '', 1], [8, 590, 'Ideal para empezar', 2], [12, 820, '', 3]];
const QUARTERLY = [[24, 1590, '', 3], [36, 2190, 'Mejor precio', 4]];
const FIVE = [...MONTHLY, [16, 1040, '', 4], [20, 1190, 'Mejor precio', 5]];
const TWO_TAGS = [MONTHLY[0], MONTHLY[1], [12, 820, 'Mejor precio', 3]];
const OFFER = 'Oferta por tiempo limitado · 15 % en tu plan';
const FIRST = { plans: MONTHLY, offer: OFFER };
const RENEW = { plans: QUARTERLY, offer: OFFER, tab: 2 };
const WHAT = [
  ['Reformer, Mat, Barre, Prenatal y 60+', 'Clases en grupos pequeños.', '<circle cx="13" cy="4.5" r="1.8"/><path d="M8 21l3-6 3 2v5M10 10l3-3 4 3h3M7 12l3-2"/>'],
  ['Nutricionista', 'Evaluación nutricional en el estudio.', '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l8-8"/>'],
  ['Achumani', 'Av. García Lanza esquina calle 9, edificio Dcoral', '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/>'],
];

// ── The colour of each layer: light by its place; cacao with a tag, unless the layer above is cacao already.
const LIGHT = ['#EFE1DD', '#DABDB8', '#E4D9CE'];
// The last layer lets the ground's lower blob through under its text.
const LAST = 'linear-gradient(#FAF7F2 34px,rgba(250,247,242,0) 74px)';
function grounds(plans) {
  let above = '';
  return plans.map(([, , tag], i) => (above = tag && above !== '#93615D' ? '#93615D' : LIGHT[i % 3]));
}

/** One layer: full width, only its top corners round, over the foot of the one above. */
const layer = (m, ground, body, { attrs = '', style = '', el = 'div' } = {}) => {
  const [radius, over, above, below, least] = m.big ? [40, 36, 20, 56, 150] : [32, 28, 14, 42, 114];
  return `<${el} style="position:relative;display:flex;flex-direction:column;gap:${m.big ? 5 : m.scale ? 4 : 3}px;box-sizing:border-box;min-height:${least}px;margin-top:-${over}px;padding:${above}px ${m.px}px ${below}px;border-radius:${radius}px ${radius}px 0 0;background:${ground};color:${ground === '#93615D' ? '#FFFFFF' : '#4A4A4A'};text-decoration:none;${style}" ${attrs}>${body}</${el}>`;
};
const arrow = (m, top) => `<span style="position:absolute;right:${m.big ? 28 : m.narrow ? 12 : 20}px;top:${top};transform:translateY(-50%)" aria-hidden="true">${icon(I.next, m.big ? 20 : 18)}</span>`;

function plan(m, [classes, price, tag, week], ground, offer) {
  const k = m.scale || 1;
  const grow = Math.min(k, 1.25);
  const now = offer ? price * 0.85 : price;
  const small = (m.big ? 16 : 14) * k;
  const cacao = ground === '#93615D';
  const line = (body, first) => `<span style="display:flex;justify-content:space-between;align-items:baseline;gap:${m.narrow ? 6 : 8}px;margin-right:${m.big ? 16 : m.narrow ? (first ? 18 : 0) : 24}px">${body}</span>`;
  const name = `<span style="${type((m.big ? 42 : m.narrow ? 31 : 34) * grow, 400, 1.05, TITLE)};white-space:nowrap">${classes} clases</span>`;
  const cost = `<span style="flex:1;display:flex;flex-wrap:wrap;justify-content:${k > 1.2 ? 'flex-start' : 'flex-end'};align-items:baseline;column-gap:7px;white-space:nowrap">${offer ? `<span style="${type(small)};text-decoration:line-through">${bs(price)}</span>` : ''}<span style="${type((m.big ? 29 : 24) * grow, 600, 1.1, CRIMSON)}">${bs(now)}</span></span>`;
  const advice = `<span style="${type(small)}">Recomendado: ${week} por semana</span>`;
  const each = `<span style="${type(small)};white-space:nowrap">${bs(now / classes)} por clase</span>`;
  const head = tag ? `<span style="${type(small, 600, 1.25)};color:${cacao ? '#FFFFFF' : '#6A4643'}" data-c="etiqueta">${tag}</span>` : '';
  const lines = k > 1.2 ? [name, cost, each, advice].join('') : line(name + cost, true) + line(advice + each);
  const top = m.narrow ? (tag ? '51px' : '31px') : `calc(50% - ${m.big ? 18 : 14}px)`;
  return layer(m, ground, head + lines + arrow(m, top), { el: 'a', attrs: `href="C09-detalle-del-plan.dc.html" data-c="${tag ? 'plan-destacado' : 'plan'}"` });
}

const tryOut = (m) => {
  const k = m.scale || 1;
  return layer(m, LAST, `<span style="${type((m.big ? 18 : 16) * k, 600)}">¿Solo quieres probar?</span><span style="${type((m.big ? 16 : 14) * k)}">Clase suelta · Bs 80 · 30 días</span>${arrow(m, m.big ? '52px' : '42px')}`, {
    el: 'a', attrs: 'href="C09-detalle-del-plan.dc.html" data-c="clase-suelta"', style: `gap:0;min-height:${m.big ? 100 : 84}px;padding-top:${m.big ? 28 : 20}px;padding-bottom:12px`,
  });
};
const block = (m, body) => `<div style="position:relative;box-sizing:border-box;padding:12px ${m.px - 4}px ${m.big ? 54 : 42}px">${body}</div>`;
const bar = (w, h, ground = 'rgba(255,253,250,.62)', more = '') => `<span style="display:block;width:${w};height:${h}px;border-radius:8px;background:${ground};${more}" aria-hidden="true"></span>`;
const column = (m) => (m.big ? 'width:100%;max-width:460px;margin:0 auto;' : 'width:100%;');
const button = (m, text, href) => `<${href ? `a href="${href}"` : 'button type="button"'} style="${column(m)}display:flex;align-items:center;justify-content:center;min-height:56px;padding:4px 6px;box-sizing:border-box;border:0;border-radius:18px;background:#93615D;color:#FFFFFF;text-align:center;text-decoration:none;cursor:pointer" data-c="boton-solido"><span style="${type(19, 700, 1.2)}">${text}</span></${href ? 'a' : 'button'}>`;

function plans(m, o) {
  const k = m.scale || 1;
  const offer = o.offer && (m.narrow || k > 1.2) ? o.offer.replace(' · ', '<br>') : o.offer;
  const tabs = ['Mensual', 'Bimestral', 'Trimestral'].map((t, i) => `<a style="flex:1;display:flex;align-items:center;justify-content:center;min-height:${m.big ? 46 : 40}px;border-radius:999px;text-decoration:none;${i === (o.tab || 0) ? 'background:#93615D;color:#FFFFFF' : 'color:#4A4A4A'}" href="#"><span style="${type((m.big ? 17 : 15) * Math.min(k, 1.25), 600, 1.2)}">${t}</span></a>`).join('');
  const ground = grounds(o.plans);
  return block(m, `${offer ? `<p style="${type((m.big ? 17 : 15) * k, 500, 1.35)};margin:0 0 ${m.big ? 16 : 14}px;text-align:center;text-wrap:balance" data-c="oferta">${offer}</p>` : ''}<div style="display:flex;background:#FFFDFA;border-radius:999px;padding:4px" data-c="selector">${tabs}</div>`)
    + o.plans.map((p, i) => plan(m, p, ground[i], offer)).join('') + tryOut(m);
}

function loading(m) {
  const row = (body, top) => `<span style="display:flex;justify-content:space-between;align-items:center;margin-top:${top}px">${body}</span>`;
  const layers = LIGHT.map((g) => layer(m, g, row(bar('118px', 28) + bar('84px', 22), 0) + row(bar('170px', 13) + bar('92px', 13), 6))).join('');
  return `<div role="status" aria-label="Cargando planes" data-c="cargando">${block(m, `${bar('70%', 16, '#EFE1DD', `margin:3px auto ${m.big ? 18 : 15}px`)}${bar('100%', m.big ? 54 : 48, '#EFE1DD', 'border-radius:999px')}`)}${layers}${layer(m, LAST, '', { style: `min-height:${m.big ? 100 : 84}px` })}</div>`;
}

const notice = (m, body, more) => `<div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:12px;padding:36px 24px;background:#FAF7F2;text-align:center;${more}</div>`.replace('</div>', `${body}</div>`);
const failed = (m) => notice(m, `<span style="width:64px;height:64px;border-radius:32px;background:#FFFDFA;display:flex;align-items:center;justify-content:center">${icon(I.alert, 26)}</span><span style="${type(16)}">No pudimos cargar los planes.</span><div style="align-self:stretch;margin-top:8px">${button(m, 'Reintentar')}</div>`, 'color:#A04640" data-c="error" role="alert">');
const empty = (m) => notice(m, `<span style="${type(16)}">Por ahora no hay planes disponibles.</span>`, 'color:#4A4A4A" data-c="vacio">');

function soon(m, o, href) {
  const rows = WHAT.map(([title, text, d], i) => layer(m, LIGHT[i], `<span style="width:40px;height:40px;border-radius:20px;background:#FFFDFA;display:flex;align-items:center;justify-content:center;flex-shrink:0">${icon(d, m.big ? 24 : 20)}</span><span style="flex:1;min-width:0"><span style="${type(m.big ? 18 : 15, 600)};display:block">${title}</span><span style="${type(m.big ? 16 : 14, 400, 1.35)};display:block;margin-top:2px;text-wrap:balance">${text}</span></span>`, { attrs: 'data-c="fila"', style: `flex-direction:row;align-items:center;gap:12px;min-height:${m.big ? 150 : 0}px` })).join('');
  const end = o.soon === 'told'
    ? `<div style="${column(m)}display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;min-height:56px;padding:8px 14px;border-radius:18px;background:#FFFDFA" data-c="aviso">${icon(I.check, 18)}<span style="${type(14)}">Te avisaremos cuando empiece la preventa.</span></div>`
    : button(m, 'Avísame cuando empiece la preventa', href);
  return block(m, `<p style="${type(m.big ? 18 : 16, 400, 1.35)};margin:0 0 4px;text-align:center">Esto es lo que vas a encontrar:</p>`) + rows
    + layer(m, LAST, end, { style: `min-height:${m.big ? 100 : 84}px;padding-top:${m.big ? 28 : 20}px;padding-bottom:12px` });
}

function screen(m, o, home, label, href) {
  const [fw, fx, fy] = m.friend;
  // The circle stands behind her back, clear of the title and the branch; a little smaller beside the longer title.
  const less = o.soon && !m.big ? [18, 8] : [0, 0];
  const [size, left, top] = [Math.round(fw * 0.58) - less[0], Math.round(fx + fw * 0.4624) + less[0], Math.round(fy + fw * 0.016) + less[1]];
  const k = m.scale || 1;
  const title = o.soon ? 'Muy pronto<br>abrimos<br>Emma Pilates<br>Studio' : 'Elige<br>tu plan';
  const hero = `<div style="position:absolute;left:${left}px;top:${top}px;width:${size}px;height:${size}px;border-radius:50%;background:linear-gradient(200deg,#C8A09D,#DABDB8 60%,#EFE1DD)" data-c="circulo" aria-hidden="true"></div><img src="ill/friend.png" alt="" style="position:absolute;left:${fx}px;top:${fy}px;width:${fw}px;height:${n((fw * 910) / 1480)}px" data-c="amiga"><h1 style="${type(o.soon ? m.soon : m.title[1] * Math.min(k, 1.1), 400, o.soon ? 1.1 : 1.04, TITLE)};position:absolute;left:${m.panel ? 56 : m.px}px;top:${m.title[0]}px;margin:0;letter-spacing:-.01em">${title}</h1>`;
  const back = `<a style="position:absolute;left:${m.big ? 32 : 16}px;top:${m.back}px;display:inline-flex;align-items:center;gap:8px;min-height:44px;color:#4A4A4A;text-decoration:none" data-c="encabezado" href="${home}"><span style="width:36px;height:36px;border-radius:18px;background:#FFFDFA;display:inline-flex;align-items:center;justify-content:center">${icon(I.back, 18)}</span><span style="${type(14 * k, 500, 1.4)}">${label}</span></a>`;
  const body = `${{ loading, failed, empty }[o.state]?.(m) ?? (o.soon ? soon(m, o, href) : plans(m, o))}<div style="height:${m.foot}px"></div>`;
  if (m.panel) return `${branch(m.branch)}${hero}<div style="position:absolute;left:${m.panel}px;top:0;right:0;bottom:0;overflow:hidden;box-sizing:border-box;padding-top:${m.top}px" data-c="panel">${body}</div>${back}`;
  // `end`: the same screen scrolled to its last layer.
  return `${branch(m.branch)}<div style="position:absolute;left:0;right:0;${o.end ? 'bottom:0' : 'top:0'}">${hero}${back}<div style="position:relative;padding-top:${m.top}px;pointer-events:none"><div style="pointer-events:auto">${body}</div></div></div>`;
}

// ── The boards: [id, the board it starts from, title (null: it keeps its own), size, what it shows]
const T = 'Elige tu plan';
const LEFT = '¡Quedan solo 7 lugares con 15 % de descuento!';
const ONE = '¡Queda solo 1 lugar con 15 % de descuento!';
const C08 = 'C08-elige-tu-plan';
const C08M = 'C08m-elige-tu-plan';
const T08 = '08T Elegir Plan (Tablet)';
const T08M = '08Tm-elige-tu-plan';
const phone = [
  [C08, null, null, 'phone', FIRST],
  ['C08b-elige-tu-plan-pocos-lugares', null, null, 'phone', { ...FIRST, offer: LEFT }],
  ['C08b2-elige-tu-plan-queda-un-lugar', null, null, 'phone', { ...FIRST, offer: ONE }],
  ['C08c-elige-tu-plan-estilo-a', null, `C08c · ${T} · clienta nueva, abre en Mensual`, 'phone', FIRST],
  ['C08c2-elige-tu-plan-trimestral', null, null, 'phone', RENEW],
  [C08M, null, null, 'phone', { soon: true }],
  ['C08m2-elige-tu-plan-te-avisaremos', null, null, 'phone', { soon: 'told' }],
  ['C08m3-elige-tu-plan-agrega-tu-celular', null, null, 'phone', { soon: true }],
  ['C08m4-elige-tu-plan-permiso-notificaciones', null, null, 'phone', { soon: true }],
  ['C08r-elige-tu-plan-renovar', null, null, 'phone', RENEW],
  ['C08r2-elige-tu-plan-renovar-sin-descuento', null, null, 'phone', { ...RENEW, offer: '' }],
  ['C08x-elige-tu-plan-cargando-vacio-error', null, null, 'phone', { state: 'loading' }],
  ['C08x2-elige-tu-plan-sin-planes', null, null, 'phone', { state: 'empty' }],
  ['C08x3-elige-tu-plan-error', null, null, 'phone', { state: 'failed' }],
  ['C08n-un-solo-plan', C08, `C08n · ${T} · un solo plan`, 'phone', { ...FIRST, plans: [MONTHLY[1]] }],
  ['C08n2-cinco-planes', C08, `C08n2 · ${T} · cinco planes`, 'phone', { ...FIRST, plans: FIVE }],
  ['C08n3-cinco-planes-abajo', C08, `C08n3 · ${T} · cinco planes, al deslizar`, 'phone', { ...FIRST, plans: FIVE, end: true }],
  ['C08n4-dos-etiquetas-seguidas', C08, `C08n4 · ${T} · dos etiquetas seguidas`, 'phone', { ...FIRST, plans: TWO_TAGS }],
  ['C08z-elige-tu-plan-320', C08, `C08z · ${T} · celular de 320 puntos`, 'narrow', FIRST],
  ['C08z2-elige-tu-plan-letra-grande', C08, `C08z2 · ${T} · letra grande (1,5)`, 'large', FIRST],
  ['C08z3-elige-tu-plan-letra-grande-abajo', C08, `C08z3 · ${T} · letra grande (1,5), al deslizar`, 'large', { ...FIRST, end: true }],
  ['C08z4-muy-pronto-320', C08M, 'C08z4 · Muy pronto abrimos · celular de 320 puntos', 'narrow', { soon: true }],
];
const SHAPES = [['', 'tablet'], ['-horizontal', 'wide'], ['-android', 'android']];
const tablet = [
  [T08, null, null, 'tablet', FIRST],
  ['08Tb-elige-tu-plan-pocos-lugares', null, null, 'tablet', { ...FIRST, offer: LEFT }],
  ['08Tb2-elige-tu-plan-queda-un-lugar', null, null, 'tablet', { ...FIRST, offer: ONE }],
  ['08Tc-elige-tu-plan-estilo-a', null, `08Tc · ${T} · clienta nueva: abre en Mensual`, 'tablet', FIRST],
  ['08Tc2-elige-tu-plan-trimestral', null, null, 'tablet', RENEW],
  ...[[T08M, true], ['08Tm2-elige-tu-plan-te-avisaremos', 'told'], ['08Tm3-elige-tu-plan-agrega-tu-celular', true], ['08Tm4-elige-tu-plan-permiso-notificaciones', true]]
    .flatMap(([id, is]) => SHAPES.map(([end, size]) => [id + end, null, null, size, { soon: is }])),
  ['08Tr-elige-tu-plan-renovar', null, null, 'tablet', RENEW],
  ['08Tr2-elige-tu-plan-renovar-sin-descuento', null, null, 'tablet', { ...RENEW, offer: '' }],
  ['08Tv-elige-tu-plan-horizontal', T08, `08Tv · ${T} · horizontal`, 'wide', FIRST],
  ['08Tv-elige-tu-plan-android', T08, `08Tv · ${T} · tableta Android`, 'android', FIRST],
  ['08Tn-cinco-planes', T08, `08Tn · ${T} · cinco planes`, 'tablet', { ...FIRST, plans: FIVE }],
  ['08Tn-cinco-planes-horizontal', T08, `08Tn · ${T} · cinco planes, horizontal`, 'wide', { ...FIRST, plans: FIVE }],
  ['08Tx-elige-tu-plan-cargando', T08, `08Tx · ${T} · cargando`, 'tablet', { state: 'loading' }],
  ['08Tx3-elige-tu-plan-error', T08, `08Tx3 · ${T} · error al cargar`, 'tablet', { state: 'failed' }],
];

const SCREEN = /<div style="width:\d+px;height:\d+px;position:relative;overflow:hidden;[^"]*" data-c="pantalla"[^>]*>/;
const HOME = /data-c="encabezado"[\s\S]*?href="([^"]*)"[\s\S]*?<span[^>]*>(Inicio|Mi plan)<\/span>/;
const VEIL = '<div style="position:absolute;inset:0;background:rgba(74,74,74,.5)" data-c="velo">';

function draw(d, [id, base, title, size, o]) {
  const from = `${d}/${base || id}`;
  const m = SIZES[size];
  const s = fs.readFileSync(path.join(dir, `${from}.dc.html`), 'utf8');
  const open = once(s, SCREEN, from);
  const start = open.index + open[0].length;
  const close = s.indexOf('</div>\n</x-dc>', start);
  if (close < 0) throw new Error(`${from}: the screen's end is not there`);
  const veil = s.indexOf(VEIL, start);
  const [, home, label] = once(s, HOME, from);
  const next = d === PHONE ? 'C08m3-elige-tu-plan-agrega-tu-celular' : `08Tm3-elige-tu-plan-agrega-tu-celular${{ wide: '-horizontal', android: '-android' }[size] || ''}`;
  const tag = open[0]
    .replace(/width:\d+px;height:\d+px/, `width:${m.w}px;height:${m.h}px`)
    .replace(/background-image:.*?;font-family|font-family/, `background-image:${GROUND};font-family`);
  const out = s.slice(0, open.index) + tag + screen(m, o, home, label, `${next}.dc.html`) + s.slice(veil < 0 ? close : veil);
  const name = title || once(s, /<title>([^<]*)<\/title>/, from)[1];
  const html = out.replace(/<title>[^<]*<\/title>/, () => `<title>${name}</title>`).replace(/"\$preview":\{"width":\d+,"height":\d+\}/, `"$preview":{"width":${m.w},"height":${m.h}}`);
  return { f: `${id}.dc.html`, title: title && name, w: m.w, h: m.h, html };
}

// Every board is worked out before any is written.
const out = [[PHONE, phone], [TABLET, tablet]].map(([d, boards]) => [d, boards.map((b) => draw(d, b))]);
const picture = fs.readFileSync(path.join(__dirname, '../../../../packages/mobile-core/assets/ill/friend.png'));
// Every folder of boards carries the pictures its boards load.
for (const d of ['system', PHONE, TABLET]) fs.writeFileSync(path.join(dir, d, 'ill/friend.png'), picture);

for (const [d, boards] of out) {
  const sheet = path.join(dir, d, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(sheet, 'utf8'));
  const bottom = Math.max(...Object.values(canvas.boards).map((b) => b.y + b.h));
  let x = 0;
  for (const { f, title, w, h, html } of boards) {
    fs.writeFileSync(path.join(dir, d, f), html);
    if (canvas.boards[f]) { Object.assign(canvas.boards[f], title ? { w, h, title } : { w, h }); continue; }
    canvas.notes['n-elige-tu-plan-capas'] ??= { x: 0, y: bottom + 200, text: 'Elige tu plan · tableros nuevos', kind: 'title1', maxW: 3000 };
    canvas.boards[f] = { x, y: bottom + 480, w, h, title };
    canvas.order.push(f);
    x += w + 80;
  }
  fs.writeFileSync(sheet, `${JSON.stringify(canvas, null, 1)}\n`);
}
console.log(out.map(([d, b]) => `${d}: ${b.length}`).join(', '));
