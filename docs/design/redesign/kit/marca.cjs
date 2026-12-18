// Follow-up 344: the apps in the Brand Book (2026-12-17) on a small sample of boards, as a clickable before/after on a Claude Design canvas.
// It reads the approved boards from design/ unchanged («Antes») and re-themes them the way the shared tokens would («A» and «B»):
// the Rosa Emma scale moves to the Brand Book palette, Lora and Work Sans move to Oranienbaum, Crimson Pro and Fira Sans.
// The two variants differ only in the ink: A is Plomo cálido (the Brand Book), B keeps Rosa profundo (the apps today).
// Every board is drawn inside a device frame with a switch above it that opens the same screen in the other two looks.
// Usage: node marca.cjs <out dir>   → <out>/project/*.dc.html, canvas.json, support.js, ill/, emma-logo.png and <out>/files.json
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..', '..', '..');
const out = process.argv[2];
if (!out) throw new Error('usage: node marca.cjs <out dir>');

// --- The sample: five screens per app, every phone and tablet board each one has. -------------------------------------
const SAMPLE = [
  { app: 'Emma Pilates', screen: 'Iniciar sesión', boards: [['C01h', 'client/phone/C01h-iniciar-sesion-hoja-con-logo.dc.html'], ['01T', 'client/tablet/01T Iniciar Sesión (Tablet).dc.html']] },
  { app: 'Emma Pilates', screen: 'Inicio', boards: [['C02', 'client/phone/C02-inicio-con-plan.dc.html'], ['02T', 'client/tablet/02T Inicio (Tablet).dc.html'], ['02T-android', 'client/tablet/02T Inicio (Tablet Android).dc.html']] },
  { app: 'Emma Pilates', screen: 'Reservar', boards: [['C03', 'client/phone/C03-reservar.dc.html'], ['03T', 'client/tablet/03T Reservar (Tablet).dc.html'], ['03T-horizontal', 'client/tablet/03T Reservar Horizontal (Tablet).dc.html']] },
  { app: 'Emma Pilates', screen: 'Detalle de clase', boards: [['C04', 'client/phone/C04-detalle-clase.dc.html'], ['04T', 'client/tablet/04T Detalle de Sesión (Tablet).dc.html']] },
  { app: 'Emma Pilates', screen: 'Perfil', boards: [['C18', 'client/phone/C18-perfil.dc.html'], ['18T', 'client/tablet/18T Perfil (Tablet).dc.html']] },
  { app: 'Emma Pilates Staff', screen: 'Iniciar sesión', boards: [['E-A14', 'staff/phone/E-A14.dc.html'], ['E-A14T', 'staff/tablet/E-A14T-iniciar-sesion.dc.html']] },
  { app: 'Emma Pilates Staff', screen: 'Mi agenda', boards: [['E-I01', 'staff/phone/E-I01.dc.html'], ['E-I01T', 'staff/tablet/E-I01T-mi-agenda.dc.html']] },
  { app: 'Emma Pilates Staff', screen: 'Detalle de clase', boards: [['E-H12', 'staff/phone/E-H12.dc.html'], ['E-H12T', 'staff/tablet/E-H12T-clase.dc.html'], ['E-H12T2-android', 'staff/tablet/E-H12T2-clase-android.dc.html']] },
  { app: 'Emma Pilates Staff', screen: 'Clientas', boards: [['E-C01', 'staff/phone/E-C01.dc.html'], ['E-C01T', 'staff/tablet/E-C01T-buscar-clienta.dc.html']] },
  { app: 'Emma Pilates Staff', screen: 'Perfil', boards: [['E-F01', 'staff/phone/E-F01.dc.html'], ['E-F01T', 'staff/tablet/E-F01T-perfil.dc.html']] },
];

