// Screen frames of the redesign (phone 390 × 844, tablet 834 × 1194) and the .dc.html document around a board.
const { MARCA, marca, C, h, flat } = require('./base.cjs');
const FUENTES = MARCA ? 'family=Crimson+Pro:wght@400;600&family=Fira+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Oranienbaum' : 'family=Lora:wght@400;500;600&family=Work+Sans:wght@400;500;600;700';
const { tabBar } = require('./parts.cjs');

// The height of the device a board of this width stands for: a longer board keeps the blobs of its device.
const device = { 320: 568, 360: 800, 375: 667, 390: 844, 800: 1280, 834: 1194, 1194: 834, 1280: 800 };
const blob = (w, hh, x, y) => (hh > (device[w] ?? hh) ? `${Math.round((w * x) / 100)}px ${Math.round((device[w] * y) / 100)}px` : `${x}% ${y}%`);
// The ground: near-white rosa 50 with soft brand-tone blobs kept in the corners, away from small text (rule 7), and the branch top right. Since 1.7.0, the sizes of the apps (packages/mobile-core/src/ui/ground.tsx, follow-up 376).
const ground = (w, hh) => (MARCA ? `background-color:${C.r50};background-image:radial-gradient(${blob(w, hh, 74, 24)} at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(${blob(w, hh, 84, 26)} at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%);` : `background-color:${C.r50};background-image:radial-gradient(${Math.round(w * 0.62)}px ${Math.round(hh * 0.2)}px at 100% 0,rgba(231,204,191,.95),rgba(231,204,191,0) 72%),radial-gradient(${Math.round(w * 0.7)}px ${Math.round(hh * 0.22)}px at 0 100%,rgba(231,204,191,.7),rgba(231,204,191,0) 70%);`);
const DECO = {
  rama: (s) => h('img', { src: 'ill/rama.png', alt: '', style: `position:absolute;right:${-20 * s}px;top:${30 * s}px;width:${112 * s}px;opacity:.9;pointer-events:none` }),
  plank: (s) => h('img', { src: 'ill/plank.png', alt: '', style: `position:absolute;right:${-34 * s}px;top:${12 * s}px;width:${128 * s}px;opacity:.45;pointer-events:none` }),
  none: () => '',
};
// screen({ w, h, body, tabs, on, over, deco, gap, pad, tabW, bg }) — body is a list of blocks stacked with one gap.
const screen = (o) => {
  const w = o.w || 390; const hh = o.h || 844; const tablet = w >= 768; const side = o.side ?? (tablet ? 32 : 16);
  const top = o.top ?? (tablet ? 44 : 62); const bottom = o.tabs ? 132 : 34;
  return h('div', { style: `width:${w}px;height:${hh}px;position:relative;overflow:hidden;${o.bg || ground(w, hh)}font-family:'Work Sans',sans-serif;color:${C.r600}`, 'data-c': 'pantalla', 'data-superficie': tablet ? 'tablet' : 'celular' },
    DECO[o.deco || 'rama'](tablet ? 1.3 : 1),
    h('div', `position:relative;box-sizing:border-box;min-height:100%;padding:${top}px ${side}px ${bottom}px;display:flex;flex-direction:column;gap:${o.gap ?? 12}px`, o.body),
    o.tabs && tabBar(o.tabs, o.on, { w: tablet ? 460 : undefined }),
    o.over);
};
// Two columns for the tablet (rule 31): list and detail, or facts and options.
const cols = (a, b, ratio = '1fr 1fr', gap = 24) => h('div', `display:grid;grid-template-columns:${ratio};gap:${gap}px;align-items:start`, h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', a), h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', b));
const panel = (kids) => h('div', { style: `padding:14px;background:${C.blanco};border-radius:26px;border:1px solid ${C.r100};box-shadow:0 10px 26px -18px rgba(147,97,93,.6);display:flex;flex-direction:column;gap:12px`, 'data-c': 'panel' }, kids);

const doc = (b) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${b.title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${FUENTES}&display=swap"><style>body{margin:0}a{color:${MARCA ? C.plomo : C.r600}}a:hover{color:${MARCA ? C.plomo : C.r600}}${flat(b.html).includes('animation:latido') ? '@keyframes latido{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}' : ''}</style></helmet>
${marca(flat(b.html))}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${b.w},"height":${b.h}}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`;

module.exports = { screen, cols, panel, doc, ground };
