// «Mi plan» and the welcome as approved on 2026-12-24 (follow-up 361): 7B, one ring and one solid button by the case;
// the ended plan, with the friend in her arch; and 6C, a road through the steps to the first class. Redraws the C12, 12T, C27
// and 27T boards and adds the sizes without one. The tab bar, and any notice over it, stay as each board has them. It may run again.
// Usage: node mi-plan-y-bienvenida.cjs [design folder]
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
const [FIRA, CRIMSON, TITLE] = ["'Fira Sans',sans-serif", "'Crimson Pro',serif", 'Oranienbaum,serif'];
const type = (size, weight = 400, line = 1.4, family = FIRA) => `font-family:${family};font-size:${n(size)}px;font-weight:${weight};line-height:${line}`;
const svg = (d, size, width = 1.7) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;display:block">${d}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  up: '<path d="M5 15l7-7 7 7"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  credit: '<rect x="3.5" y="6.5" width="17" height="12" rx="2.5"/><path d="M3.5 11h17"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16v.1"/>',
  pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>',
  renew: '<path d="M4.5 11a7.8 7.8 0 0 1 13.8-3.6L20 9M20 4.500V9h-4.500M19.500 13a7.8 7.8 0 0 1-13.800 3.600L4 15M4 19.500V15h4.500"/>',
};
const GROUND = 'radial-gradient(74% 24% at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(84% 26% at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%)';
const branch = ([width, top, right]) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rama-app" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.7843 0 0 0 0 0.6275 0 0 0 0 0.6157 0 0 0 1 0"/></filter></svg><img src="ill/rama.png" alt="" style="position:absolute;right:${right}px;top:${top}px;width:${width}px;opacity:.9;pointer-events:none;filter:url(#rama-app)" data-c="rama">`;
const p = (m, text, size, more = '', weight = 400, line = 1.4) => `<p style="margin:0;${type(size * m.k, weight, line)};${more}">${text}</p>`;
const solid = (m, text, href) => `<a style="display:flex;align-items:center;justify-content:center;min-height:52px;padding:6px 14px;box-sizing:border-box;border-radius:18px;background:#93615D;color:#FFFFFF;text-align:center;text-decoration:none" href="${href}" data-c="boton-solido"><span style="${type(19 * m.k, 700, 1.2)}">${text}</span></a>`;
const back = (m) => `<a style="position:absolute;z-index:2;left:${m.back || 16}px;top:${m.top}px;display:flex;align-items:center;gap:8px;color:#4A4A4A;text-decoration:none" href="${m.home}" data-c="volver"><span style="width:36px;height:36px;border-radius:50%;background:#FFFDFA;display:flex;align-items:center;justify-content:center">${svg(I.back, 18)}</span><span style="${type(14 * m.k, 500, 1.4)}">Inicio</span></a>`;
const LINE = '1px solid #DABDB8';
const section = (m, title, rows) => `<div style="margin-top:${m.gap}px" data-c="datos"><h2 style="margin:0 0 10px;${type(20 * m.k, 600, 1.2, CRIMSON)};text-wrap:balance">${title}</h2><div style="border-top:${LINE}">${rows.map((r) => fact(m, r)).join('')}</div></div>`;
const fact = (m, [label, value, was]) => `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:${LINE};${type(14 * m.k, 400, 1.45)}"><span>${label}${was ? `<br>${was}` : ''}</span><b style="font-weight:500;text-align:right">${value}</b></div>`;

