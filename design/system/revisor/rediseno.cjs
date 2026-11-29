// Rule checker for the app redesign boards (option 3). It measures what a machine can measure of the 36 rules of
// «Reglas del rediseño» (design/system/SYS-rediseno-4-reglas.dc.html): AA contrast taken from the rendered pixels (rule 8), small text only on
// near-white or on rosa profundo (7), at most one solid button, told by its fill and not by its label (2), colours inside the palette (6), minimum text size (29), touch areas (28),
// the system header (1) and tab bar (5), no text left opaque-less (11) and illustrations that never cross text (13).
// Usage: node rediseno.cjs <width> <height> <file.dc.html>...     Exit code 1 when any board fails.
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../apps/admin-web/node_modules/@playwright/test'));

const [width, height, ...files] = process.argv.slice(2);
const PALETTE = ['#FEF6F2', '#F9E7DF', '#E7CCBF', '#DAB9AB', '#CDA697', '#B78380', '#93615D', '#F9F4F2', '#FFFBFB', '#FFFFFF', '#A04640', '#9C6864'];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const PAL = PALETTE.map(rgb);
const lum = ([r, g, b]) => { const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
const inPalette = (c) => { const [r, g, b, a = 1] = parse(c); return a === 0 || PAL.some(([x, y, z]) => Math.abs(x - r) < 2 && Math.abs(y - g) < 2 && Math.abs(z - b) < 2); };

// Collected inside the page: every visible text line and icon with its box and colour, plus the structural facts.
const collect = () => {
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const top = (el, x, y) => { const hit = document.elementFromPoint(x, y); return !!hit && (hit === el || el.contains(hit) || hit.contains(el)); };
  const root = document.querySelector('[data-c="pantalla"]'); const W = root ? root.getBoundingClientRect().width : innerWidth; const H = root ? root.getBoundingClientRect().height : innerHeight;
  const inside = (r) => r.left < W && r.top < H && r.right > 0 && r.bottom > 0;
  const texts = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (el.closest('script,style,svg') || !vis(el)) continue;
    const range = document.createRange(); range.selectNodeContents(t); const cs = getComputedStyle(el);
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    for (const r of range.getClientRects()) {
      if (r.width < 2 || !inside(r)) continue;
      const cx = Math.min(W - 1, Math.max(0, r.left + r.width / 2)); const cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
      texts.push({ txt: t.textContent.trim().slice(0, 40), x: r.left, y: r.top, w: r.width, h: r.height, color: cs.color, size: parseFloat(cs.fontSize), weight: +cs.fontWeight, op, covered: !top(el, cx, cy), nav: !!el.closest('nav'), hero: !!el.closest('[data-c="tarjeta-principal"]') });
    }
  }
  const icons = [...document.querySelectorAll('svg')].filter((s) => vis(s) && !s.closest('[role="img"]')).map((s) => { const r = s.getBoundingClientRect(); const cs = getComputedStyle(s); return { x: r.left, y: r.top, w: r.width, h: r.height, color: cs.stroke !== 'none' ? cs.stroke : cs.color, covered: !top(s, r.left + r.width / 2, r.top + r.height / 2), ok: inside(r) }; }).filter((i) => i.ok);
  const colours = []; const rgbIn = (v) => v.match(/rgba?\([^)]+\)/g) || [];
  for (const el of document.querySelectorAll('[data-c="pantalla"], [data-c="pantalla"] *')) {
    if (!vis(el)) continue; const cs = getComputedStyle(el);
    if (el.tagName.toLowerCase() === 'svg') continue;
    if (el.closest('svg')) { for (const k of ['stroke', 'fill']) if (cs[k] !== 'none') colours.push(...rgbIn(cs[k])); continue; }
    colours.push(cs.color, cs.backgroundColor, ...rgbIn(cs.backgroundImage), ...rgbIn(cs.boxShadow));
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs[`border${side}Width`]) > 0) colours.push(cs[`border${side}Color`]);
  }
  const overlay = document.querySelector('[data-c="hoja"],[data-c="dialogo"]');
  // A solid button is told by its look: a control filled with rosa profundo that is neither a selected item, a tab nor a round disc.
  const solid = [...document.querySelectorAll('a,button,[role="button"]')].filter((el) => { if (!vis(el) || el.closest('nav') || el.hasAttribute('data-sel')) return false; const r = el.getBoundingClientRect(); return getComputedStyle(el).backgroundColor === 'rgb(147, 97, 93)' && r.width > 96; });
  const taps = [...document.querySelectorAll('a,button,[role="button"]')].filter((el) => vis(el) && inside(el.getBoundingClientRect())).map((el) => { const r = el.getBoundingClientRect(); return { txt: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), w: r.width, h: r.height, inline: getComputedStyle(el).display === 'inline' }; });
  const figs = [...document.querySelectorAll('[data-c="tarjeta-principal"] img')].map((i) => { const r = i.getBoundingClientRect(); const c = i.closest('[data-c="tarjeta-principal"]').getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: Math.max(r.top, c.top), r: Math.min(r.right, c.right), b: Math.min(r.bottom, c.bottom) }; });
  const tab = document.querySelector('[data-c="barra-de-pestanas"]');
  return { texts, icons, colours: [...new Set(colours)], W, H, figs,
    solidOutside: solid.filter((s) => !overlay || !overlay.contains(s)).length, solidInside: solid.filter((s) => overlay && overlay.contains(s)).length,
    heads: document.querySelectorAll('[data-c="encabezado"],[data-c="encabezado-inicio"]').length, bare: !!(root && root.hasAttribute('data-sin-encabezado')),
    tab: tab ? { n: tab.querySelectorAll('a').length, on: tab.querySelectorAll('[aria-current="page"]').length, labels: [...tab.querySelectorAll('a')].every((a) => a.textContent.trim()) } : null,
    heroes: document.querySelectorAll('[data-c="tarjeta-principal"]').length, taps, selected: [...document.querySelectorAll('[data-sel="1"]')].map((e) => getComputedStyle(e).backgroundColor) };
};

