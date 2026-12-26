// Follow-up 344: the apps in the Brand Book (2026-12-17) on a small sample of boards, as a clickable before/after on a Claude Design canvas.
// It reads the boards as they were before 1.7.0 («Antes», commit ANTES below) and re-themes them the way the shared tokens would («Después»):
// the Rosa Emma scale moves to the Brand Book palette, Lora and Work Sans move to Oranienbaum, Crimson Pro and Fira Sans.
// «Después» is the owner's choice (344d): variant A of 344a, Plomo cálido ink with a light Rosa empolvado main card,
// plus text links in Rosa profundo without underline.
// Every board is drawn inside a device frame with a switch above it that opens the same screen in the other look.
// Usage: node marca.cjs <out dir>   → <out>/project/*.dc.html, canvas.json, support.js, ill/, emma-logo.png and <out>/files.json
const fs = require('fs');
const path = require('path');
const { finishBlocks } = require('./bloques-344u.cjs');
const { pausar } = require('./pausa.cjs');

const root = path.join(__dirname, '..', '..', '..', '..');
// Since 344q the boards in design/ are themselves 1.7.0. The generator draws from the boards as they were before it, which
// commit ANTES holds: git archive puts that design/ in a folder beside <out> once, and the generator reads «Antes» from there.
const ANTES = '01c056dc8';
// Phase 2 (owner, 2026-12-18): `node marca.cjs --convertir <out dir>` converts every client and staff board in design/ to 1.7.0
// (the approved table of 344j with its 19 questions as drawn in 344k, rosa cacao of 344l–344n) into <out dir>/design/…, same names.
const CONVERT = process.argv[2] === '--convertir';
const out = CONVERT ? process.argv[3] : process.argv[2];
if (!out) throw new Error('usage: node marca.cjs [--convertir] <out dir>');
const antes = path.join(path.dirname(path.resolve(out)), `.antes-${ANTES}`);
if (!fs.existsSync(path.join(antes, 'design'))) {
  fs.mkdirSync(antes, { recursive: true });
  require('child_process').execSync(`git -C "${root}" archive ${ANTES} design/client design/staff design/system/support.js | tar -x -C "${antes}"`);
}
const BEFORE_DESIGN = path.join(antes, 'design');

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
// Rosa Emma → Brand Book. Rosa profundo (#93615D) and its gradient tone (#9C6864) become the ink: see VARIANTS and theme.
const SHARED = [
  ['#FEF6F2', MARCA.marfil], ['#F9F4F2', MARCA.marfil], ['#F9E7DF', TINT.hilo], ['#E7CCBF', MARCA.rosaEmpolvado],
  ['#DAB9AB', MARCA.arena], ['#CDA697', TINT.contorno], ['#B78380', MARCA.paloDeRosa], ['#FFFBFB', TINT.tarjeta],
  ['rgba(254,246,242,', 'rgba(250,247,242,'], ['rgba(255,251,251,', 'rgba(255,253,250,'],
];
const VARIANTS = {
  antes: { key: 'antes', label: 'Antes', sub: 'la app hoy' },
  // 344d: the owner's choice, variant A of 344a (Plomo cálido ink, light main card) with Rosa profundo text links.
  despues: { key: 'despues', label: 'Tu diseño', sub: 'A · Plomo cálido', ink: MARCA.plomo, inkSoft: '#5E5A59', shadow: 'rgba(74,74,74,' },
  // 344g: the competitive alternative, «Tu diseño» made flat with one accent and one-tap booking.
  alternativa: { key: 'alternativa', label: 'Alternativa', sub: 'competitiva', ink: MARCA.plomo, inkSoft: '#5E5A59', shadow: 'rgba(74,74,74,' },
  // 344h: the owner chose the alternative and discarded «Tu diseño»; «pulida» fills the main card and quick links in Rosa empolvado.
  // 344i: release 1.7.0 is visual only, so the class list keeps today's rows (no per-row «Reservar»); one-tap waits for a later release.
  pulida: { key: 'pulida', label: 'Alternativa pulida', sub: 'versión 1.7.0', ink: MARCA.plomo, inkSoft: '#5E5A59', shadow: 'rgba(74,74,74,' },
  // 344k: the open questions of 344j drawn as proposals on real boards, not approved.
  propuesta: { key: 'propuesta', label: '1.7.0 propuesta', sub: 'sin aprobar', ink: MARCA.plomo, inkSoft: '#5E5A59', shadow: 'rgba(74,74,74,' },
};
// 344p: the owner's answer to 344o, drawn as proposals over the 1.7.0 look.
VARIANTS.p344 = { ...VARIANTS.propuesta, key: 'p344', label: '1.7.0 propuesta', sub: '344p, sin aprobar' };

const VKS = ['antes', 'pulida'];
// 344k: the fewest real boards that together show every open question of 344j (both apps, phone, tablet and Android tablet).
// Each board names the open questions it visibly shows (checked by eye); each number must also match the table's signal in the board.
const PROPUESTAS = [
  ['E-H12c', 'staff/phone/E-H12c.dc.html', [2, 3, 4, 7, 13, 14, 17, 18, 19]],
  ['C01b2b', 'client/phone/C01b2b-registrate-todos-los-errores-final.dc.html', [5, 9, 11]],
  ['C18s', 'client/phone/C18s-perfil-abajo.dc.html', [6, 8]],
  ['C18l', 'client/phone/C18l-perfil-cerrar-sesion.dc.html', [3, 8, 13, 14, 18]],
  ['C05g', 'client/phone/C05g-mis-reservas-avisos.dc.html', [9, 19]],
  ['C05d2', 'client/phone/C05d2-historial-cargando.dc.html', [16, 19]],
  ['C02v', 'client/phone/C02v-promocion-pantalla-completa.dc.html', [15]],
  ['E-I14c', 'staff/phone/E-I14c.dc.html', [3, 12, 13, 14, 18, 19]],
  ['E-D06c', 'staff/phone/E-D06c.dc.html', [4, 7]],
  ['E-M12', 'staff/phone/E-M12.dc.html', [4, 9, 17]],
  ['E-D35T', 'staff/tablet/E-D35T-detalle-del-sueldo.dc.html', [1, 4, 10]],
  ['E-D31pT2', 'staff/tablet/E-D31pT2-sueldos-por-periodo-android.dc.html', [1, 4]],
];

// --- Type: Lora → Oranienbaum (page titles, the big hour and figures) or Crimson Pro SemiBold; Work Sans → Fira Sans. ----
const FONTS = 'https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@400;600&family=Fira+Sans:wght@300;400;500;600;700&family=Oranienbaum&display=swap';
const BEFORE_FONTS = 'https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600&family=Work+Sans:wght@400;500;600;700&display=swap';
const DISPLAY_MIN = 30; // Lora at 30 px and up (titulo-pagina, cifra-grande, hora-grande) becomes Oranienbaum
const SANS_WEIGHT = { 700: 600, 600: 500, 500: 500, 400: 400 };
const retype = (style) => {
  let decl = style.split(';');
  // A style that declares a font property twice uses the last one (C29: Work Sans, then Lora); keep only that one.
  const prop = (d) => d.slice(0, d.indexOf(':')).trim();
  if (decl.some((d, i) => d.includes(':') && /^font-/.test(prop(d)) && decl.slice(i + 1).some((e) => e.includes(':') && prop(e) === prop(d)))) {
    decl = decl.filter((d, i) => !(d.includes(':') && /^font-/.test(prop(d)) && decl.slice(i + 1).some((e) => e.includes(':') && prop(e) === prop(d))));
  }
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

// In A the main card is the one large colour block: Rosa empolvado to Arena cálida with Plomo text (5.0:1 and 5.5:1);
// the solid button stays the screen's one dark block.
// The main card may be a <div> or, where the whole card opens the class, an <a>.
const lightHero = (html, v) => subtree(html, /<(?:div|a) style="[^"]*"[^>]*data-c="tarjeta-principal"[^>]*>/, (open, inner) => open
  .replace(/style="([^"]*)"/, (_, st) => `style="${st.replace(/background-color:[^;]*/, `background-color:${MARCA.rosaEmpolvado}`)
    .replace(/background-image:linear-gradient\([^;]*\)\)?/g, `background-image:linear-gradient(150deg,${MARCA.rosaEmpolvado},${MARCA.arena})`)
    .replace(/color:#FFFDFA/, `color:${v.ink}`)}"`)
  + inner.split(`color:${TINT.tarjeta}`).join(`color:${v.ink}`).split('rgba(255,253,250,').join('rgba(74,74,74,')
    .replace(/stroke="#FFFDFA"/g, `stroke="${v.ink}"`));