// ── 7B, the plan in force. `r`: the ring; `side`: two columns.
const PLAN = {
  phone: { w: 390, h: 844, top: 62, pad: 98, px: 16, r: 208, count: 80, title: 34, line: 16 },
  p320: { w: 320, h: 640, top: 22, pad: 58, px: 16, r: 176, count: 80, title: 34, line: 16 },
  tablet: { w: 834, h: 1194, top: 34, pad: 114, col: 520, r: 290, count: 104, title: 46, line: 18 },
  android: { w: 800, h: 1280, top: 34, pad: 114, col: 520, r: 290, count: 104, title: 46, line: 18 },
  wide: { w: 1194, h: 834, top: 34, pad: 121, px: 72, r: 290, count: 104, title: 46, line: 18, side: 490 },
};
for (const m of Object.values(PLAN)) Object.assign(m, { k: 1, gap: 28, back: m.col || m.side ? 32 : 16 });
PLAN.large = { ...PLAN.phone, h: 1000, k: 1.3 };
const ring = (m, { left, of, words, day }) => {
  const [width, r] = [m.r * 0.072, m.r * 0.464];
  const round = 2 * Math.PI * r;
  const part = left / of;
  const arc = part >= 1 ? round : part <= 0 ? 0 : Math.min(part * round, round - width * 2.1);
  const mid = m.r / 2;
  const small = (t, size = 16, weight = 500) => `<span style="${type(size * Math.min(m.k, 1.12), weight, 1.3)}">${t}</span>`;
  return `<div style="position:relative;width:${m.r}px;height:${m.r}px;margin:${m.r > 208 ? 24 : 16}px auto ${m.r > 208 ? 32 : 24}px" data-c="anillo"><svg width="${m.r}" height="${m.r}" fill="none" stroke-linecap="round" style="display:block;transform:rotate(-90deg)" aria-hidden="true"><circle cx="${mid}" cy="${mid}" r="${n(r)}" stroke="#EFE1DD" stroke-width="${n(width)}"/>${arc ? `<circle cx="${mid}" cy="${mid}" r="${n(r)}" stroke="#93615D" stroke-width="${n(width)}" stroke-dasharray="${n(arc)} ${n(round)}"/>` : ''}</svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">${day ? small(day[0]) : ''}<b style="${type(m.count, 600, 0.95, CRIMSON)}">${day ? day[1] : left}</b>${small(day ? day[2] : words)}${day || of < 2 ? '' : small(`de ${of}`, m.r > 208 ? 16 : 14, 400)}</div></div>`;
};
const row = (m, { glyph, title, note, href, open, facts, after }) => `<div style="border-bottom:${LINE}" data-c="fila"><a style="display:flex;align-items:center;gap:12px;min-height:64px;padding:12px 0;box-sizing:border-box;color:#4A4A4A;text-decoration:none" ${href ? `href="${href}"` : ''}><span style="width:40px;height:40px;border-radius:50%;background:#EFE1DD;display:flex;align-items:center;justify-content:center;flex-shrink:0">${svg(I[glyph], 20)}</span><span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="${type(16 * m.k, 500, 1.35)}">${title}</span>${note ? `<span style="${type(14 * m.k, 400, 1.45)};text-wrap:balance">${note}</span>` : ''}</span>${open === undefined ? (href ? svg(I.next, 18) : '') : svg(open ? I.up : I.down, 18)}</a>${open && facts ? `<div style="border-top:${LINE};margin-bottom:-1px">${facts.map((f) => fact(m, f)).join('')}</div>` : ''}${after || ''}</div>`;
function inForce(m, o) {
  const head = `<div style="display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center" data-c="cabecera">${o.eyebrow === null ? '' : p(m, `Mi plan${o.state ? ` · ${o.state}` : ''}`, 14, 'letter-spacing:.1em;text-transform:uppercase;color:#6A4643', 600, 1.2)}<h1 style="margin:0;${type(m.title * m.k, 400, 1.1, TITLE)};text-wrap:balance">${o.title}</h1>${(o.lines || []).map((l) => p(m, l, m.line, 'text-wrap:balance')).join('')}</div>`;
  const note = o.note ? p(m, o.note, 14, 'margin-top:10px;text-align:center;text-wrap:balance') : '';
  const notice = o.payment ? `<div style="text-align:center;margin-bottom:12px" data-c="pago">${p(m, o.payment[0], 16, `color:${o.payment[2] ? '#A04640' : '#4A4A4A'}`, 500, 1.4)}${p(m, o.payment[1], 14, 'margin-top:3px')}</div>` : '';
  const opens = o.opens ? `<div style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;border-radius:18px;background:#FFFDFA" data-c="aviso">${svg(I.info, 18)}<span style="${type(14 * m.k)}">${o.opens}</span></div>` : '';
  const main = o.failed
    ? `${head}<div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:34px;color:#A04640"><span style="width:64px;height:64px;border-radius:50%;background:#FFFDFA;display:flex;align-items:center;justify-content:center">${svg(I.alert, 28)}</span>${p(m, o.failed, 16)}<div style="align-self:stretch">${solid(m, 'Reintentar', '#')}</div></div>`
    : `${head}${ring(m, o.ring)}${notice}${opens}${o.button ? solid(m, ...o.button) : ''}${note}`;
  const rows = (o.rows || []).map((r) => row(m, r)).join('');
  const more = o.failed ? '' : `${rows ? `<div style="border-top:${LINE};margin-top:${m.side ? 0 : 18}px" data-c="opciones">${rows}</div>` : ''}${section(m, 'Detalles', o.facts)}`;
  if (!m.side) return `${back(m)}<div style="position:absolute;left:${m.col ? (m.w - m.col) / 2 : m.px}px;top:${m.pad}px;width:${m.col || m.w - 2 * m.px}px" data-c="contenido">${main}${more}</div>`;
  return `${back(m)}<div style="position:absolute;left:${m.px}px;top:${m.pad}px;width:${m.w - 2 * m.px}px;display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center" data-c="contenido"><div>${main}</div><div>${more}</div></div>`;
}
function loading(m) {
  const bone = (w, h, more = '') => `<span style="display:block;width:${w};height:${h}px;border-radius:${Math.min(h / 2, 18)}px;background:#EFE1DD;${more}"></span>`;
  const head = `<div style="display:flex;flex-direction:column;align-items:center">${p(m, 'Mi plan', 14, 'letter-spacing:.1em;text-transform:uppercase;color:#6A4643', 600, 1.2)}${bone('250px', 32, 'margin-top:9px')}${bone('150px', 16, 'margin-top:11px')}</div>`;
  const round = `<div style="width:${m.r}px;height:${m.r}px;box-sizing:border-box;border:15px solid #EFE1DD;border-radius:50%;margin:16px auto 24px;display:flex;flex-direction:column;align-items:center;justify-content:center">${bone('76px', 56)}${bone('110px', 14, 'margin-top:12px')}</div>`;
  return `${back(m)}<div style="position:absolute;left:${m.px}px;top:${m.pad}px;width:${m.w - 2 * m.px}px" aria-label="Cargando" data-c="contenido">${head}${round}${bone('100%', 52)}<div style="border:solid #DABDB8;border-width:1px 0;margin-top:18px;padding:12px 0">${bone('100%', 40)}${bone('100%', 40, 'margin-top:24px')}</div></div>`;
}

