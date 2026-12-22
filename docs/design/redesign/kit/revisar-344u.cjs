// Measures the four rules of 344u on every board in a real browser: what is drawn, not how it is written.
// Usage: node revisar-344u.cjs <design dir> [report.json]   (the folder that holds client/ and staff/)
//   caja-con-boton  a block between lines holds a button, a field or options at least 60 % as wide as it
//   dias-abiertos   a calendar or a day picker is not a closed card
//   sangria-izq / sangria-der  what is between two lines starts or ends inside them (icons have 6 px of their own air)
//   flecha          a row's arrow stops more than 1.5 px before the end of its line
//   fuera           something between two lines passes them
//   doble-linea     two lines, or a line and a closed card, less than 16 px apart with nothing between them
const fs = require('fs');
const path = require('path');
const { chromium } = require(require.resolve('@playwright/test', { paths: [path.join(__dirname, '../../../../apps/admin-web'), path.join(__dirname, '../../../../../../../apps/admin-web')] }));

if (!process.argv[2]) throw new Error('usage: node revisar-344u.cjs <design dir> [report.json]');
const dir = path.resolve(process.argv[2]);
const files = ['client/phone', 'client/tablet', 'staff/phone', 'staff/tablet']
  .flatMap((d) => fs.readdirSync(path.join(dir, d)).filter((f) => f.endsWith('.dc.html')).sort().map((f) => `${d}/${f}`));
// Each remaining case and why it stays.
const KEPT = [
  [/C13(?:g2|v)-/, 'doble-linea', '«Cambias tu cita…» keeps its lower line over the days card, as approved in 344s'],
  [/C24a-/, 'sangria-der', 'the grey bars of a loading text are shorter than the line, like the text they stand for'],
  [/E-M01e\./, 'sangria-izq', 'a payment with no class has a bare icon, centred where the other rows have their 40 px disc'],
];

