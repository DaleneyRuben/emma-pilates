// Follow-up 344: the apps in the Brand Book (2026-12-17) on a small sample of boards, as a clickable before/after on a Claude Design canvas.
// It reads the approved boards from design/ unchanged («Antes») and re-themes them the way the shared tokens would («Después»):
// the Rosa Emma scale moves to the Brand Book palette, Lora and Work Sans move to Oranienbaum, Crimson Pro and Fira Sans.
// «Después» is the owner's choice, variant C polished (344b, 344c): content text in Plomo cálido, everything she taps or that
// carries colour (buttons, links, chips, tags, selection, initials, icon discs, the main card) in Rosa profundo as today.
// Every board is drawn inside a device frame with a switch above it that opens the same screen in the other look.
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
// Rosa Emma → Brand Book. Rosa profundo (#93615D) and its gradient tone (#9C6864) stay where they carry colour: see theme.
const SHARED = [
  ['#FEF6F2', MARCA.marfil], ['#F9F4F2', MARCA.marfil], ['#F9E7DF', TINT.hilo], ['#E7CCBF', MARCA.rosaEmpolvado],
  ['#DAB9AB', MARCA.arena], ['#CDA697', TINT.contorno], ['#B78380', MARCA.paloDeRosa], ['#FFFBFB', TINT.tarjeta],
  ['rgba(254,246,242,', 'rgba(250,247,242,'], ['rgba(255,251,251,', 'rgba(255,253,250,'],
];
const VARIANTS = {
  antes: { key: 'antes', label: 'Antes', sub: 'la app hoy' },
  // Shadows keep today's warm Rosa profundo tint (a Plomo shadow read grey), and #9C6864 only lives in the main card.
  despues: { key: 'despues', label: 'Después', sub: 'C pulida · Plomo y Rosa profundo', ink: MARCA.plomo, inkSoft: '#9C6864', shadow: 'rgba(147,97,93,' },
};
const VKS = ['antes', 'despues'];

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
// The ground's two soft blobs are larger, so a screen with no main card (Iniciar sesión, Clientas) still shows brand colour.
const widerGround = (html) => html
  .replace(/radial-gradient\((\d+)px (\d+)px at 100% 0/, (_, w, h) => `radial-gradient(${Math.round(w * 1.8)}px ${Math.round(h * 1.9)}px at 100% 0`)
  .replace(/radial-gradient\((\d+)px (\d+)px at 0 100%/, (_, w, h) => `radial-gradient(${Math.round(w * 1.6)}px ${Math.round(h * 1.7)}px at 0 100%`);

// Rosa profundo is set aside (#93615E, #9C6865) where it carries colour, the ink then turns Plomo, and it is put back:
// - whole subtrees: the main card, links and the back control, outlined buttons, tags and chips, the filter chips, the branch selector, the row icon discs;
// - chevrons (their svg tag);
// - opening tags: every solid Rosa profundo block (buttons, the chosen day, row and chip, initials, counts) and the active tab;
// - the plan ring's arc.
const KEEP = [['#93615D', '#93615E'], ['#9C6864', '#9C6865'], ['rgba(147,97,93,', 'rgba(147,97,94,']];
const hold = (t) => KEEP.reduce((x, [a, b]) => x.split(a).join(b), t);
const release = (t) => KEEP.reduce((x, [a, b]) => x.split(b).join(a), t);
const keepRosa = (html) => {
  let h = subtree(html, /<[a-z]+ [^>]*data-c="(?:tarjeta-principal|enlace|boton|etiqueta|filtros|selector|selector-de-lista)"[^>]*>/, (open, inner) => hold(open) + hold(inner));
  h = subtree(h, /<[a-z]+ style="[^"]*background:#F9E7DF;display:inline-flex[^"]*"[^>]*>/, (open, inner) => hold(open) + hold(inner));
  h = h.replace(/<[a-z]+ style="[^"]*background(?:-color)?:#93615D[^"]*"[^>]*>/gi, hold).replace(/<a [^>]*aria-current="page"[^>]*>/g, hold);
  h = h.replace(/<svg [^>]*style="color:#93615D;[^"]*">/g, hold);
  return h.replace(/stroke="#93615D"( stroke-width="[\d.]+" stroke-linecap="round" stroke-dasharray)/g, 'stroke="#93615E"$1');
};
// Every text link (the «enlace» and any other underlined link, such as «Regístrate» and «Política de privacidad») and the back
// control stay in Rosa profundo; links lose the underline the owner found odd (337d) and keep their 44 px touch area.
const plainLinks = (html) => subtree(html, /<a [^>]*>/, (open, inner) => (open.includes('data-c="enlace"') || inner.includes('text-decoration:underline') || inner.includes('d="M15 5l-7 7 7 7"')
  ? hold(open.replace(/text-decoration:none;?/, '').replace('style="', 'style="text-decoration:none;') + inner.split('text-decoration:underline').join('text-decoration:none'))
  : open + inner));
// Row icons and chevrons inherit the row's text colour; they keep Rosa profundo as today, so lists don't read grey.
// Inside the main card and a chosen row they stay white, as today.
const rosaIcons = (html) => subtree(html
  .replace(/(<span style="[^"]*background:#F9E7DF;display:inline-flex)/g, '$1;color:#93615D')
  .replace(/(<svg [^>]*style=")([^"]*"><path d="M9 5l7 7-7 7")/g, '$1color:#93615D;$2'),
/<[a-z]+ (?:[^>]*data-c="tarjeta-principal"|style="(?=[^"]*background:#93615D)[^"]*"[^>]*data-sel="1")[^>]*>/, (open, inner) => open + inner.split('style="color:#93615D;').join('style="'));

// A solid tag inside the chosen (solid) row turns white with Rosa profundo text, as 03T already draws it, so «1 lugar» keeps its shape.
const tagOnSelected = (html) => subtree(html, /<(?:a|div|button) style="(?=[^"]*background:#93615D)[^"]*"[^>]*data-sel="1"[^>]*>/, (open, inner) => open
  + inner.split('background:#93615D;color:#FFFBFB;border:1px solid #93615D').join('background:#FFFBFB;color:#93615D;border:1px solid #FFFBFB'));

const theme = (body, v) => {
  let html = body.replace(/style="([^"]*)"/g, (_, s) => `style="${retype(s)}"`);
  html = recolour(keepRosa(rosaIcons(plainLinks(tagOnSelected(widerGround(html))))), v);
  return release(html);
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
    const fw = pw + (kind === 'phone' ? 24 : 40); const bw = Math.max(fw, 560) + 64; const bh = ph + (kind === 'phone' ? 24 : 40) + 176 + 64;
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

// --- The system board: the palette, where Plomo and Rosa profundo go, and the type scale. --------------------------------------------
const sw = (hex, nameTxt, role, dark) => `<div style="display:flex;flex-direction:column;gap:8px;width:200px"><div style="height:120px;border-radius:20px;background:${hex};box-shadow:inset 0 0 0 1px rgba(74,74,74,.08);display:flex;align-items:flex-end;padding:14px;box-sizing:border-box"></div><span style="font-family:'Crimson Pro',serif;font-weight:600;font-size:20px;color:${MARCA.plomo}">${nameTxt} · ${hex}</span><span style="font-family:${FAM};font-size:14px;line-height:1.4;color:${MARCA.plomo}">${role}</span></div>`;
const typeRow = (sample, spec, css) => `<div style="display:flex;align-items:baseline;gap:24px;padding:14px 0;border-bottom:1px solid ${TINT.hilo}"><span style="width:300px;font-family:${FAM};font-size:14px;color:${MARCA.plomo}">${spec}</span><span style="${css};color:${MARCA.plomo}">${sample}</span></div>`;
const RP = '#93615D'; const W = TINT.tarjeta;
const roleCard = () => `<div style="display:flex;gap:40px;padding:32px;border-radius:24px;background:${MARCA.marfil};box-shadow:inset 0 0 0 1px ${TINT.hilo}">
<div style="flex:1;display:flex;flex-direction:column;gap:14px"><span style="font-family:Oranienbaum,serif;font-size:34px;color:${MARCA.plomo}">Después · C pulida</span><span style="font-family:${FAM};font-size:15px;line-height:1.5;color:${MARCA.plomo}">Los títulos y los textos van en Plomo cálido. Todo lo que se toca o lleva color sigue en Rosa profundo, como hoy: botones, enlaces, lo elegido, las etiquetas, las iniciales y la tarjeta principal.</span>
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="padding:14px 22px;border-radius:18px;background:${RP};color:${W};font-family:${FAM};font-weight:600;font-size:16px">Reservar esta clase</span><span style="padding:13px 21px;border-radius:18px;border:1.5px solid ${RP};background:${W};color:${RP};font-family:${FAM};font-weight:600;font-size:16px">Ver mi reserva</span><span style="padding:12px 8px;color:${RP};font-family:${FAM};font-weight:600;font-size:14px">¿Olvidaste tu contraseña?</span></div>
<div style="display:flex;gap:12px;align-items:center"><span style="width:40px;height:40px;border-radius:20px;background:${RP};color:${W};display:inline-flex;align-items:center;justify-content:center;font-family:${FAM};font-weight:600;font-size:14px">GT</span><span style="padding:4px 10px;border-radius:8px;background:${RP};color:${W};font-family:${FAM};font-weight:600;font-size:13px">1 lugar</span><span style="padding:3px 9px;border-radius:8px;border:1px solid ${TINT.contorno};background:${W};color:${RP};font-family:${FAM};font-weight:600;font-size:13px">Llena</span><span style="padding:8px 16px;border-radius:999px;background:${RP};color:${W};font-family:${FAM};font-weight:600;font-size:14px">Todas</span><span style="padding:7px 15px;border-radius:999px;border:1px solid ${TINT.contorno};background:${W};color:${RP};font-family:${FAM};font-weight:600;font-size:14px">Cadillac</span></div></div>
<div style="width:440px;height:170px;border-radius:24px;padding:22px;box-sizing:border-box;background:linear-gradient(150deg,#9C6864,${RP} 60%);color:${W}"><div style="font-family:${FAM};font-size:12px;letter-spacing:.12em;text-transform:uppercase;font-weight:600">Tu próxima clase · lun 30</div><div style="font-family:'Crimson Pro',serif;font-weight:600;font-size:26px;margin-top:8px">09:00 · Mat Pilates</div><div style="font-family:${FAM};font-size:14px;margin-top:4px">Achumani · Daniela Ortiz</div><div style="font-family:${FAM};font-size:14px;font-weight:600;margin-top:26px">Ver mi reserva ›</div></div></div>`;
const sysW = 1400; const sysH = 1300;
const sys = `<div style="width:${sysW}px;height:${sysH}px;box-sizing:border-box;padding:56px;background:#FFFFFF;display:flex;flex-direction:column;gap:36px">
<div style="display:flex;flex-direction:column;gap:8px"><span style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${MARCA.paloDeRosa}">Seguimiento 344 · el sistema</span><span style="font-family:Oranienbaum,serif;font-size:54px;color:${MARCA.plomo}">Las apps con el Brand Book</span><span style="font-family:${FAM};font-size:17px;line-height:1.5;color:${MARCA.plomo};max-width:900px">Los colores y las letras cambian en un solo lugar y llegan a todas las pantallas de las dos apps. La dueña eligió la mezcla: texto en Plomo cálido y el color en Rosa profundo.</span></div>
<div style="display:flex;gap:24px">${sw(MARCA.plomo, 'Plomo cálido', 'Títulos y textos.', true)}${sw(MARCA.paloDeRosa, 'Palo de rosa', 'Detalles, líneas, bloques medianos con letra grande.', true)}${sw(MARCA.rosaEmpolvado, 'Rosa empolvado', 'La franja de arriba y los bloques de color suaves.')}${sw(MARCA.arena, 'Arena cálida', 'Fondos secundarios, el difuminado de abajo del fondo.')}${sw(MARCA.marfil, 'Marfil', 'El fondo de todas las pantallas.')}${sw('#93615D', 'Rosa profundo', 'Botones, enlaces, lo elegido, etiquetas, iniciales y la tarjeta principal, como hoy. No está en el Brand Book.', true)}</div>
<div style="display:flex;gap:24px">${roleCard()}</div>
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
index.notes['n-sys'] = { x: 0, y: 20, text: 'El sistema: colores y letras del Brand Book, Plomo y Rosa profundo', kind: 'title1', maxW: 9000 };
let y = 300 + sysH + 700;
[...new Set(boards.map((b) => b.section))].forEach((s, i) => {
  index.notes[`n-${i}`] = { x: 0, y: y - 280, text: s, kind: 'title1', maxW: 9000 };
  let x = 0; let rowH = 0;
  for (const id of [...new Set(boards.filter((b) => b.section === s).map((b) => b.file.replace(/^(antes|despues)-/, '')))]) {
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