// ── The ended plan: [width, height, top] of the arch, the title, the leaves.
const ENDED = {
  phone: { w: 390, h: 844, top: 62, px: 16, arch: [204, 292, 122], title: 42, leaves: [69.4, 34, -12] },
  p320: { w: 320, h: 640, top: 22, px: 16, arch: [150, 214, 74], title: 34, leaves: [47, 14, -8], under: true },
  tablet: { w: 834, h: 1194, top: 34, px: 157, arch: [290, 415, 236], title: 62, leaves: [145.6, 39, -26], big: true },
  android: { w: 800, h: 1280, top: 34, px: 140, arch: [290, 415, 236], title: 62, leaves: [145.6, 39, -26], big: true },
  wide: { w: 1194, h: 834, top: 34, px: 72, arch: [270, 386, 138], title: 58, leaves: [145.6, 39, -26], big: true, side: 490 },
};
for (const m of Object.values(ENDED)) Object.assign(m, { k: 1, gap: m.big ? 34 : 24, back: m.big ? 32 : 16 });
ENDED.large = { ...ENDED.phone, h: 940, k: 1.3, arch: [190, 272, 122], title: 44, under: true };
function ended(m, o) {
  const [w, h, top] = m.arch;
  const tall = (w * 1051) / 853;
  const arch = `<div style="position:absolute;right:0;top:0;width:${w}px;height:${h}px;overflow:hidden;border-radius:${w / 2}px ${w / 2}px 0 0;background:linear-gradient(200deg,#C8A09D,#DABDB8 60%,#EFE1DD)" data-c="arco" aria-hidden="true"><img src="ill/welcome.png" alt="" style="position:absolute;left:0;top:${n(h - tall)}px;width:${w}px;height:${n(tall)}px" data-c="figura"></div>`;
  const size = m.big ? 19 : 17;
  const price = o.price === null ? '' : 'Paquetes desde Bs 560.';
  const words = `<div style="width:calc(100% - ${w + (m.big ? 20 : 6)}px)">${p(m, 'Mi plan', 14, 'letter-spacing:.1em;text-transform:uppercase;color:#6A4643', 600, 1.2)}<h1 style="margin:${m.big ? 10 : 6}px 0 0;${type(m.title, 400, 1.02, TITLE)};letter-spacing:-.01em">Elige tu<br>próximo<br>plan</h1>${price && !m.under ? p(m, price.replace(' desde', '<br>desde'), size, `margin-top:${m.big ? 18 : 12}px`) : ''}</div>`;
  const under = price && m.under;
  const main = `<div style="position:relative;height:${h}px;display:flex;flex-direction:column;justify-content:center">${arch}${words}</div>${under ? p(m, price, size, 'margin-top:12px;text-align:center') : ''}<div style="margin-top:${under ? 12 : m.big ? 26 : 18}px">${solid(m, 'Comprar un plan', m.plans)}</div>${o.until ? p(m, `Tu próximo plan debe empezar el ${o.until} o antes para mantener tu 15 % de descuento.`, 14, 'max-width:320px;margin:10px auto 0;text-align:center;text-wrap:balance') : ''}`;
  const last = section(m.side ? { ...m, gap: 0 } : m, `Último plan · ${o.plan}`, o.facts);
  const width = m.side || m.w - 2 * m.px;
  return `${branch(m.leaves)}${back(m)}<div style="position:absolute;left:${m.px}px;top:${top}px;width:${width}px" data-c="contenido">${main}${m.side ? '' : last}</div>${m.side ? `<div style="position:absolute;left:632px;top:${top + h - 250}px;width:${width}px" data-c="ultimo-plan">${last}</div>` : ''}`;
}

