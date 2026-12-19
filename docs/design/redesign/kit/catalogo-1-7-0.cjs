#!/usr/bin/env node
// The «Catálogo 1.7.0» (344q): every element of the 1.7.0 look as the converted boards in design/ draw it, and twelve
// representative screens (both apps; phone, iPad portrait and landscape, Android tablet).
//
//   node docs/design/redesign/kit/catalogo-1-7-0.cjs <out>
//
// Writes <out>/project/: CAT-elementos.dc.html (each element cropped at 2x from a real board, with the rows of the 344j table it
// shows), one framed board per screen, canvas.json, and the assets the screens load. Every row of the table must be shown by at
// least one element, or the script stops. Copy <out>/project/. into design/system/catalogo-1-7-0/.
const fs = require('fs');
const path = require('path');
const { chromium } = require(require.resolve('@playwright/test', { paths: [path.join(__dirname, '../../../../apps/admin-web'), path.join(__dirname, '../../../../../../../apps/admin-web')] }));
const { TABLA } = require('./tabla-1-7-0.cjs');

const root = path.join(__dirname, '../../../..');
const design = path.join(root, 'design');
if (!process.argv[2]) throw new Error('usage: node catalogo-1-7-0.cjs <out> [<design dir before 1.7.0>]');
// With a second folder (design/ at commit 01c056dc8, before 1.7.0), each screen also gets its «Antes» board, side by side.
const antes = process.argv[3] && path.resolve(process.argv[3]);
const out = path.resolve(process.argv[2]);
const proj = path.join(out, 'project');

const FONTS = 'https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@400;600&family=Fira+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Oranienbaum&display=swap';
const FAM = "'Fira Sans',sans-serif";
const PL = '#4A4A4A'; const RP = '#93615D'; const MARFIL = '#FAF7F2'; const HILO = '#EFE1DD';

// In-page predicates. `own` is the element's own text; `cs` its computed style.
const txt = (fam, size, weight, extra = '') => `own && cs.fontFamily.includes('${fam}') && cs.fontSize === '${size}px'${weight ? ` && cs.fontWeight === '${weight}'` : ''}${extra}`;
const RED = "'rgb(160, 70, 64)'";

