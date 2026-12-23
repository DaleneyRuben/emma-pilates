// Follow-up 349 (owner, 2026-12-22): Mis reservas under the «Sin conexión» strip, and opening the app without a server.
// Each board starts from an approved 1.7.0 board, after marca.cjs has converted it; everything not named here stays as it was.
const fs = require('fs');
const path = require('path');

const texto = (peso) => `font-family:'Fira Sans',sans-serif;font-size:15px;font-weight:${peso};line-height:1.45`;

module.exports = (design) => {
  const files = [];
  const lee = (name) => fs.readFileSync(path.join(design, name), 'utf8');
  const cambia = (s, a, b, from) => { if (typeof a === 'string' ? s.split(a).length !== 2 : !a.test(s)) throw new Error(`349: ${from} no longer has ${a}`); return s.replace(a, () => b); };
  const put = (from, to, title, pares) => {
    fs.writeFileSync(path.join(design, to), [[/<title>[^<]*<\/title>/, `<title>${title}</title>`], ...pares].reduce((s, [a, b]) => cambia(s, a, b, from), lee(from)));
    files.push(to);
  };

  // --- Mis reservas: OfflineBanner covers the clock's area and the whole screen starts under it, with its saved bookings. ---
  const enlace = lee('client/phone/C05i-mis-reservas-dentro-de-la-ventana.dc.html').match(/<a [^>]*href="C06n-reprogramar-sin-elegir\.dc\.html">.*?<\/a>/)[0];
  const cancelar = lee('client/tablet/05T Mis Reservas (Tablet).dc.html').match(/<a [^>]*href="C05c-cancelar-reserva\.dc\.html">(?:(?!<\/a>).)*>Cancelar reserva<.*?<\/a>/)[0];
  const reloj = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  // `reserva` is the hour of the approved card; the card keeps its own type, sizes and illustration.
  const tarjeta = (de) => [
    [/Próxima · (?:hoy|lun 30)(?=<)/, 'Próxima · hoy'],
    [new RegExp(`(?<=letter-spacing:-\\.01em">)${de}(?=<)`), '18:30'],
    [/(?<=font-size:26px;[^>]*>)[^<]+(?=<)/, 'Reformer Pilates'],
  ];
  // The strip is `alto` tall: the clock's area plus its line. The screen's own ground, branch and padding move down with it.
  const franja = (alto, reservado, rama) => [
    [/(?<=data-superficie="[a-z]+">)/, `<div style="position:absolute;left:0;right:0;top:0;height:${alto}px;box-sizing:border-box;padding:${alto - 30}px 16px 8px;background:#93615D;color:#FFFFFF;text-align:center;z-index:1" role="alert" data-c="aviso"><span style="${texto(400)}">Sin conexión. Mostrando lo último guardado.</span></div>`],
    [`top:${rama}px;`, `top:${rama + alto}px;`],
    [`padding:${reservado}px `, `padding:${reservado + alto}px `],
    ['at 100% 0,', `at 100% ${alto}px,`],
  ];
  const acciones = (href) => [new RegExp(`(?<=justify-content:flex-end;gap:)8px(;[^>]*>)<a [^>]*href="${href}">.*?<\\/a>`), `20px;margin-top:4px;position:relative;min-height:44px;width:100%;box-sizing:border-box">${enlace}${cancelar}`];
  const lista = /<div style="[^"]*"><h2 [^>]*>Después<\/h2><\/div><div [^>]*data-c="lista">.*?<\/a><\/div>/;
  put('client/phone/C05i-mis-reservas-dentro-de-la-ventana.dc.html', 'client/phone/C05q-mis-reservas-sin-conexion.dc.html', 'C05q · Mis reservas · sin conexión, con las reservas guardadas', [
    ...franja(100, 62, 30), ...tarjeta('11:00'), [/<div role="alert"><div style="[^"]*" data-c="aviso">.*?<\/div><\/div>/, ''],
    ['11:00 – 11:50', '18:30 – 19:20'], acciones('C06n-reprogramar-sin-elegir\\.dc\\.html'), [lista, ''],
  ]);
  put('client/tablet/05T Mis Reservas (Tablet).dc.html', 'client/tablet/05Tq-mis-reservas-sin-conexion.dc.html', '05Tq · Mis reservas · sin conexión, con las reservas guardadas', [
    ...franja(62, 44, 39), ...tarjeta('09:00'),
    [/<svg (?:(?!<\/svg>).)*<circle cx="12" cy="10" r="2\.2"\/><\/svg>(<span [^>]*>)Achumani · Daniela Ortiz(?=<)/, `${reloj}<span style="font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:400;line-height:1.4">18:30 – 19:20 · faltan menos de 2 h 30`],
    [/<div style="[^"]*border-top:1px solid #C8A09D[^"]*">(?:(?!<\/div>).)*Cancela y vuelve a tu plan hasta(?:(?!<\/div>).)*<\/div>/, ''],
    acciones('C05c-cancelar-reserva\\.dc\\.html'), [lista, ''],
  ]);

  // --- Opening without a server: the state of «Algo salió mal», centred in the whole screen, with no branch and no tab bar. ---
  const aviso = lee('client/phone/C02z-recuperacion-algo-salio-mal.dc.html').match(/<div style="[^"]*" data-c="error" role="alert">.*?<\/button><\/div><\/div>/)[0]
    .replace('Algo salió mal', 'No pudimos conectarnos').replace(/No pudimos mostrar esta pantalla\.[^<]*/, 'Revisa tu conexión e inténtalo de nuevo.');
  const FILTRO = /<svg width="0" height="0"[^>]*><filter id="(?:rama-propuesta|ilustracion-cacao)".*?<\/svg>/g;
  const centrado = (from, to, title, ancho) => {
    const s = lee(from); const a = s.indexOf('<img src="ill/rama.png"'); const b = s.indexOf('</x-dc>');
    if (a < 0 || b < 0) throw new Error(`349: ${from} changed`);
    let html = `${s.slice(0, a)}<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><div style="width:${ancho}px">${aviso}</div></div></div>\n${s.slice(b)}`.replace(FILTRO, '');
    html = cambia(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`, from);
    if (!html.includes('data-sin-encabezado')) html = html.replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');
    fs.writeFileSync(path.join(design, to), html); files.push(to);
  };
  const T = 'Abrir la app sin conexión con el servidor';
  centrado('client/phone/C02z-recuperacion-algo-salio-mal.dc.html', 'client/phone/C02z2-abrir-sin-servidor.dc.html', `C02z2 · ${T}`, 358);
  centrado('client/tablet/05T Mis Reservas (Tablet).dc.html', 'client/tablet/02Tz2-abrir-sin-servidor.dc.html', `02Tz2 · ${T}`, 400);
  centrado('staff/phone/E-A13a.dc.html', 'staff/phone/E-A13c.dc.html', `A13c · ${T}`, 358);
  centrado('staff/tablet/E-A13T-error-de-carga.dc.html', 'staff/tablet/E-A13cT-abrir-sin-servidor.dc.html', `A13cT · ${T}`, 400);
  return files;
};