// --- The Brand Book palette (p.28) and the tints the tokens need between its five colours. -----------------------------
const MARCA = { plomo: '#4A4A4A', paloDeRosa: '#B68382', rosaEmpolvado: '#DABDB8', arena: '#D8C9BB', marfil: '#FAF7F2' };
const TINT = {
  hilo: '#EFE1DD', // hairlines and card borders: 35 % Rosa empolvado on Marfil (was rosa 100)
  contorno: '#C8A09D', // outlines of inputs and outlined chips: half Palo de rosa, half Rosa empolvado (was rosa 400)
  tarjeta: '#FFFDFA', // cards, sheets, the tab bar: the warm white above Marfil (was #FFFBFB)
};
// Rosa Emma → Brand Book, shared by A and B. Rosa profundo (#93615D) and its gradient tone (#9C6864) are the ink: see VARIANTS.
const SHARED = [
  ['#FEF6F2', MARCA.marfil], ['#F9F4F2', MARCA.marfil], ['#F9E7DF', TINT.hilo], ['#E7CCBF', MARCA.rosaEmpolvado],
  ['#DAB9AB', MARCA.arena], ['#CDA697', TINT.contorno], ['#B78380', MARCA.paloDeRosa], ['#FFFBFB', TINT.tarjeta],
  ['rgba(254,246,242,', 'rgba(250,247,242,'], ['rgba(255,251,251,', 'rgba(255,253,250,'],
];
const VARIANTS = {
  antes: { key: 'antes', label: 'Antes', sub: 'la app hoy' },
  a: { key: 'a', label: 'Después A · Plomo cálido', short: 'A · Plomo cálido', sub: 'tinta del Brand Book', ink: MARCA.plomo, inkSoft: '#5E5A59', shadow: 'rgba(74,74,74,', hero: 'light' },
  b: { key: 'b', label: 'Después B · Rosa profundo', short: 'B · Rosa profundo', sub: 'tinta de hoy', ink: '#93615D', inkSoft: '#9C6864', shadow: 'rgba(147,97,93,', hero: 'dark' },
  // C (344b): A's Plomo ink and light main card, but every solid Rosa profundo block of today (buttons, what is selected, the tab disc, «1 lugar») stays Rosa profundo with white text.
  c: { key: 'c', label: 'Después C · Mezcla', short: 'C · Mezcla', sub: 'Plomo y Rosa profundo', ink: MARCA.plomo, inkSoft: '#5E5A59', shadow: 'rgba(74,74,74,', hero: 'light', solid: '#93615D' },
};
const VKS = ['antes', 'a', 'b', 'c'];

// --- Type: Lora → Oranienbaum (page titles, the big hour and figures) or Crimson Pro SemiBold; Work Sans → Fira Sans. ----
const FONTS = 'https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@400;600&family=Fira+Sans:wght@300;400;500;600&family=Oranienbaum&display=swap';
const BEFORE_FONTS = 'https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600&family=Work+Sans:wght@400;500;600;700&display=swap';
const DISPLAY_MIN = 30; // Lora at 30 px and up (titulo-pagina, cifra-grande, hora-grande) becomes Oranienbaum
const SANS_WEIGHT = { 700: 600, 600: 500, 500: 500, 400: 400 };
const retype = (style) => {
  const decl = style.split(';');
  const get = (k) => { const d = decl.find((x) => x.trim().startsWith(`${k}:`)); return d ? d.slice(d.indexOf(':') + 1).trim() : null; };
  const set = (k, v) => { const i = decl.findIndex((x) => x.trim().startsWith(`${k}:`)); if (i >= 0) decl[i] = `${k}:${v}`; else decl.push(`${k}:${v}`); };
  const fam = get('font-family');
  if (fam && /Lora/.test(fam)) {
    const size = parseFloat(get('font-size') || '18');
    if (size >= DISPLAY_MIN) { set('font-family', 'Oranienbaum,serif'); set('font-weight', '400'); set('font-size', `${Math.round(size * 1.12)}px`); set('letter-spacing', '-.01em'); }
    else { set('font-family', "'Crimson Pro',serif"); set('font-weight', '600'); set('font-size', `${size + 2}px`); }
  } else if (fam && /Work Sans/.test(fam)) {
    set('font-family', "'Fira Sans',sans-serif");
    const w = get('font-weight'); if (w && SANS_WEIGHT[w]) set('font-weight', String(SANS_WEIGHT[w]));
  }
  return decl.filter((d) => d.trim()).join(';');
};

