// Follow-up 356: «Invita a una amiga» as approved on 2026-12-24 («dos amigas»), and its new screen «Tus invitadas».
// Redraws every C16* and 16T* board: the ground, the back link, the friends, the code, the button. The tab bar, the sheets
// and the notices over the screen stay as each board has them. It may run again: the result is the same.
// Usage: node invita-dos-amigas.cjs [design folder]   (the drawing comes from the apps' own copy)
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || path.join(__dirname, '../../../../design');
const [PHONE, TABLET] = ['client/phone', 'client/tablet'];
const file = (id) => path.join(dir, `${id}.dc.html`);
const once = (s, re, from) => {
  const all = [...s.matchAll(new RegExp(re.source, 'g'))];
  if (all.length !== 1) throw new Error(`${from} has ${all.length} times ${re}`);
  return all[0];
};

// ── Pieces
const type = (size, weight = 400, line = 1.4, family = "'Fira Sans',sans-serif") => `font-family:${family};font-size:${+size.toFixed(2)}px;font-weight:${weight};line-height:${line}`;
const CRIMSON = "'Crimson Pro',serif";
const icon = (d, size, stroke = 1.7) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">${d}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  share: '<path d="M12 15V4M8 7.500L12 3.500l4 4M6 11v7.500a1.500 1.500 0 0 0 1.500 1.500h9a1.500 1.500 0 0 0 1.500-1.500V11"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M15.500 8.500V6.500a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  edit: '<path d="M4.500 19.500l1-4.200L16 4.800a1.800 1.800 0 0 1 2.500 0l.7.7a1.800 1.800 0 0 1 0 2.500L8.700 18.500z"/>',
};
const bone = (w, h, r) => `<span style="display:block;width:${w};height:${h}px;border-radius:${r}px;background:#EFE1DD;flex-shrink:0" aria-hidden="true"></span>`;
const DIVIDER = '<div style="height:1px;background:#DABDB8;margin:0"></div>';