// n, title, the table rows it shows, where it comes from (a board, or a folder to scan), what to crop.
// sel: CSS selector; has: text it contains; fn: an in-page predicate; up: crop that many parents up; prev: also crop the previous
// sibling (next: the next one); hide: hide these before cropping; clip: a fixed region of the screen; pad: room around the crop; maxH: cut the crop at that height; scroll: bring a
// board's scrolled-away element into view first; max: the widest it shows on the catalogue.
const SPECS = [
  // Fondos y superficies
  { g: 'Fondos y superficies', t: 'El fondo, el saludo, el contador y las iniciales', roles: [0, 10, 11, 43, 50, 62], b: 'client/phone/C02-inicio-con-plan.dc.html', clip: [0, 0, 390, 172] },
  { g: 'Fondos y superficies', t: 'La tarjeta principal', roles: [3, 14, 19, 22, 33, 42, 52, 54], b: 'client/phone/C02-inicio-con-plan.dc.html', sel: '[data-c="tarjeta-principal"]' },
  { g: 'Fondos y superficies', t: 'La tarjeta de hora en Detalle', roles: [3, 12], b: 'client/phone/C04-detalle-clase.dc.html', sel: '[data-c="tarjeta-principal"]' },
  { g: 'Fondos y superficies', t: 'Accesos rápidos', roles: [4, 15, 51], b: 'client/phone/C02-inicio-con-plan.dc.html', sel: '[data-c="acceso"]', up: 1, prev: true },
  { g: 'Fondos y superficies', t: 'Lista plana con líneas #DABDB8 (344p)', roles: [1, 6, 7, 16, 21, 40, 41, 44], b: 'client/phone/C03-reservar.dc.html', sel: '[data-c="lista"]', maxH: 330 },
  { g: 'Fondos y superficies', t: 'Sobre la clase, plano', roles: [1, 13, 17, 18], b: 'client/phone/C04-detalle-clase.dc.html', sel: '[data-c="sobre-la-clase"]', pad: 6 },
  { g: 'Fondos y superficies', t: 'La tarjeta del plan, con contorno (344p)', roles: [45, 17], b: 'client/phone/C02-inicio-con-plan.dc.html', sel: '[data-c="plan"]' },
  { g: 'Fondos y superficies', t: 'Hoja con velo, asa y cierre', roles: [2, 25, 56, 57, 61], b: 'client/phone/C16c-editar-codigo.dc.html', sel: '[data-c="hoja"]', padTop: 70 },
  { g: 'Fondos y superficies', t: 'La barra de pestañas', roles: [5, 38, 39, 53], b: 'client/phone/C02-inicio-con-plan.dc.html', sel: '[data-c="barra-de-pestanas"]', pad: 18 },
  { g: 'Fondos y superficies', t: 'Lista y detalle lado a lado en tablet', roles: [9], b: 'staff/tablet/E-C02T-buscar-clienta-con-ficha.dc.html', sel: '[data-c="lista-y-detalle"]', max: 560 },
  { g: 'Fondos y superficies', t: 'Promociones en la fila deslizable, planas', roles: [1], b: 'client/phone/C02p-inicio-con-promociones.dc.html', sel: '[data-c="promociones"]' },
  { g: 'Fondos y superficies', t: 'El visor de promociones', roles: [58], b: 'client/phone/C02v-promocion-pantalla-completa.dc.html', sel: '[data-c="visor"]', max: 300 },
  // Acciones
  { g: 'Acciones', t: 'Botón principal', roles: [29, 64], b: 'client/phone/C02-inicio-con-plan.dc.html', sel: '[data-c="boton-solido"]' },
  { g: 'Acciones', t: 'Acciones debajo de la tarjeta (344p)', roles: [29, 32], b: 'client/phone/C13c-evaluacion-pagada-sin-comprobante.dc.html', sel: '[data-c="acciones-de-la-tarjeta"]', prev: true },
  { g: 'Acciones', t: 'Solo enlaces debajo de la tarjeta (344p)', roles: [32], b: 'client/phone/C13e-evaluacion-pago-en-revision.dc.html', sel: '[data-c="acciones-de-la-tarjeta"]', prev: true },
  { g: 'Acciones', t: 'El código de referida, «Copiar» y «Editar código ›» (344p)', roles: [3, 33], b: 'client/phone/C16-invita-a-una-amiga.dc.html', sel: '[data-c="acciones-de-la-tarjeta"]', prev: true },
  { g: 'Acciones', t: '«Cancelar reserva ›» en la tarjeta (344n)', roles: [34], b: 'client/phone/C05-mis-reservas.dc.html', sel: '[data-c="tarjeta-principal"]', has: 'Cancelar reserva' },
  { g: 'Acciones', t: 'Plan congelado, sin icono (344p)', roles: [3], b: 'client/phone/C03g-reservar-dia-congelado.dc.html', sel: '[data-c="tarjeta-principal"]' },
  { g: 'Acciones', t: 'Enlace y campo de texto', roles: [32, 49, 20, 8, 27], b: 'client/phone/C01h-iniciar-sesion-hoja-con-logo.dc.html', sel: '[data-c="hoja-de-acceso"]', max: 380 },
  { g: 'Acciones', t: 'Botón chico con borde («Hoy»)', roles: [30], b: 'staff/phone/E-I01.dc.html', sel: '[data-c="boton"]', has: 'Hoy', pad: 16 },
  { g: 'Acciones', t: 'Botón grande con borde', roles: [31], b: 'staff/phone/E-D06c.dc.html', sel: '[data-c="boton-contorno"]', pad: 16 },
  { g: 'Acciones', t: 'Acción destructiva', roles: [35], scan: 'client/phone', prefer: ['C24-cerrar-mi-cuenta.dc.html', 'C18-perfil.dc.html'], sel: 'a,button,[role="button"],[data-c="boton-solido"],[data-c="boton"]', fn: `(cs.color === ${RED} || cs.backgroundColor === ${RED})`, pad: 16 },
  { g: 'Acciones', t: 'Botón deshabilitado', roles: [47], b: 'client/phone/C06n-reprogramar-sin-elegir.dc.html', sel: '[aria-disabled="true"]', fn: 'parseFloat(cs.opacity) < 1', pad: 16 },
  // Selección y estados
  { g: 'Selección y estados', t: 'Tira de días con el día elegido', roles: [36, 23, 15], b: 'client/phone/C03-reservar.dc.html', sel: '[data-c="tira-de-dias"]' },
  { g: 'Selección y estados', t: 'Chips: elegido y sin elegir', roles: [36, 37, 23, 8], b: 'client/phone/C03-reservar.dc.html', sel: '[data-c="filtros"]' },
  { g: 'Selección y estados', t: 'Aviso de error y campo con error', roles: [46, 48], b: 'client/phone/C01b2-registrate-errores.dc.html', sel: '[data-c="aviso"]', pad: 14 },
  { g: 'Selección y estados', t: 'Campo con error', roles: [48], b: 'client/phone/C01b2-registrate-errores.dc.html', sel: '[data-c="campo"]', fn: `[...el.querySelectorAll('*')].concat(el).some((x) => getComputedStyle(x).borderTopColor === ${RED})`, pad: 14 },
  { g: 'Selección y estados', t: 'Aviso breve', roles: [46], scan: 'client/phone', prefer: ['C02h4-inicio-celular-guardado.dc.html'], sel: '[data-c="aviso-breve"]', pad: 14 },
  { g: 'Selección y estados', t: 'Cargando', roles: [59], scan: 'client/phone', prefer: ['C02i-inicio-cargando-error.dc.html', 'C02p2-inicio-promociones-cargando.dc.html'], sel: '[data-c="cargando"]', max: 380 },
  { g: 'Selección y estados', t: 'La tarjeta principal del staff', roles: [3], b: 'staff/phone/E-I01.dc.html', sel: '[data-c="tarjeta-principal"]' },
  { g: 'Selección y estados', t: 'Asistencia en la tarjeta, sin cajas blancas (344n)', roles: [55], b: 'staff/phone/E-I14.dc.html', sel: '[data-c="tarjeta-principal"]' },
  { g: 'Selección y estados', t: 'Barra de reservas en la tarjeta', roles: [60], b: 'staff/phone/E-H12.dc.html', sel: '[data-c="tarjeta-principal"]' },
  { g: 'Selección y estados', t: 'Rol y fecha del staff, una pastilla', roles: [22, 23], b: 'staff/phone/E-I01.dc.html', sel: '[data-c="rol"]', pad: 12 },
  { g: 'Selección y estados', t: 'Fila de clienta con iniciales', roles: [50, 20], b: 'staff/phone/E-C02.dc.html', sel: '[data-c="fila"]', fn: "[...el.querySelectorAll('span')].some((x) => getComputedStyle(x).backgroundColor === 'rgb(239, 225, 221)' && /^[A-ZÁÉÍÓÚÑ]{2}$/.test(x.textContent.trim()))" },
  { g: 'Selección y estados', t: 'Gráfico de pagos con su leyenda', roles: [60], b: 'staff/phone/E-M06a.dc.html', sel: '[aria-label="Proporción de cada concepto"]', next: true, pad: 14 },
  // Texto
  { g: 'Texto', t: 'Destacado', roles: [24], b: 'staff/phone/E-C08.dc.html', sel: 'span,p,div', has: 'clases disponibles', fn: txt('Fira', 19, 600), up: 2, pad: 14 },
  { g: 'Texto', t: 'Cifra grande', roles: [26, 63], scan: 'staff/phone', prefer: ['E-M01.dc.html'], sel: 'span,p,div', fn: txt('Oranienbaum', 38), up: 1, pad: 14 },
  { g: 'Texto', t: 'Pie de Perfil', roles: [28], b: 'client/phone/C18h1-perfil-face-id-apagado.dc.html', sel: '[data-c="pie"]', pad: 14, scroll: true, hide: '[data-c="barra-de-pestanas"], [style*="linear-gradient(to top"]' },
];

