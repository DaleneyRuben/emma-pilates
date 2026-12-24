// Follow-up 351: staff boards that had fallen behind the answers to the 1.7.0 audit, behind a newer board or behind the app.
// Runs once over design/staff as it is in the repository: every correction asks for its exact old text and stops if it is gone.
const fs = require('fs');
const path = require('path');

const FIRA = (size, weight, line) => `font-family:'Fira Sans',sans-serif;font-size:${size}px;font-weight:${weight};line-height:${line}`;

const cambia = (s, a, b, from) => {
  const veces = typeof a === 'string' ? s.split(a).length - 1 : [...s.matchAll(new RegExp(a.source, 'g'))].length;
  if (veces !== 1) throw new Error(`351: ${from} has ${veces} times ${a}`);
  return s.replace(a, typeof b === 'function' ? b : () => b);
};
// The whole <div> that starts at `desde`, with everything in it.
const div = (s, desde, from) => {
  let hondo = 0;
  for (const m of s.slice(desde).matchAll(/<div\b|<\/div>/g)) {
    hondo += m[0] === '</div>' ? -1 : 1;
    if (hondo === 0) return s.slice(desde, desde + m.index + 6);
  }
  throw new Error(`351: ${from} never closes its <div>`);
};
const divDe = (s, rx, from) => {
  const m = [...s.matchAll(new RegExp(rx.source, 'g'))];
  if (m.length !== 1) throw new Error(`351: ${from} has ${m.length} times ${rx}`);
  return div(s, m[0].index, from);
};
const alto = (h) => [
  [/(?<=<div style="width:390px;height:)844(?=px;position:relative)/, String(h)],
  [/(?<="\$preview":\{"width":390,"height":)844(?=\})/, String(h)],
];

const abre = (design) => {
  const dir = path.join(design, 'staff');
  const nombres = Object.fromEntries(['phone', 'tablet'].map((d) => [d, fs.readdirSync(path.join(dir, d)).filter((f) => f.endsWith('.dc.html'))]));
  // «phone/E-D01» or «tablet/E-D01T»: the name up to the dot or the first dash of its slug.
  const real = (id) => {
    const [d, base] = id.split('/');
    const justo = `${base}.dc.html`;
    const hay = nombres[d].includes(justo) ? [justo] : nombres[d].filter((f) => f.startsWith(`${base}-`));
    if (hay.length !== 1) throw new Error(`351: ${id} names ${hay.length} boards`);
    return `${d}/${hay[0]}`;
  };
  return { dir, real, lee: (id) => fs.readFileSync(path.join(dir, real(id)), 'utf8') };
};

const corregir = (design) => {
  const { dir, real, lee } = abre(design);
  const files = new Set();
  const guarda = (name, html) => { fs.writeFileSync(path.join(dir, name), html); files.add(`staff/${name}`); };
  const corrige = (id, ...pares) => guarda(real(id), pares.reduce((s, [a, b]) => cambia(s, a, b, id), lee(id)));
  // iPad portrait, Android tablet and iPad landscape.
  const T3 = (base) => ['T', 'T2', 'TH'].map((x) => `tablet/${base}${x}`);

  // --- Pieces copied from approved boards, read before anything changes. ---
  const avisoRojo = (texto) => cambia(divDe(lee('phone/E-C06f'), /<div role="alert"><div style="color:#A04640/, 'E-C06f'), 'No pudimos crear la cuenta. Inténtalo de nuevo.', texto, 'E-C06f');
  const selector = { phone: divDe(lee('phone/E-H02'), /<div style="[^"]*" data-c="selector" role="tablist">/, 'E-H02'), tablet: divDe(lee('tablet/E-H02T'), /<div style="[^"]*" data-c="selector" role="tablist">/, 'E-H02T') };
  const apilados = '<div style="display:flex;flex-direction:column;gap:10px">';
  if (!divDe(lee('phone/E-P05'), /<div style="[^"]*" data-c="comprobante">/, 'E-P05').includes(apilados)) throw new Error('351: E-P05 no longer stacks its receipt buttons');
  const reformer = lee('tablet/E-D01T').match(/<img src="ill\/reformer\.png"[^>]*><\/img>/)[0];
  const cacao = lee('tablet/E-D01T').match(/<svg (?:(?!<svg).)*<filter id="ilustracion-cacao".*?<\/svg>/)[0];

  // --- Texts that have an approved wording. ---
  corrige('phone/E-F06d', ['2 evaluaciones canceladas por administración', '2 evaluaciones canceladas']);
  corrige('phone/E-A15c', ['No pudimos entrar. Revisa tu conexión e intenta de nuevo.', 'No pudimos entrar. Revisa tu conexión.']);
  for (const id of ['phone/E-F06p', 'phone/E-F07p', ...T3('E-F06p'), ...T3('E-F07p')]) corrige(id, ['Hoy, 09:00', 'Hace 2 horas']);
  for (const id of ['phone/E-M12', 'tablet/E-M12T']) corrige(id, ['>Comisiones<', '>Comisiones de primer plan<']);
  for (const id of ['phone/E-D02', 'tablet/E-D39aT']) corrige(id, ['>Todo al día ✓<', '>Todo al día<']);

  // --- Refusals and waits (344j row 9, P18, P20). ---
  corrige('phone/E-C12f', [/<div style="(?=display:flex;align-items:center;gap:10px;[^"]*" data-c="aviso" role="alert">(?:(?!<\/div>).)*Este correo ya pertenece a otra cuenta\.)/, '<div style="color:#A04640;'], [/<span style="(?=[^"]*">Este correo ya pertenece a otra cuenta\.)/, '<span style="color:#A04640;']);
  corrige('phone/E-C07b', [/<span style="display:flex;align-items:flex-start;gap:8px;color:#A04640" role="alert">.*?<\/svg><span [^>]*>No pudimos enviar el enlace\. Inténtalo de nuevo\.<\/span><\/span>/, avisoRojo('No pudimos enviar el enlace. Inténtalo de nuevo.')]);
  for (const id of ['phone/E-K07a', 'tablet/E-K07aT']) corrige(id, [/<div style="[^"]*border:1px solid #A04640;color:#A04640" data-c="aviso" role="alert">.*?<\/div>/, avisoRojo('No pudimos anotar el contacto. Inténtalo de nuevo.')]);
  corrige('phone/E-D38b', [/<div style="color:#A04640;(?=[^"]*" data-c="aviso" role="alert">)/, '<div style="'], [/<span style="color:#A04640;(?=[^"]*">No pudimos marcar resuelta la falla)/, '<span style="']);
  corrige('phone/E-A04b', ['stroke="#A04640"', 'stroke="currentColor"'], [/<span style="color:#A04640;(?=[^"]*">Demasiadas solicitudes)/, '<span style="']);

  // --- «Acceso del equipo» at 14 (344j). ---
  for (const id of ['E-A01', 'E-A01a', 'E-A01g', 'E-A02', 'E-A03', 'E-A04', 'E-A04a', 'E-A04b', 'E-A04c', 'E-A14', 'E-A15', 'E-A15a', 'E-A15b', 'E-A15c'].map((x) => `phone/${x}`).concat(['tablet/E-A04T', 'tablet/E-A15T']))
    corrige(id, [/font-size:12px(?=;font-weight:600;line-height:1\.2;letter-spacing:\.12em;text-transform:uppercase">Acceso del equipo<)/, 'font-size:14px']);

  // --- Mi código: the rule is not an error, nor is a free code. ---
  const regla = [/<span style="color:#A04640;(?=[^>]*>Usa de 3 a 20 letras, números o guiones\. Puedes cambiarlo)/, '<span style="'];
  corrige('phone/E-F14', ['border:2px solid #A04640', 'border:2px solid #4A4A4A'], ['stroke="#A04640"', 'stroke="currentColor"'], regla);
  for (const x of ['a', 'c', 'd', 'h']) corrige(`phone/E-F14${x}`, regla);

  // --- Días libres: a row that opens nothing has no arrow (OQ-12 a). ---
  for (const id of ['phone/E-N05', 'phone/E-N11b', 'phone/E-N11c', 'phone/E-N11d', 'tablet/E-N05T', 'tablet/E-N11bT', 'tablet/E-N11cT', 'tablet/E-N11dT']) {
    let n = 0;
    const html = lee(id).replace(/<a (style="[^"]*padding:5px 0;min-height:48px[^"]*") href="#" (data-c="fila">(?:(?!<\/a>).)*data-c="etiqueta"(?:(?!<\/a>).)*?)<svg (?:(?!<\/svg>).)*M9 5l7 7-7 7"\/><\/svg><\/a>/g, (m, estilo, resto) => { n += 1; return `<div ${estilo} ${resto}</div>`; });
    if (n !== (/N11c/.test(id) ? 1 : 2)) throw new Error(`351: ${id} has ${n} rows of días libres with an arrow`);
    guarda(real(id), html);
  }

  // --- Pagos: follow-up 325 (receipt of 320, page title, «Pagos») on the boards it did not redraw. ---
  const caja = [/height:(?:200|188)px(?=;border-radius:14px;[^"]*" role="img" aria-label="Comprobante de transferencia")/, 'height:320px'];
  const volver = ['>Pagos pendientes</span></a>', '>Pagos</span></a>'];
  const titulo = [/<h1 style="font-family:'Crimson Pro',serif;font-size:28px;font-weight:600;line-height:1\.1;margin:0 0 0">/, '<h1 style="font-family:Oranienbaum,serif;font-size:34px;font-weight:400;line-height:1.1;margin:0 0 0;letter-spacing:-.01em">'];
  for (const x of ['D04', 'D04a']) corrige(`phone/E-${x}`, caja, volver);
  for (const x of ['D04b', 'D04f', 'D39']) corrige(`phone/E-${x}`, caja, volver, titulo);
  for (const x of ['D04c', 'D04d', 'D04e', 'D05', 'D05a']) corrige(`phone/E-${x}`, volver, titulo);
  // «Confirmar pago de Mariana» takes two lines at 34: the fixed header grows by one over the scrolled content.
  for (const x of ['D04d', 'D04e', 'D04f']) corrige(`phone/E-${x}`, [/(?<=top:0;height:)164(?=px;padding:62px 16px 0)/, '201'], [/(?<=linear-gradient\(#FAF7F2 )160(?=px,)/, '197']);
  for (const id of ['phone/E-D40', 'tablet/E-D05T', 'tablet/E-D39T', 'tablet/E-D40T']) corrige(id, volver);
  for (const x of ['D06', 'D06a', 'D06b']) corrige(`phone/E-${x}`, caja, ...alto(ALTOS[`E-${x}`]));

  // --- Evaluations (P6, P16) and the receipt buttons (P7). ---
  for (const id of ['phone/E-H15a', 'phone/E-H15c', 'tablet/E-H15aT', 'tablet/E-H15cT']) corrige(id, [divDe(lee(id), /<div style="[^"]*" data-c="aviso">/, id), '']);
  for (const id of ['phone/E-M10c', ...T3('E-M10c')]) corrige(id, [/background:#93615D(?=;flex-shrink:0"><\/span><span [^>]*><span [^>]*>Bono de renovación<)/, 'background:#C8A09D']);
  corrige('phone/E-P05a', ['<div style="display:flex;gap:10px">', apilados]);

  // --- Inicio, Perfil, Horario (P12, P13, P14). ---
  corrige('tablet/E-D01T2', [/(?<=<\/helmet>)/, cacao], [/(?<=data-c="tarjeta-principal">)/, reformer], ['margin-top:6px;position:relative;min-height:44px', 'margin-top:30px;position:relative;min-height:44px']);
  corrige('phone/E-D26a', [/<a (?:(?!<\/a>).)*>Reportar una falla<(?:(?!<\/a>).)*<\/a><div style="height:1px;background:#DABDB8;margin:0"><\/div>/, '']);
  for (const id of ['phone/E-H03', 'phone/E-H04', 'phone/E-H04a', 'phone/E-H05a', 'tablet/E-H03T']) corrige(id, [divDe(lee(id), /<div style="display:flex;gap:8px" data-c="selector">/, id), selector[id.split('/')[0]]]);

  // --- Notifications on a tablet: the centred column of 560 (P15). ---
  for (const id of ['tablet/E-F06T', ...T3('E-F06p'), ...T3('E-F07p')]) {
    const listas = lee(id).match(/(?<=>Notificaciones<\/h1><\/div>)<div style="[^"]*" data-c="lista">.*?(?=<\/div><div style="position:absolute;left:0;right:0;bottom:0;height:126px)/);
    if (!listas) throw new Error(`351: ${id} no longer has its list under the title`);
    corrige(id, [listas[0], `<div style="align-self:center;width:560px;max-width:100%;display:flex;flex-direction:column;gap:10px" data-c="columna">${listas[0]}</div>`], [/(?<=<title>[^<]*)\(estirado\)/, '(columna de 560)']);
  }

  // --- Sueldos (P17): the values beside the rows, as the app and E-D31T. ---
  const valor = (nombre, texto) => [new RegExp(`(?<=>${nombre}</span>)(?=<svg )`), `<span style="display:inline-flex;align-items:center;gap:6px"><span style="${FIRA(14, 400, 1.4)}">${texto}</span></span>`];
  corrige('phone/E-D32c', valor('Clientas nuevas', '2'), valor('QR de cobro', 'Con problema'));
  corrige('tablet/E-D31T', valor('Clientas nuevas', '2'));

  // --- Three letters as the app (P19). ---
  for (const id of ['phone/E-K07', 'phone/E-K07a', 'tablet/E-K07T', 'tablet/E-K07aT']) {
    const chips = divDe(lee(id).slice(lee(id).indexOf('>¿Qué pasó?<')), /<div style="display:flex;flex-wrap:wrap;gap:8px" data-c="filtros">/, id);
    if (chips.split(FIRA(14, 500, 1.2)).length !== 6) throw new Error(`351: ${id} no longer has five options`);
    corrige(id, [chips, chips.split(FIRA(14, 500, 1.2)).join(FIRA(12, 600, 1.2))]);
  }
  for (const id of ['phone/E-I06', 'phone/E-I07', 'phone/E-I16', 'tablet/E-I01T-mi-agenda-con-lista', 'tablet/E-I06T', 'tablet/E-I07T', 'tablet/E-I16T']) corrige(id, [/font-weight:500(?=;line-height:1\.2">Marcar a todas: asistió<)/, 'font-weight:600']);
  for (const id of ['phone/E-P08a', 'tablet/E-P08aT']) corrige(id, [/(?<=data-c="aviso-breve" role="status"><svg )width="20" height="20"/, 'width="18" height="18"'], [new RegExp(`${FIRA(16, 500, 1.25).replace(/\./g, '\\.')}(?=">Avisamos a administración<)`), FIRA(14, 500, 1.4)]);
  for (const id of ['phone/E-D39', 'phone/E-D39a', 'tablet/E-D39T', 'tablet/E-D39aT']) corrige(id, [new RegExp(`${FIRA(15, 500, 1.3).replace(/\./g, '\\.')}(?=;flex:1;min-width:0">Confirmaste )`), FIRA(14, 500, 1.4)]);

  // --- Face ID and fingerprint: the app's sentence under the title (P21). ---
  const frase = (texto) => [/(?<=text-align:center;padding:0 40px">¿Entrar con (?:Face ID|tu huella)\?<\/span>)/, `<span style="${FIRA(15, 400, 1.45)};text-align:center">${texto}</span>`];
  corrige('phone/E-A11a', frase('Sirve cualquier cara guardada en el Face ID de este iPhone.'));
  corrige('phone/E-A11b', frase('Sirve cualquier huella guardada en este celular.'));
  for (const x of ['', '-horizontal']) corrige(`tablet/E-A11aT-oferta-de-face-id${x}`, frase('Sirve cualquier cara guardada en el Face ID de este iPad.'));
  corrige('tablet/E-A11aT-oferta-de-face-id-android', frase('Sirve cualquier huella guardada en este celular.'));
  return files;
};

// Their facts end under the taller receipt.
const ALTOS = { 'E-D06': 1062, 'E-D06a': 1062, 'E-D06b': 1135 };

const NUEVOS = {
  phone: {
    'E-C08b': 'C08b · Ficha · con plan y un pago por QR en revisión (asistente)',
    'E-C14d': 'C14d · Ficha · coordinadora: con plan y un pago por QR en revisión',
    'E-R05a': 'R05a · Detalle de clase · sin clases disponibles, con un pago en revisión',
    'E-R06b': 'R06b · Detalle de clase · otro rechazo (pago sin regularizar)',
    'E-H09a': 'H09a · Fallas de equipos · la falla ya estaba resuelta',
    'E-H11a': 'H11a · Fallas de equipos · sin fallas resueltas (Norte)',
    'E-H12e': 'H12e · Clase · no pudimos quitar la llegada',
    'E-F06e': 'F06e · Notificaciones · no pudimos marcarlas como leídas',
    'E-M10c1': 'M10c1 · Lo que ganaste por mes · coordinadora: un mes anterior con el bono por calcular (Paula Rivas)',
    'E-D01g': 'D01g · Inicio de la administradora · una lectura falló',
    'E-K06b': 'K06b · Inicio coordinadora · una lectura falló',
  },
  tablet: {
    'E-C08bT-ficha-pago-en-revision': 'C08bT · Ficha a pantalla completa · con plan y un pago por QR en revisión (estirada)',
    'E-C14dT-ficha-coordinadora-pago-en-revision': 'C14dT · Buscar clienta · coordinadora, con plan y un pago por QR en revisión',
    'E-R05aT-detalle-sin-clases-pago-en-revision': 'R05aT · Detalle de clase · sin clases disponibles, con un pago en revisión',
    'E-H12fT-reservar-a-lucia-rechazada': 'H12fT · Clase · «Reservar a Lucía» rechazado (pago sin regularizar)',
    'E-H09aT-falla-ya-resuelta': 'H09aT · Fallas de equipos · la falla ya estaba resuelta',
    'E-H11aT-sin-fallas-resueltas': 'H11aT · Fallas de equipos · sin fallas resueltas (Norte)',
    'E-H12eT-clase-llegada-no-quitada': 'H12eT · Clase · no pudimos quitar la llegada',
    'E-F06eT-notificaciones-no-marcadas': 'F06eT · Notificaciones · no pudimos marcarlas como leídas (columna de 560)',
    'E-M10c1T-lo-que-ganaste-bono-por-calcular': 'M10c1T · Lo que ganaste por mes · coordinadora: un mes anterior con el bono por calcular (columna de 560)',
    'E-D01gT-inicio-lectura-fallida': 'D01gT · Inicio de la administradora · una lectura falló',
    'E-K06bT-inicio-coordinadora-lectura-fallida': 'K06bT · Inicio coordinadora · una lectura falló',
    'E-D32dT-pagar-sueldo-sin-qr': 'D32dT · Pagar sueldo · sin QR (dato de este tablero: Gabriela no subió su QR)',
  },
};

// The states no board drew: each is the closest approved board with only its state changed. Runs after `corregir`.
const crear = (design) => {
  const { dir, lee } = abre(design);
  const files = [];
  const crea = (id, base, ...pares) => {
    const [d, name] = id.split('/');
    const html = [[/<title>[^<]*<\/title>/, `<title>${NUEVOS[d][name]}</title>`], ...pares].reduce((s, [a, b]) => cambia(s, a, b, `${id} from ${base}`), lee(base));
    fs.writeFileSync(path.join(dir, `${id}.dc.html`), html);
    files.push(`staff/${id}.dc.html`);
  };
  const avisoRojo = (texto) => cambia(divDe(lee('phone/E-C06f'), /<div role="alert"><div style="color:#A04640/, 'E-C06f'), 'No pudimos crear la cuenta. Inténtalo de nuevo.', texto, 'E-C06f');
  const tarjeta = (id) => divDe(lee(id), /<div style="[^"]*" data-c="tarjeta-principal">/, id);
  const DIVISOR = '<div style="height:1px;background:#DABDB8;margin:0"></div>';
  const filaDe = (id, texto) => lee(id).match(new RegExp(`<a (?:(?!</a>).)*>${texto}<(?:(?!</a>).)*</a>`))[0];

  // --- A payment waiting for administration, under the plan (P23, 5-02). ---
  const enRevision = divDe(lee('phone/E-C10a'), /<div style="[^"]*" data-c="estado">/, 'E-C10a');
  for (const [id, base] of [['phone/E-C08b', 'phone/E-C08'], ['tablet/E-C08bT-ficha-pago-en-revision', 'tablet/E-C08T']]) {
    const pareja = divDe(lee(base), /<div style="display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:10px">/, base);
    crea(id, base, [tarjeta(base), tarjeta(base) + enRevision], [pareja, pareja.match(/<a .*?<\/a>/)[0]]);
  }
  for (const [id, base, ...mas] of [['phone/E-C14d', 'phone/E-C14', ...alto(980)], ['tablet/E-C14dT-ficha-coordinadora-pago-en-revision', 'tablet/E-C14T']])
    crea(id, base, [tarjeta(base), tarjeta(base) + enRevision], [filaDe(base, 'Registrar pago') + DIVISOR, ''], ...mas);
  for (const [id, base] of [['phone/E-R05a', 'phone/E-R05'], ['tablet/E-R05aT-detalle-sin-clases-pago-en-revision', 'tablet/E-R05T']]) crea(id, base, [filaDe(base, 'Registrar pago'), '']);

  // --- Refusals with an approved text (R11). ---
  crea('phone/E-R06b', 'phone/E-R06a', ['Su plan está en pausa hasta el sáb 5 dic.', 'Falta regularizar su pago.']);
  crea('tablet/E-H12fT-reservar-a-lucia-rechazada', 'tablet/E-H12cT', [/(?<=>¿Reservar a Lucía Fernández en Cadillac, hoy 11:00\?<\/span>)/, avisoRojo('Falta regularizar su pago.')]);
  for (const [id, base] of [['phone/E-H12e', 'phone/E-H12a'], ['tablet/E-H12eT-clase-llegada-no-quitada', 'tablet/E-H12aT']])
    crea(id, base, [tarjeta(base), tarjeta(base) + avisoRojo('No pudimos quitar la llegada.')], [divDe(lee(base), /<div style="[^"]*" data-c="aviso-breve" role="status">/, base), '']);
  const alerta = lee('phone/E-C06f').match(/<svg width="20" height="20"((?:(?!<\/svg>).)*M12 7\.500v5\.500M12 16\.200v\.3"\/>)<\/svg>/)[1];
  const noMarcadas = `<div style="display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border-radius:14px;background:#FFFDFA;color:#A04640" data-c="aviso" role="alert"><svg width="18" height="18"${alerta}</svg><span style="color:#A04640;${FIRA(14, 400, 1.4)};flex:1;min-width:0">No pudimos marcarlas como leídas.</span></div>`;
  crea('phone/E-F06e', 'phone/E-F06', [/(?<=>Notificaciones<\/h1><\/div>)/, noMarcadas]);
  crea('tablet/E-F06eT-notificaciones-no-marcadas', 'tablet/E-F06T', [/(?<=data-c="columna">)/, noMarcadas]);

  // --- Fallas de equipos (R11). On a tablet the list stands alone when no open fault is chosen, as the app. ---
  const lista = (html, from) => divDe(html, /<div style="[^"]*" data-c="lista">/, from);
  const aviso = cambia(divDe(lee('phone/E-H09'), /<div style="[^"]*" data-c="aviso-breve" role="status">/, 'E-H09'), 'Marcamos resuelta la falla del Reformer 4.', 'Esta falla ya estaba resuelta.', 'E-H09');
  const ELEGIDA = 'text-decoration:none;background:#93615D;color:#FFFDFA';
  const resueltas = (s, from) => {
    const sel = divDe(s, /<div style="[^"]*" data-c="selector">/, from);
    const [abiertas, otra] = sel.match(/<a .*?<\/a>/g);
    const nueva = sel.replace(abiertas, () => abiertas.replace(ELEGIDA, 'text-decoration:none;color:#4A4A4A').replace(' data-sel="1"', '')).replace(otra, () => otra.replace('text-decoration:none;color:#4A4A4A', ELEGIDA).replace(/(href="[^"]*")/, '$1 data-sel="1"'));
    return [sel, nueva];
  };
  const vacio = cambia(divDe(lee('phone/E-H11'), /<div style="[^"]*" data-c="tarjeta">/, 'E-H11'), 'No hay fallas abiertas', 'Sin fallas resueltas', 'E-H11');
  crea('phone/E-H09a', 'phone/E-H09', ['Marcamos resuelta la falla del Reformer 4.', 'Esta falla ya estaba resuelta.']);
  crea('phone/E-H11a', 'phone/E-H11', ['No hay fallas abiertas', 'Sin fallas resueltas'], resueltas(lee('phone/E-H11'), 'E-H11'));
  const h06 = lee('tablet/E-H06T');
  const doble = divDe(h06, /<div style="[^"]*" data-c="lista-y-detalle">/, 'E-H06T');
  const columna = div(doble, doble.indexOf('<div', 1), 'E-H06T');
  const sola = columna.slice(columna.indexOf('>') + 1, -'</div>'.length);
  const filas = lista(sola, 'E-H06T');
  const una = filas.slice(0, filas.indexOf(DIVISOR)) + '</div>';
  crea('tablet/E-H09aT-falla-ya-resuelta', 'tablet/E-H06T', [doble, cambia(cambia(sola, filas, una, 'E-H06T'), 'Abiertas · 2', 'Abiertas · 1', 'E-H06T')], [/(?=<\/div>\s*<\/x-dc>)/, aviso]);
  crea('tablet/E-H11aT-sin-fallas-resueltas', 'tablet/E-H06T', [doble, [[filas, vacio], ['>Achumani<', '>Norte<'], resueltas(sola, 'E-H06T'), ['Abiertas · 2', 'Abiertas · 0']].reduce((s, [a, b]) => cambia(s, a, b, 'E-H06T'), sola)]);

  // --- An earlier month whose renewal bonus is not decided yet (P22), seen in January. ---
  const RELOJ = '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>';
  for (const [id, base] of [['phone/E-M10c1', 'phone/E-M10c'], ['tablet/E-M10c1T-lo-que-ganaste-bono-por-calcular', 'tablet/E-M10cT']]) {
    const nov = filaDe(base, 'Noviembre 2026');
    const dic = [['Noviembre 2026', 'Diciembre 2026'], ['Bs 3.980', 'Bs 3.780'], ['bonos Bs 480 · pagado el mar 8 dic', 'bonos Bs 280 · bono por calcular · Bs 0 pagado · Bs 3.780 por cobrar'], ['<path d="M5 12.500l4.500 4.500L19 7.500"/>', RELOJ]].reduce((s, [a, b]) => cambia(s, a, b, id), nov);
    crea(id, base, ['>Diciembre 2026</h1>', '>Enero 2027</h1>'], ['>Bs 3.780<', '>Bs 3.500<'], ['desde el 8 ene, más el bono', 'desde el 8 feb, más el bono'], ['Se calcula el 8 ene', 'Se calcula el 8 feb'], [filaDe(base, 'Clientas nuevas') + DIVISOR, ''], [nov, dic + DIVISOR + nov]);
  }

  // --- Inicio when a count could not be read (P24): its tile shows «—» with no tag. ---
  const cliente = path.join(design, 'client', 'phone');
  const c13a3 = fs.readFileSync(path.join(cliente, fs.readdirSync(cliente).find((f) => /^C13a3-.*\.dc\.html$/.test(f))), 'utf8');
  const fallo = cambia(divDe(c13a3, /<div style="[^"]*" data-c="tarjeta" role="alert">/, 'C13a3'), 'No pudimos cargar los horarios de evaluación.', 'No pudimos cargar lo de hoy.', 'C13a3');
  const sinDato = (base) => {
    const fallas = filaDe(base, 'Fallas de equipos');
    return [fallas, cambia(cambia(fallas, /<span style="[^"]*" data-c="etiqueta"><span [^>]*>Abiertas<\/span><\/span>/, '', base), '>2<', '>—<', base)];
  };
  const mosaicos = /(?=<div style="display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:12px"[^>]*>)/;
  crea('phone/E-D01g', 'phone/E-D01', [mosaicos, fallo], sinDato('phone/E-D01'), ...alto(1160));
  crea('phone/E-K06b', 'phone/E-K06', [mosaicos, fallo], sinDato('phone/E-K06'), [/(?<=<div style="width:390px;height:)1010(?=px;position:relative)/, '1190'], [/(?<="\$preview":\{"width":390,"height":)1010(?=\})/, '1190']);
  const d01t = divDe(lee('tablet/E-D01T'), /<div style="display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:12px">/, 'E-D01T');
  const [suelta, conRaya] = sinDato('tablet/E-D01T');
  crea('tablet/E-D01gT-inicio-lectura-fallida', 'tablet/E-D01T', [d01t, `<div style="display:flex;flex-direction:column;gap:12px;min-width:0">${fallo}${cambia(d01t, suelta, conRaya, 'E-D01T')}</div>`]);
  crea('tablet/E-K06bT-inicio-coordinadora-lectura-fallida', 'tablet/E-K06T', [mosaicos, fallo], sinDato('tablet/E-K06T'));

  // --- Pagar sueldo beside the list, for somebody without a QR (P17, E-D32d). ---
  const mini = /<a style="[^"]*" href="[^"]*" aria-label="QR de cobro: [^"]*" data-c="qr-miniatura">.*?<\/a>/;
  const cuadro = lee('phone/E-D32d').match(mini)[0].split('#6A4643').join('#4A4A4A');
  const filaQr = (id) => lee(id).match(/<(a|div) style="[^"]*"(?: href="[^"]*")? data-c="fila"><span [^>]*>QR de cobro<\/span>.*?<\/\1>/)[0];
  crea('tablet/E-D32dT-pagar-sueldo-sin-qr', 'tablet/E-D32T', [mini, cuadro], [filaQr('tablet/E-D32T'), filaQr('phone/E-D32d')]);
  return files;
};

// The canvas: new boards in rows of their own at the end, and the heights and titles that changed.
const lienzo = (design) => {
  const { dir } = abre(design);
  const FILAS = { phone: { y: 54100, alto: 1300, x: 470, cabe: 8 }, tablet: { y: 47900, alto: 1394, x: 914, cabe: 6 } };
  for (const d of ['phone', 'tablet']) {
    const file = path.join(dir, d, 'canvas.json');
    const raw = fs.readFileSync(file, 'utf8');
    const canvas = JSON.parse(raw);
    if (`${JSON.stringify(canvas, null, 1)}\n` !== raw) throw new Error(`351: ${file} is not in its usual format`);
    const mira = (f) => { const s = fs.readFileSync(path.join(dir, d, f), 'utf8'); const [, w, h] = s.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/); return { w: +w, h: +h, title: s.match(/<title>([^<]*)<\/title>/)[1] }; };
    for (const [f, b] of Object.entries(canvas.boards)) {
      if (/^E-D06\.dc/.test(f)) b.h = mira(f).h;
      if (/^E-F0(6|6p|7p)T/.test(f)) b.title = mira(f).title;
    }
    const fila = FILAS[d];
    // E-D06a and E-D06b no longer fit over the boards below them: they take the end of the new rows.
    const alFinal = [...Object.keys(NUEVOS[d]), ...(d === 'phone' ? ['E-D06a', 'E-D06b'] : [])];
    alFinal.forEach((name, i) => {
      const f = `${name}.dc.html`;
      canvas.boards[f] = { x: (i % fila.cabe) * fila.x, y: fila.y + Math.floor(i / fila.cabe) * fila.alto, ...mira(f) };
      if (!canvas.order.includes(f)) canvas.order.push(f);
    });
    fs.writeFileSync(file, `${JSON.stringify(canvas, null, 1)}\n`);
  }
};

// For the generator, which draws every board from the start: the corrected and the new boards, without the canvas.
const dibujar = (design) => [...corregir(design), ...crear(design)];

module.exports = { corregir, crear, dibujar, lienzo };