// ── The app's own ground (packages/mobile-core/src/ui/ground.tsx): both blobs and the branch, the same on every board.
const GROUND = 'radial-gradient(74% 24% at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(84% 26% at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%)';
/** The branch top right, [scale, top, right]; smaller where the drawing needs the room. It stays put while the screen scrolls. */
const branch = ([scale, top, right]) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rama-app" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.7843 0 0 0 0 0.6275 0 0 0 0 0.6157 0 0 0 1 0"/></filter></svg><img src="ill/rama.png" alt="" style="position:absolute;right:${right}px;top:${top}px;width:${+(112 * scale).toFixed(1)}px;opacity:.9;pointer-events:none;filter:url(#rama-app)" data-c="rama">`;

// ── Measures in points from the top of the screen. `friends` is the width of the two together; the drawing is 2960 × 910.
const SIZES = {
  phone: { w: 390, h: 844, back: 62, px: 24, friends: 740, top: 124, branch: [1, 30, -20], h1: 44, gap: [22, 8, 20] },
  large: { w: 390, h: 844, back: 62, px: 24, friends: 542.6, top: 104, branch: [1, 30, -20], h1: 44, gap: [12, 8, 10], scale: 1.5 },
  narrow: { w: 320, h: 568, back: 22, px: 16, friends: 486.8, top: 58, branch: [0.7, 14, -14], h1: 36, gap: [10, 4, 12], narrow: true },
  tablet: { w: 834, h: 1194, back: 34, px: 32, friends: 1184, top: 110, branch: [1.3, 39, -26], h1: 68, gap: [36, 8, 30], column: 460 },
  wide: { w: 1194, h: 834, back: 34, px: 32, friends: 1019.6, top: 52, branch: [1.3, 39, -26], h1: 56, gap: [24, 8, 22], column: 460, oneLine: true },
};

const MONTH = {
  1: ['Tu próxima amiga', 'recibe 1 clase gratis.'],
  3: ['Tus próximas 3 amigas reciben', '1 clase gratis cada una.'],
  given: ['Ya regalaste tu clase gratis.', 'El próximo mes tienes otra.'],
  given3: ['Ya regalaste tus 3 clases gratis.', 'El próximo mes tienes más.'],
  noPlan: ['Con un plan, tu próxima amiga', 'recibe 1 clase gratis.'],
};

const back = (m, label, href) => `<a style="position:absolute;z-index:1;left:${m.column ? 32 : 16}px;top:${m.back}px;display:inline-flex;align-items:center;gap:8px;min-height:44px;color:#4A4A4A;text-decoration:none" href="${href}"><span style="width:36px;height:36px;border-radius:18px;background:#FFFDFA;display:inline-flex;align-items:center;justify-content:center">${icon(I.back, 18)}</span><span style="${type(14 * (m.scale || 1), 500)}">${label}</span></a>`;

function codeCard(m, o) {
  const k = m.scale || 1;
  const code = o.code || 'GILIAN';
  const stacked = k > 1.2 || code.length > 8;
  const size = (code.length > 14 ? 21 : code.length > 8 ? 26 : m.narrow ? 24 : 28) * k;
  const link = (d, text, href, label) => `<a style="display:inline-flex;align-items:center;gap:6px;min-height:44px;color:#6A4643;text-decoration:none" href="${href}" aria-label="${label}">${icon(d, 18 * k)}<span style="${type(14 * k, 600, 1.2)}">${text}</span></a>`;
  const side = o.noPlan
    ? `<span style="${type(14, 400, 1.3)};text-align:right">Se activa cuando<br>compres un plan.</span>`
    : `<span style="display:flex;align-items:center;justify-content:${stacked ? 'center' : 'flex-end'};gap:${stacked ? 32 : m.narrow ? 12 : 18}px">${link(I.copy, 'Copiar', 'C16k-codigo-copiado.dc.html', 'Copiar código')}${o.wait ? '' : link(I.edit, 'Editar', 'C16c-editar-codigo.dc.html', 'Editar código')}</span>`;
  const box = stacked ? 'flex-direction:column;align-items:stretch;text-align:center;padding:12px 16px 2px' : `align-items:center;justify-content:space-between;gap:12px;padding:0 ${m.narrow ? '12px 0 14px' : '16px 0 20px'}`;
  return `<div style="display:flex;${box};min-height:${m.narrow ? 52 : 58}px;box-sizing:border-box;border:1px solid #DABDB8;border-radius:18px;background:#FFFDFA" data-c="codigo"><span style="${type(size, 600, 1.1, CRIMSON)};letter-spacing:.04em;color:#6A4643;white-space:nowrap">${code}</span>${side}</div>`;
}

function main(m, o, href) {
  const k = m.scale || 1;
  const gap = m.narrow ? 8 : 10;
  // The circle stands behind both friends, clear of the back link and the branch.
  const [size, top] = [Math.round(m.friends * 0.2998), Math.round(m.top - m.friends * 0.0377)];
  const height = (m.friends * 910) / 2960;
  const line = MONTH[o.noPlan ? 'noPlan' : o.month || 1];
  const twoLines = !m.column && k === 1 && line.join(' ').length > 40;
  const button = o.noPlan ? ['', 'Comprar un plan', 'C08-elige-tu-plan.dc.html'] : [icon(I.share, 20 * k, 2), 'Compartir tu código', 'C16g-compartir-enlace.dc.html'];
  const row = o.noPlan && !o.friends ? '' : `<a style="display:flex;align-items:center;gap:8px;min-height:44px;color:#4A4A4A;text-decoration:none" href="${href.list}" data-c="tus-invitadas"><span style="${type(15 * k, 500)};flex:1">Tus invitadas</span>${o.friends ? `<span style="${type(15 * k, 500)}">${o.friends}</span>` : ''}${icon(I.next, 18)}</a>`;
  const loaded = () => [
    `<div style="display:flex;flex-direction:column;gap:${gap}px">${codeCard(m, o)}${o.wait ? `<span style="${type(14, 400, 1.35)};text-align:center;margin-bottom:2px">Podrás cambiarlo de nuevo el ${o.wait}</span>` : ''}`,
    `<a style="display:flex;align-items:center;justify-content:center;gap:10px;min-height:${m.narrow ? 50 : k > 1 ? 67 : 56}px;border-radius:18px;background:#93615D;color:#FFFFFF;text-decoration:none" href="${button[2]}" data-c="boton-solido">${button[0]}<span style="${type(19 * k, 700, 1.2)}">${button[1]}</span></a></div>`,
    `<span style="${type(15 * k)};display:block;text-align:center;text-wrap:balance;margin-top:10px" data-c="clase-gratis">${line.join(twoLines ? '<br>' : ' ')}</span>`,
    row,
  ].join('');
  const loading = () => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px" role="status" aria-label="Cargando invitaciones" data-c="cargando">${bone('100%', 58, 18)}${bone('100%', 56, 18)}${bone('70%', 14, 7)}</div>`;
  const body = o.loading ? loading() : o.error ? o.error : loaded();
  return [
    branch(m.branch),
    `<div style="position:absolute;left:${(m.w - size) / 2}px;top:${top}px;width:${size}px;height:${size}px;border-radius:50%;background:linear-gradient(200deg,#C8A09D,#DABDB8 60%,#EFE1DD)" data-c="circulo" aria-hidden="true"></div>`,
    `<img src="ill/friends.png" alt="" style="position:absolute;left:${+((m.w - m.friends) / 2).toFixed(1)}px;top:${m.top}px;width:${m.friends}px;height:${+height.toFixed(1)}px" data-c="dos-amigas">`,
    back(m, 'Inicio', href.home),
    `<div style="position:relative;box-sizing:border-box;padding:${+(m.top + height + m.gap[0]).toFixed(1)}px ${m.px}px 132px">`,
    `<div style="text-align:center;margin-bottom:${m.gap[2]}px"><h1 style="${type(m.h1 * Math.min(k, 1.2), 400, 1.04, 'Oranienbaum,serif')};margin:0;letter-spacing:-.01em">Gana una clase${m.oneLine ? ' ' : '<br>'}por cada amiga</h1><p style="${type((m.column ? 18 : 16) * k)};margin:${m.gap[1]}px 0 0">Cuando compre su primer plan.</p></div>`,
    `<div style="${m.column ? `width:${m.column}px;margin:0 auto` : ''}">${body}</div></div>`,
  ].join('');
}