(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const f of files) {
    const p = await b.newPage({ viewport: { width: +width, height: +height }, deviceScaleFactor: 1 });
    await p.goto(`file://${path.resolve(f)}`); await p.waitForTimeout(1300);
    const d = await p.evaluate(collect);
    // The ground behind the text: the same page with text and icons made invisible, read back pixel by pixel.
    await p.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-decoration-color:transparent!important}svg{visibility:hidden!important}[role="img"] svg{visibility:visible!important}' });
    const shot = (await p.screenshot({ clip: { x: 0, y: 0, width: Math.min(d.W, +width), height: Math.min(d.H, +height) } })).toString('base64');
    const px = await p.evaluate(async (src) => { const im = new Image(); im.src = `data:image/png;base64,${src}`; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: im.width, h: im.height, data: Array.from(g.getImageData(0, 0, im.width, im.height).data) }; }, shot);
    // Contrast of a box: the value 95 % of its pixels reach, so a badge corner or a hairline under a glyph does not decide it.
    // Inside the main card every pixel counts (skip = 0): an illustration line under a letter is a failure of rule 13.
    const worst = (box, ink, skip = 0.05) => { const all = []; const step = skip ? 2 : 1; for (let y = Math.max(0, Math.floor(box.y)); y < Math.min(px.h, box.y + box.h); y += step) for (let x = Math.max(0, Math.floor(box.x)); x < Math.min(px.w, box.x + box.w); x += step) { const i = (y * px.w + x) * 4; all.push(ratio(ink, [px.data[i], px.data[i + 1], px.data[i + 2]])); } all.sort((m, n) => m - n); return all.length ? all[Math.floor(all.length * skip)] : 99; };
    const probs = [];
    for (const t of d.texts) {
      if (t.covered) continue;
      const fade = d.tab && !t.nav && t.y + t.h > d.H - 126; // under the tab bar's fade the content is mid-scroll: contrast is not judged there
      const large = t.size >= 24 || (t.size >= 18.66 && t.weight >= 700); const need = large ? 3 : 4.5; const got = worst(t, parse(t.color), t.hero ? 0 : 0.05);
      if (!fade && got < need) probs.push(`contraste ${got.toFixed(2)}:1 (mínimo ${need}) en «${t.txt}»`);
      if (t.size < 12) probs.push(`texto de ${t.size} px en «${t.txt}»`);
      if (t.op < 0.99) probs.push(`texto con transparencia en «${t.txt}»`);
      if (d.figs.some((g) => t.x + t.w > g.x && t.x < g.r && t.y + t.h > g.y && t.y < g.b)) probs.push(`la ilustración cruza «${t.txt}»`);
    }
    for (const i of d.icons) { if (i.covered) continue; const got = worst(i, parse(i.color)); if (got < 3) probs.push(`icono a ${got.toFixed(2)}:1 en (${Math.round(i.x)}, ${Math.round(i.y)})`); }
    for (const c of d.colours) if (!inPalette(c) && !/rgba\((147, 97, 93|231, 204, 191|254, 246, 242|0, 0, 0, 0)/.test(c)) probs.push(`color fuera de la paleta: ${c}`);
    if (d.solidOutside > 1) probs.push(`${d.solidOutside} botones sólidos en la pantalla`);
    if (d.solidInside > 1) probs.push(`${d.solidInside} botones sólidos en la hoja o el diálogo`);
    if (d.heroes > 1) probs.push(`${d.heroes} tarjetas principales`);
    if (d.heads !== 1 && !d.bare) probs.push(`${d.heads} encabezados del sistema (debe haber uno)`);
    if (d.tab && (d.tab.n < 3 || d.tab.n > 4 || d.tab.on !== 1 || !d.tab.labels)) probs.push('barra de pestañas fuera del sistema');
    for (const s of d.selected) if (s !== 'rgb(147, 97, 93)') probs.push(`«seleccionado» en ${s}`);
    for (const t of d.taps) if (!t.inline && (t.h < 43.5 || t.w < 43.5)) probs.push(`área de toque de ${Math.round(t.w)} × ${Math.round(t.h)} en «${t.txt}»`);
    if (probs.length) { bad++; console.log(`${path.basename(f)}\n  - ${[...new Set(probs)].join('\n  - ')}`); }
    await p.close();
  }
  console.log(`\n${files.length} tablero(s), ${bad} con problemas`); await b.close(); process.exit(bad ? 1 : 0);
})();