// ── 6C, the welcome.
const draw100 = (d, size) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" stroke="#93615D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const sock = (fill, dots) => `<path d="M34 16h25v34c0 5 3 8 8 11l11 7c7 5 8 13 3 18-4 4-11 4-17 1L40 74c-5-3-7-7-7-13z" fill="${fill}"/><path d="M34 16h25v11H34z" fill="#FFFDFA"/><path d="M34 60c6 0 11 4 12 11l-6 3c-5-3-7-7-7-13z" fill="#FFFDFA"/><g fill="${dots}" stroke="none">${[[54, 77], [61, 81], [68, 83.5], [61, 74], [68, 77], [75, 79.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1"/>`).join('')}</g>`;
const THINGS = {
  socks: `<g transform="translate(-12 -3)">${sock('#DABDB8', '#93615D')}</g><g transform="translate(6 3)">${sock('#C8A09D', '#FFFDFA')}</g>`,
  clock: '<circle cx="50" cy="50" r="36" fill="#C8A09D"/><circle cx="50" cy="50" r="27" fill="#FFFDFA"/><path d="M50 50V23a27 27 0 0 0-23.4 13.5z" fill="#DABDB8" stroke="none"/><circle cx="50" cy="50" r="27"/><path d="M50 27v3M50 70v3M27 50h3M70 50h3"/><path d="M50 50V33M50 50L36.5 42" stroke-width="3"/><circle cx="50" cy="50" r="2.6" fill="#93615D"/>',
  calendar: '<rect x="17" y="22" width="66" height="60" rx="10" fill="#FFFDFA"/><path d="M17 40V32a10 10 0 0 1 10-10h46a10 10 0 0 1 10 10v8z" fill="#C8A09D"/><path d="M34 15v13M66 15v13" stroke-width="3"/><path d="M36 61a14 14 0 1 0 5-10.5M41 43.5v7.5h7.500" stroke-width="3"/>',
};
const steps = (o) => [
  ['Trae medias antideslizantes', 'Son obligatorias.', 'socks'],
  ['Llega 5 a 10 minutos antes', 'Hay 10 minutos de tolerancia.', 'clock'],
  ['Cancela hasta 2&nbsp;h&nbsp;30 antes', o.guest ? 'Así podrás reservar otra clase.' : 'Así la clase vuelve a tu plan.', 'calendar'],
].slice(0, o.two ? 2 : 3);
const HELLO = {
  phone: { w: 390, h: 844, x: 24, top: 78, y: 234, step: 140, d: 118, m: 24, space: 24, road: 12, title: 38, name: 16, sizes: [20, 15], leaves: [112, 30, -20], foot: [16, 20] },
  p320: { w: 320, h: 640, x: 20, top: 38, y: 158, step: 118, d: 96, m: 20, space: 16, road: 12, title: 33, name: 16, sizes: [18, 14], leaves: [64, 34, -20], foot: [16, 20] },
  tablet: { w: 834, h: 1194, x: 90, top: 96, y: 340, step: 230, d: 204, m: 90, space: 40, road: 18, title: 58, name: 20, sizes: [28, 18], leaves: [190, 30, -34], foot: [187, 44] },
  android: { w: 800, h: 1280, x: 90, top: 96, y: 340, step: 250, d: 204, m: 90, space: 40, road: 18, title: 58, name: 20, sizes: [28, 18], leaves: [190, 30, -34], foot: [170, 44] },
  wide: { w: 1194, h: 834, x: 97, top: 72, d: 184, road: 18, title: 58, name: 20, sizes: [28, 18], leaves: [190, 30, -34], foot: [367, 28], across: true },
};
for (const m of Object.values(HELLO)) m.k = 1;
HELLO.large = { ...HELLO.phone, h: 1084, k: 1.3, y: 336, step: 192, d: 108, m: 20, space: 18 };
function welcome(m, o) {
  const list = steps(o);
  const lead = o.two ? 36 : 0;
  const apart = o.two ? 170 : m.step;
  const at = list.map((_, i) => (m.across ? [237 + 360 * i, i % 2 ? 402 : 352] : [i % 2 ? m.w - m.m - m.d / 2 : m.m + m.d / 2, m.y + lead + m.d / 2 + i * apart]));
  const [[x0, y0]] = at;
  const road = m.across
    ? 'M-20 422C80 442 140 342 237 352C367 362 447 412 597 402C747 392 827 362 957 352'
    : at.map(([x, y], i) => (i ? `C${at[i - 1][0]} ${n(at[i - 1][1] + apart * 0.7)} ${x} ${n(y - apart * 0.7)} ${x} ${y}` : `M-20 ${n(y0 - m.d * 0.6)}C${n(x0 / 2)} ${n(y0 - m.d * 0.75)} ${x0} ${n(y0 - m.d / 2)} ${x0} ${y0}`)).join('');
  const discs = list.map(([title, detail, thing], i) => {
    const [x, y] = at[i];
    const right = i % 2 === 1;
    const place = m.across ? `left:${x - 140}px;width:280px;top:${y + m.d / 2 + 18}px;text-align:center` : `${right ? 'right' : 'left'}:${m.m + m.d + m.space}px;width:${m.w - 2 * m.m - m.d - m.space + (m.m < 30 ? 8 : 0)}px;top:${n(y - (apart - 6) / 2)}px;height:${apart - 6}px;text-align:${right ? 'right' : 'left'}`;
    return `<span style="position:absolute;left:${n(x - m.d / 2)}px;top:${n(y - m.d / 2)}px;width:${m.d}px;height:${m.d}px;border-radius:50%;background:#EFE1DD;box-shadow:0 0 0 6px #FAF7F2;display:flex;align-items:center;justify-content:center" data-c="disco">${draw100(THINGS[thing], Math.round(m.d * 0.71))}</span><div style="position:absolute;${place};display:flex;flex-direction:column;justify-content:${m.across ? 'flex-start' : 'center'};gap:4px" data-c="paso"><b style="${type(m.sizes[0] * m.k, 600, 1.2, CRIMSON)};text-wrap:balance">${title}</b><span style="${type(m.sizes[1] * m.k, 400, 1.35)};text-wrap:balance">${detail}</span></div>`;
  }).join('');
  const lines = m.k > 1 ? 'Bienvenida<br>a Emma<br>Pilates Studio' : 'Bienvenida a Emma<br>Pilates Studio';
  const hello = `<div style="position:absolute;left:${m.x}px;right:${m.x}px;top:${m.top}px;${m.across ? 'text-align:center' : ''}" data-c="saludo">${p(m, `Hola, ${o.name || 'Gilian'}`, m.name, '', 500, 1.35)}<h1 style="margin:4px 0 0;${type(m.title * m.k, 400, 1.1, TITLE)};letter-spacing:-.01em">${lines}</h1></div>`;
  const foot = `<div style="position:absolute;left:${m.foot[0]}px;right:${m.foot[0]}px;bottom:${m.foot[1]}px" data-c="acciones">${solid(m, 'Empezar', m.home)}<a style="display:flex;align-items:center;justify-content:center;min-height:44px;margin-top:6px;color:#93615D;text-decoration:none" href="${m.rules}" data-c="enlace"><span style="${type(14 * m.k, 600, 1.2)}">Ver cómo funciona el estudio</span></a></div>`;
  return `${branch(m.leaves)}${hello}<svg width="${m.w}" height="${m.h}" fill="none" stroke="#E6D1CC" stroke-width="${m.road}" stroke-linecap="round" style="position:absolute;left:0;top:0" aria-hidden="true" data-c="camino"><path d="${road}"/></svg>${discs}${foot}`;
}

