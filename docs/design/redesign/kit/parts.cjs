// Components of the redesign: header, main card, buttons, cards, list rows, labels, ring, day strip, filters, tab bar.
// data-c names the component so design/system/revisor/rediseno.cjs can check the rules (one solid button, system header, tab bar).
const { MARCA, C, SOMBRA, RADIO, T, h, tx, icon, esc, rowf } = require('./base.cjs');

// CAJA marks the boxes that are flat rows on a phone and closed cards on the laptop and inside a sheet (345): cerrar() / abrir() settle them.
const CAJA = 'background:var(--caja);';
const cerrar = (html) => String(html).replace(/background:var\(--caja\);/g, `background:${C.blanco};border-radius:20px;border:1px solid ${C.linea};`).replace(/var\(--lado\)/g, '16px');
const abrir = (html) => String(html).replace(/background:var\(--caja\);/g, `background:transparent;border-top:1px solid ${C.linea};border-bottom:1px solid ${C.linea};`).replace(/var\(--lado\)/g, '0px');
const CARD = MARCA ? `background:${C.blanco};border-radius:20px;border:1px solid ${C.linea};` : `background:${C.blanco};border-radius:${RADIO.tarjeta}px;box-shadow:${SOMBRA.tarjeta};border:1px solid ${C.r100};`;
// Thumbnail per class type: [file, width inside the 48 px disc]. The _t files carry a heavier stroke so the figure reads at this size. Unknown types fall back to the side stretch.
const ILL = { Mat: ['cobra_t.png', 58], Reformer: ['reformer_t.png', 62], Cadillac: ['plank_t.png', 38], otra: ['side_t.png', 46] };
const illOf = (type) => ILL[Object.keys(ILL).find((k) => String(type).startsWith(k))] || ILL.otra;

// --- labels -------------------------------------------------------------
// A state label is a small rounded rectangle, never the full pill of a filter or a button, so it does not look tappable (rule 18).
// solid = needs attention · outline = neutral state · white = on the main card
const pill = (text, kind = 'outline', ic) => {
  // On a rose card or a selected row a label is plain text, never a white box (344n, 344q).
  if (MARCA && kind === 'white') return h('span', { style: 'display:inline-flex;align-items:center;white-space:nowrap;flex-shrink:0;color:currentColor', 'data-c': 'etiqueta' }, tx('pastilla', text));
  const st = { solid: `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600};`, outline: `background:${C.blanco};color:${C.r600};border:1px solid ${C.r400};`, white: `background:${C.blanco};color:${C.r600};border:1px solid ${C.blanco};`, danger: `background:${C.blanco};color:${C.destructivo};border:1px solid ${C.destructivo};` }[kind];
  return h('span', { style: `display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border-radius:8px;box-sizing:border-box;white-space:nowrap;flex-shrink:0;${st}`, 'data-c': 'etiqueta' }, ic && icon(ic, 14), tx('pastilla', text));
};
const disc = (ic, o = {}) => h(o.href ? 'a' : 'span', { style: `position:relative;width:44px;height:44px;border-radius:22px;background:${o.dark ? (MARCA ? C.r100 : C.r600) : C.blanco};color:${o.dark ? (MARCA ? C.plomo : C.blanco) : C.r600};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:${SOMBRA.disco};text-decoration:none`, href: o.href, 'aria-label': o.label },
  o.text ? tx('boton-chico', o.text) : icon(ic, 22),
  o.badge && h('span', `position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:${C.r600};color:${C.blanco};display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px ${C.blanco}`, tx('pastilla', o.badge)));

// --- headers ------------------------------------------------------------
// Home of each app: date (or role) on the left, bell and avatar on the right, then the greeting.
const topHome = ({ date, role, bell, initials, bellHref, avatarHref }) => h('div', { style: 'display:flex;align-items:center;gap:10px;min-height:44px', 'data-c': 'encabezado-inicio' },
  role ? h('span', `display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${C.blanco};box-shadow:${SOMBRA.disco}`, tx('etiqueta', role)) : tx('compacto-600', date),
  h('span', 'flex:1'),
  bell !== undefined && disc('bell', { badge: bell || null, href: bellHref, label: 'Notificaciones' }),
  initials && disc(null, { dark: true, text: initials, href: avatarHref, label: 'Perfil' }));
