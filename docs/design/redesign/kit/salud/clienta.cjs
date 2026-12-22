// Follow-up 347: the client app boards of the health pause. Each one starts from an approved 1.7.0 board (its name is the first argument) and changes only
// the lines the pause changes, so everything else stays as approved. The client never reads «por salud».
const fs = require('fs');
const path = require('path');
const K = require('./piezas.cjs');
const { t, f, mas, dias, boton } = K;

// Gilian: 36 classes from Nov 20 to Feb 17, one attended before today. The studio pauses her plan from today to Dec 20.
const DE = '2026-11-27'; const A = '2026-12-20'; const VUELVE = mas(A, 1); const VENCE = mas('2027-02-17', dias(DE, A)); const EMPEZO = ['vie 27 nov', 'vie 20 nov'];
// Another plan that already used its 15 days: Oct 16 to Jan 13, now Jan 28.
const USADA = [['aria-label="35 de 36"', 'aria-label="24 de 36"'], ['stroke-dasharray="201.6 207.3"', 'stroke-dasharray="138.2 207.3"'], ['>35<', '>24<'], ['mié 24 feb', 'jue 28 ene'], ['vie 27 nov', 'vie 16 oct']];
const AYUDA = `<div style="display:flex;flex-direction:column;gap:10px;margin-top:6px" data-c="mas-tiempo">${t('fila', '¿Necesitas más tiempo por salud?')}${boton('Escríbenos por WhatsApp', { kind: 'linea', icon: 'burbuja' })}</div>`;
const FILA_PAUSAR = /<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px"><h2[^>]*>Tu plan<\/h2><\/div><div style="[^"]*" data-c="lista">.*?<\/a><\/div>/;

module.exports = (design) => { const files = [];
  const lee = (name) => fs.readFileSync(path.join(design, 'client', name), 'utf8');
  const cambia = (html, pares, name) => pares.reduce((s, [a, b]) => { const hit = typeof a === 'string' ? s.includes(a) : a.test(s); if (!hit) throw new Error(`347: ${name} no longer has ${a}`); return typeof a === 'string' ? s.split(a).join(b) : s.replace(a, () => b); }, html);
  const put = (from, to, title, pares) => { const html = cambia(lee(from), [[/<title>[^<]*<\/title>/, `<title>${title}</title>`], ...pares], from); fs.writeFileSync(path.join(design, 'client', to), html); files.push(`client/${to}`); return html; };

  put('phone/C02g-inicio-plan-congelado.dc.html', 'phone/C02w-inicio-en-pausa.dc.html', 'C02w · Inicio · plan en pausa, dada por el estudio', [['Del lun 23 al dom 29 nov', `Hasta el ${f(A)}`]]);
  put('phone/C03p-reservar-congelado-sin-dia-de-vuelta.dc.html', 'phone/C03w-reservar-en-pausa.dc.html', 'C03w · Reservar · plan en pausa, dada por el estudio', [['Del vie 27 nov al dom 6 dic. Tu plan vence el sáb 6 mar.', `Hasta el ${f(A)}. Tu plan vence el ${f(VENCE)}.`]]);
  put('phone/C04j-detalle-dia-congelado.dc.html', 'phone/C04w-detalle-en-pausa.dc.html', 'C04w · Detalle · plan en pausa ese día, dada por el estudio', [['Tu plan está en pausa hasta el jue 3 dic.', `Tu plan está en pausa hasta el ${f(A)}.`]]);
  const enPausa = [['En pausa hasta el dom 29 nov', `En pausa hasta el ${f(A)}`], ['lun 30 nov', f(VUELVE)], ['sáb 27 feb', f(VENCE)], EMPEZO];
  const mi = put('phone/C12e-mi-plan-congelado-ahora.dc.html', 'phone/C12z-mi-plan-en-pausa.dc.html', 'C12z · Mi plan · en pausa, dada por el estudio', enPausa);
  const bloque = mi.match(/<div style="[^"]*" data-c="congelamiento">.*?<\/div><\/div>(?=<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px"><h2)/)[0];
  const antesDeBarra = /<\/div><div style="position:absolute;left:0;right:0;bottom:0;height:126px/;
  const pie126 = '</div><div style="position:absolute;left:0;right:0;bottom:0;height:126px';
  put('phone/C12m-mi-plan-plan-de-menos-de-90-dias.dc.html', 'phone/C12z2-mi-plan-mas-tiempo-por-salud.dc.html', 'C12z2 · Mi plan · plan de menos de 90 días, con «Escríbenos»', [[antesDeBarra, AYUDA + pie126]]);
  put('phone/C12-mi-plan.dc.html', 'phone/C12w-mi-plan-ya-uso-su-pausa.dc.html', 'C12w · Mi plan · ya usó su pausa, con «Escríbenos»', [[FILA_PAUSAR, AYUDA], ...USADA]);
  const aviso = /(<div style="[^"]*" data-c="aviso">(?:(?!<\/div>).)*<\/div>)/;
  const conAyuda = (name) => { const m = lee(name).match(aviso)[1]; return [[aviso, m + AYUDA.replace('margin-top:6px', 'margin:2px 0 6px')]]; };
  put('phone/C12i1-congelar-plan-toca-el-primer-dia.dc.html', 'phone/C12x-pausar-plan-mas-tiempo-por-salud.dc.html', 'C12x · Pausar plan · con «Escríbenos»', [...conAyuda('phone/C12i1-congelar-plan-toca-el-primer-dia.dc.html'), ['width:390px;height:844px', 'width:390px;height:920px'], ['"height":844', '"height":920']]);
  put('phone/C12j2-congelar-plan-plan-de-menos-de-90-dias.dc.html', 'phone/C12y-pausar-plan-bloqueado-escribenos.dc.html', 'C12y · Pausar plan · plan de menos de 90 días, con «Escríbenos»', conAyuda('phone/C12j2-congelar-plan-plan-de-menos-de-90-dias.dc.html'));
  // Notices: the newest rows of C19 become the pause (q) and its end by hand (r), with the texts of the accepted table.
  const DADA = ['Plan en pausa', `Tu plan está en pausa hasta el ${f(A).slice(4)}.`, 'Ver mi plan']; const FIN = ['Pausa terminada', 'Tu pausa terminó: ya puedes reservar.', 'Reservar una clase'];
  const PAGO = ['Pago confirmado', '¡Ya puedes reservar clases!', 'Reservar una clase'];
  const aviso1 = (s, titulo, viejo, accion, [a, b, c], svgNuevo = K.ico('pausa')) => { const at = s.indexOf(`>${titulo}<`); const svg = s.lastIndexOf('<svg width="20"', at); const fin = s.indexOf('</svg>', svg) + 6;
    if (at < 0 || svg < 0) throw new Error(`347: C19 no longer has ${titulo}`);
    return s.slice(0, svg) + svgNuevo + s.slice(fin, at) + s.slice(at).replace(titulo, a).replace(viejo, b).replace(accion, c); };
  for (const [from, dir, id] of [['phone/C19-notificaciones.dc.html', 'phone/C19', 'C19'], ['tablet/19T Notificaciones (Tablet).dc.html', 'tablet/19T', '19T']]) {
    const con = lee(from); const at = con.indexOf('>Pausa aprobada<'); const raya = '<div style="height:1px;background:#DABDB8;margin:0"></div>'; const desde = Math.max(...['<div style="display:flex">', '<div style="display:flex;flex-direction:column;padding:12px 0">'].map((x) => con.lastIndexOf(x, at))); const hasta = con.indexOf(raya, at) + raya.length;
    if (at < 0 || desde < 0 || hasta < raya.length) throw new Error('347: C19 no longer has the approved pause');
    const base = con.slice(0, desde) + con.slice(hasta); // the sample's own approved pause would contradict this one
    const plata = base.slice(base.lastIndexOf('<svg width="20"', base.indexOf('>Pago confirmado<'))).match(/^<svg.*?<\/svg>/)[0]; const hora = base.match(/>((?:Hoy|Mañana) tienes Mat Pilates a las 09:00\.)</)[1];
    const primera = (r) => aviso1(base, 'Pago confirmado', '¡Ya puedes reservar clases!', 'Reservar una clase', r);
    const listo = { q: [aviso1(primera(DADA), 'Recordatorio', hora, 'Ver mis reservas', PAGO, plata).replace('Hace 2 días', 'Hace 3 horas'), 'tu plan está en pausa'], r: [aviso1(primera(FIN), 'Recordatorio', hora, 'Ver mis reservas', DADA).replace(/Hace 3 horas|Hace 2 días/, 'Ayer, 18:45'), 'tu pausa terminó'] };
    for (const [k, [html, que]] of Object.entries(listo)) { const to = `${dir}${k}-notificaciones-${k === 'q' ? 'pausa' : 'pausa-terminada'}.dc.html`;
      fs.writeFileSync(path.join(design, 'client', to), html.replace(/<title>[^<]*<\/title>/, `<title>${id}${k} · Notificaciones · ${que}</title>`)); files.push(`client/${to}`); } }

  // Tablet: Inicio and Reservar take the blocks of their phone boards (C02w, C03w) into the approved tablet frames.
  const trozo = (html, re, name) => { const m = html.match(re); if (!m) throw new Error(`347: ${name}`); return m[0]; };
  const tarjeta = trozo(lee('phone/C02w-inicio-en-pausa.dc.html'), /<div style="[^"]*" data-c="tarjeta-principal">.*?(?=<a style="[^"]*" href="[^"]*" data-c="boton-solido">)/, 'C02w');
  const reservar = lee('phone/C03w-reservar-en-pausa.dc.html');
  const tira = /<div style="[^"]*" data-c="tira-de-dias">.*?<\/a><\/div>/; const enPausaHoy = trozo(reservar, /<div style="[^"]*" data-c="tarjeta-principal">.*?<\/a><\/div><\/div>/, 'C03w');
  put('tablet/02Tn-inicio-sin-proxima-clase.dc.html', 'tablet/02Tr-inicio-en-pausa.dc.html', '02Tr · Inicio · plan en pausa, dada por el estudio', [[/(?<=data-c="columna">)(?=<a style="[^"]*" href="[^"]*" data-c="boton-solido">)/, tarjeta], [/<span style="[^"]*">¡Llevas 1 clase esta semana! 💪<\/span>/, '']]);
  put('tablet/03Tc-reservar-dia-vacio.dc.html', 'tablet/03Tq-reservar-en-pausa.dc.html', '03Tq · Reservar · plan en pausa, dada por el estudio', [[tira, trozo(reservar, tira, 'C03w')], [/<div style="[^"]*" data-c="vacio"><span[^>]*><img.*?Ver el lunes 30<\/span><\/a><\/div><\/div>/, enPausaHoy]]);

  // Tablet: Mi plan keeps its two columns; upright, on its side and Android (12Tv frames).
  const T12 = 'tablet/12T Mi Plan (Tablet).dc.html';
  const tab = put(T12, 'tablet/12Tw-mi-plan-en-pausa.dc.html', '12Tw · Mi plan · en pausa, dada por el estudio', [[FILA_PAUSAR, ''], ['mié 24 feb', f(VENCE)], EMPEZO, ['<div style="display:flex;flex-direction:column;gap:12px;min-width:0"><div style="display:flex;justify-content:space-between', `<div style="display:flex;flex-direction:column;gap:12px;min-width:0">${bloque}<div style="display:flex;justify-content:space-between`]]);
  for (const [suf, label, w, h, luz] of [['horizontal', 'iPad horizontal', 1194, 834, [1332, 317, 1338, 311]], ['android', 'tablet Android', 800, 1280, [893, 486, 896, 479]]]) {
    const marco = tab.replace('width:834px;height:1194px', `width:${w}px;height:${h}px`).replace(/radial-gradient\(\d+px \d+px at 100% 0/, `radial-gradient(${luz[0]}px ${luz[1]}px at 100% 0`).replace(/radial-gradient\(\d+px \d+px at 0 100%/, `radial-gradient(${luz[2]}px ${luz[3]}px at 0 100%`).replace('"width":834,"height":1194', `"width":${w},"height":${h}`).replace('12Tw · Mi plan · en pausa, dada por el estudio', `12Tw · Mi plan · en pausa, dada por el estudio (${label})`);
    fs.writeFileSync(path.join(design, 'client', `tablet/12Tw-mi-plan-en-pausa-${suf}.dc.html`), marco); files.push(`client/tablet/12Tw-mi-plan-en-pausa-${suf}.dc.html`); }
  put(T12, 'tablet/12Tx-mi-plan-mas-tiempo-por-salud.dc.html', '12Tx · Mi plan · ya usó su pausa, con «Escríbenos»', [[FILA_PAUSAR, AYUDA], ...USADA]);
  put(T12, 'tablet/12Tx2-mi-plan-30-dias-mas-tiempo-por-salud.dc.html', '12Tx2 · Mi plan · plan de 30 días, con «Escríbenos»', [[FILA_PAUSAR, AYUDA], ['Trimestral 36 clases', '8 clases'], ['aria-label="35 de 36"', 'aria-label="6 de 8"'], ['stroke-dasharray="201.6 207.3"', 'stroke-dasharray="155.5 207.3"'], ['>35<', '>6<'], ['>de 36<', '>de 8<'], ['mié 24 feb', 'mié 16 dic'], ['vie 27 nov', 'mar 17 nov']]);
  const ti = 'tablet/12Ti-congelar-plan.dc.html'; put(ti, 'tablet/12Ty-pausar-plan-mas-tiempo-por-salud.dc.html', '12Ty · Pausar plan · con «Escríbenos»', conAyuda(ti));
  return files; };