const FRIENDS = [
  ['Sofía G.', 'Compró su plan', 'Ganaste 1 clase'],
  ['Carla M.', 'Clase reservada'],
  ['Paola V.', 'Registrada'],
  ['Valeria T.', 'Registrada'],
];
const friend = ([name, status, extra]) => `<div style="display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 0" data-c="fila"><span style="width:36px;height:36px;border-radius:18px;background:#EFE1DD;color:#4A4A4A;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0" aria-hidden="true"><span style="${type(14, 600)}">${name[0]}</span></span><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="display:flex;align-items:baseline;justify-content:space-between;gap:8px"><span style="${type(18, 600, 1.2, CRIMSON)}">${name}</span><span style="${type(14, 400, 1.35)};white-space:nowrap">${status}</span></span>${extra ? `<span style="${type(14, 400, 1.35)}">${extra}</span>` : ''}</span></div>`;

function list(m, o, href) {
  const wide = m.column ? 500 : 342;
  const body = o.empty
    ? `<div style="display:flex;flex-direction:column;align-items:center;gap:24px;padding-top:56px" data-c="vacio"><img src="ill/friends.png" alt="" style="width:${wide}px;height:${+((wide * 910) / 2960).toFixed(1)}px"><span style="${type(16)}">Aún no invitaste a nadie.</span></div>`
    : `<div style="border-top:1px solid #DABDB8;border-bottom:1px solid #DABDB8" data-c="invitadas">${FRIENDS.map(friend).join(DIVIDER)}</div>`;
  return `${back(m, 'Invita a una amiga', href.main)}<div style="position:relative;box-sizing:border-box;padding:${m.back + (m.column ? 70 : 52)}px 16px 132px"><div style="display:flex;flex-direction:column;gap:14px;${m.column ? 'width:640px;margin:0 auto' : ''}"><h1 style="${type(m.column ? 44 : 34, 400, 1.1, 'Oranienbaum,serif')};margin:0;letter-spacing:-.01em">Tus invitadas</h1>${body}</div></div>`;
}