// ── The cases, on Friday 27 November 2026.
const BOOK = ['Reservar una clase', 'C03-reservar.dc.html'];
const RENEW = ['Renovar mi plan', 'C08-elige-tu-plan.dc.html'];
const FULL = { left: 35, of: 36, words: 'clases restantes' };
const LOW = { ...FULL, left: 6 };
const keeps = (day) => `Renueva antes del ${day} y mantienes tu 15 % de descuento.`;
const renew = (note) => ({ glyph: 'renew', title: RENEW[0], note, href: RENEW[1] });
const pausable = { glyph: 'pause', title: 'Pausar plan', note: 'Hasta 15 días, una vez por plan', href: 'C12i-congelar-plan.dc.html' };
const paid = (day) => ({ glyph: 'calendar', title: `Tu próximo plan empieza el ${day}.`, note: 'Trimestral 36 clases · ya está pagado.' });
const STARTED = [['Empezó', 'vie 27 nov']];
const NAME = 'Trimestral 36 clases';
const base = { title: NAME, state: 'Activo', lines: ['Vence el mié 24 feb'], ring: FULL, button: BOOK, facts: STARTED };
const pause = (title, note, open, facts, after) => ({ glyph: 'pause', title, note, open, facts, after });
const WITHDRAW = '<div style="display:flex;justify-content:center;padding:14px 0"><a style="display:flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:#FFFDFA;color:#93615D;font:600 14px \'Fira Sans\',sans-serif;text-decoration:none" href="C12c2-retirar-solicitud.dc.html" data-c="retirar">Retirar solicitud</a></div>';
const ASKED = 'Del lun 7 al dom 13 dic';
const GRANTED = 'En pausa del lun 7 al dom 13 dic';
const BACK = '<p style="margin:0;padding:12px 0;font:400 14px/1.45 \'Fira Sans\',sans-serif">Tus reservas de esos días volvieron a tu plan.</p>';
const longer = { ...base, lines: ['Vence el mié 3 mar'] };
const asked = (open, more = []) => pause(ASKED, 'En revisión', open, [['Días', '7 días'], ['Tu plan vencería el', 'mié 3 mar'], ...more], open ? WITHDRAW : '');
const granted = (open, more = []) => pause(GRANTED, 'Aprobada', open, [['Días', '7 días'], ['Ahora vence el', 'mié 3 mar'], ...more], open ? BACK : '');
const ending = { ...base, state: 'Por vencer', ring: LOW, button: RENEW, facts: [['Recomendado', '3 clases por semana'], ['Empezó', 'mié 2 sep']] };
const booked = (until) => ({ glyph: 'calendar', title: BOOK[0], note: `Hasta el ${until}`, href: BOOK[1] });
const paused = (until, returns, ends, started) => ({ ...base, state: 'En pausa', lines: [`Vence el ${ends}`], button: null, rows: [pause(`En pausa hasta el ${until}`, '', true, [['Vuelves a reservar', returns], ['Ahora vence el', ends]]), renew()], facts: [['Empezó', started]] });
const RUNNING = paused('dom 20 dic', 'lun 21 dic', 'sáb 13 mar', 'vie 20 nov');
const GUEST = { title: 'Tu clase gratis de invitada', lines: ['Úsala antes del vie 25 dic'], ring: { left: 1, of: 1, words: 'clase gratis' }, button: ['Reservar mi clase gratis', BOOK[1]], rows: [{ glyph: 'credit', title: 'Comprar un plan', note: 'Paquetes desde Bs 560.', href: RENEW[1] }], facts: [['Empezó', 'jue 26 nov']] };
const DISCOUNT = { ...base, rows: [renew(keeps('jue 4 mar')), pausable], facts: [['Recomendado', '3 clases por semana'], ...STARTED] };
const ENDING = { ...ending, lines: ['Termina en 3 días'], note: keeps('mar 8 dic'), rows: [booked('lun 30 nov'), pausable] };
const NEXT = [['Tu próximo plan empieza el jue 4 mar', '', 'Antes, el jue 25 feb']];
const APPROVED = { ...longer, rows: [paid('jue 4 mar'), granted(true, NEXT)] };