const recolour = (s, v) => {
  let r = s;
  for (const [a, b] of SHARED) r = r.split(a).join(b).split(a.toLowerCase()).join(b);
  // The bottom-left blob of the ground turns Arena cálida, so both soft colours of the Brand Book show.
  r = r.replace(/rgba\(231,204,191,\.7\)/g, 'rgba(216,201,187,.75)').replace(/rgba\(231,204,191,0\) 70%/g, 'rgba(216,201,187,0) 70%');
  r = r.replace(/rgba\(231,204,191,/g, 'rgba(218,189,184,');
  r = r.split('#93615D').join(v.ink).split('#93615d').join(v.ink).split('#9C6864').join(v.inkSoft).split('#9c6864').join(v.inkSoft);
  r = r.split('rgba(147,97,93,').join(v.shadow);
  return r;
};

// In A the main card is the one large colour block: Rosa empolvado to Arena cálida with Plomo text (5.0:1 and 5.5:1);
// the solid button stays the screen's one dark block. In B the main card stays Rosa profundo, as today.
const lightHero = (html, v) => {
  const re = /<div style="([^"]*)"([^>]*data-c="tarjeta-principal"[^>]*)>/g;
  let res = ''; let last = 0; let m;
  while ((m = re.exec(html))) {
    let depth = 1; let i = re.lastIndex; const tag = /<\/?div\b/g; tag.lastIndex = i; let t;
    while (depth && (t = tag.exec(html))) depth += t[0] === '<div' ? 1 : -1;
    const end = t.index;
    const outer = m[1].replace(/background-color:[^;]*/, `background-color:${MARCA.rosaEmpolvado}`)
      .replace(/background-image:linear-gradient\([^;]*\)\)?/, `background-image:linear-gradient(150deg,${MARCA.rosaEmpolvado},${MARCA.arena})`)
      .replace(/color:#FFFDFA/, `color:${v.ink}`);
    const inner = html.slice(re.lastIndex, end).split(`color:${TINT.tarjeta}`).join(`color:${v.ink}`).split('rgba(255,253,250,').join('rgba(74,74,74,')
      .replace(/stroke="#FFFDFA"/g, `stroke="${v.ink}"`);
    res += html.slice(last, m.index) + `<div style="${outer}"${m[2]}>` + inner;
    last = end;
  }
  return res + html.slice(last);
};