// ── The boards: [id, the board it starts from, title, size, what it shows]
const T = 'Invita a una amiga';
const S = 'Hoja «Editar tu código»';
const C16 = 'C16-invita-a-una-amiga';
const T16 = '16T Mis Referidos (Tablet)';
const four = { friends: 4 };
const phone = [
  [C16, null, `C16 · ${T} · queda 1 clase gratis este mes`, 'phone', four],
  ['C16b-invita-sin-invitadas', null, `C16b · ${T} · sin invitadas`, 'phone', {}],
  ['C16c-editar-codigo', null, `C16c · ${S} · disponible`, 'phone', four],
  ['C16c2-codigo-no-permitido', null, `C16c2 · ${S} · no permitido`, 'phone', four],
  ['C16c3-codigo-actual', null, `C16c3 · ${S} · es tu código actual (al abrirla)`, 'phone', four],
  ['C16c4-codigo-formato', null, `C16c4 · ${S} · demasiado corto`, 'phone', four],
  ['C16c5-codigo-muy-pronto', null, `C16c5 · ${S} · el servidor lo rechazó: cambiado hace poco`, 'phone', four],
  ['C16c6-codigo-error-al-guardar', null, `C16c6 · ${S} · error al guardar`, 'phone', four],
  ['C16d-codigo-en-uso', null, `C16d · ${S} · ya está en uso`, 'phone', four],
  ['C16e-confirmar-codigo', null, 'C16e · Hoja «¿Cambiar tu código?»', 'phone', four],
  ['C16f-codigo-actualizado', null, `C16f · ${T} · código actualizado`, 'phone', { ...four, code: 'GILI', wait: 'dom 27 dic' }],
  ['C16f2-codigo-cambiado-hace-poco', null, `C16f2 · ${T} · código cambiado hace menos de 30 días`, 'phone', { ...four, wait: 'dom 20 dic' }],
  ['C16g-compartir-enlace', null, `C16g · ${T} · hoja del sistema para compartir (ilustrativa)`, 'phone', four],
  ['C16h-invita-sin-plan-activo', null, `C16h · ${T} · sin plan pagado activo`, 'phone', { noPlan: true }],
  ['C16h2-invita-inactivo-con-invitadas', null, `C16h2 · ${T} · sin plan pagado, con amigas ya invitadas`, 'phone', { noPlan: true, friends: 2 }],
  ['C16k-codigo-copiado', null, `C16k · ${T} · aviso «Código copiado»`, 'phone', four],
  ['C16l-invita-cargando', null, `C16l · ${T} · cargando`, 'phone', { loading: true }],
  ['C16l2-invita-error-al-cargar', null, `C16l2 · ${T} · no se pudieron cargar tus invitaciones`, 'phone', { error: true }],
  ['C16s-invita-a-una-amiga-abajo', null, 'C16s · Tus invitadas · con amigas en cada estado', 'phone', { list: true }],
  ['C16i2-tus-invitadas-vacia', C16, 'C16i2 · Tus invitadas · vacía', 'phone', { list: true, empty: true }],
  ['C16m-regala-tres-clases', C16, `C16m · ${T} · quedan 3 clases gratis este mes`, 'phone', { ...four, month: 3 }],
  ['C16u-clase-del-mes-regalada', C16, `C16u · ${T} · ya regaló la clase gratis del mes`, 'phone', { ...four, month: 'given' }],
  ['C16u2-clases-del-mes-regaladas', C16, `C16u2 · ${T} · ya regaló las 3 clases gratis del mes`, 'phone', { ...four, month: 'given3' }],
  ['C16n-codigo-largo', C16, `C16n · ${T} · código de 20 letras`, 'phone', { ...four, code: 'GILIAN-PILATES-LAPAZ' }],
  ['C16z-invita-320', C16, `C16z · ${T} · celular de 320 puntos`, 'narrow', four],
  ['C16z2-invita-letra-grande', C16, `C16z2 · ${T} · letra grande (1,5)`, 'large', four],
];
const tablet = [
  [T16, null, `16T · ${T}`, 'tablet', four],
  ['16Th-invita-sin-plan-activo', null, `16Th · ${T} · sin plan pagado activo`, 'tablet', { noPlan: true }],
  ['16Th2-invita-inactivo-con-invitadas', null, `16Th2 · ${T} · sin plan pagado, con amigas ya invitadas`, 'tablet', { noPlan: true, friends: 2 }],
  ['16Ts-invita-con-invitadas', null, '16Ts · Tus invitadas · con amigas en cada estado', 'tablet', { list: true }],
  ['16Tv-invita-horizontal', T16, `16Tv · ${T} · horizontal`, 'wide', four],
  ['16Ti2-tus-invitadas-vacia', T16, '16Ti2 · Tus invitadas · vacía', 'tablet', { list: true, empty: true }],
  ['16Tm-regala-tres-clases', T16, `16Tm · ${T} · quedan 3 clases gratis este mes`, 'tablet', { ...four, month: 3 }],
  ['16Tu-clase-del-mes-regalada', T16, `16Tu · ${T} · ya regaló la clase gratis del mes`, 'tablet', { ...four, month: 'given' }],
  ['16Tu2-clases-del-mes-regaladas', T16, `16Tu2 · ${T} · ya regaló las 3 clases gratis del mes`, 'tablet', { ...four, month: 'given3' }],
];
const HREF = {
  [PHONE]: { home: 'C02-inicio-con-plan.dc.html', main: `${C16}.dc.html`, list: 'C16s-invita-a-una-amiga-abajo.dc.html' },
  [TABLET]: { home: '02T-inicio.dc.html', main: `${T16}.dc.html`, list: '16Ts-invita-con-invitadas.dc.html' },
};

