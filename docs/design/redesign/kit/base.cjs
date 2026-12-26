// Base of the redesign kit: tokens, text styles, icons and the element helper.
// Every board of the app redesign (option 3) is composed from these pieces so the look stays one system.
const C = {
  r50: '#FEF6F2', r100: '#F9E7DF', r200: '#E7CCBF', r300: '#DAB9AB', r400: '#CDA697', r500: '#B78380', r600: '#93615D',
  crema: '#F9F4F2', blanco: '#FFFBFB', destructivo: '#A04640',
};
const SOMBRA = {
  tarjeta: '0 4px 14px -8px rgba(147,97,93,.35)',
  principal: '0 10px 18px -14px rgba(147,97,93,.9)',
  flotante: '0 8px 22px -8px rgba(147,97,93,.55)',
  disco: '0 2px 6px rgba(147,97,93,.14)',
};
const RADIO = { tarjeta: 20, principal: 24, boton: 18, celda: 14, hoja: 28, pastilla: 999 };
const L = 'Lora,serif';
const S = "'Work Sans',sans-serif";
const f = (fam, size, weight, lh, extra = '') => `font-family:${fam};font-size:${size}px;font-weight:${weight};line-height:${lh};${extra}`;
// The Rosa Emma type scale (follow-up 285) plus the three styles the redesign adds: hora-grande, titulo-lista and pestana.
const T = {
  'titulo-pagina': f(L, 30, 500, 1.1),
  'hora-grande': f(L, 48, 500, 1),
  'titulo-seccion': f(L, 24, 500, 1.15),
  'titulo-bloque': f(L, 22, 500, 1.2),
  'titulo-lista': f(L, 18, 500, 1.2),
  'cifra-grande': f(L, 34, 500, 1),
  cifra: f(L, 24, 500, 1),
  destacado: f(S, 19, 700, 1.3),
  'titulo-fila': f(S, 16, 600, 1.25),
  boton: f(S, 16, 700, 1.2),
  'boton-chico': f(S, 14, 700, 1.2),
  cuerpo: f(S, 15, 400, 1.45),
  compacto: f(S, 14, 400, 1.4),
  'compacto-600': f(S, 14, 600, 1.4),
  secundario: f(S, 13, 400, 1.35),
  etiqueta: f(S, 12, 700, 1.2, 'letter-spacing:.12em;text-transform:uppercase;'),
  pastilla: f(S, 12, 700, 1.2),
  pestana: f(S, 12, 500, 1.2),
  enlace: f(S, 14, 700, 1.3, 'text-decoration:underline;'),
  'enlace-cuerpo': f(S, 15, 700, 1.4, 'text-decoration:underline;'),
  'enlace-secundario': f(S, 13, 700, 1.3, 'text-decoration:underline;'),
};