// A also moves the small solid circles to brand colour, so a screen with no main card (Perfil, Clientas) is not grey:
// initials discs Rosa empolvado with Plomo letters, the active tab's disc Palo de rosa (white icon, 3.2:1 for a non-text mark),
// the row icon discs Rosa empolvado and the plan ring's arc Palo de rosa.
// C keeps the tab disc Rosa profundo (tabDisc false): it is a selected state.
const colourDots = (html, tabDisc = true) => (tabDisc ? html
  .replace(/background:#93615D;color:#FFFBFB;(display:inline-flex;align-items:center;justify-content:center[^"]*"[^>]*>)(?=<svg)/g, `background:${MARCA.paloDeRosa};color:#FFFFFF;$1`) : html)
  .replace(/background:#93615D;color:#FFFBFB;(display:inline-flex;align-items:center;justify-content:center[^"]*"[^>]*>)(?=<span)/g, `background:${MARCA.rosaEmpolvado};color:${MARCA.plomo};$1`)
  .replace(/background:#F9E7DF;display:inline-flex/g, `background:${MARCA.rosaEmpolvado};display:inline-flex`)
  .replace(/stroke="#93615D"( stroke-width="[\d.]+" stroke-linecap="round" stroke-dasharray)/g, `stroke="${MARCA.paloDeRosa}"$1`);

// The element whose opening tag matches re, with its whole subtree: fn(openTag, inner) returns the new markup.
const subtree = (html, re, fn) => {
  let res = ''; let last = 0; let m;
  const g = new RegExp(re.source, 'g');
  while ((m = g.exec(html))) {
    const tagName = m[0].match(/^<([a-z]+)/)[1];
    const tag = new RegExp(`<\\/?${tagName}\\b`, 'g'); tag.lastIndex = g.lastIndex; let depth = 1; let t;
    while (depth && (t = tag.exec(html))) depth += t[0].startsWith('</') ? -1 : 1;
    res += html.slice(last, m.index) + fn(m[0], html.slice(g.lastIndex, t.index));
    last = t.index; g.lastIndex = t.index;
  }
  return res + html.slice(last);
};
// In A «selected» (the chosen day, chip and list row) is a Rosa empolvado block with Plomo text, so the solid button stays the one dark block.
const lightSelection = (html) => subtree(html, /<(?:a|div|span|button) style="(?=[^"]*background:#93615D)(?=[^"]*color:#FFFBFB)[^"]*"[^>]*data-sel="1"[^>]*>/, (open, inner) =>
  open.replace('background:#93615D', `background:${MARCA.rosaEmpolvado}`).replace(/(^|[;"])color:#FFFBFB/, `$1color:${MARCA.plomo}`).replace('border:1px solid #93615D', `border:1px solid ${MARCA.rosaEmpolvado}`).replace(/box-shadow:0 2px 6px rgba\(147,97,93,\.14\)/, 'box-shadow:none')
  + inner.replace(/style="([^"]*)"/g, (m, st) => (st.includes('background:#93615D') ? m : `style="${st.split('color:#FFFBFB').join(`color:${MARCA.plomo}`)}"`)).split('stroke="#FFFBFB"').join(`stroke="${MARCA.plomo}"`));
// In A the ground's two soft blobs are larger, so a screen with no main card (Iniciar sesión, Clientas) still shows brand colour.
const widerGround = (html) => html
  .replace(/radial-gradient\((\d+)px (\d+)px at 100% 0/, (_, w, h) => `radial-gradient(${Math.round(w * 1.8)}px ${Math.round(h * 1.9)}px at 100% 0`)
  .replace(/radial-gradient\((\d+)px (\d+)px at 0 100%/, (_, w, h) => `radial-gradient(${Math.round(w * 1.6)}px ${Math.round(h * 1.7)}px at 0 100%`);
// Inside A's light main card: the illustration in its Rosa profundo line instead of white, and the bookings bar filled in Plomo on a white track.
const heroDetails = (html) => subtree(html, /<div style="[^"]*"[^>]*data-c="tarjeta-principal"[^>]*>/, (open, inner) => open + inner
  .replace(/src="ill\/([a-z]+)_w\.png"/g, 'src="ill/$1.png"')
  .replace(/(<div style="height:8px;border-radius:4px;background:)#B78380([^>]*>)<span style="([^"]*?)background:#FFFBFB/g, `$1#FFFBFB$2<span style="$3background:${MARCA.plomo}`));

// In C every opening tag with a solid Rosa profundo background (outside the main card) is set aside before the ink changes
// and put back after, so buttons, the selected day, chip, row and tab, and «1 lugar» keep Rosa profundo with white text.
const KEEP = ['#93615D', '#93615E', 'rgba(147,97,93,', 'rgba(147,97,94,'];
const keepSolid = (html) => html.replace(/<[a-z]+ style="[^"]*background(?:-color)?:#93615D[^"]*"[^>]*>/gi, (open) => (open.includes('data-c="tarjeta-principal"') ? open
  : open.split(KEEP[0]).join(KEEP[1]).split(KEEP[2]).join(KEEP[3])));
const restoreSolid = (html) => html.split(KEEP[1]).join(KEEP[0]).split(KEEP[3]).join(KEEP[2]);

const theme = (body, v) => {
  let html = body.replace(/style="([^"]*)"/g, (_, s) => `style="${retype(s)}"`);
  if (v.solid) html = keepSolid(heroDetails(widerGround(colourDots(html, false))));
  else if (v.hero === 'light') html = heroDetails(widerGround(lightSelection(colourDots(html))));
  html = recolour(html, v);
  if (v.hero === 'light') html = lightHero(html, v);
  if (v.solid) html = restoreSolid(html);
  return html;
};

// --- The prototype frame: a device around the screen and the before/A/B switch above it. ----------------------------------
const ids = SAMPLE.flatMap((s) => s.boards.map(([id, file]) => ({ ...s, id, file })));
const byFile = new Map(ids.map((b) => [path.basename(b.file), b]));
const name = (vk, id) => `${vk}-${id}.dc.html`;
const relink = (html, vk) => html.replace(/href="([^"#][^"]*\.dc\.html)"/g, (_, f) => (byFile.has(f) ? `href="${name(vk, byFile.get(f).id)}"` : 'href="#"'));

const FAM = "'Fira Sans',sans-serif";
const chrome = (b, vk, w) => {
  const pill = (k) => { const on = k === vk; const v = VARIANTS[k];
    return `<a href="${name(k, b.id)}" style="text-decoration:none;display:flex;flex-direction:column;gap:2px;padding:10px 18px;border-radius:999px;${on ? `background:${MARCA.plomo};color:${MARCA.marfil}` : `background:#FFFFFF;color:${MARCA.plomo};box-shadow:inset 0 0 0 1px ${MARCA.arena}`}"><span style="font-family:${FAM};font-size:16px;font-weight:500">${v.short || v.label}</span><span style="font-family:${FAM};font-size:12px;opacity:.8">${v.sub}</span></a>`; };
  return `<div style="width:${w}px;display:flex;flex-direction:column;gap:12px;margin-bottom:24px"><div style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${MARCA.paloDeRosa}">${b.app} · ${b.screen}</div><div style="font-family:Oranienbaum,serif;font-size:44px;line-height:1;color:${MARCA.plomo}">${VARIANTS[vk].label}</div><div style="display:flex;gap:10px;flex-wrap:wrap">${VKS.map(pill).join('')}</div></div>`;
};
const frame = (inner, w, h, kind) => {
  const pad = kind === 'phone' ? 12 : 20; const rad = kind === 'phone' ? 58 : 44;
  return `<div style="width:${w + pad * 2}px;height:${h + pad * 2}px;box-sizing:border-box;padding:${pad}px;border-radius:${rad}px;background:#1C1B1B;box-shadow:0 30px 60px -30px rgba(74,74,74,.6)"><div style="width:${w}px;height:${h}px;border-radius:${rad - pad}px;overflow:hidden;position:relative">${inner}</div></div>`;
};
const SUPPORT = fs.readFileSync(path.join(root, 'design/system/support.js'));

const proj = path.join(out, 'project');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(proj, 'ill'), { recursive: true });
const assets = new Set();
const boards = [];
for (const b of ids) {
  const src = fs.readFileSync(path.join(root, 'design', b.file), 'utf8');
  const title = src.match(/<title>([^<]*)<\/title>/)[1];
  const [, pw, ph] = src.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/).map(Number);
  const folder = path.dirname(b.file).replace('/', '-'); // the client tablet carries its own emma-logo.png, so each folder's logo keeps its own name
  const body = src.slice(src.indexOf('</helmet>') + 9, src.indexOf('</x-dc>')).trim().split('src="emma-logo.png"').join(`src="emma-logo-${folder}.png"`);
  const style = src.match(/<style>([^<]*)<\/style>/)[1];
  for (const m of src.matchAll(/src="((?:ill\/)?[A-Za-z0-9_-]+\.png)"/g)) assets.add(`${path.dirname(b.file)}/${m[1]}`);
  const kind = b.file.includes('/phone/') ? 'phone' : 'tablet';
  for (const vk of VKS) {
    const v = VARIANTS[vk];
    const screenHtml = relink(vk === 'antes' ? body : theme(body, v), vk);
    const css = vk === 'antes' ? style : recolour(style, v);
    const fw = pw + (kind === 'phone' ? 24 : 40); const bw = Math.max(fw, 760) + 64; const bh = ph + (kind === 'phone' ? 24 : 40) + 176 + 64;
    const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${v.label} · ${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet><link rel="stylesheet" href="${vk === 'antes' ? BEFORE_FONTS : FONTS}"><link rel="stylesheet" href="${FONTS}"><style>${css}</style></helmet>
<div style="width:${bw}px;height:${bh}px;box-sizing:border-box;padding:32px;background:${MARCA.marfil}">${chrome(b, vk, bw - 64)}${frame(screenHtml, pw, ph, kind)}</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${bw},"height":${bh}}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`;
    for (const m of screenHtml.matchAll(/src="(ill\/[A-Za-z0-9_-]+\.png)"/g)) assets.add(`${path.dirname(b.file)}/${m[1]}`);
    fs.writeFileSync(path.join(proj, name(vk, b.id)), html);
    boards.push({ file: name(vk, b.id), title: `${v.label} · ${title}`, w: bw, h: bh, section: `${b.app} · ${b.screen}`, vk, kind, screen: { w: pw, h: ph } });
  }
}
for (const a of assets) { const base = a.replace(/^.*?\/(?:phone|tablet)\//, ''); const to = base.startsWith('ill/') ? base : base.replace('.png', `-${path.dirname(a).replace('/', '-')}.png`); fs.copyFileSync(path.join(root, 'design', a), path.join(proj, to)); }
fs.writeFileSync(path.join(proj, 'support.js'), SUPPORT);

// --- The system board: the palette, its roles in A and B, and the type scale. --------------------------------------------
const sw = (hex, nameTxt, role, dark) => `<div style="display:flex;flex-direction:column;gap:8px;width:200px"><div style="height:120px;border-radius:20px;background:${hex};box-shadow:inset 0 0 0 1px rgba(74,74,74,.08);display:flex;align-items:flex-end;padding:14px;box-sizing:border-box"></div><span style="font-family:'Crimson Pro',serif;font-weight:600;font-size:20px;color:${MARCA.plomo}">${nameTxt} · ${hex}</span><span style="font-family:${FAM};font-size:14px;line-height:1.4;color:${MARCA.plomo}">${role}</span></div>`;
const typeRow = (sample, spec, css) => `<div style="display:flex;align-items:baseline;gap:24px;padding:14px 0;border-bottom:1px solid ${TINT.hilo}"><span style="width:300px;font-family:${FAM};font-size:14px;color:${MARCA.plomo}">${spec}</span><span style="${css};color:${MARCA.plomo}">${sample}</span></div>`;
const inkCol = (v) => `<div style="flex:1;display:flex;flex-direction:column;gap:14px;padding:28px;border-radius:24px;background:${MARCA.marfil};box-shadow:inset 0 0 0 1px ${TINT.hilo}"><span style="font-family:Oranienbaum,serif;font-size:34px;color:${v.ink}">${v.short}</span><span style="font-family:${FAM};font-size:15px;line-height:1.45;color:${v.ink}">${v.solid ? `Títulos y textos en ${v.ink}. Botones, lo elegido y «1 lugar» en Rosa profundo ${v.solid} con texto blanco. La tarjeta principal en Rosa empolvado con texto Plomo, como en A.` : `Títulos, textos, botones y lo elegido en ${v.ink}. ${v.hero === 'light' ? 'La tarjeta principal pasa a Rosa empolvado con texto Plomo; el botón sólido es el único bloque oscuro.' : 'La tarjeta principal sigue en Rosa profundo con texto blanco, como hoy.'}`}</span><div style="display:flex;gap:12px;align-items:center"><span style="padding:14px 22px;border-radius:18px;background:${v.solid || v.ink};color:${TINT.tarjeta};font-family:${FAM};font-weight:600;font-size:16px">Reservar esta clase</span><span style="padding:13px 21px;border-radius:18px;border:1.5px solid ${v.ink};color:${v.ink};font-family:${FAM};font-weight:600;font-size:16px">Ver mi reserva</span></div><div style="height:120px;border-radius:24px;padding:18px;box-sizing:border-box;${v.hero === 'light' ? `background:linear-gradient(150deg,${MARCA.rosaEmpolvado},${MARCA.arena});color:${v.ink}` : `background:linear-gradient(150deg,${v.inkSoft},${v.ink} 60%);color:${TINT.tarjeta}`}"><div style="font-family:${FAM};font-size:12px;letter-spacing:.12em;text-transform:uppercase;font-weight:600">Tu próxima clase · lun 30</div><div style="font-family:'Crimson Pro',serif;font-weight:600;font-size:24px;margin-top:6px">09:00 · Mat Pilates</div><div style="font-family:${FAM};font-size:14px;margin-top:4px">Achumani · Daniela Ortiz</div></div></div>`;
const sysW = 1400; const sysH = 1400;
const sys = `<div style="width:${sysW}px;height:${sysH}px;box-sizing:border-box;padding:56px;background:#FFFFFF;display:flex;flex-direction:column;gap:36px">
<div style="display:flex;flex-direction:column;gap:8px"><span style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${MARCA.paloDeRosa}">Seguimiento 344 · el sistema</span><span style="font-family:Oranienbaum,serif;font-size:54px;color:${MARCA.plomo}">Las apps con el Brand Book</span><span style="font-family:${FAM};font-size:17px;line-height:1.5;color:${MARCA.plomo};max-width:900px">Los colores y las letras cambian en un solo lugar y llegan a todas las pantallas de las dos apps. Lo único por decidir es el color de la tinta: A, B o C.</span></div>
<div style="display:flex;gap:24px">${sw(MARCA.plomo, 'Plomo cálido', 'Tinta en A y C: títulos y textos; en A también el botón sólido.', true)}${sw(MARCA.paloDeRosa, 'Palo de rosa', 'Detalles, líneas, bloques medianos con letra grande.', true)}${sw(MARCA.rosaEmpolvado, 'Rosa empolvado', 'La franja de arriba, los bloques de color, la tarjeta principal en A.')}${sw(MARCA.arena, 'Arena cálida', 'Fondos secundarios, el difuminado de abajo del fondo.')}${sw(MARCA.marfil, 'Marfil', 'El fondo de todas las pantallas.')}${sw('#93615D', 'Rosa profundo', 'Tinta en B, como hoy; en C, botones y lo elegido. No está en el Brand Book.', true)}</div>
<div style="display:flex;gap:24px">${inkCol(VARIANTS.a)}${inkCol(VARIANTS.b)}${inkCol(VARIANTS.c)}</div>
<div style="display:flex;flex-direction:column">
${typeRow('Reservar', 'Título de página · Oranienbaum 34', 'font-family:Oranienbaum,serif;font-size:34px')}
${typeRow('09:00', 'Hora grande · Oranienbaum 54', 'font-family:Oranienbaum,serif;font-size:54px;line-height:1')}
${typeRow('Martes 1 de diciembre', 'Título de sección · Crimson Pro SemiBold 26', "font-family:'Crimson Pro',serif;font-weight:600;font-size:26px")}
${typeRow('Mat Pilates', 'Título de lista · Crimson Pro SemiBold 20', "font-family:'Crimson Pro',serif;font-weight:600;font-size:20px")}
${typeRow('Reservar esta clase', 'Botón · Fira Sans SemiBold 16', `font-family:${FAM};font-weight:600;font-size:16px`)}
${typeRow('Puedes cancelar hasta 2 h 30 antes de la clase.', 'Cuerpo · Fira Sans Regular 15', `font-family:${FAM};font-size:15px`)}
${typeRow('Daniela Ortiz · 50 min', 'Secundario · Fira Sans Regular 13', `font-family:${FAM};font-size:13px`)}
</div></div>`;
fs.writeFileSync(path.join(proj, 'SYS-marca.dc.html'), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Seguimiento 344 · el sistema con el Brand Book</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet><link rel="stylesheet" href="${FONTS}"><style>body{margin:0}</style></helmet>
${sys}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${sysW},"height":${sysH}}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`);

// --- canvas.json: the system first, then one row per screen: every board of it in Antes, A and B side by side. -------------
const index = { v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }, title: 'Seguimiento 344 · las apps con el Brand Book', launch: { view: 'canvas' }, pages: [], boards: {}, order: [], notes: {}, designSystems: [] };
index.boards['SYS-marca.dc.html'] = { x: 0, y: 300, w: sysW, h: sysH, title: 'Seguimiento 344 · el sistema con el Brand Book', is_interactive: true }; index.order.push('SYS-marca.dc.html');
index.notes['n-sys'] = { x: 0, y: 20, text: 'El sistema: colores y letras del Brand Book, tinta A, B o C', kind: 'title1', maxW: 9000 };
let y = 300 + sysH + 700;
[...new Set(boards.map((b) => b.section))].forEach((s, i) => {
  index.notes[`n-${i}`] = { x: 0, y: y - 280, text: s, kind: 'title1', maxW: 9000 };
  let x = 0; let rowH = 0;
  for (const id of [...new Set(boards.filter((b) => b.section === s).map((b) => b.file.replace(/^(antes|a|b|c)-/, '')))]) {
    for (const vk of VKS) {
      const b = boards.find((q) => q.file === `${vk}-${id}`);
      index.boards[b.file] = { x, y, w: b.w, h: b.h, title: b.title, is_interactive: true }; index.order.push(b.file);
      x += b.w + 60; rowH = Math.max(rowH, b.h);
    }
    x += 200;
  }
  y += rowH + 700;
});
fs.writeFileSync(path.join(proj, 'canvas.json'), `${JSON.stringify(index, null, 1)}\n`);
const files = fs.readdirSync(proj, { recursive: true }).filter((f) => fs.statSync(path.join(proj, f)).isFile()).map((f) => ({ path: `project/${f}` }));
fs.writeFileSync(path.join(out, 'files.json'), JSON.stringify(files));
console.log(`${boards.length} boards + system, ${assets.size} assets, ${files.length} files`);