const lastPlan = (o = {}) => ({ plan: '8 clases', facts: [['Venció', 'mié 25 nov'], ['Clases disponibles', '0 de 8'], ['Recomendado', '2 clases por semana'], ['Empezó', 'mar 27 oct']], until: 'jue 3 dic', ...o });
const single = (plan) => lastPlan({ plan, until: null, facts: [['Venció', 'mié 25 nov'], ['Clases disponibles', '0 de 1'], ['Empezó', 'mar 27 oct']] });

// [id, its base, the new board's title, size, what draws it, the case]
const again = (id, draws, o, size = 'phone') => [id, null, null, size, draws, o];
const B = 'C12b-mi-plan-vencido';
const phone = [
  again('C12-mi-plan', inForce, { ...base, rows: [renew(), pausable] }),
  again('C12c-mi-plan-congelamiento-en-revision', inForce, { ...base, rows: [asked(true), renew()] }),
  again('C12c3-mi-plan-congelamiento-en-revision-cerrado', inForce, { ...base, rows: [asked(false), renew()] }),
  again('C12c4-mi-plan-pausa-en-revision-con-proximo-plan', inForce, { ...base, rows: [paid('jue 25 feb'), asked(true, [['Tu próximo plan empezaría el jue 4 mar', '', 'Antes, el jue 25 feb']])] }),
  again('C12d-mi-plan-congelamiento-aprobado', inForce, { ...longer, rows: [granted(true), renew()] }),
  again('C12d2-mi-plan-congelado-un-dia', inForce, { ...base, lines: ['Vence el jue 25 feb'], rows: [pause('En pausa el lun 7 dic', 'Aprobada', true, [['Días', '1 día'], ['Ahora vence el', 'jue 25 feb']], BACK), renew()] }),
  again('C12d3-mi-plan-pausa-aprobada-con-proximo-plan', inForce, APPROVED),
  again('C12e-mi-plan-congelado-ahora', inForce, paused('dom 29 nov', 'lun 30 nov', 'sáb 27 feb', 'vie 27 nov')),
  again('C12f-mi-plan-congelamiento-no-aprobado', inForce, { ...base, rows: [pause(ASKED, 'No aprobada', true, [['Días', '7 días']]), renew(), { ...pausable, title: 'Volver a pedir una pausa' }] }),
  again('C12g-mi-plan-solicitud-retirada', inForce, { ...base, rows: [renew(), pausable] }),
  again('C12g2-mi-plan-retiro-ya-decidido', inForce, { ...longer, rows: [granted(false), renew()] }),
  again('C12g3-mi-plan-retiro-ya-no-en-revision', inForce, { ...base, rows: [asked(false), renew()] }),
  again('C12g4-mi-plan-retiro-fallido', inForce, { ...base, rows: [asked(false), renew()] }),
  again('C12h3-mi-plan-se-puede-pausar-con-proximo-plan', inForce, { ...ending, lines: ['Termina mañana'], button: BOOK, rows: [paid('dom 29 nov'), pausable], facts: [['Empezó', 'lun 31 ago'], ['Vence', 'sáb 28 nov']] }),
  again('C12k-mi-plan-clase-de-invitada', inForce, GUEST),
  again('C12k2-mi-plan-invitada-usada', inForce, { title: 'Clase de invitada usada', ring: { left: 0, of: 1, day: ['mié', '25', '10:00'] }, button: ['Comprar un plan', RENEW[1]], note: 'Paquetes desde Bs 560.', facts: [['Empezó', 'lun 23 nov'], ['Vence', 'mar 22 dic']] }),
  again('C12k3-mi-plan-invitada-usada-con-plan', inForce, { ...base, state: 'Por empezar', lines: ['Empieza el lun 30 nov', 'Tu clase de invitada ya se usó.'], ring: { ...FULL, left: 36 }, facts: [['Empieza', 'lun 30 nov'], ['Vence', 'sáb 27 feb']] }),
  again('C12l-mi-plan-cargando', loading, {}),
  again('C12l2-mi-plan-error', inForce, { eyebrow: null, title: 'Mi plan', failed: 'No pudimos cargar tu plan.' }),
  again('C12m-mi-plan-plan-de-menos-de-90-dias', inForce, { ...base, title: '8 clases', lines: ['Vence el mié 16 dic'], ring: { ...FULL, left: 6, of: 8 }, rows: [renew()], facts: [['Empezó', 'mar 17 nov']] }),
  again('C12n-mi-plan-siguiente-pagado', inForce, { ...ending, lines: ['Termina mañana'], button: BOOK, rows: [paid('lun 7 dic'), pausable], facts: [['Empezó', 'lun 31 ago'], ['Vence', 'sáb 28 nov']] }),
  again('C12r-mi-plan-renovacion-con-descuento', inForce, DISCOUNT),
  again('C12s-mi-plan-en-pausa', inForce, { ...base, state: '', payment: ['No pudimos confirmar tu pago', 'El banco no muestra la transferencia. Mientras tanto no puedes reservar; tus clases reservadas siguen en pie.', true], button: ['Regularizar mi pago', '#'] }),
  again('C12u-mi-plan-recomendacion', inForce, { ...base, rows: [renew(), pausable], facts: [['Recomendado', '4 clases por semana'], ...STARTED] }),
  again('C12z-mi-plan-en-pausa', inForce, RUNNING),
  ['C12p-mi-plan-por-terminar', 'C12-mi-plan', 'C12p · Mi plan · le quedan 5 días o menos', 'phone', inForce, ENDING],
  ['C12p2-mi-plan-sin-clases', 'C12-mi-plan', 'C12p2 · Mi plan · sin clases', 'phone', inForce, { ...base, ring: { ...FULL, left: 0 }, button: RENEW, note: keeps('jue 4 mar'), rows: [pausable] }],
  ['C12p3-mi-plan-por-empezar', 'C12-mi-plan', 'C12p3 · Mi plan · empieza más adelante', 'phone', inForce, { ...base, state: 'Por empezar', lines: ['Empieza el lun 14 dic'], ring: { ...FULL, left: 36 }, button: null, opens: 'Podrás reservar desde el mar 8 dic.', facts: [['Empieza', 'lun 14 dic'], ['Vence', 'sáb 13 mar']] }],
  ['C12s2-mi-plan-pago-en-revision', 'C12-mi-plan', 'C12s2 · Mi plan · nuevo comprobante en revisión', 'phone', inForce, { ...base, state: '', payment: ['Tu pago está en revisión', 'Te avisamos apenas el estudio lo confirme. Hasta entonces no puedes reservar.'], button: null }],
  ['C12y-mi-plan-320', 'C12-mi-plan', 'C12y · Mi plan · teléfono de 320', 'p320', inForce, DISCOUNT],
  ['C12y2-mi-plan-letra-grande', 'C12-mi-plan', 'C12y2 · Mi plan · letra grande', 'large', inForce, DISCOUNT],
  again(B, ended, lastPlan()),
  again('C12b2-mi-plan-vencido-sin-precio', ended, lastPlan({ price: null })),
  again('C12t-mi-plan-anulada', ended, lastPlan({ until: null, facts: [['Compra anulada', 'vie 4 dic'], ...lastPlan().facts.slice(1)] })),
  ['C12b3-mi-plan-vencido-clase-suelta', B, 'C12b3 · Mi plan · vencida la clase suelta', 'phone', ended, single('Clase suelta')],
  ['C12b4-mi-plan-vencido-invitada', B, 'C12b4 · Mi plan · vencida la clase de invitada', 'phone', ended, single('Clase de invitada')],
  ['C12b5-mi-plan-vencido-320', B, 'C12b5 · Mi plan · vencido · teléfono de 320', 'p320', ended, lastPlan()],
  ['C12b6-mi-plan-vencido-letra-grande', B, 'C12b6 · Mi plan · vencido · letra grande', 'large', ended, lastPlan()],
  again('C27-bienvenida', welcome, {}),
  again('C27b-bienvenida-invitada', welcome, { guest: true }),
  ['C27c-bienvenida-nombre-largo', 'C27-bienvenida', 'C27c · Bienvenida · nombre largo', 'phone', welcome, { name: 'María Fernanda de los Ángeles' }],
  ['C27d-bienvenida-dos-pasos', 'C27-bienvenida', 'C27d · Bienvenida · sin el plazo para cancelar', 'phone', welcome, { two: true }],
  ['C27e-bienvenida-320', 'C27-bienvenida', 'C27e · Bienvenida · teléfono de 320', 'p320', welcome, {}],
  ['C27f-bienvenida-letra-grande', 'C27-bienvenida', 'C27f · Bienvenida · letra grande', 'large', welcome, {}],
];
const SHAPES = [['', 'tablet', ''], ['-horizontal', 'wide', ', horizontal'], ['-android', 'android', ', tableta Android']];
const T = '12T Mi Plan (Tablet)';
const three = (id, from, title, draws, o, own) => SHAPES.map(([end, size, said]) => (own && !end ? again(own, draws, o, size) : [id + end, from, `${title}${said}`, size, draws, o]));
const tablet = [
  ...three('12T-mi-plan', T, '12T · Mi plan', inForce, DISCOUNT, T),
  again('12Tu-mi-plan-recomendacion', inForce, { ...base, rows: [renew(), pausable], facts: [['Recomendado', '4 clases por semana'], ...STARTED] }, 'tablet'),
  ...SHAPES.map(([end, size]) => again(`12Tw-mi-plan-en-pausa${end}`, inForce, RUNNING, size)),
  again('12Tx-mi-plan-pausa-aprobada-con-proximo-plan', inForce, APPROVED, 'tablet'),
  ...three('12Tp-mi-plan-por-terminar', T, '12Tp · Mi plan · le quedan 5 días o menos', inForce, ENDING),
  ...three('12Tk-mi-plan-clase-de-invitada', T, '12Tk · Mi plan · clase de invitada', inForce, GUEST),
  ...three('12Tb-mi-plan-vencido', T, '12Tb · Mi plan · vencido', ended, lastPlan()),
  ...three('27T-bienvenida', '27T-bienvenida', '27T · Bienvenida', welcome, {}, '27T-bienvenida'),
  ...three('27Tb-bienvenida-invitada', '27Tb-bienvenida-invitada', '27Tb · Bienvenida · invitada', welcome, { guest: true }, '27Tb-bienvenida-invitada'),
];

