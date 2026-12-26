// Follow-up 377: «Entra con Face ID» / «Entra con tu huella», a screen of its own between the password and the app, instead of the
// sheet over Inicio or Mi agenda. Redraws C01q, C02k, 02Tf, E-A11a, E-A11b and E-A11aT and adds them at 320 points and with large
// type. The fingerprint is Lucide's (ISC) here and on every board that had the old one. It may run again.
// Usage: node entra-con-biometria.cjs [design folder]
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || path.join(__dirname, '../../../../design');
const GROUND = 'background-color:#FAF7F2;background-image:radial-gradient(74% 24% at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(84% 26% at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%);';
const CARA = '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.500v1.500M15 9.500v1.500M12 9.500v3.500h-1M9 15.500c1.800 1.400 4.200 1.400 6 0"/>';
const HUELLA = '<path d="M12 10a2 2 0 0 0-2 2c0 1.020-.1 2.510-.260 4M14 13.120c0 2.380 0 6.380-1 8.880M17.290 21.020c.120-.6.430-2.300.5-3.020M2 12a10 10 0 0 1 18-6M2 16h.010M21.800 16c.2-2 .131-5.354 0-6M5 19.500C5.500 18 6 15 6 12a6 6 0 0 1 .340-2M8.650 22c.210-.660.450-1.320.570-2M9 6.800a6 6 0 0 1 9 5.200v2"/>';
const icon = (d, size, stroke) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">${d}</svg>`;

// Each size: the device, its bars, the circle, the title, the space from the circle to the title, and the type's scale.
const M = {
  phone: { w: 390, h: 844, top: 47, foot: 34, disc: 200, title: 44, gap: 66 },
  android: { w: 390, h: 844, top: 24, foot: 24, disc: 200, title: 44, gap: 66 },
  p320: { w: 320, h: 568, top: 20, foot: 20, disc: 132, title: 34, gap: 32 },
  large: { w: 390, h: 844, top: 47, foot: 34, disc: 200, title: 44, gap: 66, k: 1.3 },
  ipad: { w: 834, h: 1194, top: 24, foot: 44, disc: 280, title: 64, gap: 72 },
  ipadWide: { w: 1194, h: 834, top: 24, foot: 28, disc: 200, title: 64, gap: 40 },
  tablet: { w: 800, h: 1280, top: 24, foot: 44, disc: 280, title: 64, gap: 72 },
};
const TEXT = {
  iPhone: { glyph: CARA, name: 'Face ID', title: ['Entra con', 'Face ID'], note: ['Sirve cualquier cara guardada', 'en el Face ID de este iPhone.'], action: 'Usar Face ID' },
  iPad: { glyph: CARA, name: 'Face ID', title: ['Entra con', 'Face ID'], note: ['Sirve cualquier cara guardada', 'en el Face ID de este iPad.'], action: 'Usar Face ID' },
  Android: { glyph: HUELLA, name: 'tu huella', title: ['Entra con', 'tu huella'], note: ['Sirve cualquier huella', 'guardada en este celular.'], action: 'Usar mi huella' },
};
const board = (m, t, title, next) => {
  const k = m.k ?? 1; const n = (x) => +(x * k).toFixed(2); const tablet = m.w >= 768;
  const body = `<div style="width:${m.w}px;height:${m.h}px;position:relative;overflow:hidden;${GROUND}font-family:'Fira Sans',sans-serif;color:#4A4A4A" data-c="pantalla" data-superficie="${tablet ? 'tablet' : 'celular'}"><div style="box-sizing:border-box;height:100%;padding:${m.top}px 16px ${m.foot + 6}px;display:flex;flex-direction:column;align-items:center;text-align:center"><span style="flex:5 1 0"></span><span style="width:${m.disc}px;height:${m.disc}px;border-radius:50%;background:linear-gradient(#EFE1DD,#F3EAE4);color:#93615D;display:flex;align-items:center;justify-content:center;flex-shrink:0" data-c="circulo">${icon(t.glyph, Math.round(m.disc * (t.glyph === CARA ? 0.52 : 0.48)), 1.3)}</span><h1 style="font-family:Oranienbaum,serif;font-size:${n(m.title)}px;font-weight:400;line-height:${m.title === 34 ? 1.1 : 1.04};letter-spacing:${m.title === 34 ? 0 : '-.01em'};margin:${m.gap}px 0 0">${t.title.join('<br>')}</h1><p style="font-size:${n(16)}px;font-weight:400;line-height:1.4;margin:16px 0 0">${t.note.join('<br>')}</p><span style="flex:8 1 0;min-height:24px"></span><div style="width:100%;max-width:460px;display:flex;flex-direction:column;gap:8px"><a style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:56px;padding:0 16px;box-sizing:border-box;border-radius:18px;text-decoration:none;background:#93615D;color:#FFFFFF" href="${next}" data-c="boton-solido">${icon(t.glyph, 21, 2)}<span style="font-size:${n(17)}px;font-weight:600;line-height:1.2">${t.action}</span></a><a style="display:flex;align-items:center;justify-content:center;min-height:44px;color:#4A4A4A;text-decoration:none" href="${next}" data-c="enlace"><span style="font-size:${n(16)}px;font-weight:600;line-height:1.2">Ahora no</span></a></div></div></div>`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fira+Sans:wght@300;400;500;600;700&family=Oranienbaum&display=swap"><style>body{margin:0}a{color:#4A4A4A}a:hover{color:#4A4A4A}</style></helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${m.w},"height":${m.h}}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`;
};