// Every other screen: serif title top left; detail screens add the back control with the previous screen's name.
const title = (text, o = {}) => h('div', { style: 'display:flex;flex-direction:column;gap:8px', 'data-c': 'encabezado' },
  o.back && h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;align-self:flex-start;color:${C.r600};text-decoration:none`, href: o.href || '#' },
    h('span', `width:36px;height:36px;border-radius:18px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:${SOMBRA.disco}`, icon('back', 18)), tx('compacto-600', o.back)),
  tx('titulo-pagina', text, '', { tag: 'h1', attrs: { style: `${T['titulo-pagina']}margin:${o.back ? 0 : '7px'} 0 0` } }),
  o.sub && tx('compacto', o.sub));
const greeting = (text) => h('h1', { style: `${T['titulo-pagina']}margin:10px 0 0`, 'data-c': 'saludo' }, esc(text));
const sec = (text, right) => h('div', 'display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px', tx('titulo-lista', text, '', { tag: 'h2', attrs: { style: `${T['titulo-lista']}margin:0` } }), right && tx(MARCA && /^Ver /.test(right) ? 'enlace' : 'compacto-600', right, MARCA && /^Ver /.test(right) ? `color:${C.enlace}` : ''));

// --- main card ----------------------------------------------------------
const HERO = MARCA ? `position:relative;overflow:hidden;border-radius:24px;color:${C.cacao};background-color:${C.rosa};` : `position:relative;overflow:hidden;border-radius:${RADIO.principal}px;color:${C.blanco};background-color:${C.r600};background-image:linear-gradient(150deg,#9C6864,${C.r600} 60%);box-shadow:${SOMBRA.principal};`;
// The illustration lives in the right 40%, fades out before the text column and fades at its foot, so a cropped drawing never ends in a hard edge.
const fig = (src, o = {}) => h('img', { src: `ill/${src}`, alt: '', style: `position:absolute;right:${o.right ?? -14}px;${o.top !== undefined ? `top:${o.top}px` : `bottom:${o.bottom ?? 56}px`};width:${o.w || 176}px;opacity:.9;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 40%),linear-gradient(#000 78%,transparent 98%);mask-image:linear-gradient(90deg,transparent 0,#000 40%),linear-gradient(#000 78%,transparent 98%);-webkit-mask-composite:source-in;mask-composite:intersect;pointer-events:none` });
const heroLine = (ic, text) => h('div', 'display:flex;align-items:center;gap:6px;position:relative', icon(ic, 16), tx('compacto', text));
const heroLink = (text, href) => h('a', { style: `display:inline-flex;align-items:center;gap:2px;min-height:44px;color:${C.cacao};text-decoration:none;position:relative`, href: href || '#' }, tx('boton-chico', text), icon('chev', 16));
// hero({ ey, title, lines:[[icon,text]], fig, pill, link, linkHref, textW }) — the next class, the total to confirm.
const hero = (o) => h('div', { style: `${HERO}padding:20px 20px 8px;display:flex;flex-direction:column;gap:6px`, 'data-c': 'tarjeta-principal' },
  o.fig && fig(o.fig, o.figO),
  h('div', `display:flex;flex-direction:column;gap:6px;max-width:${o.textW || 230}px;position:relative`,
    o.ey && tx('etiqueta', o.ey), tx(o.big ? 'cifra-grande' : 'titulo-seccion', o.title, '', { raw: o.raw }), (o.lines || []).map(([ic, t]) => heroLine(ic, t))),
  o.body,
  h('div', `display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:${MARCA && o.foot ? 'auto' : `${o.compact ? 4 : o.fig ? 30 : 6}px`};position:relative;min-height:44px`, o.pill ? (MARCA ? tx('etiqueta', o.pill) : pill(o.pill, 'white')) : h('span'), o.link && heroLink(o.link, o.linkHref)));
// heroBig({ pill, hour, name, lines, fig, note, cancel }) — a booking with the hour as the first thing read.
const heroBig = (o) => h('div', { style: `${HERO}padding:16px 20px ${o.cancel ? 4 : 16}px;display:flex;flex-direction:column;gap:5px`, 'data-c': 'tarjeta-principal' },
  o.fig && fig(o.fig, { top: 14, w: o.figW || 150, right: -12, ...(o.figO || {}) }),
  h('div', 'position:relative;align-self:flex-start', pill(o.pill, 'white')),
  tx('hora-grande', o.hour, 'margin-top:6px;position:relative'), tx('titulo-seccion', o.name, 'position:relative'),
  (o.lines || []).map(([ic, t]) => heroLine(ic, t)),
  o.note && h('div', `display:flex;align-items:center;gap:6px;margin-top:6px;padding-top:10px;border-top:1px solid ${C.r400};position:relative`, icon(o.noteIcon || 'clock', 16), tx('compacto-600', o.note)),
  o.body,
  o.cancel && h('a', { style: `display:inline-flex;align-items:center;min-height:44px;align-self:flex-start;color:${C.blanco};position:relative`, href: o.cancelHref || '#' }, tx('enlace', o.cancel)));

// --- buttons ------------------------------------------------------------
// The one solid button of a screen. kind: 'solid' | 'outline' | 'danger' (outline in Destructivo) | 'white' (inside the main card).
const btn = (text, o = {}) => {
  const k = o.kind || 'solid';
  if (MARCA) {
    const solid = k === 'solid' || k === 'off';
    const m = solid ? `background:${C.r600};color:#FFFFFF;border:1.5px solid ${C.r600};${k === 'off' ? 'opacity:.4;' : ''}` : k === 'danger' ? `background:${C.blanco};color:${C.destructivo};border:1.5px solid ${C.destructivo};` : `background:${C.blanco};color:${C.plomo};border:1.5px solid ${C.plomo};`;
    return h(o.href ? 'a' : 'button', { style: `display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:${o.small ? 44 : 52}px;padding:0 16px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;cursor:pointer;${m}${o.style || ''}`, href: o.href, 'data-c': solid ? 'boton-solido' : 'boton', 'aria-disabled': k === 'off' ? 'true' : undefined, type: o.href ? undefined : 'button' },
      o.icon && icon(o.icon, 18), o.busy && h('span', `width:16px;height:16px;border-radius:8px;border:2px solid ${C.r300};border-top-color:#FFFFFF;box-sizing:border-box`), tx(solid ? (o.small ? 'boton-laptop' : 'boton') : o.small ? 'borde-laptop' : 'boton-borde', text));
  }
  const st = { solid: `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600};`, outline: `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r600};`, danger: `background:${C.blanco};color:${C.destructivo};border:1.5px solid ${C.destructivo};`, white: `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.blanco};`, off: `background:${C.blanco};color:${C.r600};border:1.5px dashed ${C.r400};` }[k];
  return h(o.href ? 'a' : 'button', { style: `display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:${o.small ? 44 : 52}px;padding:0 16px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;cursor:pointer;${st}${o.style || ''}`, href: o.href, 'data-c': k === 'solid' ? 'boton-solido' : 'boton', 'aria-disabled': k === 'off' ? 'true' : undefined, type: o.href ? undefined : 'button' },
    o.icon && icon(o.icon, 18), o.busy && h('span', `width:16px;height:16px;border-radius:8px;border:2px solid ${C.r300};border-top-color:${C.blanco};box-sizing:border-box`), tx(o.small ? 'boton-chico' : 'boton', text));
};
const link = (text, o = {}) => h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 8px;color:${o.danger ? C.destructivo : C.enlace};${o.center === false ? 'align-self:flex-start;padding:0;' : 'align-self:center;'}`, href: o.href || '#', 'data-c': 'enlace' }, tx(o.style || 'enlace', text));
const smallBtn = (text, ic, href) => h('a', { style: `display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;background:${C.blanco};color:${C.r600};border:1px solid ${C.r400};text-decoration:none;align-self:flex-start`, href: href || '#', 'data-c': 'boton' }, ic && icon(ic, 16), tx('boton-chico', text));

// --- cards, ring, tiles -------------------------------------------------
const card = (kids, style = '', attrs = {}) => h(attrs.href ? 'a' : 'div', { style: `${CARD}${attrs.href ? `display:block;text-decoration:none;color:${C.r600};` : ''}${style}`, 'data-c': 'tarjeta', ...attrs }, kids);
const ring = (n, of, size = 72, label) => {
  const r = size / 2 - 5; const len = 2 * Math.PI * r; const on = of ? Math.max(0, Math.min(1, n / of)) * len : 0;
  return h('div', { style: `position:relative;width:${size}px;height:${size}px;flex-shrink:0`, role: 'img', 'aria-label': `${n} de ${of}` },
    `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${C.r100}" stroke-width="7"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${C.r600}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${on.toFixed(1)} ${len.toFixed(1)}"/></svg>`,
    h('div', 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px', tx('cifra', String(n)), label !== false && tx('pastilla', label || `de ${of}`)));
};
// planCard({ n, of, ey, name, lines, href, leaf }) — the ring always says what the total is. The leaf decoration is opt-in and only for a card whose text is short enough to stay clear of it (rule 13).
const planCard = (o) => card([o.leaf === true && h('img', { src: 'ill/hojas.png', alt: '', style: 'position:absolute;right:30px;bottom:-10px;width:64px;opacity:.7;pointer-events:none' }),
  ring(o.n, o.of, o.size || 72, o.ringLabel),
  h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;position:relative', o.ey && tx('etiqueta', o.ey), tx('titulo-fila', o.name), (o.lines || []).map((l) => tx('secundario', l))),
  o.chev !== false && icon('chev', 18)], 'position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;padding:14px 14px;min-height:72px', { href: o.href, 'data-c': 'plan' });
const icoDisc = (ic, size = 40) => h('span', `${MARCA ? `color:${C.plomo};` : ''}width:${size}px;height:${size}px;border-radius:50%;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, icon(ic, size / 2));
const tiles = (items, cols = 2) => h('div', `display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:10px`, items.map((it) => card([icoDisc(it.icon), tx('compacto-600', it.label, 'flex:1;min-width:0'), it.lock && icon('lock', 16)], 'display:flex;align-items:center;gap:10px;padding:12px 12px;min-height:44px', { href: it.href || '#', 'data-c': 'acceso' })));

// statTile({ icon, pill, figure, label, href }) — a figure of the day with its state as a label (staff homes).
const statTile = (o) => card([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:6px', icoDisc(o.icon, 36), o.pill && pill(o.pill[0], o.pill[1] || 'outline')), tx('cifra', o.figure, 'margin-top:8px'), tx('compacto-600', o.label)], 'display:flex;flex-direction:column;gap:4px;padding:12px 14px', { href: o.href || '#', 'data-c': 'cifra-del-dia' });
// Two-state choice inside a row (Vino / No vino): selected = rosa profundo fill.
const pair = (list, on) => h('span', 'display:flex;gap:6px;flex-shrink:0', list.map((t, i) => h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:58px;padding:0 10px;box-sizing:border-box;border-radius:999px;text-decoration:none;${i === on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r400};`}`, href: '#', 'data-sel': i === on ? '1' : undefined }, tx('pastilla', t))));

// --- list rows ----------------------------------------------------------
const thumb = (type) => { const [src, w] = illOf(type); return h('span', `width:48px;height:48px;border-radius:50%;background:${C.r100};box-shadow:inset 0 0 0 1px ${C.r200};position:relative;overflow:hidden;flex-shrink:0`, h('img', { src: `ill/${src}`, alt: '', style: `position:absolute;left:50%;top:50%;width:${w}px;transform:translate(-50%,-50%)` })); };
const avatar = (initials) => (MARCA ? h('span', `width:40px;height:40px;border-radius:50%;background:${C.r100};color:${C.plomo};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tx('boton-chico', initials)) : h('span', `width:40px;height:40px;border-radius:50%;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tx('pastilla', initials)));
// row({ type | initials | icon, top, title, sub, right, pill:[text,kind], chev, sel, href, after }) — main fact on top, detail below, state on the right.
// In the Brand Book the hour of a class row is Crimson 22, and the open row is a rounded Rosa profundo block inside its box (344e, 344q).
const row = (o) => h(o.href ? 'a' : 'div', { style: `display:flex;align-items:center;gap:10px;padding:${o.pad ?? 10}px ${MARCA ? 'var(--lado)' : '12px'};min-height:48px;text-decoration:none;color:${MARCA && o.danger ? C.destructivo : C.r600};${o.sel ? `background:${C.r600};color:${C.blanco};${MARCA ? 'border-radius:16px;margin:4px;padding:12px;' : ''}` : ''}`, href: o.href, 'data-c': 'fila', 'data-sel': o.sel ? '1' : undefined },
  o.type ? thumb(o.type) : o.initials ? avatar(o.initials) : o.icon ? (MARCA && o.danger ? icoDisc(o.icon).replace(/(?<![-\w])color:[^;"]+/, `color:${C.destructivo}`) : icoDisc(o.icon)) : null,
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', o.top && tx(MARCA ? 'hora-lista' : 'titulo-lista', o.top), tx(o.top ? 'compacto-600' : 'titulo-fila', o.title), o.sub && tx('secundario', o.sub), o.sub2 && tx('secundario', o.sub2), o.pillBelow && h('span', 'margin-top:4px;align-self:flex-start', pill(o.pillBelow[0], o.sel ? 'white' : o.pillBelow[1] || 'outline'))),
  o.amount && tx('titulo-lista', o.amount, 'white-space:nowrap'), o.right && tx('compacto-600', o.right, 'white-space:nowrap'), o.pill && pill(o.pill[0], o.sel ? 'white' : o.pill[1] || 'outline'), o.after, o.chev !== false && (o.href || o.chev) && icon('chev', 16));
const rows = (list, style = '') => (MARCA ? (kids) => h('div', { style: `${CAJA}overflow:hidden;${style}`, 'data-c': 'lista' }, kids) : (kids) => card(kids, `overflow:hidden;${style}`, { 'data-c': 'lista' }))(list.map((r, i) => [i > 0 && !(MARCA && (r.sel || list[i - 1].sel)) && h('div', `height:1px;background:${C.r100};margin:0 ${MARCA ? 'var(--lado)' : '12px'}`), typeof r === 'string' ? r : row(r)]));
const menu = (items) => rows(items.map((it) => row({ pad: 6, icon: it.icon, title: it.label, sub: it.sub, pill: it.pill, right: it.right, href: it.href || '#', chev: true })));

// --- selection controls -------------------------------------------------
// One colour for «selected» everywhere: rosa profundo fill with white text.
const days = (list, gapPx = 6) => h('div', { style: `display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:${gapPx}px`, 'data-c': 'tira-de-dias' }, list.map((d) => h('a', { style: `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:58px;padding:6px 0;box-sizing:border-box;border-radius:${RADIO.celda}px;position:relative;text-decoration:none;${d.on ? `background:${C.r600};color:${C.blanco};` : `background:${C.blanco};color:${C.r600};`}box-shadow:${SOMBRA.disco}`, href: d.href || '#', 'data-sel': d.on ? '1' : undefined },
  tx('pastilla', d.l), tx('titulo-lista', String(d.n)), d.c !== undefined && tx('pastilla', String(d.c)), d.dot && h('span', `position:absolute;left:50%;bottom:5px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:${d.on ? C.blanco : C.r600}`))));
const chips = (list, on = 0, wrap = false) => h('div', { style: `display:flex;gap:6px;${wrap ? 'flex-wrap:wrap' : 'margin-right:-16px;overflow:hidden'}`, 'data-c': 'filtros', 'data-asoma': wrap ? undefined : '1' }, list.map((c, i) => h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;text-decoration:none;flex-shrink:0;${i === on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r400};`}`, href: '#', 'data-sel': i === on ? '1' : undefined }, tx('pastilla', c))));
const seg = (list, on = 0, hrefs = []) => h('div', { style: `display:grid;grid-template-columns:repeat(${list.length},minmax(0,1fr));background:${C.blanco};border-radius:999px;padding:4px;${MARCA ? '--riel:1;' : `box-shadow:${SOMBRA.disco}`}`, 'data-c': 'selector' }, list.map((s, i) => h('a', { style: `display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:999px;text-decoration:none;${i === on ? `background:${C.r600};color:${C.blanco};` : `color:${C.r600};`}`, href: hrefs[i] || '#', 'data-sel': i === on ? '1' : undefined }, tx('boton-chico', s))));
const select = (text, ic = 'pin') => h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;background:${C.blanco};color:${C.r600};text-decoration:none;align-self:flex-start;${MARCA ? `border:1px solid ${C.r400}` : `box-shadow:${SOMBRA.disco}`}`, href: '#', 'data-c': 'selector-de-lista' }, icon(ic, 16), tx('compacto-600', text), icon('down', 16));
// An informative line: icon and text on a white strip, never the shape or shadow of a button.
const note = (ic, html, o = {}) => h('div', { style: `display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border-radius:${RADIO.celda}px;background:${C.blanco};color:${o.danger ? C.destructivo : C.r600}${MARCA ? `;border:1px solid ${o.danger ? C.destructivo : C.linea}` : ''}`, 'data-c': 'aviso' }, icon(ic, 18, 'currentColor', 'margin-top:1px'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('compacto', html, '', { raw: true }), o.action && h('a', { style: `color:inherit;min-height:44px;display:inline-flex;align-items:center;align-self:flex-start${MARCA ? `;color:${C.enlace};text-decoration:none` : ''}`, href: o.href || '#' }, tx('enlace', o.action))));
const b = (text) => `<b style="font-weight:${MARCA ? 500 : 600}">${esc(text)}</b>`;

// --- tab bar ------------------------------------------------------------
const TABS = {
  trainer: [['cal', 'Agenda', 'E-I01.dc.html'], ['money', 'Mis pagos'], ['user', 'Perfil']],
  admin: [['money', 'Pagos', 'E-D01.dc.html'], ['users', 'Clientas'], ['clock', 'Horario'], ['user', 'Perfil']],
  client: [['home', 'Inicio', 'C02-inicio-con-plan.dc.html'], ['cal', 'Reservar', 'C03-reservar.dc.html'], ['clock', 'Mis reservas', 'C05-mis-reservas.dc.html'], ['user', 'Perfil', 'C18-perfil.dc.html']],
};
// tabBar(items, activeIndex): floating, a label on every tab, the active one in a filled disc, a fade under it.
const tabBar = (items, on, o = {}) => [h('div', `position:absolute;left:0;right:0;bottom:0;height:126px;background:linear-gradient(to top,${C.r50} 55%,rgba(254,246,242,0));pointer-events:none`),
  h('nav', { style: `position:absolute;${o.w ? `left:50%;width:${o.w}px;margin-left:-${o.w / 2}px` : 'left:16px;right:16px'};bottom:22px;height:68px;border-radius:34px;background:${C.blanco};box-shadow:${MARCA ? 'var(--sombra-barra)' : SOMBRA.flotante};border:1px solid ${MARCA ? C.suave : C.r100};display:grid;grid-template-columns:repeat(${items.length},minmax(0,1fr));align-items:center;box-sizing:border-box`, 'data-c': 'barra-de-pestanas' },
    items.map(([ic, label, href], i) => h('a', { style: `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:56px;color:${MARCA && i === on ? C.enlace : C.r600};text-decoration:none`, href: href || '#', 'aria-current': i === on ? 'page' : undefined },
      i === on && !MARCA ? h('span', `width:36px;height:36px;border-radius:18px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;margin-top:-6px`, icon(ic, 20)) : icon(ic, 22), tx(i === on ? (MARCA ? 'pestana-activa' : 'pastilla') : 'pestana', label))))];

module.exports = { CAJA, cerrar, abrir, statTile, pair, CARD, HERO, ILL, pill, disc, topHome, title, greeting, sec, fig, hero, heroBig, heroLine, heroLink, btn, link, smallBtn, card, ring, planCard, icoDisc, tiles, thumb, avatar, row, rows, menu, days, chips, seg, select, note, b, tabBar, TABS, rowf };