// Boards taller than their phone, whose screen scrolls: whole, down to the tab bar.
const TALL = { C12b: 890, C12b2: 890, C12b5: 800, C12b6: 980, C12c: 1030, C12c4: 1100, C12d: 1000, C12d2: 1000, C12d3: 1070, C12e: 880, C12f: 980, C12h3: 920, C12n: 920, C12p: 960, C12r: 940, C12u: 910, C12y: 880, C12z: 880 };

// ── The boards. The screen's own frame, status bar and whatever stands from the tab bar on are each board's.
const SIZES = new Map([[inForce, PLAN], [loading, PLAN], [ended, ENDED], [welcome, HELLO]]);
const HREFS = {
  [PHONE]: { home: 'C02-inicio-con-plan.dc.html', plans: RENEW[1], rules: 'C28-como-funciona-el-estudio.dc.html' },
  [TABLET]: { home: '02T Inicio (Tablet).dc.html', plans: '08T Elegir Plan (Tablet).dc.html', rules: '28T-como-funciona-el-estudio.dc.html' },
};
const LINKS = { 'C03-reservar': '03T Reservar (Tablet)', 'C08-elige-tu-plan': '08T Elegir Plan (Tablet)', 'C12i-congelar-plan': '12Ti-congelar-plan' };
const SCREEN = /<div style="width:\d+px;(?:min-)?height:\d+px;position:relative;overflow:hidden;[^"]*" data-c="pantalla"[^>]*>/;
const BAR = /<div style="position:absolute;left:0;right:0;bottom:0;height:126px;[^"]*"><\/div><nav/;