const SCREEN = /<div style="width:\d+px;height:\d+px;position:relative;overflow:hidden;[^"]*" data-c="pantalla"[^>]*>/;
const FOOT = '<div style="position:absolute;left:0;right:0;bottom:0;height:126px;background:linear-gradient(to top,#FAF7F2';
const ERROR = /<div style="color:#A04640;[^"]*" data-c="error" role="alert">[\s\S]*?<\/button><\/div><\/div>/;
const INVITE = 'con mi código GILIAN: tu primera clase es gratis. ';

function draw(d, [id, base, title, size, o]) {
  const from = `${d}/${base || id}`;
  const m = SIZES[size];
  let s = fs.readFileSync(file(from), 'utf8');
  const open = once(s, SCREEN, from);
  const start = open.index + open[0].length;
  const foot = s.indexOf(FOOT, start);
  if (foot < 0 || s.indexOf(FOOT, foot + 1) >= 0) throw new Error(`${from}: the tab bar's ground is not there once`);
  const shows = o.error ? { ...o, error: once(s, ERROR, from)[0] } : o;
  const href = o.friends || !HREF[d] ? HREF[d] : { ...HREF[d], list: d === PHONE ? 'C16i2-tus-invitadas-vacia.dc.html' : '16Ti2-tus-invitadas-vacia.dc.html' };
  const tag = open[0]
    .replace(/width:\d+px;height:\d+px/, `width:${m.w}px;height:${m.h}px`)
    .replace(/background-image:.*?;font-family/, `background-image:${GROUND};font-family`);
  let rest = s.slice(foot);
  if (m.narrow) rest = rest.replace(/<nav[\s\S]*?<\/nav>/, (nav) => nav.replace(/font-size:14px/g, 'white-space:nowrap;font-size:12px'));
  if (id.startsWith('C16g-')) rest = rest.replace(INVITE, 'con mi código GILIAN. ');
  s = s.slice(0, open.index) + tag + (o.list ? list : main)(m, shows, href) + rest;
  s = s.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`);
  return s.replace(/"\$preview":\{"width":\d+,"height":\d+\}/, `"$preview":{"width":${m.w},"height":${m.h}}`);
}

// Every board is worked out before any is written.
const out = [[PHONE, phone], [TABLET, tablet]].map(([d, boards]) => [d, boards.map((b) => ({ f: `${b[0]}.dc.html`, title: b[2], w: SIZES[b[3]].w, h: SIZES[b[3]].h, html: draw(d, b) }))]);

const picture = fs.readFileSync(path.join(__dirname, '../../../../packages/mobile-core/assets/ill/friends.png'));
// Every folder of boards carries the pictures its boards load.
for (const d of ['system', PHONE, TABLET]) fs.writeFileSync(path.join(dir, d, 'ill/friends.png'), picture);

for (const [d, boards] of out) {
  const sheet = path.join(dir, d, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(sheet, 'utf8'));
  const bottom = Math.max(...Object.values(canvas.boards).map((b) => b.y + b.h));
  let x = 0;
  for (const { f, title, w, h, html } of boards) {
    fs.writeFileSync(path.join(dir, d, f), html);
    if (canvas.boards[f]) { Object.assign(canvas.boards[f], { w, h, title }); continue; }
    canvas.notes['n-invita-dos-amigas'] ??= { x: 0, y: bottom + 200, text: 'Invita a una amiga · tableros nuevos (seguimiento 356)', kind: 'title1', maxW: 3000 };
    canvas.boards[f] = { x, y: bottom + 480, w, h, title };
    canvas.order.push(f);
    x += w + 80;
  }
  fs.writeFileSync(sheet, `${JSON.stringify(canvas, null, 1)}\n`);
}
console.log(out.map(([d, b]) => `${d}: ${b.length}`).join(', '));