// The Brand Book look of the web (follow-up 345, owner's answers of 2026-12-22): MARCA_WEB=1 turns every token and text style into its
// row of the approved table. Without it the kit draws «opción 3» exactly as before. The boards write rosa 600 both for text and for
// fills; marca() below, run on the finished markup, turns the text ones into Plomo. C.enlace marks the text that stays Rosa profundo.
const MARCA = process.env.MARCA_WEB === '1';
C.enlace = C.r600; C.cacao = C.blanco; C.rosa = C.r600; C.suave = C.r100; C.linea = C.r100;
if (MARCA) {
  Object.assign(C, { r50: '#FAF7F2', r100: '#EFE1DD', r200: '#DABDB8', r300: '#DABDB8', r400: '#C8A09D', r500: '#93615D', r600: '#93615D', crema: '#EFE1DD', blanco: '#FFFDFA',
    enlace: 'var(--enlace)', cacao: '#6A4643', rosa: '#DABDB8', suave: 'var(--suave)', linea: '#DABDB8', plomo: '#4A4A4A', arena: '#D8C9BB' });
  Object.keys(SOMBRA).forEach((k) => { SOMBRA[k] = 'none'; });
  const O = 'Oranienbaum,serif'; const K = "'Crimson Pro',serif"; const F = "'Fira Sans',sans-serif";
  Object.assign(T, {
    'titulo-pagina': f(O, 34, 400, 1.1, 'letter-spacing:-.01em;'), 'hora-grande': f(O, 54, 400, 1), 'titulo-seccion': f(K, 26, 600, 1.15), 'titulo-bloque': f(K, 24, 600, 1.2),
    'titulo-lista': f(K, 20, 600, 1.2), 'hora-lista': f(K, 22, 600, 1.15), 'cifra-grande': f(O, 38, 400, 1), cifra: f(K, 26, 600, 1), destacado: f(F, 19, 600, 1.3), 'titulo-fila': f(F, 16, 500, 1.25),
    boton: f(F, 19, 700, 1.2), 'boton-borde': f(F, 16, 600, 1.2), 'boton-laptop': f(F, 16, 700, 1.2), 'borde-laptop': f(F, 15, 600, 1.2), 'boton-chico': f(F, 14, 600, 1.2), cuerpo: f(F, 15, 400, 1.45),
    ejemplo: f(F, 15, 400, 1.45, 'font-style:italic;'), compacto: f(F, 14, 400, 1.4), 'compacto-600': f(F, 14, 500, 1.4), secundario: f(F, 14, 400, 1.35),
    etiqueta: f(F, 14, 600, 1.2, 'letter-spacing:.12em;text-transform:uppercase;'), columna: f(F, 12, 600, 1.2, 'letter-spacing:.08em;text-transform:uppercase;'), pastilla: f(F, 12, 600, 1.2), pestana: f(F, 14, 500, 1.2), 'pestana-activa': f(F, 14, 600, 1.2),
    enlace: f(F, 14, 600, 1.3), 'enlace-cuerpo': f(F, 15, 600, 1.4), 'enlace-secundario': f(F, 14, 600, 1.3),
  });
}
// The last pass over a Brand Book board: text in Plomo, dividers in Rosa empolvado, the only shadow on the tab bar, Fira Sans, and
// the two filters that recolour the drawings (the same ones the approved app boards carry).
const matrix = (id, r, g, bl) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${bl} 0 0 0 1 0"/></filter></svg>`;
const marca = (html) => (!MARCA ? html : matrix('ilustracion-cacao', '0.4157', '0.2745', '0.2627') + matrix('rama-propuesta', '0.7843', '0.6275', '0.6157') + html
  .replace(/(?<![-\w])color:#93615D/g, 'color:#4A4A4A')
  .replace(/(border(?:-top|-bottom|-left)?:1px (?:solid|dashed) )#EFE1DD/g, '$1#DABDB8').replace(/height:1px;background:#EFE1DD/g, 'height:1px;background:#DABDB8')
  .replace(/<a style="(?![^"]*text-decoration)/g, '<a style="text-decoration:none;')
  .replace(/box-shadow:(?!inset|var)[^;"]*;?/g, '')
  .replace(/'Work Sans',sans-serif/g, "'Fira Sans',sans-serif")
  .replace(/rgba\(231,204,191/g, 'rgba(218,189,184').replace(/rgba\(147,97,93,\.5\)/g, 'rgba(74,74,74,.5)').replace(/rgba\(254,246,242,0\)/g, 'rgba(250,247,242,0)')
  .replace(/ · /g, '\u00a0· ') // the dot stays with the word before it: no line starts with «·»
  .replace(/Bs (?=\d)/g, 'Bs\u00a0') // an amount never breaks after «Bs»
  .replace(/--riel:[12];/g, 'border:1px solid #DABDB8;') // every selector has its outline (owner, 2026-12-22)
  .replace(/var\(--sombra-barra\)/g, '0 8px 22px -8px rgba(74,74,74,.55)').replace(/var\(--enlace\)/g, '#93615D').replace(/var\(--suave\)/g, '#EFE1DD')
  .replace(/src="ill\/((?!rama)[a-z0-9_]+\.png)"( alt="[^"]*")? style="/g, 'src="ill/$1"$2 style="filter:url(#ilustracion-cacao);'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const flat = (x) => (Array.isArray(x) ? x.map(flat).join('') : x === null || x === undefined || x === false ? '' : String(x));
// h('div', 'style', child, ...) or h('a', { style, href, 'data-c': 'x' }, child, ...). Children are trusted markup; use tx() for copy.
const h = (tag, attrs, ...kids) => {
  const a = typeof attrs === 'string' ? { style: attrs } : attrs || {};
  const at = Object.entries(a).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => ` ${k}="${String(v).replace(/"/g, '&quot;')}"`).join('');
  return `<${tag}${at}>${flat(kids)}</${tag}>`;
};
// A piece of copy in one of the text styles. Copy is escaped; pass { raw: true } when it carries its own markup.
const tx = (style, text, extra = '', o = {}) => {
  if (!T[style]) throw new Error(`text style ${style}`);
  return h(o.tag || 'span', { style: `${T[style]}${extra}`, ...(o.attrs || {}) }, o.raw ? text : esc(text));
};

const PATHS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.700-4.500 5.500-4.500s4.900 1.500 5.500 4.500M15.500 5.800a3 3 0 0 1 0 5.400M17 14.800c1.900.5 3.100 1.900 3.500 4.200"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4"/>',
  pin: '<path d="M12 21s-6.500-5.600-6.500-11a6.500 6.500 0 0 1 13 0C18.500 15.400 12 21 12 21z"/><circle cx="12" cy="10" r="2.2"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l8-8"/>',
  heart: '<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>',
  doc: '<rect x="5.5" y="3.5" width="13" height="17" rx="2.5"/><path d="M9 8.500h6M9 12h6M9 15.500h3.500"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.500 4.500"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M4 7.500l8 6 8-6"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 17.500h2"/>',
  face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.500v1.500M15 9.500v1.500M12 9.500v3.500h-1M9 15.500c1.800 1.400 4.200 1.400 6 0"/>',
  huella: '<path d="M12 10a2 2 0 0 0-2 2c0 1.020-.1 2.510-.260 4M14 13.120c0 2.380 0 6.380-1 8.880M17.290 21.020c.120-.6.430-2.300.5-3.020M2 12a10 10 0 0 1 18-6M2 16h.010M21.800 16c.2-2 .131-5.354 0-6M5 19.500C5.500 18 6 15 6 12a6 6 0 0 1 .340-2M8.650 22c.210-.660.450-1.320.570-2M9 6.800a6 6 0 0 1 9 5.200v2"/>',
  alert: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.200v.3"/>',
  info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500v.3"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.500v2.500H14zM17.500 17.500H20V20h-2.500zM20 14v.5M14 20v-.5"/>',
  money: '<rect x="3" y="6.500" width="18" height="11" rx="2.500"/><circle cx="12" cy="12" r="2.500"/><path d="M6.500 9.500v5M17.500 9.500v5"/>',
  snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>',
  pausa: '<circle cx="12" cy="12" r="8.500"/><path d="M10 9v6M14 9v6"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M3 7h18v3H3zM12 7v13M12 7c-1.500-3.500-5.500-3-4.500 0M12 7c1.500-3.500 5.500-3 4.500 0"/>',
  share: '<path d="M12 15V4M8 7.500L12 4l4 3.500M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M15.500 8.500V6.500a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  out: '<path d="M14 4.500h3.500a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9"/>',
  camera: '<rect x="3.500" y="7" width="17" height="12.500" rx="2.500"/><circle cx="12" cy="13" r="3.200"/><path d="M9 7l1.200-2.500h3.600L15 7"/>',
  upload: '<path d="M12 16V5M8 9l4-4 4 4M5 19h14"/>',
  trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7M10 11v5M14 11v5"/>',
  help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 .900-1 1.700M12 16.300v.3"/>',
  chat: '<path d="M4.500 6.500a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.500 3.500V16.500a2 2 0 0 1-2-2z"/>',
  wifi: '<path d="M4 9.500c4.700-4.300 11.300-4.300 16 0M7 13c3-2.600 7-2.600 10 0M10 16.300c1.200-1 2.800-1 4 0M12 19.300v.2"/>',
  tool: '<path d="M14.500 6a4 4 0 0 0-5 5L4 16.500 7.500 20l5.500-5.500a4 4 0 0 0 5-5L15.500 12 12 8.500z"/>',
  chart: '<path d="M4.500 19.500h15M7.500 16v-5M12 16V6.500M16.500 16v-7.500"/>',
  star: '<path d="M12 4l2.400 5 5.400.7-4 3.800 1 5.400L12 16.300 7.200 18.900l1-5.400-4-3.800 5.400-.7z"/>',
  flag: '<path d="M6 20.500V4.500M6 5h11l-2.500 4 2.500 4H6"/>',
};
// Stroke icon. Colour comes from currentColor unless given; aria-hidden because every icon sits beside its label.
const icon = (name, size = 20, color = 'currentColor', extra = '') => {
  if (!PATHS[name]) throw new Error(`icon ${name}`);
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;${extra}">${PATHS[name]}</svg>`;
};
const col = (gap, ...kids) => h('div', `display:flex;flex-direction:column;gap:${gap}px`, ...kids);
const rowf = (gap, ...kids) => h('div', `display:flex;align-items:center;gap:${gap}px`, ...kids);
const gap = (px) => h('div', `height:${px}px;flex-shrink:0`);

module.exports = { MARCA, marca, C, SOMBRA, RADIO, T, L, S, esc, flat, h, tx, icon, PATHS, col, rowf, gap };