const set = (code, android, plain, next) => [
  [`${code}`, 'phone', 'iPhone', 'teléfono'],
  [`${plain}2-entra-con-face-id-320`, 'p320', 'iPhone', 'teléfono de 320'],
  [`${plain}3-entra-con-face-id-letra-grande`, 'large', 'iPhone', 'letra grande'],
  [android, 'android', 'Android', 'teléfono Android'],
].map(([file, m, t, device]) => ({ file, m, t, device, next }));
const tablets = (base, next) => [['', 'ipad', 'iPad', 'iPad vertical'], ['-horizontal', 'ipadWide', 'iPad', 'iPad horizontal'], ['-android', 'tablet', 'Android', 'tablet Android']].map(([end, m, t, device]) => ({ file: base + end, m, t, device, next }));
const FOLDERS = {
  'client/phone': set('C01q-face-id-primer-inicio', 'C02k-inicio-oferta-de-huella', 'C01q', 'C27-bienvenida.dc.html'),
  'client/tablet': tablets('02Tf-inicio-oferta-de-face-id', '27T-bienvenida.dc.html'),
  'staff/phone': set('E-A11a', 'E-A11b', 'E-A11a', 'E-A11.dc.html'),
  'staff/tablet': tablets('E-A11aT-oferta-de-face-id', 'E-A11T-permiso-de-notificaciones.dc.html'),
};
const codeOf = (file) => ({ '02Tf-inicio-oferta-de-face-id-android': 'C02k', 'E-A11aT-oferta-de-face-id-android': 'A11b' }[file] ?? (file.startsWith('02Tf') ? 'C01q' : file.split('-').slice(0, file.startsWith('E-') ? 2 : 1).join('-').replace('E-', '').replace(/T$/, '')));

for (const [folder, boards] of Object.entries(FOLDERS)) {
  const file = path.join(dir, folder, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(file, 'utf8'));
  const right = Math.max(...Object.values(canvas.boards).filter((b) => b.y === canvas.boards[`${boards[0].file}.dc.html`].y).map((b) => b.x + b.w));
  let x = right + 80;
  for (const b of boards) {
    const m = M[b.m]; const t = TEXT[b.t]; const name = `${b.file}.dc.html`;
    const title = `${codeOf(b.file)} · Antes de entrar por primera vez · «Entra con ${t.name}» · ${b.device}`;
    fs.writeFileSync(path.join(dir, folder, name), board(m, t, title, b.next));
    const old = canvas.boards[name];
    if (old) Object.assign(old, { w: m.w, h: m.h, title });
    else {
      canvas.boards[name] = { x, y: canvas.boards[`${boards[0].file}.dc.html`].y, w: m.w, h: m.h, title };
      const after = canvas.order.indexOf(`${boards[0].file}.dc.html`);
      canvas.order.splice(after + 1 + (b.m === 'large' ? 1 : 0), 0, name);
      x += m.w + 80;
    }
  }
  fs.writeFileSync(file, `${JSON.stringify(canvas, null, 1)}\n`);
}

// The old fingerprint, whose top lines ran together, on the other boards of both apps.
let changed = 0;
for (const folder of Object.keys(FOLDERS)) for (const f of fs.readdirSync(path.join(dir, folder)).filter((x) => x.endsWith('.dc.html'))) {
  const file = path.join(dir, folder, f); const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/<path d="M7 19c1-2 1\.500-4[^"]*"\/>/g, HUELLA);
  if (after !== before) { fs.writeFileSync(file, after); changed += 1; }
}
console.log(`${Object.values(FOLDERS).flat().length} boards drawn, the fingerprint on ${changed} more`);
