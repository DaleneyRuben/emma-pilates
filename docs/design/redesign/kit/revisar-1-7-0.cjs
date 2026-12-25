// Phase 2, layer 1: checks every converted board against the 1.7.0 table of 344j (as approved on 2026-12-18) in a real browser.
// Usage: node revisar-1-7-0.cjs <design dir> [report.json]   (the folder that holds client/ and staff/)
// For every element with text of its own, and every icon, it reads the computed style and the colour behind it, and reports:
//   familia      a font other than Fira Sans, Crimson Pro or Oranienbaum
//   color        a text or icon colour outside the 1.7.0 inks
//   rosa-texto   Rosa profundo #93615D on text that is not a link, a tab, a selection or a button
//   cacao        text on Rosa empolvado #DABDB8 that is not rosa cacao #6A4643, or cacao anywhere else
//   blanco       a white box (#FFFDFA or #FFFFFF) inside a Rosa empolvado card
//   sombra       a box shadow other than an inset outline, outside the tab bar; the one exception is the box that waits in the
//                Administrator's Inicio (E-D01*, E-D03), with its approved shadow and no other (drawing 8D, 2026-12-24)
//   fondo        a background colour outside the 1.7.0 surfaces
//   contraste    text under 4.5:1 (3:1 when large) or an icon under 3:1, unless it is disabled (opacity under 1)
//   imagen       an image that does not load
//   tarjeta-principal  a main card that is not flat Rosa empolvado
//   oscuro       a large Plomo or black surface outside the keyboard and the system's own windows (the promotion viewer's
//                #1E1716 is the table's, row 58)
//   tarjeta-blanca  a white box with the card radius 20 left as a card (the table makes it flat; not the plan summary nor a grid tile or a promotion in the swipe row, 344q; nor the evaluation's days and times, 344s; nor its second appointment, 344t; nor a calendar, a day picker, «Tu primera clase», «Sin plan activo», a message bubble or one of several branches, 344u)
//   desborde     text wider than its box, or taller than a box of fixed height
//   viejo        an old colour or font left in the source (Rosa Emma tints, Lora, Work Sans)
// A promotion's artwork (a 120° gradient box) is the studio's image and is skipped.
const fs = require('fs');
const path = require('path');
// Playwright comes from the admin web's dependencies, in this checkout or, from a worktree, in the main one.
const { chromium } = require(require.resolve('@playwright/test', { paths: [path.join(__dirname, '../../../../apps/admin-web'), path.join(__dirname, '../../../../../../../apps/admin-web')] }));

if (!process.argv[2]) throw new Error('usage: node revisar-1-7-0.cjs <design dir> [report.json]');
const dir = path.resolve(process.argv[2]);
const report = process.argv[3];
const files = ['client/phone', 'client/tablet', 'staff/phone', 'staff/tablet']
  .flatMap((d) => fs.readdirSync(path.join(dir, d)).filter((f) => f.endsWith('.dc.html')).sort().map((f) => `${d}/${f}`));
const VIEJO = ['#FEF6F2', '#F9F4F2', '#FFFBFB', '#F9E7DF', '#E7CCBF', '#DAB9AB', '#CDA697', '#B78380', '#9C6864', '#B68382', 'rgba(147,97,93', 'rgba(231,204,191', 'rgba(255,251,251', 'rgba(254,246,242', 'Lora', 'Work Sans'];