// A also moves the small solid circles to brand colour, so a screen with no main card (Perfil, Clientas) is not grey:
// initials discs Rosa empolvado with Plomo letters, the active tab's disc Palo de rosa (white icon, 3.2:1 for a non-text mark),
// the row icon discs Rosa empolvado and the plan ring's arc Palo de rosa.
const colourDots = (html) => html
  .replace(/background:#93615D;color:#FFFBFB;(display:inline-flex;align-items:center;justify-content:center[^"]*"[^>]*>)(?=<span[^>]*>(?!\d+<))/g, `background:${MARCA.rosaEmpolvado};color:${MARCA.plomo};$1`)
  .replace(/background:#93615D;color:#FFFBFB;(display:inline-flex;align-items:center;justify-content:center[^"]*"[^>]*>)(?=<svg)/g, `background:${MARCA.paloDeRosa};color:#FFFFFF;$1`)
  .replace(/background:#F9E7DF;display:inline-flex/g, `background:${MARCA.rosaEmpolvado};display:inline-flex`)
  // 344k: initials are Fira SemiBold 14 wherever the board drew them at 12.
  .replace(/(background:#DABDB8;color:#4A4A4A;display:inline-flex[^>]*><span style="[^"]*?font-size:)12px/g, '$114px')
  .replace(/stroke="#93615D"( stroke-width="[\d.]+" stroke-linecap="round" stroke-dasharray)/g, `stroke="${MARCA.paloDeRosa}"$1`);

// Inside A's light main card: the illustration in its Rosa profundo line instead of white, and the bookings bar filled in Plomo on a white track.
const heroDetails = (html) => subtree(html, /<(?:div|a) style="[^"]*"[^>]*data-c="tarjeta-principal"[^>]*>/, (open, inner) => open + inner
  .replace(/src="ill\/([a-z]+)_w\.png"/g, 'src="ill/$1.png"')
  .replace(/(<div style="height:8px;border-radius:4px;background:)#B78380([^>]*>)<span style="([^"]*?)background:#FFFBFB/g, `$1#FFFBFB$2<span style="$3background:${MARCA.plomo}`));

// 344d: the one change on top of 344a's A. Every text link (the «enlace» and any other underlined link, such as «Regístrate»
// and «Política de privacidad») is Rosa profundo without the underline the owner found odd (337d), with its 44 px touch area.
// It is set aside as #93615E so the Plomo ink does not reach it, and put back after.
const hold = (t) => t.split('#93615D').join('#93615E');
const release = (t) => t.split('#93615E').join('#93615D');
// 344k: in a list row only the row's own link («Cambiar») is Rosa profundo, never the whole row.
const rowLink = (inner) => inner.replace(/<span style="([^"]*)">/g, (m, st) => (/text-decoration:underline/.test(st) || (/color:#93615D/.test(st) && /font-weight:(?:600|700)/.test(st) && !/background:/.test(st))
  ? `<span style="${hold(st.replace('text-decoration:underline', 'text-decoration:none').replace(/;?$/, st.includes('color:#93615D') ? '' : ';color:#93615D'))}">` : m));
const plainLinks = (html) => subtree(html, /<a [^>]*>/, (open, inner) => (open.includes('data-c="fila"') && !open.includes('data-c="enlace"') ? open + rowLink(inner) : open.includes('data-c="enlace"') || inner.includes('text-decoration:underline')
  ? hold(open.replace(/text-decoration:none;?/, '').replace('style="', 'style="text-decoration:none;') + inner.split('text-decoration:underline').join('text-decoration:none'))
  : open + inner));

// 344d: the solid button in the Brand Book's own button colour, Palo de rosa, with a white label at 19 px Bold.
// White on Palo de rosa is 3.20:1, which passes as large text (14 pt Bold and up) but not at 16 px.
// 344k: a solid button is the same role whether its board tags it boton-solido or boton with a solid Rosa profundo fill.
const paloButtons = (html) => subtree(html, /<[a-z]+ (?:[^>]*data-c="boton-solido"[^>]*|[^>]*style="[^"]*background:#93615D;color:#FFFBFB;border:1\.5px solid #93615D[^"]*"[^>]*data-c="boton"[^>]*)>/, (open, inner) => open
  .replace('background:#93615D', `background:${MARCA.paloDeRosa}`).replace('color:#FFFBFB', 'color:#FFFFFF').replace('border:1.5px solid #93615D', `border:1.5px solid ${MARCA.paloDeRosa}`)
  + inner.replace(/font-size:16px/g, 'font-size:19px').replace(/font-weight:600/g, 'font-weight:700'));

// 344d: what is selected (the chosen day, chip and row), the solid tags («1 lugar») and the counts keep today's Rosa profundo with
// white text (5.11:1 at any size); Palo de rosa would be 3.20:1 on their 12 px labels. Every other solid Rosa profundo block
// was already moved (buttons to Palo de rosa, initials to Rosa empolvado, the tab disc to Palo de rosa), so what is left is held.
const keepSolidRosa = (html) => html.replace(/<[a-z]+ (?:[a-z-]+="[^"]*" )*style="[^"]*background:#93615D[^"]*"[^>]*>/g, (open) => (open.includes('data-c="tarjeta-principal"') ? open : hold(open)));

// 344e: the hours a little larger. The main card's time line («09:00 · Mat Pilates») from Crimson 26 to 28 px, and the list
// hours («09:00» alone) from Crimson 20 to 22 px. Only text that starts with an hour is touched.
const largerHours = (html) => html
  .replace(/(<span style="font-family:'Crimson Pro',serif;font-size:)26(px;[^"]*">\d\d:\d\d · )/g, '$128$2')
  .replace(/(<span style="font-family:'Crimson Pro',serif;font-size:)20(px;[^"]*">\d\d:\d\d<)/g, '$122$2');

// 344f: larger reading text. Secondary text at 13 px becomes 14 px; the 12 px eyebrows (uppercase labels) and tab labels become
// 14 px; the class description becomes 15 px. Chips, tags, badges, day chips and the ring's «de 36» keep 12 px to keep their shape.
const FIRA = "font-family:'Fira Sans',sans-serif;font-size:";
const readable = (html) => html
  .split(`${FIRA}13px`).join(`${FIRA}14px`)
  .replace(new RegExp(`${FIRA}12px(;[^"]*text-transform:uppercase)`, 'g'), `${FIRA}14px$1`)
  .replace(/<nav [^>]*data-c="barra-de-pestanas"[^>]*>[\s\S]*?<\/nav>/g, (nav) => nav.split(`${FIRA}12px`).join(`${FIRA}14px`))
  .replace(`${FIRA}14px;font-weight:400;line-height:1.4">Fortalece`, `${FIRA}15px;font-weight:400;line-height:1.4">Fortalece`)
  .split('<span style="font-size:13px;font-weight:400;line-height:1.35">').join('<span style="font-size:14px;font-weight:400;line-height:1.35">');

// 344f: a simpler tab bar. No disc behind the active tab: its icon and label are Rosa profundo, the others stay Plomo cálido.
const plainTabs = (html) => html.replace(/<nav [^>]*data-c="barra-de-pestanas"[^>]*>[\s\S]*?<\/nav>/g, (nav) => nav
  .replace(/(<a style="[^"]*?)color:#[0-9A-Fa-f]{6}([^"]*"[^>]*aria-current="page")/g, (_, x, y) => `${x}color:#93615E${y}`)
  .replace(/<span style="width:\d+px;height:\d+px;border-radius:\d+px;background:#B68382;color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center(?:;margin-top:-?\d+(?:px)?)?(?:;width:\d+px;height:\d+px)?">/g, '<span style="display:inline-flex;align-items:center;justify-content:center">')
  .replace(/(aria-current="page"><span style="display:inline-flex;align-items:center;justify-content:center"><svg width=")20(" height=")20"/g, '$122$222"'));

// 344g, «Alternativa competitiva»: starts from «Tu diseño» (344f) and changes only this.
// One accent: Rosa profundo for the button, the selection, tags, counts and links; Palo de rosa goes (button, plan ring).
// Flat: no shadows except the tab bar; white cards become plain sections on Marfil with thin dividers; no card inside a card.
// The main card is a flat, very soft Rosa empolvado tint (hilo); initials too; inputs are outlined in Plomo cálido, 1 px (owner, for 3:1).
// One-tap booking in the class list: an outlined «Reservar» button on each bookable row, the places in the meta line.
const DIV = '1px solid #EFE1DD';
const BOOK = '<span role="button" style="display:inline-flex;align-items:center;min-height:44px;flex-shrink:0"><span style="display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;box-sizing:border-box;border-radius:18px;border:1.5px solid #93615D;color:#93615D;font-family:\'Fira Sans\',sans-serif;font-size:14px;font-weight:600;line-height:1;white-space:nowrap">Reservar</span></span>';
const bookable = (row) => {
  const places = row.match(/<span style="[^"]*white-space:nowrap">(\d+ lugares)<\/span>/);
  const one = row.match(/<span style="[^"]*background:#93615D[^"]*" data-c="etiqueta">[\s\S]*?1 lugar<\/span><\/span>/);
  if (!places && !one) return row;
  const extra = places ? ` · ${places[1]}` : '</span><span style="font-family:\'Fira Sans\',sans-serif;font-size:14px;font-weight:600;line-height:1.35;color:#93615D">Queda 1 lugar';
  return row
    .replace(places ? places[0] : one[0], '')
    .replace(/(font-size:14px;font-weight:400;line-height:1.35">[^<]*)<\/span>/, `$1${extra}</span>`)
    .replace(/<svg [^>]*>(?:(?!<\/svg>)[\s\S])*<\/svg>(<\/a>)$/, '$1')
    .replace(/<\/a>$/, `${BOOK}</a>`);
};
const FLAT = ['lista', 'datos', 'sobre-la-clase', 'tarjeta', 'plan', 'acceso'];
// 344k: every other white card (radius 20) goes flat too, as 344g says; a fixed footer and sheets keep their box.
const KEEP_BOX = ['tarjeta-de-hoja', 'acceso', 'boton', 'boton-solido', 'boton-contorno', 'pie-de-accion', 'panel-de-pie', 'hoja', 'hoja-de-acceso'];
const alternative = (html, book = true) => {
  const [head, nav = '', tail = ''] = html.split(/(<nav [^>]*data-c="barra-de-pestanas"[^>]*>[\s\S]*?<\/nav>)/);
  const flat = (h) => h
    .split('#B68382').join('#93615D')
    .replace(/box-shadow:(?!inset)[^;"]*;?/g, '')
    .replace(/<([a-z]+) style="([^"]*)"([^>]*data-c="([a-z-]+)"[^>]*)>/g, (m, tag, st, rest, c) => (FLAT.includes(c) || (!KEEP_BOX.includes(c) && st.includes('background:#FFFDFA') && st.includes('border-radius:20px'))
      ? `<${tag} style="${st.replace('background:#FFFDFA', 'background:transparent').replace('border-radius:20px', 'border-radius:0').replace(`border:${DIV}`, c === 'acceso' ? 'border:0' : `border:0;border-top:${DIV};border-bottom:${DIV}`).replace(/padding:10px 8px 10px|padding:10px 14px/, 'padding:12px 0')}"${rest}>` : m))
    .replace(/<(?:div|a) style="[^"]*"(?: href="[^"]*")? data-c="tarjeta-principal"/g, (m) => m.replace('background-color:#DABDB8', 'background-color:#EFE1DD').replace(/background-image:linear-gradient\(150deg,#DABDB8,#D8C9BB\)/g, 'background-image:none'))
    .split('background:#DABDB8').join('background:#EFE1DD')
    .replace(/border-radius:14px;background:#FFFDFA;border:1px solid #C8A09D/g, 'border-radius:14px;background:#FFFDFA;border:1px solid #4A4A4A')
    .replace(/padding:10px 12px;min-height:48px/g, 'padding:12px 0;min-height:48px')
    .replace(/padding:9px 14px/g, 'padding:11px 0')
    .replace(/margin:0 1[24]px"><\/div>/g, 'margin:0"></div>')
    .replace(/<a style="[^"]*" href="[^"]*" data-c="fila">[\s\S]*?<\/a>/g, (row) => (book ? bookable(row) : row));
  return flat(head) + nav + flat(tail);
};

// 344h, «Alternativa pulida»: the alternative with only two changes. The main card (and the C04 hour card) is filled with
// Rosa empolvado #DABDB8 itself, flat; the quick links on Inicio become flat boxes in the same fill. Plomo on it is 5.04:1.
const polished = (html) => html
  .replace(/<(?:div|a) style="[^"]*"(?: href="[^"]*")? data-c="tarjeta-principal"/g, (m) => m.replace('background-color:#EFE1DD', 'background-color:#DABDB8'))
  .replace(/<a style="background:transparent;border-radius:0;border:0;([^"]*)" data-c="acceso"/g, '<a style="background:#DABDB8;border-radius:20px;border:0;$1" data-c="acceso"');

// 344k: the proposals the 1.7.0 rules alone do not draw. On the light main card the staff's translucent white chips become
// #FFFDFA with a 1 px Plomo outline; the decorative branch is recoloured to the palette's outline colour #C8A09D with an SVG colour filter.
const proposal = (html) => subtree(html, /<(?:div|a) style="[^"]*"[^>]*data-c="tarjeta-principal"[^>]*>/, (open, inner) => open + inner
  .split('background:rgba(74,74,74,.14)').join('background:#FFFDFA')
  .replace(/border:1px solid rgba\(74,74,74,\.(?:55|75)\)/g, 'border:1px solid #4A4A4A'))
  .replace(/(<img src="ill\/rama\.png"[^>]*?style=")([^"]*)"/g, (_, a, st) => `${a}${st};filter:url(#rama-propuesta)"`)
  .replace(/^/, '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rama-propuesta" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.7843 0 0 0 0 0.6275 0 0 0 0 0.6157 0 0 0 1 0"/></filter></svg>');

// 344k: a small outlined pill button (44 px, round) is «Botón chico con borde»: 1 px #C8A09D, whatever outline its board drew.
const smallOutlined = (html) => html
  // Initials in a round 40 px circle are Fira SemiBold 14, the selected row's light circle included.
  .replace(/(<span style="width:40px;height:40px;border-radius:50%;[^"]*"><span style="[^"]*?font-size:)12px/g, '$114px')
  .replace(/(<a style="[^"]*min-height:44px[^"]*border-radius:999px;background:#FFFDFA;color:#4A4A4A;)border:1\.5px solid #4A4A4A;([^"]*" [^>]*data-c="boton")/g, '$1border:1px solid #C8A09D;$2');

// 344k, owner's choice (a) for 16 and 17, still proposals: chart segments and their legend dots in three distinct colours
// (Plomo, Rosa profundo, Rosa empolvado), and the main card's loading placeholder in #DABDB8 with #EFE1DD bars.
// They are set aside as CSS names before the shared rules and given their colours after.
const MARK = { 'var(--grafico-1)': MARCA.plomo, 'var(--grafico-2)': MARCA.rosaEmpolvado, 'var(--grafico-3)': '#93615D', 'var(--esqueleto-tarjeta)': MARCA.rosaEmpolvado };
const chartColour = { '#B78380': 'var(--grafico-1)', '#E7CCBF': 'var(--grafico-2)', '#93615D': 'var(--grafico-3)' };
const markProposals = (html) => html
  .replace(/(<div style="display:flex;gap:2px;height:8px;border-radius:4px;overflow:hidden" role="img"[^>]*>)([\s\S]*?)<\/div>/g, (_, open, inner) => open + inner.replace(/background:(#[0-9A-F]{6})/g, (m, c) => (chartColour[c] ? `background:${chartColour[c]}` : m)) + '</div>')
  .replace(/(<span style="width:8px;height:8px;border-radius:4px;background:)(#[0-9A-F]{6})/g, (m, a, c) => (chartColour[c] ? a + chartColour[c] : m))
  .replace(/(<div style="height:\d+px;border-radius:24px;)background:#E7CCBF(;[^"]*" data-c="cargando")/g, '$1background:var(--esqueleto-tarjeta)$2');
const unmark = (html) => Object.entries(MARK).reduce((h, [k, c]) => h.split(k).join(c), html);

// 344l, «rosa cacao», approved by the owner (2026-12-18) for 1.7.0: a deeper Rosa profundo, #6A4643 (4.65:1 on #DABDB8), for
// every text, icon and link on a Rosa empolvado surface (the main card and the quick links). The card's line illustration follows
// in cacao too, through an SVG colour filter. Everything off those surfaces stays as it is.
// 344n (owner, Opción A plus a change): a plain-text action on the card (only «Cancelar reserva» on C05g) becomes a cacao link
// with an arrow, exactly like «Ver mi reserva ›»: Fira SemiBold 14, right-aligned on its own row at the card's bottom, 44 px tall,
// and the card's bottom padding is 8 px like the other cards that end in a link. A «… ›» link stays as it is.
const CACAO_INK = '#6A4643';
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M9 5l7 7-7 7"/></svg>';
const cardActions = [];
const cacao = (html) => subtree(html, /<[a-z]+ [^>]*style="[^"]*background(?:-color)?:#DABDB8[^"]*"[^>]*data-c="(?:tarjeta-principal|acceso)"[^>]*>/, (open, inner) => {
  const ink = (t) => t.replace(/((?:^|[;"\s])color:)#4A4A4A/g, `$1${CACAO_INK}`).replace(/(border(?:-[a-z]+)?:1px solid )#4A4A4A/g, `$1${CACAO_INK}`).replace(/(stroke|fill)="#4A4A4A"/g, `$1="${CACAO_INK}"`);
  let made = false;
  const buttons = subtree(inner, /<a style="[^"]*"[^>]*>/, (o, i) => {
    if (/background:/.test(o) || /<svg/.test(i) || /data-c=/.test(o)) return o + i;
    const label = i.replace(/<[^>]+>/g, ''); cardActions.push(label); made = true;
    return `<div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:4px;position:relative;min-height:44px;width:100%;box-sizing:border-box"><a style="display:inline-flex;align-items:center;gap:2px;min-height:44px;color:#4A4A4A;text-decoration:none;position:relative" href="${o.match(/href="([^"]*)"/)[1]}"><span style="font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.2">${label}</span>${CHEVRON}</a></div><!--accion-->`;
  });
  const pad = (o) => (made ? o.replace(/padding:(\d+)px (\d+)px \d+px;/, (_, t, x) => `padding:${t}px ${x}px 8px;`) : o);
  return ink(pad(open)) + ink(buttons.split('<!--accion--></a>').join(''))
    .replace(/(<img src="ill\/[a-z]+\.png"[^>]*?style=")([^"]*)"/g, (_, a, st) => `${a}${st};filter:url(#ilustracion-cacao)"`);
}).replace(/^(?=[\s\S]*filter:url\(#ilustracion-cacao\))/, '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ilustracion-cacao" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.4157 0 0 0 0 0.2745 0 0 0 0 0.2627 0 0 0 1 0"/></filter></svg>');

// 344n, Opción A «como la instructora», chosen by the owner (Opción B «tono sobre tono» discarded): no white on the rose card.
// Tags become plain cacao text in the eyebrow style (Fira SemiBold 14, uppercase), the «+2 clases» chip a cacao link with its arrow,
// the QR thumbnail (an icon, not a code) loses its box, and the bookings track is #EFE1DD with a cacao fill.
const EYEBROW = "font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.2;letter-spacing:.12em;text-transform:uppercase";
const onCard = (html, fn) => subtree(html, /<(?:div|a) style="[^"]*background-color:#DABDB8[^"]*"[^>]*data-c="tarjeta-principal"[^>]*>/, (open, inner) => open + fn(inner));
// 344o (proposal, not approved): the white pieces 344j did not cover on the rose cards of the other screens.
// 1 a button on the card is the app's primary button: solid Rosa profundo, white Fira Bold 19, 52 px; where a card carries two,
//   the first stays the button and the second becomes a cacao link with an arrow on its own row, like «Cancelar reserva ›»;
// 2 the initials circle is #EFE1DD with cacao letters; 3 the plan ring loses its white disc and draws its arc in cacao on the
// #EFE1DD track; 4 an icon in a white disc or a white outline is a bare cacao icon; 5 the selected «Faltó» is filled cacao with
// #FFFDFA text; 6 the error line on the card is cacao, in capitals where it was. 7, the promotion artwork, is not touched.
const PRIMARY = 'background:#93615D;color:#FFFFFF;border:1.5px solid #93615D';
const covered = (html) => onCard(html, (h) => {
  let r = h;
  // 1: the buttons. Where a card holds two, the first is the button and the second a cacao link with an arrow, right-aligned
  // on its row with any link already there.
  let n = 0;
  r = r.replace(/<a style="[^"]*background:#FFFDFA;color:#6A4643;border:1\.5px solid #FFFDFA"([^>]*)data-c="boton"([^>]*)>([\s\S]*?)<\/a>/g, (m, x, y, inner) => {
    n += 1;
    if (n === 1 || (h.match(/data-c="boton"/g) || []).length < 2) return m;
    return `<a style="display:inline-flex;align-items:center;gap:2px;min-height:44px;color:#6A4643;text-decoration:none;position:relative"${x}data-c="enlace"${y}><span style="font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.2">${inner.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim()}</span>${CHEVRON}</a>`;
  });
  r = r.replace(/<div style="display:flex;align-items:center;gap:12px">(<a [^>]*data-c="enlace"[\s\S]*?<\/a>)<div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:4px;position:relative;min-height:44px;width:100%;box-sizing:border-box"/g, '<div style="display:flex;align-items:center;justify-content:flex-end;gap:20px">$1<div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;position:relative;min-height:44px"');
  r = r.replace(/<div style="([^"]*)">(<a style="[^"]*background:#FFFDFA;color:#6A4643;border:1\.5px solid #FFFDFA"[^>]*data-c="boton"[^>]*>[\s\S]*?<\/a>)(<a style="[^"]*background:#FFFDFA;color:#6A4643;border:1\.5px solid #FFFDFA"[^>]*data-c="boton"[^>]*>)([\s\S]*?)<\/a><\/div>/g,
    (m, row, first, second, inner) => `<div style="${row}">${first}</div><div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;position:relative;min-height:44px"><a style="display:inline-flex;align-items:center;gap:2px;min-height:44px;color:#6A4643;text-decoration:none;position:relative" href="${second.match(/href="([^"]*)"/)[1]}"><span style="font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.2">${inner.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim()}</span>${CHEVRON}</a></div>`);
  r = r.replace(/(<a style="[^"]*?)min-height:44px;([^"]*?)(?:flex:none;|flex:1;)?background:#FFFDFA;color:#6A4643;border:1\.5px solid #FFFDFA("[^>]*data-c="boton"[^>]*>)(<span style="[^"]*?)font-size:14px;font-weight:600/g, `$1min-height:52px;width:100%;$2${PRIMARY}$3$4font-size:19px;font-weight:700`);
  r = r.replace(/(<a style="[^"]*?)background:#FFFDFA;color:#6A4643;border:1\.5px solid #FFFDFA("[^>]*data-c="boton"[^>]*>)(?:<span style="([^"]*?)font-size:\d+px;font-weight:\d+)?/g, (m, a, b, sp) => `${a}${PRIMARY}${b}${sp !== undefined ? `<span style="${sp}font-size:19px;font-weight:700` : ''}`);
  r = r.replace(/(<a style="[^"]*background:#93615D;color:#FFFFFF;border:1\.5px solid #93615D"[^>]*data-c="boton"[^>]*>)([\s\S]*?)<\/a>/g, (m, o, i) => `${o}${i.replace(/(<span style="[^"]*?)font-size:\d+px;font-weight:\d+/, `$1font-size:${i.replace(/<[^>]+>/g, '').trim().length > 30 ? 17 : 19}px;font-weight:700`)}</a>`);
  // «Sube tu comprobante de transferencia» is wider than the card at 19 px (about 308 px in 316): that one label is drawn at 17.
  // 2: the initials circle.
  r = r.replace(/(<span style="width:(30|32|40)px;height:\2px;border-radius:(?:\d+px|50%);)background:#FFFDFA;(?:border:1px solid #FFFDFA;)?([^"]*"><span style="[^"]*?)font-size:12px/g, '$1background:#EFE1DD;$3font-size:14px');
  r = r.replace(/(<span style="width:(30|32|40)px;height:\2px;border-radius:(?:\d+px|50%);)background:#FFFDFA;(?:border:1px solid #FFFDFA;)?/g, '$1background:#EFE1DD;');
  // 3: the plan ring.
  r = r.replace(/(<span style="width:84px;height:84px;border-radius:42px;)background:#FFFDFA;([\s\S]*?stroke="#EFE1DD"[^>]*\/><circle[^>]*?stroke=")#93615D/g, `$1background:transparent;$2${CACAO_INK}`);
  // 4: an icon in a white disc or a white outline.
  r = r.replace(/(<span style="width:44px;height:44px;border-radius:22px;)background:#FFFDFA;/g, '$1background:transparent;');
  r = r.replace(/(<a style="width:44px;height:44px;border-radius:12px;)border:1\.5px solid #FFFDFA;/g, '$1border:0;');
  // 5: the selected answer of a pair.
  r = r.replace(/background:#FFFDFA;color:#6A4643;border:1px solid #FFFDFA("[^>]*data-sel="1")/g, `background:${CACAO_INK};color:#FFFDFA;border:1px solid ${CACAO_INK}$1`);
  // 6: the error line.
  r = r.replace(/<span style="color:#A04640;/g, `<span style="color:${CACAO_INK};`);
  return r;
});
const noWhite = (html) => onCard(html, (h) => h
  .replace(/(<div style="height:8px;border-radius:4px;)background:#FFFDFA(;[^"]*" role="img"[^>]*><span style="[^"]*?)background:#4A4A4A/g, `$1background:#EFE1DD$2background:${CACAO_INK}`)
  .replace(/<span style="display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border-radius:8px;box-sizing:border-box;white-space:nowrap;flex-shrink:0;background:#FFFDFA;color:#6A4643;border:1px solid #FFFDFA" data-c="etiqueta"><span style="[^"]*">/g,
    `<span style="display:inline-flex;align-items:center;white-space:nowrap;flex-shrink:0;color:${CACAO_INK}" data-c="etiqueta"><span style="${EYEBROW}">`)
  // An amount keeps its own case («Bs 502», not «BS 502»).
  .replace(/(data-c="etiqueta"><span style="[^"]*?);text-transform:uppercase">(Bs )/g, '$1">$2')
  .replace(/(<span style="display:inline-flex;align-items:center;gap:4px;)height:32px;padding:0 8px 0 12px;border-radius:999px;box-sizing:border-box;background:#FFFDFA;border:1px solid #6A4643"><span style="([^"]*?)font-weight:500/g, '$1"><span style="$2font-weight:600')
  .replace(/(<span style="width:60px;height:60px;border-radius:12px;)background:#FFFDFA/g, '$1background:transparent'));

// 344o, piece 7: a promotion's artwork stands for the image the studio uploads. It is kept out of the theme; only its words take
// the app's fonts, since the mock draws them as text.
const ARTWORK = /<div style="position:relative;width:[\d.]+px;height:[\d.]+px;overflow:hidden;background:linear-gradient\(120deg,[^"]*font-family:'Work Sans',sans-serif;color:#[0-9A-F]{6}">/;
// 344p (proposal, not approved), the owner's answer to 344o:
// 1 the standalone plan summary («Trimestral 36 clases») stays a card: #FFFDFA, radius 20, a 1 px Rosa empolvado outline, no shadow;
// 2 list dividers in Rosa empolvado #DABDB8 (1.64:1 on Marfil) instead of #EFE1DD (1.19:1), which does not show;
// 3 rose cards hold information only: their buttons go below the card as the app's primary button, like «Reservar otra clase»
//   under the Inicio card; «Sube tu comprobante de transferencia» becomes «Subir comprobante», and «Cambiar fecha» and «Cancelar»
//   become centred Rosa profundo links «Cambiar fecha · Cancelar cita» under it; in-card «… ›» links stay;
// 4 the referral code is the card's hero, alone on its row in Crimson Pro SemiBold, 34 px down to 28 px for a 20-character code;
//   the copy icon beside it becomes a cacao «Copiar» link with its icon, bottom left, on the row of «Editar código ›»;
// 5 the frozen-plan card has no icon: it starts with «Viernes 27: plan congelado».
const LINK = "display:inline-flex;align-items:center;min-height:44px;padding:0 4px;color:#93615D;text-decoration:none";
const LINK_TEXT = "font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.2";
const SOLID = 'display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;padding:0 16px;box-sizing:border-box;border-radius:18px;text-decoration:none;cursor:pointer;background:#93615D;color:#FFFFFF;border:1.5px solid #93615D';
const textOf = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
// The code has the card's full width (318 px on a phone): 34 px up to 16 characters, 30 up to 18 and 28 for 19 or 20, so
// «MARIA-FERNANDA-ROJAS» still fits on one line.
const codeSize = (code) => { const n = code.trim().length; return n <= 16 ? 34 : n <= 18 ? 30 : 28; };
const p344 = (html, key) => {
  let r = html
    .replace(/(style="[^"]*?)background:transparent;border-radius:0;border:0;border-top:1px solid #EFE1DD;border-bottom:1px solid #EFE1DD;([^"]*"[^>]*data-c="plan")/g, '$1background:#FFFDFA;border-radius:20px;border:1px solid #DABDB8;$2');
  r = r.replace(/(<nav\b[\s\S]*?<\/nav>)|((?:border(?:-top|-bottom|-left|-right)?):1px solid )#EFE1DD/g, (m, nav, b) => (nav ? m : `${b}#DABDB8`));
  r = r.replace(/(<span style=")font-family:Oranienbaum,serif;font-size:\d+px;font-weight:400;line-height:1;([^"]*?)letter-spacing:-\.01em(">)([^<]*)(<\/span><a [^>]*aria-label="Copiar código")/g, (m, a, b, c, code, d) => `${a}font-family:'Crimson Pro',serif;font-size:${codeSize(code)}px;font-weight:600;line-height:1.1;${b}letter-spacing:0${c}${code}${d}`);
  // Phase 2, within the table: the staff role pill («Nutricionista · Viernes 27 de noviembre») is a «Pastilla», Fira SemiBold 12,
  // which keeps it on one line in its 26 px pill; and a 4-tab bar whose label is wider than a quarter («Disponibilidad») sizes its
  // columns to their labels, each at least 56 px wide.
  r = subtree(r, /<div style="[^"]*"[^>]*data-c="rol"[^>]*>/, (o, i) => o + i.replace(/font-size:14px;font-weight:600;line-height:1\.2;letter-spacing:\.12em;text-transform:uppercase/g, 'font-size:12px;font-weight:600;line-height:1.2;letter-spacing:.12em;text-transform:uppercase'));
  r = r.replace(/<nav style="([^"]*?)grid-template-columns:repeat\(4,minmax\(0,1fr\)\);([^"]*)" data-c="barra-de-pestanas">([\s\S]*?)<\/nav>/g, (m, a, b, inner) => (/>Disponibilidad</.test(inner)
    ? `<nav style="${a}grid-template-columns:repeat(4,auto);justify-content:space-around;${b}" data-c="barra-de-pestanas">${inner.replace(/(<a style="display:flex;flex-direction:column;)/g, '$1min-width:56px;')}</nav>` : m));
  // 5: the frozen-plan card loses its icon and the space it took.
  r = r.replace(/<span style="width:44px;height:44px;border-radius:22px;background:transparent;color:#6A4643;[^"]*"><svg[\s\S]*?<\/svg><\/span>(<span style="[^"]*?);margin-top:4px">/g, '$1">');
  // 4: the copy icon leaves the code's row and becomes «Copiar» at the bottom left, on the row of «Editar código ›».
  r = r.replace(/<div style="display:flex;align-items:center;gap:12px">(<span style="font-family:'Crimson Pro'[^"]*">[^<]*<\/span>)<a style="[^"]*"( href="[^"]*") aria-label="Copiar código">(<svg[\s\S]*?<\/svg>)<\/a><\/div>([\s\S]*?)<div style="display:flex;justify-content:center;min-height:44px;align-items:center"><div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:4px;position:relative;min-height:44px;width:100%;box-sizing:border-box">(<a [\s\S]*?<\/a>)<\/div><\/div>/g,
    (m, code, href, icon, between, edit) => `<div style="display:flex;align-items:center">${code}</div>${between}<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;position:relative;min-height:44px"><a style="display:inline-flex;align-items:center;gap:6px;min-height:44px;color:#6A4643;text-decoration:none;position:relative"${href} aria-label="Copiar código">${icon.replace(/width="20" height="20"/, 'width="18" height="18"')}<span style="${LINK_TEXT}">Copiar</span></a>${edit}</div>`);
  // 3: the card's buttons and their companion links go below it.
  // The actions sit 12 px under the card, as «Reservar otra clase» does on Inicio, whatever the screen's own gap.
  const before = r.slice(0, r.lastIndexOf('<div', r.search(/data-c="tarjeta-principal"/)));
  const open = []; for (const m of before.matchAll(/<div\b[^>]*>|<\/div>/g)) { if (m[0] === '</div>') open.pop(); else open.push(m[0]); }
  const parentGap = +(((open[open.length - 1] || '').match(/gap:(\d+)px/) || [0, 12])[1]);
  const gapFix = Math.max(0, 12 - parentGap);
  return subtree(r, /<div style="[^"]*background-color:#DABDB8[^"]*"[^>]*data-c="tarjeta-principal"[^>]*>/, (open, inner) => {
    let primary = null; const links = [];
    let h = inner.replace(/<a style="[^"]*background:#93615D;color:#FFFFFF;border:1\.5px solid #93615D"([^>]*?)data-c="boton"([^>]*)>([\s\S]*?)<\/a>/g, (m, x, y, i) => {
      if (!primary) primary = { attrs: `${x}${y}`, icon: (i.match(/<svg[\s\S]*?<\/svg>/) || [''])[0], label: textOf(i) }; else links.push({ attrs: `${x}${y}`, label: textOf(i) });
      return '';
    });
    if (!primary) return open + inner;
    h = h.replace(/<a style="[^"]*"([^>]*?)data-c="enlace"([^>]*)>([\s\S]*?)<\/a>/g, (m, x, y, i) => { links.push({ attrs: `${x}${y}`, label: textOf(i) }); return ''; });
    h = h.replace(/<div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;[^"]*"><a style="[^"]*"( href="[^"]*")><span[^>]*>Cancelar<\/span><svg[\s\S]*?<\/svg><\/a><\/div>/g, (m, x) => { links.push({ attrs: x, label: 'Cancelar' }); return ''; });
    for (let k = 0; k < 4; k += 1) h = h.replace(/<div style="[^"]*">\s*<\/div>/g, '');
    let o = open;
    if (!/justify-content:(?:flex-end;gap:8px;margin-top:4px;|space-between;gap:8px;position:relative;min-height:44px)[^"]*"><a [^>]*>[\s\S]*?<\/a><\/div>(?:<\/div>)*\s*$/.test(h)) o = o.replace(/padding:(\d+)px (\d+)px \d+px;/, (m, t, x) => `padding:${t}px ${x}px ${x}px;`);
    // With nothing to upload (the C13e family) «Cambiar fecha» is not a step she must take: it joins the links, with no solid button.
    if (primary.label === 'Cambiar fecha') { links.unshift(primary); primary = null; }
    const label = primary && (primary.label === 'Sube tu comprobante de transferencia' ? 'Subir comprobante' : primary.label);
    const solid = primary && `<a style="${SOLID}"${primary.attrs}data-c="boton-solido">${primary.icon}<span style="font-family:'Fira Sans',sans-serif;font-size:19px;font-weight:700;line-height:1.2">${label}</span></a>`;
    const line = links.length ? `<div style="display:flex;align-items:center;justify-content:center;gap:4px">${links.map((l) => `<a style="${LINK}"${l.attrs.replace(/\s*data-c="[^"]*"/, '')}><span style="${LINK_TEXT}">${l.label === 'Cancelar' ? 'Cancelar cita' : l.label}</span></a>`).join(`<span style="color:#93615D;${LINK_TEXT}" aria-hidden="true">·</span>`)}</div>` : '';
    return `${o}${h}</div><div style="display:flex;flex-direction:column;gap:4px;margin-top:${gapFix}px" data-c="acciones-de-la-tarjeta">${solid || ''}${line}`;
  });
};

const theme = (raw, v) => {
  const art = [];
  // A card inside a floating sheet («Elegir factura», E-D20) is the sheet itself, so it keeps its box (table, «Hoja»).
  const sheets = subtree(raw, /<div style="[^"]*"[^>]*data-c="hoja"[^>]*>/, (open, inner) => open + inner.split('data-c="tarjeta"').join('data-c="tarjeta-de-hoja"'));
  const body = subtree(sheets, ARTWORK, (open, inner) => { art.push((open + inner).replace(/style="([^"]*)"/g, (_, st) => `style="${retype(st)}"`)); return `<!--arte-${art.length - 1}-->`; });
  const t = v.key.startsWith('p344') ? p344(themed(body, VARIANTS.propuesta), v.key) : themed(body, v);
  return t.replace(/<!--arte-(\d+)--><\/div>/g, (_, i) => `${art[+i]}</div>`).split('data-c="tarjeta-de-hoja"').join('data-c="tarjeta"');
};
const themed = (body, v) => {
  let html = (v.key === 'propuesta' ? markProposals(body) : body).replace(/style="([^"]*)"/g, (_, s) => `style="${retype(s)}"`);
  html = plainTabs(readable(largerHours(keepSolidRosa(paloButtons(plainLinks(heroDetails(widerGround(colourDots(html)))))))));
  html = lightHero(recolour(html, v), v);
  if (v.key === 'pulida') return noWhite(cacao(polished(alternative(release(html), false))));
  if (v.key === 'propuesta') return covered(noWhite(cacao(unmark(smallOutlined(proposal(polished(alternative(release(html), false))))))));
  return v.key === 'alternativa' ? alternative(release(html)) : release(html);
};

// --- The prototype frame: a device around the screen and the before/A/B switch above it. ----------------------------------
// 344d: the owner's five key phone screens for now; tablet and Android come with the full conversion.
const SHOWN = ['C01h', 'C02', 'C03', 'C04', 'E-I01'];
// 344o: the fewest boards that show the seven pieces 344j did not cover, each named with the numbers it shows.
// 344p replaced the 344o rows of C13c, C16, C12, C03g and E-N12T: those boards are now drawn in the 344p rows below.
const CUBIERTOS = [
  ['C02d', 'client/phone/C02d-inicio-pago-rechazado.dc.html', [6]],
  ['02Tv', 'client/tablet/02Tv-promocion-pantalla-completa-horizontal.dc.html', [7]],
];
// 344p: the boards that show the owner's answer, each naming its pieces (the 344o pieces they still show in brackets).
const P344 = [
  ['C02-344p', 'client/phone/C02-inicio-con-plan.dc.html', [1, 2], ['antes', 'p344']],
  ['C12', 'client/phone/C12-mi-plan.dc.html', [2], ['antes', 'p344']],
  ['C13c', 'client/phone/C13c-evaluacion-pagada-sin-comprobante.dc.html', [2, 3], ['antes', 'p344']],
  ['C13e', 'client/phone/C13e-evaluacion-pago-en-revision.dc.html', [2, 3], ['antes', 'p344']],
  ['C16', 'client/phone/C16-invita-a-una-amiga.dc.html', [2, 3, 4], ['antes', 'p344']],
  ['C03g', 'client/phone/C03g-reservar-dia-congelado.dc.html', [5], ['antes', 'p344']],
  ['E-N12T', 'staff/tablet/E-N12T-mi-agenda-no-vino.dc.html', [2, 3], ['antes', 'p344']],
];
const { TABLA } = require('./tabla-1-7-0.cjs');
const ABIERTAS = TABLA.filter((t) => t.fuente === 'abierta');
if (ABIERTAS.some((t) => !PROPUESTAS.some((b) => b[2].includes(t.numero)))) throw new Error('an open question is on no proposal board');
const shownIds = SAMPLE.flatMap((s) => s.boards.map(([id, file]) => ({ ...s, id, file, vks: VKS }))).filter((b) => SHOWN.includes(b.id));
const propIds = PROPUESTAS.map(([id, file, numeros]) => {
  const src = fs.readFileSync(path.join(BEFORE_DESIGN, file), 'utf8'); const body = src.slice(src.indexOf('</helmet>'));
  for (const n of numeros) if (!new RegExp(ABIERTAS.find((t) => t.numero === n).senal).test(body)) throw new Error(`${id} does not show open question ${n}`);
  return { app: file.startsWith('staff/') ? 'Emma Pilates Staff' : 'Emma Pilates', screen: src.match(/<title>([^<]*)<\/title>/)[1].replace(/^[A-Z0-9-]+ (?:· )?/, ''), id, file, vks: ['antes', 'propuesta'], numeros };
});
const coveredIds = CUBIERTOS.map(([id, file, roles]) => {
  const src = fs.readFileSync(path.join(BEFORE_DESIGN, file), 'utf8');
  return { app: file.startsWith('staff/') ? 'Emma Pilates Staff' : 'Emma Pilates', screen: src.match(/<title>([^<]*)<\/title>/)[1].replace(/^[A-Z0-9-]+ (?:· )?/, ''), id, file, vks: ['antes', 'propuesta'], roles };
});
const p344Ids = P344.map(([id, file, piezas, vks]) => {
  const src = fs.readFileSync(path.join(BEFORE_DESIGN, file), 'utf8');
  return { app: file.startsWith('staff/') ? 'Emma Pilates Staff' : 'Emma Pilates', screen: src.match(/<title>([^<]*)<\/title>/)[1].replace(/^[A-Z0-9-]+ (?:· )?/, ''), id, file, vks, piezas };
});
const ids = [...shownIds, ...propIds, ...coveredIds, ...p344Ids];
const byFile = new Map(); for (const b of ids) if (!byFile.has(path.basename(b.file))) byFile.set(path.basename(b.file), b);
const name = (vk, id) => `${vk}-${id}.dc.html`;
const relink = (html, vk) => html.replace(/href="([^"#][^"]*\.dc\.html)"/g, (_, f) => { const b = byFile.get(f); if (!b) return 'href="#"';
  const k = b.vks.includes(vk) ? vk : vk === 'propuesta' && b.vks.includes('p344') ? 'p344' : null; return k ? `href="${name(k, b.id)}"` : 'href="#"'; });

const FAM = "'Fira Sans',sans-serif";
const chrome = (b, vk, w) => {
  const pill = (k) => { const on = k === vk; const v = VARIANTS[k];
    return `<a href="${name(k, b.id)}" style="text-decoration:none;display:flex;flex-direction:column;gap:2px;padding:10px 18px;border-radius:999px;${on ? `background:${MARCA.plomo};color:${MARCA.marfil}` : `background:#FFFFFF;color:${MARCA.plomo};box-shadow:inset 0 0 0 1px ${MARCA.arena}`}"><span style="font-family:${FAM};font-size:16px;font-weight:500">${v.short || v.label}</span><span style="font-family:${FAM};font-size:12px;opacity:.8">${v.sub}</span></a>`; };
  return `<div style="width:${w}px;display:flex;flex-direction:column;gap:12px;margin-bottom:24px"><div style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${MARCA.paloDeRosa}">${b.app} · ${b.screen}</div><div style="font-family:Oranienbaum,serif;font-size:44px;line-height:1;color:${MARCA.plomo}">${VARIANTS[vk].label}</div><div style="display:flex;gap:10px;flex-wrap:wrap">${b.vks.map(pill).join('')}</div>${b.numeros ? `<div style="font-family:${FAM};font-size:16px;font-weight:600;color:#93615D">Preguntas abiertas de 344j que muestra: ${b.numeros.join(' · ')}</div>` : ''}${b.roles ? `<div style="font-family:${FAM};font-size:16px;font-weight:600;color:#93615D">Piezas de 344o que muestra: ${b.roles.join(' · ')}</div>` : ''}${b.piezas ? `<div style="font-family:${FAM};font-size:16px;font-weight:600;color:#93615D">Piezas de 344p que muestra: ${b.piezas.join(' · ')}</div>` : ''}</div>`;
};
const frame = (inner, w, h, kind) => {
  const pad = kind === 'phone' ? 12 : 20; const rad = kind === 'phone' ? 58 : 44;
  return `<div style="width:${w + pad * 2}px;height:${h + pad * 2}px;box-sizing:border-box;padding:${pad}px;border-radius:${rad}px;background:#1C1B1B;box-shadow:0 30px 60px -30px rgba(74,74,74,.6)"><div style="width:${w}px;height:${h}px;border-radius:${rad - pad}px;overflow:hidden;position:relative">${inner}</div></div>`;
};
const SUPPORT = fs.readFileSync(path.join(root, 'design/system/support.js'));

// Phase 2: cards some boards wrote by hand, without the data-c the theme reads, take the role their twin on 02T has.
// A promotion in the swipe row stays the closed outlined card (344q, owner 2026-12-19);
// on the hand-drawn tablet Inicio (02Tp, 02Tp2) the next class is the main card, the plan keeps the outlined plan card,
// a quick link is the Rosa empolvado access box and an upcoming class is a flat row.
const OUTLINED = 'background:#FFFDFA;border-radius:20px;border:1px solid #DABDB8;';
const handDrawn = (html) => html
  // Their tab bar is the table's: no disc on the active tab, its icon 22 and label Rosa profundo Fira SemiBold 14, the
  // others Fira Medium 14 in Plomo, and the one shadow the table keeps.
  .replace(/<nav style="(position:absolute;left:50%;transform:translateX\(-50%\);[^"]*?border-radius:34px;background:#FFFDFA;)(border:1px solid #EFE1DD;[^"]*)">([\s\S]*?)<\/nav>/g, (m, a, b, inner) => `<nav style="${a}box-shadow:0 8px 22px -8px rgba(74,74,74,.55);${b}" data-c="barra-de-pestanas">${inner
    .replace(/(<span style="display:flex;flex-direction:column;align-items:center;gap:3px")(><span style="width:36px;height:36px;border-radius:18px;background:#93615D)/g, '$1 aria-current="page"$2')
    .replace(/<span style="width:36px;height:36px;border-radius:18px;background:#93615D;color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center"><svg width="20" height="20"/g, '<span style="display:inline-flex;align-items:center;justify-content:center;color:#93615D"><svg width="22" height="22"')
    .replace(/font-family:'Fira Sans',sans-serif;font-size:12px;font-weight:600">/g, "font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.2;color:#93615D\">")
    .replace(/font-family:'Fira Sans',sans-serif;font-size:12px">/g, "font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:500;line-height:1.2\">")}</nav>`)
  .replace(new RegExp(`<a (href="[^"]*" )?style="${OUTLINED}([^"]*)"`, 'g'), (m, href = '', rest) => {
    if (/flex:none;width:100%;scroll-snap-align:start/.test(rest)) return m; // 344q: a promotion stays a closed card
    if (/flex-direction:column;gap:6px;padding:18px;min-height:150px/.test(rest)) return `<a ${href}style="background:#DABDB8;border-radius:24px;border:0;${rest.replace('color:#4A4A4A', 'color:#6A4643')}" data-c="tarjeta-principal"`;
    if (/gap:14px;padding:14px/.test(rest)) return `<a ${href}style="${OUTLINED}${rest}" data-c="plan"`;
    if (/gap:10px;padding:12px/.test(rest)) return `<a ${href}style="background:#DABDB8;border-radius:20px;border:0;${rest.replace('color:#4A4A4A', 'color:#6A4643')}" data-c="acceso"`;
    if (/justify-content:space-between;padding:1/.test(rest)) return `<a ${href}style="background:transparent;border-radius:0;border:0;border-top:1px solid #DABDB8;border-bottom:1px solid #DABDB8;${rest}" data-c="fila"`;
    return m;
  });

// Phase 2 review (2026-12-19): what the eight reviewers found on the converted boards, fixed within the table.
const reviewFixes = (html) => {
  let r = html
    // The detail panel beside the list on a portrait tablet is flat on Marfil with a line above, like 04T and the landscape boards.
    .replace(/<div style="padding:14px;background:#FFFDFA;border-radius:26px;border:1px solid #DABDB8;([^"]*)" data-c="panel"/g, '<div style="padding:14px 0;background:transparent;border-radius:0;border:0;border-top:1px solid #DABDB8;$1" data-c="panel"')
    // A referral card whose code was changed lately has a note instead of «Editar código ›»: the note goes under the code, «Copiar» bottom left.
    .replace(/<div style="display:flex;align-items:center;gap:12px">(<span style="font-family:'Crimson Pro'[^"]*">[^<]*<\/span>)<a style="[^"]*"( href="[^"]*") aria-label="Copiar código">(<svg[\s\S]*?<\/svg>)<\/a><\/div><div style="display:flex;justify-content:center;min-height:44px;align-items:center">(<span style="[^"]*)">([^<]*)<\/span><\/div>/g,
      (m, code, href, icon, st, note) => `<div style="display:flex;align-items:center">${code}</div>${st}">${note}</span><div style="display:flex;align-items:center;position:relative;min-height:44px"><a style="display:inline-flex;align-items:center;gap:6px;min-height:44px;color:#6A4643;text-decoration:none;position:relative;flex-shrink:0"${href} aria-label="Copiar código">${icon.replace(/width="20" height="20"/, 'width="18" height="18"')}<span style="${LINK_TEXT}">Copiar</span></a></div>`)
    // Every referral code follows 344p's size by length, the web invitation's too.
    .replace(/(<div style="display:flex;align-items:center"><span style="font-family:'Crimson Pro',serif;font-size:)\d+px(;font-weight:600;line-height:)[\d.]+(;flex:1;min-width:0;white-space:nowrap)(?:;letter-spacing:0)?(">)([^<]+)/g, (m, a, b, c, d, code) => `${a}${codeSize(code)}px${b}1.1${c};letter-spacing:0${d}${code}`)
    .replace(/(>Su código<\/span><span style=")font-family:Oranienbaum,serif;font-size:\d+px;font-weight:400;line-height:1;letter-spacing:-\.01em(">)([^<]+)/g, (m, a, b, code) => `${a}font-family:'Crimson Pro',serif;font-size:${codeSize(code)}px;font-weight:600;line-height:1.1;white-space:nowrap${b}${code}`)
    // A selected row filled in Rosa profundo keeps 16 px inside on both sides, with a 16 px radius.
    .replace(/(<a style="display:flex;align-items:center;gap:\d+px;)padding:12px 0;([^"]*background:#93615D[^"]*"[^>]*data-c="fila"[^>]*data-sel="1")/g, '$1padding:12px 16px;border-radius:16px;$2')
    // An hour column fits «08:00» in Crimson Pro SemiBold 22 (57 px).
    .replace(/flex-shrink:0;width:56px(">)(<span style="font-family:'Crimson Pro',serif;font-size:22px;font-weight:600;line-height:1\.2;white-space:nowrap">\d\d:\d\d<)/g, 'flex-shrink:0;width:60px$1$2')
    // The Historial banner's headline stops left of the illustration.
    .replace(/(>Has asistido a<\/span><span style="[^"]*?)max-width:270px/g, '$1max-width:210px')
    // Lines between rows are Rosa empolvado too (344p).
    .replace(/height:1px;background:#EFE1DD/g, 'height:1px;background:#DABDB8')
    // The promotion headline in italic is Crimson Pro's own italic, never a slanted Oranienbaum.
    .replace(/font-family:Oranienbaum,serif;font-style:italic;([^"]*?)font-weight:400/g, "font-family:'Crimson Pro',serif;font-style:italic;$1font-weight:600")
    // Two buttons side by side keep their labels on one line.
    .replace(/(<div style="display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:8px">)((?:(?!<\/?div)[\s\S])*)(<\/div>)/g, (m, a, inner, c) => a + inner.replace(/padding:0 16px/g, 'padding:0 8px').replace(/(font-weight:(?:700|600);line-height:1\.2)">/g, '$1;white-space:nowrap">') + c)
    // A plan title too long to share its row with the tag goes under it, whole.
    .replace(/<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;position:relative">(<span style="font-family:'Crimson Pro',serif;font-size:26px;[^"]*flex:1;min-width:0">([^<]*)<\/span>)(<span style="[^"]*" data-c="etiqueta"><span style="[^"]*">([^<]*)<\/span><\/span>)<\/div>/g,
      (m, title, t, tag, tg) => (t.length * 12.5 + tg.length * 11 + 10 > 355 ? `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;position:relative">${tag}${title}</div>` : m));
  // 344q (owner, 2026-12-19): a tile in a grid is a closed card like the plan card of 344p, never a flat row with only lines
  // above and below: the summary tiles of the staff Inicio and the cards of a tablet «cuadricula». Their 10 px 12 px inside
  // comes back too. «Días libres por aprobar» breaks into two even lines.
  const FLAT_TILE = 'background:transparent;border-radius:0;border:0;border-top:1px solid #DABDB8;border-bottom:1px solid #DABDB8;';
  r = r.replace(new RegExp(`style="${FLAT_TILE}([^"]*"[^>]*data-c="cifra-del-dia")`, 'g'), `style="${OUTLINED}$1`);
  r = subtree(r, /<div style="[^"]*" data-c="cuadricula">/, (open, inner) => open + inner
    .split(`style="${FLAT_TILE}`).join(`style="${OUTLINED}`)
    .replace(/(data-c="tarjeta"[^>]*>(?:<[^>]*>)*?<[a-z]+ style="[^"]*?)padding:12px 0;/g, '$1padding:10px 12px;'));
  // The owner, the same day: a promotion card in the swipe row is closed the same way; its artwork is not touched.
  r = subtree(r, /<div style="[^"]*" data-c="promociones">/, (open, inner) => open + inner.split(`style="${FLAT_TILE}`).join(`style="${OUTLINED}`));
  r = r.replace(/(line-height:1\.3;margin-top:6px)(">Días libres por aprobar<)/g, '$1;text-wrap:balance$2');
  // The data block and «Sobre la clase» below it share one line.
  r = r.replace(/<div style="background:transparent;border-radius:0;border:0;border-top:1px solid #DABDB8;(border-bottom:1px solid #DABDB8;[^"]*" data-c="sobre-la-clase")/g, (m, rest, at) => (/[^]*data-c="([a-z-]+)"/.exec(r.slice(Math.max(0, at - 4000), at))?.[1] === 'datos' ? `<div style="background:transparent;border-radius:0;border:0;${rest}` : m));
  // A referral card that now ends in its link row keeps 8 px under it, like every card that ends in links.
  return subtree(r, /<div style="[^"]*padding:20px 20px 20px;[^"]*"[^>]*data-c="tarjeta-principal"[^>]*>/, (open, inner) => (/aria-label="Copiar código"[\s\S]*<\/a><\/div>$/.test(inner) ? open.replace('padding:20px 20px 20px', 'padding:20px 20px 8px') : open) + inner);
};
// 344s (owner, 2026-12-22): on every state of the client's «Mi plan» and «Evaluación nutricional» (the freeze form is another screen):
// 1 a block with a full-width button has no lines and no side padding, so the button is as wide as the card above it;
// 2 the days and times block, «¿Otra evaluación?» included, is a closed card like the tiles of 344q, and keeps its padding;
// 3 what stays between lines starts and ends with them («Cambias tu cita…» also keeps 12 px above its lower line, not 2).
const PLAN_OR_EVALUATION = /^client\/(?:phone\/(?:C12(?![ijoq])|C13|C15)|tablet\/(?:12T(?![ij])|13T|15T))/;
const FLAT_BOX = 'background:transparent;border-radius:0;border:0;border-top:1px solid #DABDB8;border-bottom:1px solid #DABDB8';
const noSides = (st) => st.replace(/padding:(\d+px)(?: \d+px)?(?: (\d+px))?(?=;|$)/, (m, top, bottom) => (bottom ? `padding:${top} 0 ${bottom}` : `padding:${top} 0`));
const planAndEvaluation = (html) => subtree(html, new RegExp(`<div style="[^"]*${FLAT_BOX}[^"]*"[^>]*data-c="[a-z-]+"[^>]*>`), (open, inner) => {
  const role = open.match(/data-c="([a-z-]+)"/)[1];
  // The payment pieces inside C15c's sheet are the ones every payment uses: they stay as they are.
  if (['qr-del-estudio', 'comprobante'].includes(role)) return open + inner;
  // The loading boards draw the same blocks as grey bars under the role «tarjeta».
  const times = ['horarios', 'otra-evaluacion'].includes(role) || (role === 'tarjeta' && /padding:14px 16px;display:flex;flex-direction:column;gap:10px;overflow:hidden/.test(open));
  if (times) return open.replace(`${FLAT_BOX};`, OUTLINED).replace('data-c="tarjeta"', 'data-c="horarios"') + inner;
  // 344t (owner, 2026-12-22): the second appointment is a closed card too; without lines it floated between two notices.
  if (role === 'cita' && inner.includes('Tu cita ·') && inner.includes('data-c="boton')) return open.replace(`${FLAT_BOX};`, OUTLINED).replace(/padding:[^;"]+/, 'padding:14px 16px') + inner;
  const button = /<(?:a|button) style="[^"]*width:100%;[^"]*"[^>]*data-c="boton/.test(inner) || (role === 'cita' && inner.includes('data-c="boton')) || (role === 'tarjeta' && /<(?:div|span) style="[^"]*height:52px/.test(inner));
  if (button) return open.replace(FLAT_BOX, 'background:transparent;border:0').replace(/padding:[^;"]+/, `padding:${role === 'regularizar' ? '6px 0 0' : '0'}`) + inner.replace(/^(<div style="[^"]*?)padding:24px 8px/, '$1padding:24px 0');
  if (role === 'cambias-tu-cita') return open.replace(/padding:[^;"]+/, 'padding:12px 0') + inner;
  if (/padding:/.test(open)) return open.replace(/style="([^"]*)"/, (m, st) => `style="${noSides(st)}"`) + inner;
  return open + inner.replace(/<(?:a|div|span) style="([^"]*)"/g, (m, st) => (/border-radius:|background:#/.test(st) || !/padding:\d+px 1[46]px/.test(st) ? m : m.replace(st, noSides(st))));
});
const ITALIC = 'https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@1,600&display=swap';

if (CONVERT) {
  // The approved 1.7.0 look: the table of 344j with 344k, 344l–344n, and 344o as changed by 344p.
  const v = VARIANTS.p344;
  let n = 0;
  for (const dir of ['client/phone', 'client/tablet', 'staff/phone', 'staff/tablet']) {
    const from = path.join(BEFORE_DESIGN, dir); const to = path.join(out, 'design', dir);
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(from).filter((x) => x.endsWith('.dc.html')).sort()) {
      const src = fs.readFileSync(path.join(from, f), 'utf8');
      const a = src.indexOf('</helmet>') + 9; const b = src.indexOf('</x-dc>');
      const head = src.slice(0, a).split(BEFORE_FONTS).join(FONTS).replace(/<style>([^<]*)<\/style>/, (_, css) => `<style>${recolour(css, v)}</style>`);
      // E-D32T drew its QR thumbnail's label in white on a white card (copied from the phone's dark card); text is Plomo.
      let screen = theme(src.slice(a, b), v).replace(/(<a style="[^"]*?color:)#FFFDFA(;[^"]*"[^>]*data-c="qr-miniatura")/g, (m, x, y) => (f.startsWith('E-D32T') ? `${x}#4A4A4A${y}` : m));
      screen = reviewFixes(handDrawn(screen));
      if (PLAN_OR_EVALUATION.test(`${dir}/${f}`)) screen = planAndEvaluation(screen);
      screen = finishBlocks(screen, `${dir}/${f}`);
      // C19c draws a notification swiped open: its squeezed title ends in an ellipsis instead of running under the action.
      if (f.startsWith('C19c-')) screen = screen.replace(/(<span style="font-family:'Fira Sans',sans-serif;font-size:16px;font-weight:500;line-height:1\.25;flex:1;min-width:0)">/g, '$1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">');
      const board = (screen.includes("'Crimson Pro',serif;font-style:italic") ? head.replace('</helmet>', `<link rel="stylesheet" href="${ITALIC}"></helmet>`) : head) + screen + src.slice(b);
      // 346: «Congelamiento» is «Pausa» in everything people read.
      fs.writeFileSync(path.join(to, f), pausar(board, `${dir}/${f}`));
      n += 1;
    }
  }
  // 347: the boards of the health pause, drawn from the converted ones.
  n += require('./salud/index.cjs').dibujar(path.join(out, 'design')).length;
  // 349: the boards without a connection.
  n += require('./conexion.cjs')(path.join(out, 'design')).length;
  // 350 and 353: the client boards that had fallen behind the approved texts or the app.
  n += require('./correcciones-clientas.cjs').corregir(path.join(out, 'design')).length;
  // 351: the staff boards that had fallen behind, and their new states.
  n += require('./correcciones-equipo.cjs').dibujar(path.join(out, 'design')).length;
  console.log(`${n} boards converted`);
  return;
}
const proj = path.join(out, 'project');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(proj, 'ill'), { recursive: true });
const assets = new Set();
const boards = [];
for (const b of ids) {
  const src = fs.readFileSync(path.join(BEFORE_DESIGN, b.file), 'utf8');
  const title = src.match(/<title>([^<]*)<\/title>/)[1];
  const [, pw, ph] = src.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/).map(Number);
  const folder = path.dirname(b.file).replace('/', '-'); // the client tablet carries its own emma-logo.png, so each folder's logo keeps its own name
  const body = src.slice(src.indexOf('</helmet>') + 9, src.indexOf('</x-dc>')).trim().split('src="emma-logo.png"').join(`src="emma-logo-${folder}.png"`);
  const style = src.match(/<style>([^<]*)<\/style>/)[1];
  for (const m of src.matchAll(/src="((?:ill\/)?[A-Za-z0-9_-]+\.png)"/g)) assets.add(`${path.dirname(b.file)}/${m[1]}`);
  const kind = b.file.includes('/phone/') ? 'phone' : 'tablet';
  for (const vk of b.vks) {
    const v = VARIANTS[vk];
    const screenHtml = relink(vk === 'antes' ? body : theme(body, v), vk);
    const css = vk === 'antes' ? style : recolour(style, v);
    const fw = pw + (kind === 'phone' ? 24 : 40); const bw = Math.max(fw, 560) + 64; const bh = ph + (kind === 'phone' ? 24 : 40) + 176 + 64 + (b.numeros || b.roles || b.piezas ? 36 : 0);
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
    boards.push({ file: name(vk, b.id), title: `${v.label} · ${title}`, w: bw, h: bh, section: (b.piezas ? `344p · propuesta sin aprobar · piezas ${b.piezas.join(', ')} · ${b.app} · ${b.screen}` : b.roles ? `344o · propuesta sin aprobar · piezas ${b.roles.join(', ')} · ${b.app} · ${b.screen}` : b.numeros ? `344k · propuesta sin aprobar · preguntas ${b.numeros.join(', ')} · ${b.app} · ${b.screen}` : `${b.app} · ${b.screen}`), vk, kind, screen: { w: pw, h: ph }, vks: b.vks });
  }
}
for (const a of assets) { const base = a.replace(/^.*?\/(?:phone|tablet)\//, ''); const to = base.startsWith('ill/') ? base : base.replace('.png', `-${path.dirname(a).replace('/', '-')}.png`); fs.copyFileSync(path.join(root, 'design', a), path.join(proj, to)); }
fs.writeFileSync(path.join(proj, 'support.js'), SUPPORT);
if ([...new Set(cardActions)].sort().join() !== 'Cancelar,Cancelar reserva,Editar código,Ver mi congelamiento') throw new Error(`unexpected plain-text card actions: ${[...new Set(cardActions)]}`);

// --- The system board: the palette, where Plomo and Rosa profundo go, and the type scale. --------------------------------------------
const sw = (hex, nameTxt, role, dark) => `<div style="display:flex;flex-direction:column;gap:8px;width:200px"><div style="height:120px;border-radius:20px;background:${hex};box-shadow:inset 0 0 0 1px rgba(74,74,74,.08);display:flex;align-items:flex-end;padding:14px;box-sizing:border-box"></div><span style="font-family:'Crimson Pro',serif;font-weight:600;font-size:20px;color:${MARCA.plomo}">${nameTxt} · ${hex}</span><span style="font-family:${FAM};font-size:14px;line-height:1.4;color:${MARCA.plomo}">${role}</span></div>`;
const typeRow = (sample, spec, css) => `<div style="display:flex;align-items:baseline;gap:24px;padding:14px 0;border-bottom:1px solid ${TINT.hilo}"><span style="width:300px;font-family:${FAM};font-size:14px;color:${MARCA.plomo}">${spec}</span><span style="${css};color:${MARCA.plomo}">${sample}</span></div>`;
const RP = '#93615D'; const W = TINT.tarjeta; const PL = MARCA.plomo; const RE = MARCA.rosaEmpolvado;
// 344h: the system board documents the owner's chosen direction, «Alternativa pulida».
const roleCard = () => `<div style="display:flex;gap:40px;padding:32px;border-radius:24px;background:${MARCA.marfil};box-shadow:inset 0 0 0 1px ${TINT.hilo}">
<div style="flex:1;display:flex;flex-direction:column;gap:14px"><span style="font-family:Oranienbaum,serif;font-size:34px;color:${PL}">Alternativa pulida</span><span style="font-family:${FAM};font-size:15px;line-height:1.5;color:${PL}">Títulos y textos en Plomo cálido. Un solo acento, Rosa profundo: el botón, lo elegido, las etiquetas, los contadores y los enlaces. La tarjeta principal y los accesos rápidos en Rosa empolvado, planos y sin sombra, con textos, iconos y enlaces en rosa cacao #6A4643 y sin nada blanco: sus etiquetas son texto en mayúsculas. Las listas sin cajas, con líneas finas. Los campos con borde Plomo.</span>
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="padding:13px 22px;border-radius:18px;background:${RP};color:#FFFFFF;font-family:${FAM};font-weight:700;font-size:19px">Reservar esta clase</span><span style="padding:12px 8px;color:${RP};font-family:${FAM};font-weight:600;font-size:14px">¿Olvidaste tu contraseña?</span></div>
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="width:40px;height:40px;border-radius:20px;background:${TINT.hilo};color:${PL};display:inline-flex;align-items:center;justify-content:center;font-family:${FAM};font-weight:600;font-size:14px">GT</span><span style="padding:8px 16px;border-radius:999px;background:${RP};color:${W};font-family:${FAM};font-weight:600;font-size:12px">Todas</span><span style="padding:4px 10px;border-radius:8px;background:${RP};color:${W};font-family:${FAM};font-weight:600;font-size:12px">1 lugar</span><span style="padding:7px 15px;border-radius:999px;border:1px solid ${TINT.contorno};background:${W};color:${PL};font-family:${FAM};font-weight:600;font-size:12px">Cadillac</span><span style="display:inline-flex;align-items:center;width:200px;height:44px;padding:0 14px;box-sizing:border-box;border-radius:14px;border:1px solid ${PL};background:${W};color:${PL};font-family:${FAM};font-size:14px">Correo electrónico</span></div></div>
<div style="display:flex;flex-direction:column;gap:14px;width:440px"><div style="height:170px;border-radius:24px;padding:22px;box-sizing:border-box;background:${RE};color:${CACAO_INK}"><div style="font-family:${FAM};font-size:14px;letter-spacing:.12em;text-transform:uppercase;font-weight:600">Tu próxima clase · lun 30</div><div style="font-family:'Crimson Pro',serif;font-weight:600;font-size:28px;margin-top:8px">09:00 · Mat Pilates</div><div style="font-family:${FAM};font-size:14px;margin-top:4px">Achumani · Daniela Ortiz</div><div style="font-family:${FAM};font-size:14px;font-weight:600;margin-top:20px">Ver mi reserva ›</div></div>
<div style="display:flex;align-items:center;gap:10px;width:214px;padding:12px;box-sizing:border-box;border-radius:20px;background:${RE};color:${CACAO_INK}"><span style="width:40px;height:40px;border-radius:20px;background:${TINT.hilo};flex-shrink:0"></span><span style="font-family:${FAM};font-size:14px;font-weight:500;line-height:1.3">Evaluación nutricional</span></div></div></div>`;
const sysW = 1400; const sysH = 1380;
const sys = `<div style="width:${sysW}px;height:${sysH}px;box-sizing:border-box;padding:56px;background:#FFFFFF;display:flex;flex-direction:column;gap:36px">
<div style="display:flex;flex-direction:column;gap:8px"><span style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${MARCA.paloDeRosa}">Seguimiento 344 · el sistema</span><span style="font-family:Oranienbaum,serif;font-size:54px;color:${MARCA.plomo}">Las apps con el Brand Book</span><span style="font-family:${FAM};font-size:17px;line-height:1.5;color:${MARCA.plomo};max-width:900px">Los colores y las letras cambian en un solo lugar y llegan a todas las pantallas de las dos apps. La dueña eligió la Alternativa pulida: textos en Plomo cálido y un solo acento, Rosa profundo.</span></div>
<div style="display:flex;gap:24px">${sw(MARCA.plomo, 'Plomo cálido', 'Títulos, textos y el borde de los campos.', true)}${sw(MARCA.paloDeRosa, 'Palo de rosa', 'Color del Brand Book; no se usa en las apps.', true)}${sw(MARCA.rosaEmpolvado, 'Rosa empolvado', 'La tarjeta principal y los accesos rápidos, planos. En tono muy suave para las iniciales y los círculos de iconos.')}${sw(MARCA.arena, 'Arena cálida', 'Fondos secundarios, el difuminado de abajo del fondo.')}${sw(MARCA.marfil, 'Marfil', 'El fondo de todas las pantallas.')}${sw('#93615D', 'Rosa profundo', 'El único acento: el botón, lo elegido, etiquetas, contadores y enlaces. No está en el Brand Book.', true)}</div>
<div style="display:flex;gap:24px">${roleCard()}</div>
<div style="display:flex;flex-direction:column">
${typeRow('Reservar', 'Título de página · Oranienbaum 34', 'font-family:Oranienbaum,serif;font-size:34px')}
${typeRow('09:00', 'Hora grande · Oranienbaum 54', 'font-family:Oranienbaum,serif;font-size:54px;line-height:1')}
${typeRow('Martes 1 de diciembre', 'Título de sección · Crimson Pro SemiBold 26', "font-family:'Crimson Pro',serif;font-weight:600;font-size:26px")}
${typeRow('Mat Pilates', 'Título de lista · Crimson Pro SemiBold 20', "font-family:'Crimson Pro',serif;font-weight:600;font-size:20px")}
${typeRow('Reservar esta clase', 'Botón · Fira Sans Bold 19', `font-family:${FAM};font-weight:700;font-size:19px`)}
${typeRow('Puedes cancelar hasta 2 h 30 antes de la clase.', 'Cuerpo · Fira Sans Regular 15', `font-family:${FAM};font-size:15px`)}
${typeRow('Daniela Ortiz · 50 min', 'Secundario · Fira Sans Regular 14', `font-family:${FAM};font-size:14px`)}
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

// --- 344j: the «Tabla de cambios» board, one row per role, from tabla-1-7-0.cjs. Open questions are marked, never decided. -----------
const tabW = 2000; const COLS = [300, 500, 610, 300, 150];
const cell = (w, txt, extra = '') => `<div style="width:${w}px;flex-shrink:0;padding:12px 16px 12px 0;box-sizing:border-box;font-family:${FAM};font-size:15px;line-height:1.4;color:${PL};${extra}">${txt}</div>`;
const tabRows = TABLA.map((t, i) => `${i === 0 || TABLA[i - 1].grupo !== t.grupo ? `<div style="padding:28px 0 8px;font-family:'Crimson Pro',serif;font-weight:600;font-size:26px;color:${PL}">${t.grupo}</div>` : ''}<div style="display:flex;border-top:1px solid ${TINT.hilo};${t.fuente === 'abierta' ? `background:${MARCA.marfil};box-shadow:inset 4px 0 0 ${RP};padding-left:16px` : 'padding-left:20px'}">${cell(COLS[0], t.rol, 'font-weight:500')}${cell(COLS[1], t.antes)}${cell(COLS[2], t.nuevo, t.fuente === 'abierta' ? 'font-style:italic' : '')}${cell(COLS[3], t.donde)}${cell(COLS[4], t.fuente === 'abierta' ? `Pregunta abierta ${t.numero}` : t.tableros.split('-').join('\u2011'), `font-size:14px;${t.fuente === 'abierta' ? `color:${RP};font-weight:600` : ''}`)}</div>`).join('');
const abiertas = TABLA.filter((t) => t.fuente === 'abierta').length;
const tabHead = `<div style="display:flex;padding-left:20px;border-bottom:1px solid ${PL}">${['Rol', 'Antes (token o valor, letra, tamaño)', '1.7.0 (color, letra, tamaño)', 'Dónde aparece', 'De dónde sale'].map((h, i) => cell(COLS[i], h, 'font-weight:600;font-size:14px;letter-spacing:.08em;text-transform:uppercase')).join('')}</div>`;
const tabH = 380 + TABLA.length * 57 + new Set(TABLA.map((t) => t.grupo)).size * 72;
fs.writeFileSync(path.join(proj, 'TABLA-cambios.dc.html'), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Seguimiento 344j · Tabla de cambios 1.7.0</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet><link rel="stylesheet" href="${FONTS}"><style>body{margin:0}</style></helmet>
<div style="width:${tabW}px;height:${tabH}px;box-sizing:border-box;padding:56px;background:#FFFFFF;display:flex;flex-direction:column">
<span style="font-family:${FAM};font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${RP}">Seguimiento 344j · versión 1.7.0</span><span style="font-family:Oranienbaum,serif;font-size:54px;color:${PL};margin-top:8px">Tabla de cambios</span><span style="font-family:${FAM};font-size:17px;line-height:1.5;color:${PL};max-width:1300px;margin:12px 0 24px">Un rol, un resultado, igual en las dos apps (clienta y staff; teléfono, tablet y tablet Android). Cada valor de 1.7.0 sale de los tableros aprobados de 344i. Las ${abiertas} filas marcadas no aparecen en esos tableros: son preguntas abiertas para la dueña, y su propuesta no está decidida.</span>
${tabHead}${tabRows}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${tabW},"height":${tabH}}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`);

// --- canvas.json: the system first, then one row per screen: every board of it in Antes, A and B side by side. -------------
const index = { v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }, title: 'Seguimiento 344 · las apps con el Brand Book', launch: { view: 'canvas' }, pages: [], boards: {}, order: [], notes: {}, designSystems: [] };
index.boards['TABLA-cambios.dc.html'] = { x: 0, y: 300, w: tabW, h: tabH, title: 'Seguimiento 344j · Tabla de cambios 1.7.0', is_interactive: true }; index.order.push('TABLA-cambios.dc.html');
index.notes['n-tabla'] = { x: 0, y: 20, text: 'Tabla de cambios 1.7.0: un rol, un resultado, en las dos apps', kind: 'title1', maxW: 9000 };
index.boards['SYS-marca.dc.html'] = { x: tabW + 200, y: 300, w: sysW, h: sysH, title: 'Seguimiento 344 · el sistema con el Brand Book', is_interactive: true }; index.order.push('SYS-marca.dc.html');
index.notes['n-sys'] = { x: tabW + 200, y: 20, text: 'El sistema: colores y letras del Brand Book, Alternativa pulida', kind: 'title1', maxW: 9000 };
let y = 300 + Math.max(sysH, tabH) + 700;
[...new Set(boards.map((b) => b.section))].forEach((s, i) => {
  index.notes[`n-${i}`] = { x: 0, y: y - 280, text: s, kind: 'title1', maxW: 9000 };
  let x = 0; let rowH = 0;
  for (const id of [...new Set(boards.filter((b) => b.section === s).map((b) => b.file.replace(/^(antes|despues|alternativa|pulida|propuesta|p344)-/, '')))]) {
    for (const vk of boards.find((q) => q.file.endsWith(`-${id}`) && q.section === s).vks) {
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