// Every row is shown by some element; a few rules apply to all of them, so they are named here.
const EVERYWHERE = { 8: 'Chips, campos y casillas en #FFFDFA', 10: 'Todo texto', 52: 'Todos los iconos', 53: 'Ninguna sombra salvo la barra de pestañas', 63: 'Toda letra serif', 64: 'Toda letra sans' };

const preview = (src) => { const m = src.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/); return { w: +m[1], h: +m[2] }; };
const boardsIn = (dir) => fs.readdirSync(path.join(design, dir)).filter((f) => f.endsWith('.dc.html')).sort();

const find = (page, spec) => page.evaluate(({ sel, has, fn }) => {
  const test = new Function('el', 'cs', 'own', `return (${fn || 'true'});`);
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (has && !el.textContent.includes(has)) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!test(el, getComputedStyle(el), own)) continue;
    document.querySelectorAll('[data-cat]').forEach((x) => x.removeAttribute('data-cat'));
    el.setAttribute('data-cat', '1'); return true;
  }
  return false;
}, { sel: spec.sel, has: spec.has, fn: spec.fn });

(async () => {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(proj, 'img'), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const open = async (rel) => { const src = fs.readFileSync(path.join(design, rel), 'utf8'); const { w, h } = preview(src); await page.setViewportSize({ width: w, height: h }); await page.goto(`file://${path.join(design, rel)}`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250); };
  const shots = [];
  for (const [i, spec] of SPECS.entries()) {
    const n = i + 1; let from = spec.b; let ok = false;
    const tries = spec.b ? [spec.b] : [...(spec.prefer || []), ...boardsIn(spec.scan).filter((f) => !(spec.prefer || []).includes(f))].map((f) => `${spec.scan}/${f}`);
    for (const rel of tries) {
      await open(rel);
      if (spec.clip) { ok = true; from = rel; break; }
      if (await find(page, spec)) { ok = true; from = rel; break; }
    }
    if (!ok) throw new Error(`${n} «${spec.t}»: nothing matches ${spec.sel}${spec.has ? ` with «${spec.has}»` : ''}${spec.b ? ` on ${spec.b}` : ` in ${spec.scan}`}`);
    let box;
    if (spec.clip) { const [x, y, w, h] = spec.clip; box = { x, y, width: w, height: h }; } else {
      box = await page.evaluate(({ up, prev, next, scroll, hide }) => {
        if (hide) document.querySelectorAll(hide).forEach((x) => { x.style.visibility = 'hidden'; });
        let el = document.querySelector('[data-cat]'); for (let k = 0; k < (up || 0); k += 1) el = el.parentElement;
        if (scroll) el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect(); let { left, top, right, bottom } = r;
        if (prev && el.previousElementSibling) { const q = el.previousElementSibling.getBoundingClientRect(); left = Math.min(left, q.left); top = Math.min(top, q.top); right = Math.max(right, q.right); bottom = Math.max(bottom, q.bottom); }
        if (next && el.nextElementSibling) { const q = el.nextElementSibling.getBoundingClientRect(); left = Math.min(left, q.left); top = Math.min(top, q.top); right = Math.max(right, q.right); bottom = Math.max(bottom, q.bottom); }
        return { x: left, y: top, width: right - left, height: bottom - top };
      }, { up: spec.up, prev: spec.prev, next: spec.next, scroll: spec.scroll, hide: spec.hide });
      const pad = spec.pad ?? 10; const vp = page.viewportSize();
      const x = Math.max(0, box.x - pad); const y = Math.max(0, box.y - (spec.padTop ?? pad));
      box = { x, y, width: Math.min(vp.width, box.x + box.width + pad) - x, height: Math.min(vp.height, box.y + box.height + pad, spec.maxH ? y + spec.maxH : Infinity) - y };
    }
    const file = `img/${String(n).padStart(2, '0')}.png`;
    await page.screenshot({ path: path.join(proj, file), clip: box });
    shots.push({ n, ...spec, from, file, w: Math.round(box.width), h: Math.round(box.height) });
  }

  // Every row of the table is shown somewhere.
  const shownBy = TABLA.map((_, r) => shots.filter((s) => s.roles.includes(r)).map((s) => s.n));
  const missing = TABLA.map((t, r) => (shownBy[r].length || EVERYWHERE[r] ? null : `${r} ${t.rol}`)).filter(Boolean);
  if (missing.length) throw new Error(`rows of the table no element shows:\n${missing.join('\n')}`);

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const card = (s) => { const scale = Math.min(1, (s.max || 560) / s.w); const w = Math.round(s.w * scale); const h = Math.round(s.h * scale);
    return `<div style="break-inside:avoid;margin:0 0 40px;display:flex;flex-direction:column;gap:10px">
<div style="display:flex;align-items:baseline;gap:10px"><span style="font-family:${FAM};font-size:14px;font-weight:600;color:${RP}">${s.n}</span><span style="font-family:'Crimson Pro',serif;font-size:22px;font-weight:600;color:${PL}">${esc(s.t)}</span></div>
<div style="background:${MARFIL};border-radius:16px;padding:16px;box-shadow:inset 0 0 0 1px ${HILO};display:flex;justify-content:center"><img src="${s.file}" alt="" style="width:${w}px;height:${h}px;display:block"></div>
<div style="font-family:${FAM};font-size:13px;line-height:1.45;color:${PL}">${s.roles.map((r) => `<div><b style="font-weight:600">${r}. ${esc(TABLA[r].rol)}</b>: ${esc(TABLA[r].nuevo.replace(/^Propuesta: /, ''))}</div>`).join('')}<div style="opacity:.7;margin-top:4px">Del tablero ${esc(s.from.replace('.dc.html', ''))}</div></div>
</div>`; };
  const groups = [...new Set(SPECS.map((s) => s.g))];
  const W = 2000;
  const body = `<div style="width:${W}px;box-sizing:border-box;padding:64px;background:#FFFFFF" data-cat-root>
<span style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${RP}">Seguimiento 344q · versión 1.7.0</span>
<div style="font-family:Oranienbaum,serif;font-size:60px;color:${PL};margin:8px 0 12px">Catálogo 1.7.0</div>
<div style="font-family:${FAM};font-size:17px;line-height:1.5;color:${PL};max-width:1200px;margin-bottom:40px">Cada pieza tal como la dibujan los tableros convertidos de las dos apps, recortada del tablero que se nombra debajo. Junto a cada una, las filas de la tabla de cambios (344j) que muestra, con lo aprobado hasta 344p.</div>
<div style="display:flex;gap:28px;margin-bottom:56px">${[['#4A4A4A', 'Plomo cálido', 'Texto, iconos, campos'], ['#DABDB8', 'Rosa empolvado', 'Tarjeta principal, accesos, líneas'], ['#D8C9BB', 'Arena', 'Mancha del fondo, asa'], ['#FAF7F2', 'Marfil', 'Fondo'], ['#93615D', 'Rosa profundo', 'Botón principal, enlaces, lo elegido'], ['#6A4643', 'Rosa cacao', 'Texto sobre Rosa empolvado'], ['#EFE1DD', 'Hilo', 'Discos, pistas'], ['#FFFDFA', 'Tarjeta', 'Hojas, campos, chips']].map(([hex, n, r]) => `<div style="width:200px;display:flex;flex-direction:column;gap:6px"><div style="height:90px;border-radius:16px;background:${hex};box-shadow:inset 0 0 0 1px ${HILO}"></div><span style="font-family:${FAM};font-size:15px;font-weight:600;color:${PL}">${n} ${hex}</span><span style="font-family:${FAM};font-size:13px;color:${PL}">${r}</span></div>`).join('')}</div>
<div style="display:flex;gap:64px;align-items:baseline;margin-bottom:64px;color:${PL}"><span style="font-family:Oranienbaum,serif;font-size:44px">Oranienbaum</span><span style="font-family:'Crimson Pro',serif;font-size:34px;font-weight:600">Crimson Pro SemiBold</span><span style="font-family:${FAM};font-size:28px">Fira Sans 400 · <span style="font-weight:500">500</span> · <span style="font-weight:600">600</span> · <span style="font-weight:700">700</span></span></div>
${groups.map((g) => `<div style="font-family:'Crimson Pro',serif;font-size:34px;font-weight:600;color:${PL};margin:16px 0 28px;padding-top:24px;border-top:1px solid #DABDB8">${g}</div><div style="column-count:3;column-gap:56px">${shots.filter((s) => s.g === g).map(card).join('')}</div>`).join('\n')}
<div style="font-family:'Crimson Pro',serif;font-size:34px;font-weight:600;color:${PL};margin:16px 0 20px;padding-top:24px;border-top:1px solid #DABDB8">Cada fila de la tabla, dónde se ve</div>
<div style="column-count:3;column-gap:56px;font-family:${FAM};font-size:14px;line-height:1.6;color:${PL}">${TABLA.map((t, r) => `<div style="break-inside:avoid">${r}. ${esc(t.rol)}: <b style="font-weight:600;color:${RP}">${shownBy[r].length ? shownBy[r].join(', ') : esc(EVERYWHERE[r])}</b></div>`).join('')}</div>
</div>`;
  const doc = (title, inner, w, h) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet><link rel="stylesheet" href="${FONTS}"><style>body{margin:0}</style></helmet>
${inner}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`;
  const catFile = path.join(proj, 'CAT-elementos.dc.html');
  fs.writeFileSync(catFile, doc('Catálogo 1.7.0 · elementos', body, W, 4000));
  fs.copyFileSync(path.join(design, 'system/support.js'), path.join(proj, 'support.js'));
  await page.setViewportSize({ width: W, height: 1000 }); await page.goto(`file://${catFile}`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  const catH = Math.ceil(await page.evaluate(() => document.querySelector('[data-cat-root]').getBoundingClientRect().height));
  fs.writeFileSync(catFile, doc('Catálogo 1.7.0 · elementos', body.replace(`width:${W}px;box-sizing`, `width:${W}px;height:${catH}px;box-sizing`), W, catH));

  // Twelve screens, each in its device frame.
  const SCREENS = [
    ['Clienta · teléfono', 'client/phone/C02-inicio-con-plan.dc.html'],
    ['Clienta · teléfono', 'client/phone/C03-reservar.dc.html'],
    ['Clienta · teléfono', 'client/phone/C04-detalle-clase.dc.html'],
    ['Clienta · teléfono', 'client/phone/C13c-evaluacion-pagada-sin-comprobante.dc.html'],
    ['Clienta · teléfono', 'client/phone/C16-invita-a-una-amiga.dc.html'],
    ['Clienta · iPad', 'client/tablet/02T Inicio (Tablet).dc.html'],
    ['Clienta · iPad horizontal', 'client/tablet/03T Reservar Horizontal (Tablet).dc.html'],
    ['Clienta · tablet Android', 'client/tablet/02T Inicio (Tablet Android).dc.html'],
    ['Staff · teléfono', 'staff/phone/E-I01.dc.html'],
    ['Staff · teléfono', 'staff/phone/E-C01.dc.html'],
    ['Staff · iPad', 'staff/tablet/E-N12T-mi-agenda-no-vino.dc.html'],
    ['Staff · tablet Android', 'staff/tablet/E-S01T2-hoy-android.dc.html'],
  ];
  const assets = new Set();
  const frame = ([kindLabel, rel], i, from, tag) => {
    const before = from !== design; const dir = before ? 'antes/' : '';
    const src = fs.readFileSync(path.join(from, rel), 'utf8');
    const folder = path.dirname(rel).replace('/', '-');
    const title = src.match(/<title>([^<]*)<\/title>/)[1].replace(' · textos nuevos', '');
    const { w, h } = preview(src);
    const helmet = src.slice(src.indexOf('<helmet>') + 8, src.indexOf('</helmet>'));
    const screen = src.slice(src.indexOf('</helmet>') + 9, src.indexOf('</x-dc>')).trim().split('src="emma-logo.png"').join(`src="${dir}emma-logo-${folder}.png"`).replace(/src="((?:ill\/)?[A-Za-z0-9_-]+\.png)"/g, (m, a) => (before ? `src="antes/${a.startsWith('ill/') ? a : a.replace('.png', `-${folder}.png`)}"` : m)).replace(/href="[^"#][^"]*\.dc\.html"/g, 'href="#"');
    for (const m of src.matchAll(/src="((?:ill\/)?[A-Za-z0-9_-]+\.png)"/g)) assets.add(`${dir}${path.dirname(rel)}/${m[1]}`);
    const phone = rel.includes('/phone/'); const pad = phone ? 12 : 20; const rad = phone ? 58 : 44;
    const bw = Math.max(w + pad * 2, 520) + 64; const bh = h + pad * 2 + 64 + 110;
    const id = `${before ? 'A' : 'S'}${String(i + 1).padStart(2, '0')}-${path.basename(rel, '.dc.html').split(' ')[0]}.dc.html`;
    const inner = `<div style="width:${bw}px;height:${bh}px;box-sizing:border-box;padding:32px;background:${MARFIL}">
<div style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${RP}">${kindLabel} · ${tag}</div><div style="font-family:Oranienbaum,serif;font-size:36px;line-height:1.1;color:${PL};margin:6px 0 24px">${esc(title.replace(/^[^·]*· /, ''))}</div>
<div style="width:${w + pad * 2}px;height:${h + pad * 2}px;box-sizing:border-box;padding:${pad}px;border-radius:${rad}px;background:#1C1B1B;box-shadow:0 30px 60px -30px rgba(74,74,74,.6)"><div style="width:${w}px;height:${h}px;border-radius:${rad - pad}px;overflow:hidden;position:relative">${screen}</div></div>
</div>`;
    fs.writeFileSync(path.join(proj, id), doc(`${tag} · ${title}`, inner, bw, bh).replace('<style>body{margin:0}</style>', (before ? helmet : helmet.replace(/<link rel="stylesheet" href="[^"]*">/g, '')) + '<style>body{margin:0}</style>'));
    return { id, title: `${tag} · ${kindLabel} · ${title}`, w: bw, h: bh, phone };
  };
  const screens = SCREENS.map((s, i) => frame(s, i, design, '1.7.0'));
  const befores = antes ? SCREENS.map((s, i) => frame(s, i, antes, 'Antes')) : [];
  fs.mkdirSync(path.join(proj, 'ill'), { recursive: true });
  for (const a of assets) { if (a.startsWith('antes/')) { const r = a.slice(6); const base = r.replace(/^.*?\/(?:phone|tablet)\//, ''); const to = path.join(proj, 'antes', base.startsWith('ill/') ? base : base.replace('.png', `-${path.dirname(r).replace('/', '-')}.png`)); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(antes, r), to); continue; }
    const base = a.replace(/^.*?\/(?:phone|tablet)\//, ''); const to = base.startsWith('ill/') ? base : base.replace('.png', `-${path.dirname(a).replace('/', '-')}.png`); fs.copyFileSync(path.join(design, a), path.join(proj, to)); }

  const index = { v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }, title: 'Seguimiento 344q · Catálogo 1.7.0', launch: { view: 'canvas' }, pages: [], boards: {}, order: [], notes: {}, designSystems: [] };
  index.notes['n-cat'] = { x: 0, y: 20, text: 'Catálogo 1.7.0: cada pieza como la dibujan los tableros', kind: 'title1', maxW: 9000 };
  index.boards['CAT-elementos.dc.html'] = { x: 0, y: 300, w: W, h: catH, title: 'Catálogo 1.7.0 · elementos', is_interactive: true }; index.order.push('CAT-elementos.dc.html');
  let x = W + 300; let y = 300; let rowH = 0; index.notes['n-pant'] = { x, y: 20, text: 'Doce pantallas en 1.7.0: las dos apps, teléfono, iPad y tablet Android', kind: 'title1', maxW: 9000 };
  if (antes) {
    // Each screen as a pair, «Antes» left and 1.7.0 right; a row holds pairs up to about 6000 px.
    index.notes['n-pant'].text = 'Doce pantallas: a la izquierda cómo se ven hoy, a la derecha cómo quedan en 1.7.0';
    for (const [i, s] of screens.entries()) {
      const a = befores[i]; const pw = a.w + 40 + s.w;
      if (x > W + 300 && x + pw > W + 300 + 6000) { x = W + 300; y += rowH + 300; rowH = 0; }
      index.boards[a.id] = { x, y, w: a.w, h: a.h, title: a.title, is_interactive: true }; index.order.push(a.id);
      index.boards[s.id] = { x: x + a.w + 40, y, w: s.w, h: s.h, title: s.title, is_interactive: true }; index.order.push(s.id);
      x += pw + 160; rowH = Math.max(rowH, a.h, s.h);
    }
  } else for (const [i, s] of screens.entries()) {
    if (i === 5 || i === 8) { x = W + 300; y += rowH + 300; rowH = 0; }
    index.boards[s.id] = { x, y, w: s.w, h: s.h, title: s.title, is_interactive: true }; index.order.push(s.id);
    x += s.w + 80; rowH = Math.max(rowH, s.h);
  }
  fs.writeFileSync(path.join(proj, 'canvas.json'), `${JSON.stringify(index, null, 1)}\n`);
  await browser.close();
  console.log(`${shots.length} elements over ${TABLA.length} rows of the table, ${screens.length} screens${antes ? ' with their Antes' : ''}, ${assets.size} assets`);
})().catch((e) => { console.error(e.message); process.exit(1); });