const inPage = (adminHome) => {
  const hex = (c) => {
    const m = c.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/); if (!m) return { hex: c, a: 1 };
    const h = '#' + [m[1], m[2], m[3]].map((x) => Math.round(+x).toString(16).padStart(2, '0')).join('').toUpperCase();
    return { hex: h, a: m[4] === undefined ? 1 : +m[4], rgb: [+m[1], +m[2], +m[3]] };
  };
  const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const mix = (fg, a, bg) => fg.map((c, i) => c * a + bg[i] * (1 - a));
  const bgOf = (el) => {
    const layers = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e); const c = hex(cs.backgroundColor);
      // A gradient or picture behind the text (the lock screen, a promotion's artwork) has no single colour: no contrast is read.
      if (cs.backgroundImage !== 'none' && !/^radial-gradient/.test(cs.backgroundImage) && c.a < 1) return { rgb: null, top: null, solidHex: 'imagen' };
      if (c.a > 0) { layers.push({ c, el: e }); if (c.a === 1) break; }
    }
    let rgb = [250, 247, 242];
    for (const l of layers.reverse()) rgb = mix(l.c.rgb, l.c.a, rgb);
    const solid = layers.length ? layers[layers.length - 1] : null;
    return { rgb, top: layers.length ? layers[0] : null, solidHex: solid && solid.c.a === 1 ? solid.c.hex : null };
  };
  const faded = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) if (+getComputedStyle(e).opacity < 1) return true; return false; };
  const insideRose = (el) => { for (let e = el.parentElement; e; e = e.parentElement) if (hex(getComputedStyle(e).backgroundColor).hex === '#DABDB8') return e; return null; };
  const linky = (el) => !!el.closest('a,button,[role="button"],[role="link"],[role="tab"],[aria-current],[aria-selected="true"],[aria-pressed="true"],[data-sel]');
  const hidden = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width === 0 || r.height === 0 || s.visibility === 'hidden' || s.display === 'none'; };
  const name = (el) => (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40) || `<${el.tagName.toLowerCase()}>`;
  const INKS = ['#4A4A4A', '#93615D', '#6A4643', '#FFFFFF', '#FFFDFA', '#A04640'];
  const SURF = ['#FAF7F2', '#FFFDFA', '#EFE1DD', '#DABDB8', '#D8C9BB', '#C8A09D', '#4A4A4A', '#93615D', '#6A4643', '#A04640', '#1E1716', '#FFFFFF', '#000000'];
  // 8D: the waiting box's own shadow, on its own boards only.
  const waitingBox = (el, s) => adminHome && el.tagName === 'A' && s.borderTopLeftRadius === '18px' && s.boxShadow === 'rgba(147, 97, 93, 0.9) 0px 10px 18px -14px';
  const out = [];
  const add = (regla, el, detalle) => out.push({ regla, texto: name(el), detalle });
  const screen = document.querySelector('[data-c="pantalla"]') || document.body;
  for (const el of screen.querySelectorAll('*')) {
    if (['SCRIPT', 'STYLE', 'TEMPLATE', 'HELMET'].includes(el.tagName) || el.closest('script,style,template,helmet')) continue;
    // A promotion's artwork stands for the studio's uploaded image (344o, piece 7): its colours are its own.
    if (el.closest('[style*="linear-gradient(120deg"]')) continue;
    const s = getComputedStyle(el);
    if (el.tagName === 'IMG' && (!el.complete || el.naturalWidth === 0) && el.getAttribute('src')) add('imagen', el, el.getAttribute('src'));
    const bgc = hex(s.backgroundColor);
    if (bgc.a > 0 && !SURF.includes(bgc.hex)) add('fondo', el, `${bgc.hex} a=${bgc.a}`);
    if (s.boxShadow !== 'none' && !el.closest('[data-c="barra-de-pestanas"]') && s.boxShadow.split(/,(?![^(]*\))/).some((x) => !/inset/.test(x)) && !waitingBox(el, s)) add('sombra', el, s.boxShadow.slice(0, 60));
    if (bgc.a > 0 && ['#FFFDFA', '#FFFFFF'].includes(bgc.hex) && insideRose(el) && !hidden(el)) add('blanco', el, `${bgc.hex} en ${insideRose(el).getAttribute('data-c') || insideRose(el).tagName.toLowerCase()} · ${el.getAttribute('data-c') || el.tagName.toLowerCase()}`);
    const edge = ['Top', 'Right', 'Bottom', 'Left'].find((k) => parseFloat(s[`border${k}Width`]) > 0 && ['#FFFDFA', '#FFFFFF'].includes(hex(s[`border${k}Color`]).hex));
    if (edge && bgc.hex !== hex(s[`border${edge}Color`]).hex && insideRose(el) && !hidden(el)) add('blanco', el, `borde ${hex(s[`border${edge}Color`]).hex} en ${insideRose(el).getAttribute('data-c') || 'rosa'}`);
    // A white card left as a box (the table makes white cards flat; only the plan summary, sheets, fields and the tab bar keep one).
    { const q = el.getBoundingClientRect();
      if (['#FFFDFA', '#FFFFFF'].includes(bgc.hex) && parseFloat(s.borderTopLeftRadius) === 20 && q.width >= 240 && q.height >= 56 && !el.closest('nav,[data-c="aviso-push"],[data-c="plan"],[data-c="cifra-del-dia"],[data-c="cuadricula"] > *,[data-c="horarios"],[data-c="otra-evaluacion"],[data-c="cita"],[data-c="semana"],[data-c="tarjeta-calendario"],[data-c="primera-clase"],[data-c="sucursal"],[data-c="estado"],[style*="20px 20px 20px 6px"],[style*="scroll-snap-align"],[data-c^="hoja"],[role="dialog"],[data-c="campo"],[data-c="pie-de-accion"],[data-c="panel-de-pie"],[style*="linear-gradient(120deg"]') && !el.querySelector('input,textarea,[data-c="tira-de-dias"],[data-c="fecha-de-inicio"],[data-asoma="1"],[style*="repeat(7,"]') && !hidden(el)) add('tarjeta-blanca', el, `${Math.round(q.width)}x${Math.round(q.height)} r=${s.borderTopLeftRadius}`); }
    // The main card is flat Rosa empolvado; nothing large is dark outside the promotion viewer.
    if (el.getAttribute('data-c') === 'tarjeta-principal' && !hidden(el) && (bgc.hex !== '#DABDB8' || s.backgroundImage !== 'none')) add('tarjeta-principal', el, `${bgc.hex} ${s.backgroundImage.slice(0, 60)}`);
    { const q = el.getBoundingClientRect();
      if ((['#4A4A4A', '#000000'].includes(bgc.hex) && bgc.a > 0.5 || /rgb\(94, 90, 89\)|rgb\(74, 74, 74\)/.test(s.backgroundImage)) && q.width >= 200 && q.height >= 60 && !el.closest('[data-c="visor"],[data-c="teclado"],[data-c="ventana-del-sistema"],[data-c="velo"]') && !hidden(el)) add('oscuro', el, `${bgc.hex} ${Math.round(q.width)}x${Math.round(q.height)}`); }
    // Text that draws outside its own box or a box around it (a label wider than its button, an eyebrow that wraps out of a
    // 26 px pill). Absolutely placed pieces (badges, rings) and boxes that clip or scroll are left alone.
    const texts = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (texts.length && s.position !== 'absolute') {
      const rg = document.createRange(); let t = null;
      for (const n of texts) { rg.selectNodeContents(n); const q = rg.getBoundingClientRect(); t = t ? { l: Math.min(t.l, q.left), r: Math.max(t.r, q.right), t: Math.min(t.t, q.top), b: Math.max(t.b, q.bottom) } : { l: q.left, r: q.right, t: q.top, b: q.bottom }; }
      for (let a = el, k = 0; a && a !== screen && k < 4; a = a.parentElement, k += 1) {
        const as = getComputedStyle(a); if (as.overflowX !== 'visible' || as.overflowY !== 'visible' || (a !== el && as.position === 'absolute')) break;
        if (as.display === 'inline') continue;
        const q = a.getBoundingClientRect();
        const me = el.getBoundingClientRect(); const tall = a !== el && a.style.height && (me.bottom > q.bottom + 1 || me.top < q.top - 1);
        if (t.l < q.left - 1 || t.r > q.right + 1 || tall) { add('desborde', el, `texto ${Math.round(t.r - t.l)}x${Math.round(t.b - t.t)} fuera de <${a.tagName.toLowerCase()}${a.getAttribute('data-c') ? ` ${a.getAttribute('data-c')}` : ''}> ${Math.round(q.width)}x${Math.round(q.height)}`); break; }
        if (as.position === 'absolute') break;
      }
    }
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const icon = el.tagName === 'svg' && !el.closest('svg:not(:scope)') && el.getBoundingClientRect().width >= 10;
    if (!own && !icon) continue;
    const ink = icon ? hex(el.getAttribute('stroke') && el.getAttribute('stroke') !== 'currentColor' && el.getAttribute('stroke') !== 'none' ? el.getAttribute('stroke') : s.color) : hex(s.color);
    if (icon && el.getAttribute('stroke') === 'none' && el.getAttribute('fill') === 'none') continue;
    if (own) { const fam = s.fontFamily.split(',')[0].replace(/["']/g, '').trim(); if (!['Fira Sans', 'Crimson Pro', 'Oranienbaum'].includes(fam)) add('familia', el, fam); }
    const bg = bgOf(el);
    const dim = faded(el);
    const onDark = bg.solidHex === '#1E1716' || el.closest('[data-c="visor"]');
    if (!INKS.includes(ink.hex) && !onDark && !(ink.hex === '#4A4A4A' && ink.a < 1)) add('color', el, `${ink.hex} a=${ink.a}`);
    if (ink.hex === '#93615D' && !icon && !linky(el) && el.getAttribute('aria-hidden') !== 'true' && !el.closest('[data-c="etiqueta"],[data-c="aviso"],[data-c="toast"]')) add('rosa-texto', el, '#93615D');
    const rose = bg.solidHex === '#DABDB8';
    if (rose && ink.hex !== '#6A4643' && !dim) add('cacao', el, `${ink.hex} sobre #DABDB8`);
    if (!rose && ink.hex === '#6A4643' && !insideRose(el)) add('cacao', el, `cacao fuera de Rosa empolvado (${bg.solidHex})`);
    if (!dim && !onDark && ink.rgb && bg.rgb) {
      const fg = mix(ink.rgb, ink.a, bg.rgb); const r = ratio(fg, bg.rgb);
      const size = parseFloat(s.fontSize); const bold = +s.fontWeight >= 600;
      const need = icon ? 3 : (size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5);
      if (r < need - 0.005) add('contraste', el, `${r.toFixed(2)}:1 (${need}) ${ink.hex} sobre ${bg.solidHex}`);
    }
  }
  return out;
};

(async () => {
  const browser = await chromium.launch();
  const results = {};
  const queue = [...files];
  const worker = async () => {
    const page = await browser.newPage({ viewport: { width: 1300, height: 1300 } });
    // The boards' own web fonts load, so overflow is measured in the faces the boards use, not a wider fallback.
    for (let f; (f = queue.shift());) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8');
      const adminHome = /\/E-D0(1|3)[^/]*$/.test(f);
      const all = src.slice(src.indexOf('<helmet>'));
      const body = adminHome ? all.replaceAll('box-shadow:rgba(147,97,93,0.9) 0 10px 18px -14px', '') : all;
      const found = VIEJO.filter((k) => body.replace(/linear-gradient\(120deg,[^)]*\)/g, '').includes(k)).map((k) => ({ regla: 'viejo', texto: k, detalle: '' }));
      await page.goto(`file://${path.join(dir, f)}`, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150);
      const fails = [...found, ...(await page.evaluate(inPage, adminHome))];
      if (fails.length) results[f] = fails;
    }
    await page.close();
  };
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await browser.close();
  const count = {}; for (const fails of Object.values(results)) for (const x of fails) count[x.regla] = (count[x.regla] || 0) + 1;
  console.log(`${files.length} tableros, ${Object.keys(results).length} con fallas`, JSON.stringify(count));
  if (report) fs.writeFileSync(report, JSON.stringify(results, null, 1));
  process.exitCode = Object.keys(results).length ? 1 : 0;
})();