const inPage = () => {
  const out = [];
  const screen = document.querySelector('[data-c="pantalla"]') || document.body;
  const css = (e) => getComputedStyle(e);
  const role = (e) => e.getAttribute('data-c') || '';
  const width = (s, k) => (/rgba\(0, 0, 0, 0\)|transparent/.test(s[`border${k}Color`]) ? 0 : parseFloat(s[`border${k}Width`]) || 0);
  const name = (e) => `${role(e) || e.tagName.toLowerCase()} «${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 36)}»`;
  const seen = (e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && css(e).visibility !== 'hidden'; };
  const painted = (s) => {
    const a = (s.backgroundColor.match(/[\d.]+/g) || [])[3];
    return ((a === undefined || +a > 0.05) && s.backgroundColor !== 'rgb(250, 247, 242)') || s.backgroundImage !== 'none' || (width(s, 'Left') > 0 && width(s, 'Right') > 0);
  };
  const drawn = (svg) => {
    let l = Infinity; let r = -Infinity;
    for (const p of svg.querySelectorAll('path,polyline,line,circle,rect,ellipse,polygon')) {
      const b = p.getBBox(); const m = p.getScreenCTM(); const s = css(p);
      const w = s.stroke === 'none' ? 0 : (parseFloat(s.strokeWidth) * m.a) / 2;
      l = Math.min(l, b.x * m.a + m.e - w); r = Math.max(r, (b.x + b.width) * m.a + m.e + w);
    }
    return { l, r, kind: 'svg', e: svg };
  };
  // Everything that shows inside an element: text, drawings, and boxes with a colour or a border of their own.
  const visuals = (root) => {
    const v = [];
    const walk = (e) => {
      if (!seen(e)) return;
      const s = css(e); if (s.position === 'absolute' && e !== root) return;
      if (e.tagName.toLowerCase() === 'svg') { const d = drawn(e); if (d.r > d.l) v.push(d); return; }
      const q = e.getBoundingClientRect();
      const box = e !== root && (e.tagName === 'IMG' || painted(s) || (s.boxShadow !== 'none' && q.width < 80) || (s.overflowX === 'hidden' && e.scrollWidth > e.clientWidth + 2));
      if (box) { v.push({ l: q.left, r: q.right, kind: 'box', e }); return; }
      for (const n of e.childNodes) {
        if (n.nodeType === 1) walk(n);
        else if (n.nodeType === 3 && n.textContent.trim()) {
          const g = document.createRange(); g.selectNodeContents(n);
          for (const t of g.getClientRects()) if (t.width > 1) v.push({ l: t.left, r: t.right, kind: 'text', e });
        }
      }
    };
    walk(root); return v;
  };
  const lines = [];
  for (const e of screen.querySelectorAll('div,a,span,section')) {
    if (!seen(e) || e.closest('[data-c="teclado"],[data-c="barra-de-pestanas"],[data-c="ventana-del-sistema"],[data-c="visor"],[style*="linear-gradient(120deg"]')) continue;
    const s = css(e); const q = e.getBoundingClientRect(); if (q.width < 180) continue;
    const [top, low, left, right] = ['Top', 'Bottom', 'Left', 'Right'].map((k) => width(s, k)); const box = left > 0 && right > 0;
    const notALine = /^(boton|campo|aviso|panel-de-pie|pie-de-accion|hoja)/.test(role(e)) || (box && (parseFloat(s.borderBottomLeftRadius) < 20 || ['SPAN', 'A'].includes(e.tagName)));
    if (!notALine && top) lines.push({ y: q.top, l: q.left, r: q.right, e, box, side: 'top' });
    if (!notALine && low) lines.push({ y: q.bottom - 1, l: q.left, r: q.right, e, box, side: 'bottom' });
    if (q.height <= 1.5 && painted(s)) lines.push({ y: q.top, l: q.left, r: q.right, e, box: false, side: 'rule' });
    if (box || (!top && !low) || /pie-de-accion|panel-de-pie|lista-y-detalle|cabecera/.test(role(e))) continue;
    if (top && low) {
      const wide = [...e.querySelectorAll('[data-c^="boton"],[data-c="campo"],[role="radiogroup"],input,textarea,div[style*="border:1.5px solid"]')].find((x) => seen(x) && x.getBoundingClientRect().width >= q.width * 0.6);
      if (wide) out.push({ regla: 'caja-con-boton', bloque: name(e), detalle: name(wide) });
      if (/^(semana|tarjeta-calendario)$/.test(role(e)) || e.querySelector('[data-c="calendario"],[data-c="fecha-de-inicio"],[data-c="tira-de-dias"]')) out.push({ regla: 'dias-abiertos', bloque: name(e), detalle: '' });
    }
    const v = visuals(e); if (!v.length) continue;
    const first = v.reduce((a, b) => (b.l < a.l ? b : a)); const last = v.reduce((a, b) => (b.r > a.r ? b : a));
    const l = first.l - q.left; const r = q.right - last.r;
    const centred = l > 8 && (Math.abs(l - r) < 8 || css(first.e).textAlign === 'center');
    if (l > (first.kind === 'svg' ? 6 : 2.5) && !centred) out.push({ regla: 'sangria-izq', bloque: name(e), detalle: `${l.toFixed(1)} px` });
    // Text that wraps ends where its last word does, so only what is pushed to the right is measured there.
    if (r > 2.5 && r <= 30 && !centred && (last.kind !== 'text' || (last.l - q.left > q.width * 0.55 && css(last.e).whiteSpace === 'nowrap'))) out.push({ regla: 'sangria-der', bloque: name(e), detalle: `${r.toFixed(1)} px ${last.kind}` });
    if (l < -1.5 || r < -1.5) out.push({ regla: 'fuera', bloque: name(e), detalle: `${l.toFixed(1)} / ${r.toFixed(1)} px` });
  }
  for (const svg of screen.querySelectorAll('svg')) {
    if (!/^M9 [56]l[67] [67]-[67] [67]$/.test(svg.querySelector('path')?.getAttribute('d') || '') || !seen(svg)) continue;
    let b = svg.parentElement;
    while (b !== screen && !(width(css(b), 'Top') || width(css(b), 'Bottom') || painted(css(b)))) b = b.parentElement;
    if (b === screen || b.getBoundingClientRect().width < 180 || width(css(b), 'Left') || painted(css(b))) continue;
    const gap = b.getBoundingClientRect().right - drawn(svg).r;
    if (gap > 1.5 && gap < 30) out.push({ regla: 'flecha', bloque: name(svg.parentElement), detalle: `${gap.toFixed(1)} px` });
  }
  lines.sort((a, b) => a.y - b.y);
  const sheet = (e) => e.closest('[data-c^="hoja"],[role="dialog"],[data-c="velo"],[data-c="toast"]');
  lines.forEach((a, i) => {
    for (const b of lines.slice(i + 1)) {
      if (b.y - a.y > 16) break;
      if (a.e === b.e || (a.box && (b.box || a.side === 'top')) || (b.box && b.side === 'bottom') || sheet(a.e) !== sheet(b.e)) continue;
      if (Math.min(a.r, b.r) - Math.max(a.l, b.l) < 0.8 * Math.min(a.r - a.l, b.r - b.l)) continue;
      const between = [...screen.querySelectorAll('span,svg,p')].some((z) => { const q = z.getBoundingClientRect(); return q.height > 4 && q.top >= a.y - 2 && q.bottom <= b.y + 2 && q.left >= a.l - 2 && q.right <= a.r + 2; });
      if (!between) out.push({ regla: 'doble-linea', bloque: name(a.e), detalle: `${(b.y - a.y).toFixed(1)} px → ${name(b.e)}` });
    }
  });
  return out;
};

(async () => {
  const browser = await chromium.launch(); const queue = [...files]; const found = {}; const kept = {};
  await Promise.all([1, 2, 3, 4, 5, 6].map(async () => {
    const page = await browser.newPage({ viewport: { width: 1300, height: 1300 } });
    for (let f; (f = queue.shift());) {
      await page.goto(`file://${path.join(dir, f)}`, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(80);
      for (const x of await page.evaluate(inPage)) {
        const why = KEPT.find(([file, regla]) => file.test(f) && regla === x.regla);
        const to = why ? kept : found; (to[f] ||= []).push(why ? { ...x, motivo: why[2] } : x);
      }
    }
  }));
  await browser.close();
  const count = {}; for (const x of Object.values(found).flat()) count[x.regla] = (count[x.regla] || 0) + 1;
  console.log(`${files.length} tableros, ${Object.keys(found).length} con casos`, JSON.stringify(count), `· ${Object.keys(kept).length} se quedan con su motivo`);
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify({ found, kept }, null, 1));
  process.exitCode = Object.keys(found).length ? 1 : 0;
})();