function draw(d, [id, from, title, size, draws, o]) {
  const file = `${d}/${from || id}`;
  const m = { ...SIZES.get(draws)[size], ...HREFS[d] };
  m.h = TALL[id.split('-')[0]] || m.h;
  const s = fs.readFileSync(path.join(dir, `${file}.dc.html`), 'utf8');
  const open = once(s, SCREEN, file);
  const start = open.index + open[0].length;
  const close = s.indexOf('</div>\n</x-dc>', start);
  if (close < 0) throw new Error(`${file}: the screen's end is not there`);
  const tail = draws === welcome ? '' : s.slice(once(s, BAR, file).index, close);
  let body = draws(m, o);
  if (d === TABLET) for (const [a, b] of Object.entries(LINKS)) body = body.split(`href="${a}.dc.html"`).join(`href="${b}.dc.html"`);
  const tag = open[0]
    .replace(/width:\d+px;(?:min-)?height:\d+px/, `width:${m.w}px;height:${m.h}px`)
    .replace(/background-image:.*?;font-family|font-family/, `background-image:${GROUND};font-family`);
  const name = title || once(s, /<title>([^<]*)<\/title>/, file)[1];
  const html = (s.slice(0, open.index) + tag + body + tail + s.slice(close))
    .replace(/<title>[^<]*<\/title>/, () => `<title>${name}</title>`)
    .replace(/"\$preview":\{"width":\d+,"height":\d+\}/, `"$preview":{"width":${m.w},"height":${m.h}}`);
  return { f: `${id}.dc.html`, title: title && name, w: m.w, h: m.h, html };
}

// Every board is worked out before any is written.
const out = [[PHONE, phone], [TABLET, tablet]].map(([d, boards]) => [d, boards.map((b) => draw(d, b))]);
for (const [d, boards] of out) {
  const sheet = path.join(dir, d, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(sheet, 'utf8'));
  const bottom = Math.max(...Object.values(canvas.boards).map((b) => b.y + b.h));
  let x = 0;
  for (const { f, title, w, h, html } of boards) {
    fs.writeFileSync(path.join(dir, d, f), html);
    if (canvas.boards[f]) { Object.assign(canvas.boards[f], title ? { w, h, title } : { w, h }); continue; }
    canvas.notes['n-mi-plan-y-bienvenida'] ??= { x: 0, y: bottom + 200, text: 'Mi plan y Bienvenida · tableros nuevos', kind: 'title1', maxW: 3000 };
    canvas.boards[f] = { x, y: bottom + 480, w, h, title };
    canvas.order.push(f);
    x += w + 80;
  }
  fs.writeFileSync(sheet, `${JSON.stringify(canvas, null, 1)}\n`);
}
console.log(out.map(([d, b]) => `${d}: ${b.length}`).join(', '));
