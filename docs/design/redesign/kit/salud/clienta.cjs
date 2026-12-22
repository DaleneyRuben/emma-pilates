// Follow-up 347: the client app boards of the health pause. Each one starts from an approved 1.7.0 board (its name is the first argument) and changes only
// the lines the pause changes, so everything else stays as approved. The client never reads «por salud».
const fs = require('fs');
const path = require('path');
const K = require('./piezas.cjs');
const { t, f, mas, dias, boton } = K;

// Gilian: 36 classes from Nov 27 to Feb 24 (C12). The studio pauses her plan from today to Dec 20.
const DE = '2026-11-27'; const A = '2026-12-20'; const VUELVE = mas(A, 1); const VENCE = mas('2027-02-24', dias(DE, A));
const AYUDA = `<div style="display:flex;flex-direction:column;gap:10px;margin-top:6px" data-c="mas-tiempo">${t('fila', '¿Necesitas más tiempo por salud?')}${boton('Escríbenos por WhatsApp', { kind: 'linea', icon: 'burbuja' })}</div>`;
const FILA_PAUSAR = /<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px"><h2[^>]*>Tu plan<\/h2><\/div><div style="[^"]*" data-c="lista">.*?<\/a><\/div>/;

module.exports = (design) => { const files = [];
  const lee = (name) => fs.readFileSync(path.join(design, 'client', name), 'utf8');
  const cambia = (html, pares, name) => pares.reduce((s, [a, b]) => { const hit = typeof a === 'string' ? s.includes(a) : a.test(s); if (!hit) throw new Error(`347: ${name} no longer has ${a}`); return typeof a === 'string' ? s.split(a).join(b) : s.replace(a, () => b); }, html);
  const put = (from, to, title, pares) => { const html = cambia(lee(from), [[/<title>[^<]*<\/title>/, `<title>${title}</title>`], ...pares], from); fs.writeFileSync(path.join(design, 'client', to), html); files.push(`client/${to}`); return html; };

  put('phone/C02g-inicio-plan-congelado.dc.html', 'phone/C02q-inicio-en-pausa.dc.html', 'C02q · Inicio · plan en pausa, dada por el estudio', [['Del lun 23 al dom 29 nov', `Hasta el ${f(A)}`]]);
  put('phone/C03p-reservar-congelado-sin-dia-de-vuelta.dc.html', 'phone/C03q-reservar-en-pausa.dc.html', 'C03q · Reservar · plan en pausa, dada por el estudio', [['Del vie 27 nov al dom 6 dic. Tu plan vence el sáb 6 mar.', `Hasta el ${f(A)}. Tu plan vence el ${f(VENCE)}.`]]);
  put('phone/C04j-detalle-dia-congelado.dc.html', 'phone/C04q-detalle-en-pausa.dc.html', 'C04q · Detalle · plan en pausa ese día, dada por el estudio', [['Tu plan está en pausa hasta el jue 3 dic.', `Tu plan está en pausa hasta el ${f(A)}.`]]);
  const enPausa = [['En pausa hasta el dom 29 nov', `En pausa hasta el ${f(A)}`], ['lun 30 nov', f(VUELVE)], ['sáb 27 feb', f(VENCE)]];
  const mi = put('phone/C12e-mi-plan-congelado-ahora.dc.html', 'phone/C12u-mi-plan-en-pausa.dc.html', 'C12u · Mi plan · en pausa, dada por el estudio', enPausa);
  const bloque = mi.match(/<div style="[^"]*" data-c="congelamiento">.*?<\/div><\/div>(?=<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px"><h2)/)[0];
  const antesDeBarra = /<\/div><div style="position:absolute;left:0;right:0;bottom:0;height:126px/;
  const pie126 = '</div><div style="position:absolute;left:0;right:0;bottom:0;height:126px';
  put('phone/C12m-mi-plan-plan-de-menos-de-90-dias.dc.html', 'phone/C12v-mi-plan-mas-tiempo-por-salud.dc.html', 'C12v · Mi plan · plan de menos de 90 días, con «Escríbenos»', [[antesDeBarra, AYUDA + pie126]]);
  put('phone/C12-mi-plan.dc.html', 'phone/C12w-mi-plan-ya-uso-su-pausa.dc.html', 'C12w · Mi plan · ya usó su pausa, con «Escríbenos»', [[FILA_PAUSAR, AYUDA]]);
  const aviso = /(<div style="[^"]*" data-c="aviso">(?:(?!<\/div>).)*<\/div>)/;
  const conAyuda = (name) => { const m = lee(name).match(aviso)[1]; return [[aviso, m + AYUDA.replace('margin-top:6px', 'margin:2px 0 6px')]]; };
  put('phone/C12i1-congelar-plan-toca-el-primer-dia.dc.html', 'phone/C12x-pausar-plan-mas-tiempo-por-salud.dc.html', 'C12x · Pausar plan · con «Escríbenos»', [...conAyuda('phone/C12i1-congelar-plan-toca-el-primer-dia.dc.html'), ['width:390px;height:844px', 'width:390px;height:920px'], ['"height":844', '"height":920']]);
  put('phone/C12j2-congelar-plan-plan-de-menos-de-90-dias.dc.html', 'phone/C12y-pausar-plan-bloqueado-escribenos.dc.html', 'C12y · Pausar plan · plan de menos de 90 días, con «Escríbenos»', conAyuda('phone/C12j2-congelar-plan-plan-de-menos-de-90-dias.dc.html'));
  // Notices: the two newest rows of C19 become the end of the pause and its start.
  const avisos = (name) => { const s = lee(name); const hora = s.includes('Hace 3 horas') ? 'Mañana tienes Mat Pilates a las 09:00.' : 'Hoy tienes Mat Pilates a las 09:00.'; const icon = (k) => K.ico(k); const de = /(>Reservar una clase<)/;
    const p1 = s.lastIndexOf('<svg width="20"', s.indexOf('Pago confirmado')); const p2 = s.lastIndexOf('<svg width="20"', s.indexOf('Recordatorio', p1)); const fin = (k) => s.indexOf('</svg>', k) + 6;
    const con = s.slice(0, p1) + icon('pausa') + s.slice(fin(p1), p2) + icon('pausa') + s.slice(fin(p2)); const i = con.indexOf('Recordatorio');
    if (!de.test(con)) throw new Error('347: C19 changed');
    return (con.slice(0, i) + 'Tu plan está en pausa' + con.slice(i + 12)).replace('Pago confirmado', 'Tu pausa terminó').replace('¡Ya puedes reservar clases!', 'Ya puedes reservar.').replace(hora, 'Hasta el 20 dic. Ahora vence el 20 mar.').replace('Ver mis reservas', 'Ver mi plan').replace(/Hace 3 horas|Hace 2 días/, 'Ayer, 18:00'); };
  for (const [from, to, id] of [['phone/C19-notificaciones.dc.html', 'phone/C19q-notificaciones-pausa.dc.html', 'C19q'], ['tablet/19T Notificaciones (Tablet).dc.html', 'tablet/19Tq-notificaciones-pausa.dc.html', '19Tq']]) {
    fs.writeFileSync(path.join(design, 'client', to), avisos(from).replace(/<title>[^<]*<\/title>/, `<title>${id} · Notificaciones · tu plan está en pausa y tu pausa terminó</title>`)); files.push(`client/${to}`); }

  // Tablet: Mi plan keeps its two columns; upright, on its side and Android (12Tv frames).
  const T12 = 'tablet/12T Mi Plan (Tablet).dc.html';
  const tab = put(T12, 'tablet/12Tw-mi-plan-en-pausa.dc.html', '12Tw · Mi plan · en pausa, dada por el estudio', [[FILA_PAUSAR, ''], ['mié 24 feb', f(VENCE)], ['<div style="display:flex;flex-direction:column;gap:12px;min-width:0"><div style="display:flex;justify-content:space-between', `<div style="display:flex;flex-direction:column;gap:12px;min-width:0">${bloque}<div style="display:flex;justify-content:space-between`]]);
  for (const [suf, label, w, h, luz] of [['horizontal', 'iPad horizontal', 1194, 834, [1332, 317, 1338, 311]], ['android', 'tablet Android', 800, 1280, [893, 486, 896, 479]]]) {
    const marco = tab.replace('width:834px;height:1194px', `width:${w}px;height:${h}px`).replace(/radial-gradient\(\d+px \d+px at 100% 0/, `radial-gradient(${luz[0]}px ${luz[1]}px at 100% 0`).replace(/radial-gradient\(\d+px \d+px at 0 100%/, `radial-gradient(${luz[2]}px ${luz[3]}px at 0 100%`).replace('"width":834,"height":1194', `"width":${w},"height":${h}`).replace('12Tw · Mi plan · en pausa, dada por el estudio', `12Tw · Mi plan · en pausa, dada por el estudio (${label})`);
    fs.writeFileSync(path.join(design, 'client', `tablet/12Tw-mi-plan-en-pausa-${suf}.dc.html`), marco); files.push(`client/tablet/12Tw-mi-plan-en-pausa-${suf}.dc.html`); }
  put(T12, 'tablet/12Tx-mi-plan-mas-tiempo-por-salud.dc.html', '12Tx · Mi plan · no puede pausar, con «Escríbenos»', [[FILA_PAUSAR, AYUDA]]);
  const ti = 'tablet/12Ti-congelar-plan.dc.html'; put(ti, 'tablet/12Ty-pausar-plan-mas-tiempo-por-salud.dc.html', '12Ty · Pausar plan · con «Escríbenos»', conAyuda(ti));
  return files; };
