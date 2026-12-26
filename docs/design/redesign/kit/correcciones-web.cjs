// Follow-up 352: web boards that had fallen behind the answers to the 1.7.0 audit, or behind the web.
// Runs once over design/web as it is in the repository: every correction asks for its exact old text and stops if it is gone.
// Usage: node correcciones-web.cjs [design folder]
const fs = require('fs');
const path = require('path');

const dir = path.join(process.argv[2] || path.join(__dirname, '../../../../design'), 'web');
const veces = (s, a) => (typeof a === 'string' ? s.split(a).length - 1 : [...s.matchAll(new RegExp(a.source, 'g'))].length);
const cambia = (s, a, b, from) => {
  if (veces(s, a) !== 1) throw new Error(`352: ${from} has ${veces(s, a)} times ${a}`);
  return s.replace(a, typeof b === 'function' ? b : () => b);
};
// The whole element that starts at the only match of `rx`, with everything in it.
const pieza = (s, rx, from) => {
  const m = [...s.matchAll(new RegExp(rx.source, 'g'))];
  if (m.length !== 1) throw new Error(`352: ${from} has ${m.length} times ${rx}`);
  const etiqueta = m[0][0].match(/^<(\w+)/)[1];
  let hondo = 0;
  for (const t of s.slice(m[0].index).matchAll(new RegExp(`<${etiqueta}\\b|</${etiqueta}>`, 'g'))) {
    hondo += t[0].startsWith('</') ? -1 : 1;
    if (hondo === 0) return s.slice(m[0].index, m[0].index + t.index + t[0].length);
  }
  throw new Error(`352: ${from} never closes ${rx}`);
};

const archivo = (name) => path.join(dir, `${name}.dc.html`);
const lee = (name) => fs.readFileSync(archivo(name), 'utf8');
const guarda = (name, html) => fs.writeFileSync(archivo(name), html);
const todos = fs.readdirSync(dir).filter((f) => f.endsWith('.dc.html')).map((f) => f.slice(0, -8)).sort();
const corrige = (name, ...pares) => guarda(name, pares.reduce((s, [a, b]) => cambia(s, a, b, name), lee(name)));
// Computer and phone. A tablet has no board of its own.
const ambos = (name, ...pares) => [name, `${name}-cel`].forEach((n) => corrige(n, ...pares.map((p) => (typeof p === 'function' ? p(n) : p))));
// The same correction in every board that has it: `n` says in how many, so that none is missed.
const enTodos = (n, a, b) => {
  const hay = todos.filter((name) => veces(lee(name), a) > 0);
  if (hay.length !== n) throw new Error(`352: ${a} is in ${hay.length} boards, not ${n}`);
  for (const name of hay) guarda(name, lee(name).replace(new RegExp(typeof a === 'string' ? a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : a.source, 'g'), typeof b === 'function' ? b : () => b));
};

const FIRA = (size, weight, line) => `font-family:'Fira Sans',sans-serif;font-size:${size}px;font-weight:${weight};line-height:${line};`;
const NB = '\u00a0';

// --- Pieces copied from approved boards, read before anything changes. ---
const AVISO = /<div style="[^"]*" data-c="aviso">/;
const avisoCon = (s, texto, from) => pieza(s, new RegExp(`${AVISO.source}(?=(?:(?!data-c="aviso").)*${texto})`), from);
const errorDeCampo = pieza(lee('RW-personal-nuevo-errores'), /<span style="display:flex;align-items:flex-start;gap:6px;color:#A04640">(?=(?:(?!<svg).)*<svg(?:(?!<svg).)*Escribe un correo válido\.)/, 'RW-personal-nuevo-errores');
const bajoElCampo = (texto) => cambia(errorDeCampo, 'Escribe un correo válido.', texto, 'campo');
const cajaError = avisoCon(lee('RW-clientas-cerrar-cuenta-error'), 'No pudimos cerrar la cuenta', 'RW-clientas-cerrar-cuenta-error');
const conError = (texto) => cambia(cajaError, 'No pudimos cerrar la cuenta. Inténtalo de nuevo.', texto, 'caja');
const cajaInfo = avisoCon(lee('RW-ajustes-plan-oculto'), 'Las suscripciones vigentes', 'RW-ajustes-plan-oculto');
const cambiarFoto = { '': 'RW-personal-sueldo', '-cel': 'RW-personal-sueldo-cel' };
const subir = Object.fromEntries(['', '-cel'].map((x) => {
  const s = lee(`RW-pagos-factura-subir${x}`);
  return [x, pieza(s, /<div style="[^"]*border:1\.5px dashed[^"]*">/, 'subir') + cambia(pieza(s, /<span style="[^"]*">(?=Al subirla)/, 'subir'), 'Carla', 'Lucía', 'subir')];
}));
const flotante = Object.fromEntries(['', '-cel'].map((x) => [x, pieza(lee(`RW-insumos-aviso${x}`), /<div style="position:absolute;[^"]*">(?=<div style="[^"]*" data-c="aviso-breve")/, 'aviso')]));
const botonesInsumo = pieza(lee('RW-insumos'), /<span style="display:flex;gap:8px;align-items:center">(?=(?:(?!Agua en botella).)*Reposición(?:(?!Toallas).)*Agua en botella)/, 'RW-insumos');

const sufijo = (n) => (n.endsWith('-cel') ? '-cel' : '');

// --- 1. In every board that shows it. ---
// «Faltan N datos»: only the empty fields count.
const sinCaja = (name) => corrige(name, [pieza(lee(name), new RegExp(`${AVISO.source}(?=(?:(?!data-c="aviso").)*para guardar)`), name), '']);
for (const n of ['RW-ajustes-plan-editar-error', 'RW-ajustes-sucursal-contacto-errores', 'RW-campana-clases-fuera', 'RW-equipos-cantidad-errores']) { sinCaja(n); sinCaja(`${n}-cel`); }
ambos('RW-ajustes-plan-errores', ['Faltan 4 datos para guardar', 'Faltan 3 datos para guardar']);

const PAGINA = `<span style="${FIRA(14, 400, 1.35)}">página 1 de 1</span>`;
const enCel = todos.filter((n) => lee(n).includes(PAGINA)).length;
const enCompu = todos.filter((n) => lee(n).includes(`${NB}· página 1 de 1<`)).length;
if (enCel + enCompu !== 158) throw new Error(`352: «página 1 de 1» is in ${enCel} + ${enCompu} boards, not 158`);
enTodos(enCel, PAGINA, '');
enTodos(enCompu, `${NB}· página 1 de 1<`, '<');

const vacios = todos.filter((n) => /font-size:26px;font-weight:600;line-height:1\.15;margin-top:6px"/.test(lee(n))).length;
enTodos(vacios, /font-size:26px;font-weight:600;line-height:1\.15;margin-top:6px"/, 'font-size:24px;font-weight:600;line-height:1.2;margin-top:6px"');

// The first column of Planes, Tipos de clase and Sucursales, as Clientas has it.
const COLUMNAS = ['minmax(0,1.6fr) 100px 130px 130px 110px 110px', 'minmax(0,1.6fr) 120px minmax(0,1fr)', 'minmax(0,1fr) minmax(0,1.4fr)'];
let filas = 0;
for (const name of todos.filter((n) => /^RW-ajustes-/.test(n) && !n.endsWith('-cel'))) {
  const html = lee(name);
  const nuevo = html.replace(/(<div style="display:grid;grid-template-columns:([^;"]*);[^"]*" role="row"[^>]*>(?:<span style="[^"]*">){1,3}<span style="[^"]*?)font-size:16px;font-weight:500;line-height:1\.25;/g, (m, antes, columnas) => {
    if (!COLUMNAS.includes(columnas)) return m;
    filas += 1;
    return `${antes}font-size:14px;font-weight:500;line-height:1.4;`;
  });
  if (nuevo !== html) guarda(name, nuevo);
}
if (filas !== 149) throw new Error(`352: ${filas} rows of Ajustes with their name at 16`);

enTodos(todos.filter((n) => lee(n).includes('Primeros 90 días sin reservar')).length, `<span style="${FIRA(14, 400, 1.35)}">Primeros 90 días sin reservar</span>`, '');

// One word for each thing.
enTodos(2, 'La nómina y los ingresos por QR se ven solo en «Todas las sucursales».', 'Sueldos y QR: solo en «Todas las sucursales».');
enTodos(2, 'No pudimos cargar la nómina.', 'No pudimos cargar los sueldos pagados.');
enTodos(2, '8 reservas reembolsadas y avisos enviados.', '8 reservas vuelven a su plan.');
enTodos(2, 'Puedes cambiar sus sedes', 'Puedes cambiar sus sucursales');
enTodos(35, 'Ver gastos borrados', 'Ver gastos eliminados');
enTodos(4, 'Gastos borrados de noviembre', 'Gastos eliminados de noviembre');
enTodos(2, 'No hay gastos borrados', 'No hay gastos eliminados');
enTodos(4, 'Cambia solo con «Registrar retiro» y «Registrar reposición».', 'Cambia solo con «Retiro» y «Reposición».');
enTodos(94, 'La trajo la instructora Daniela Ortiz', 'La trajo Daniela Ortiz, del equipo');
enTodos(8, 'quedan como traídas por ella.', 'quedan a su nombre.');
enTodos(10, 'Se elige al crearla y empieza', 'Se elige al crear la cuenta y empieza');
enTodos(2, 'Lo cambia la administradora.', 'Lo cambia Administración.');
enTodos(2, 'solo la administradora puede empezarla.', 'solo Administración puede empezarla.');
enTodos(2, 'Lo resuelve la administradora.', 'Lo resuelve Administración.');
enTodos(2, 'una administradora tiene que crear', 'Administración tiene que crear');
enTodos(2, 'con un tope de 12 por clase', 'hasta 12 por clase');
enTodos(2, 'Es el QR de prueba del servidor', 'Es un QR de prueba: sube el del estudio');
// On a touch screen a file is chosen, not dragged.
for (const n of todos.filter((x) => x.endsWith('-cel') && lee(x).includes('Arrastra el archivo o haz clic'))) corrige(n, ['Arrastra el archivo o haz clic', 'Elige un archivo']);
enTodos(14, /WEBP/, 'WebP');

// --- 2. Approved details, board by board. ---
enTodos(22, `${NB}· períodos de diciembre`, '');
ambos('RW-sueldos-comprobante', [`>Comprobante${NB}· JPG<`, '>Comprobante de Lorena Choque<']);
for (const n of ['RW-personal-sueldo', 'RW-personal-sueldo-error']) ambos(n, [/Noviembre y los meses anteriores se siguen pagando con Bs[ \u00a0]2\.800\./, `Noviembre: Bs${NB}2.800.`]);

// A refusal about one field goes under that field, with its edge in red.
const bordeRojo = (s, etiqueta, texto, from, { quita } = {}) => {
  const viejo = pieza(s, new RegExp(`<label style="[^"]*" data-c="campo">(?=<span style="[^"]*">${etiqueta}</span>)`), from);
  let campo = cambia(viejo, /border:1px solid #4A4A4A(?=">)/, 'border:2px solid #A04640', from);
  if (quita) campo = cambia(campo, new RegExp(`<span style="[^"]*">${quita}</span>`), '', from);
  return cambia(s, viejo, campo.replace(/<\/label>$/, () => `${bajoElCampo(texto)}</label>`), from);
};
const alCampo = (name, caja, etiqueta, texto, opciones) => ambos(name, (n) => {
  const s = lee(n);
  const sin = cambia(s, avisoCon(s, caja, n), '', n);
  return [s, bordeRojo(sin, etiqueta, texto, n, opciones)];
});
alCampo('RW-personal-nuevo-rechazo', 'Este correo pertenece', 'Correo electrónico', 'Este correo pertenece a una cuenta de clienta. No se creó ni se cambió nada; usa otro correo.', { quita: 'Le enviaremos un enlace de activación a este correo\\. Vence en 7 días\\.' });
alCampo('RW-equipos-agregar-rechazo', 'Ese número ya está en uso', 'Número', 'Ya hay un Reformer 9 en esta sucursal.', { quita: 'Se mostrará como Reformer 9\\.' });
alCampo('RW-ajustes-plan-rechazo', 'Revisa los datos', 'Nombre', 'Ese nombre ya existe.');
alCampo('RW-ajustes-sucursal-rechazo', 'Revisa los datos', 'Nombre', 'Ese nombre ya existe.');

ambos('RW-personal-foto-error', (n) => {
  const s = lee(n);
  const texto = pieza(s, /<span style="display:flex;gap:6px;color:#A04640">(?=(?:(?!<svg).)*<svg(?:(?!<svg).)*Elige una foto)/, n);
  const botones = pieza(lee(cambiarFoto[sufijo(n)]), /<div style="[^"]*">(?=<a [^>]*><svg(?:(?!<\/a>).)*Cambiar foto)/, n);
  return [texto, botones + texto];
});

ambos('RW-ajustes-plan-oculto', (n) => {
  const s = lee(n);
  let html = cambia(s, avisoCon(s, 'Las suscripciones vigentes', n), '', n);
  html = cambia(html, pieza(html, /<div style="[^"]*">(?=<button (?:(?!<button).)*Guardar<\/span><\/button><a (?:(?!<\/a>).)*Mostrar en la app)/, n), '', n);
  const nombre = pieza(html, /<label style="[^"]*" data-c="campo">(?=<span style="[^"]*">Nombre<\/span>)/, n);
  html = cambia(html, nombre, cambia(cajaInfo, /Las suscripciones vigentes[^<]*/, 'Este plan no se edita.', n) + nombre, n);
  return [s, html];
});
enTodos(13, 'Las suscripciones vigentes y las compras', 'Los planes vigentes y las compras');

for (const [name, texto] of [['RW-ajustes-reglas-guardado', 'Guardamos las reglas del estudio.'], ['RW-ajustes-qr-subido', 'Subimos el QR nuevo. La app ya lo muestra.']]) ambos(name, (n) => {
  const s = lee(n);
  const sin = cambia(s, avisoCon(s, texto.slice(0, 12), n), '', n);
  return [s, cambia(sin, /<\/div>(?=\s*<\/x-dc>)/, `${cambia(flotante[sufijo(n)], /(?<=">)[^<>]+(?=<\/span><\/div>)/, texto, n)}</div>`, n)];
});

// Without an image it goes back to a draft, so it has the buttons of one.
const borrador = Object.fromEntries(['', '-cel'].map((x) => {
  const s = lee(`RW-promos-publicar-sin-fechas${x}`);
  return [x, ['Guardar borrador', 'Publicar'].map((t) => pieza(s, new RegExp(`<button (?=(?:(?!<button).)*>${t}</span>)`), t)).join('')];
}));
ambos('RW-promos-imagen-quitada', (n) => [/<button (?:(?!<button).)*>Guardar cambios<\/span><\/button><button (?:(?!<button).)*>Dejar de publicar<\/span><\/button>/, borrador[sufijo(n)]]);

enTodos(6, /<a [^>]*aria-label="Opciones de la venta de Sofía Guzmán">(?:(?!<\/a>).)*<\/a>/, '<span></span>');

ambos('RW-informes-vacio', [/(>Renovación<\/span><span style="[^"]*">)0 %<\/span>/, (m, antes) => `${antes}—</span><span style="${FIRA(14, 400, 1.35)}">Ningún plan terminó</span>`]);

// Bajo and Alto with the exact 80 % and 120 %: 143 classes, Bs 70 each, Bs 65 up to 4 Clients and Bs 8 per extra one, Bs 21.175 fixed, 16 % of tax.
const bs = (n) => { const [e, d] = Math.abs(n / 100).toFixed(2).split('.'); return `${n < 0 ? '−' : ''}Bs${NB}${e.replace(/\B(?=(\d{3})+$)/g, '.')}${d === '00' ? '' : `,${d}`}`; };
const cifras = (meses, alumnas) => {
  const ingreso = Math.round(7000 * alumnas * 143) * meses;
  const costos = (Math.round((6500 + Math.max(0, alumnas - 4) * 800) * 143) + 2117500) * meses;
  const impuesto = Math.round(ingreso * 0.16);
  return [ingreso, costos, impuesto, ingreso - costos - impuesto].map(bs);
};
const viejas = { 3: { Bajo: ['90.090', '91.410', '14.414,40', '−15.734,40'], Alto: ['150.150', '94.842', '24.024', '31.284'] }, 6: { Bajo: ['180.180', '182.820', '28.828,80', '−31.468,80'], Alto: ['300.300', '189.684', '48.048', '62.568'] }, 12: { Bajo: ['360.360', '365.640', '57.657,60', '−62.937,60'], Alto: ['600.600', '379.368', '96.096', '125.136'] } };
ambos('RW-informes-simulador', (n) => {
  const s = lee(n); let html = s;
  for (const [meses, casos] of Object.entries(viejas)) for (const [caso, v] of Object.entries(casos)) {
    const nuevas = cifras(Number(meses), caso === 'Bajo' ? 3.2 : 4.8);
    const fila = pieza(html, n.endsWith('-cel') ? new RegExp(`<div style="[^"]*" data-c="fila">(?=(?:(?!data-c="fila").)*>${meses} meses[ \u00a0]· ${caso}<)`) : new RegExp(`<div style="[^"]*" role="row">(?=<span style="[^"]*">${meses}</span><span style="[^"]*">${caso}</span>)`), n);
    let otra = fila;
    v.forEach((x, i) => { const signo = x.startsWith('−') ? '−' : ''; otra = cambia(otra, new RegExp(`${signo}Bs[ \u00a0]${x.replace('−', '').replace(/\./g, '\\.')}(?=[<\\s·])`), nuevas[i], n); });
    if (!nuevas[3].startsWith('−')) otra = otra.replace(/;color:#A04640(?=">Bs)/, ';');
    html = cambia(html, fila, otra, n);
  }
  return [s, html];
});

for (const [clienta, plan] of [['Sofía Guzmán', '8 clases'], ['Isabel Arce', '12 clases']]) ambos('RW-clientas-congelamientos-pendiente', [`>${clienta}</span>`, `>${clienta}</span><span style="${FIRA(14, 400, 1.35)}">${plan}</span>`]);
enTodos(todos.filter((n) => lee(n).includes('pierde las 5 clases que le quedan')).length, 'pierde las 5 clases que le quedan', 'pierde las 6 clases que le quedan');
ambos('RW-clientas-contactar-vacio', [/<span style="[^"]*">Aquí aparecen las clientas nuevas[^<]*<\/span>/, '']);
ambos('RW-equipos-baja-dano', ['Salen del total de Balones', 'Sale del total de Balones']);

// --- 3. Boards behind the web. ---
ambos('RW-clientas-cerrar-cuenta-reservas', ['que empezaba el sáb 12 dic, también se cancela.', 'que empezaba el sáb 12 dic, también termina, sin reembolso.']);
ambos('RW-clientas-dejar-de-enviar-error', (n) => {
  const base = lee(n.replace('-error', ''));
  const pie = pieza(base, /<div style="[^"]*">(?=<button (?:(?!<button).)*Borrar contacto<)/, n);
  return [lee(n), cambia(base, pie, conError('No pudimos borrar el contacto. Inténtalo de nuevo.') + pie, n)];
});
ambos('RW-clientas-ficha-vencida', [/<a [^>]*href="RW-clientas-devolver\.dc\.html" data-c="boton">(?:(?!<\/a>).)*<\/a>/, '']);
ambos('RW-clientas-ficha-desactivada', (n) => {
  const s = lee(n);
  const titulo = pieza(s, /<div style="[^"]*">(?=<h2 [^>]*>Acciones<)/, n);
  return [titulo + pieza(s, /<div style="[^"]*" data-c="acciones">/, n), ''];
});
ambos('RW-pagos-factura-sin-archivo', (n) => { const chapa = pieza(lee(n), /<div style="">(?=(?:(?!<div).)*Emitida[ \u00a0]· sin archivo)/, n); return [chapa, chapa + subir[sufijo(n)]]; });
ambos('RW-gastos-eliminar', ['Sigue en la lista de Gastos, marcado como eliminado, con quién y cuándo, y ya no se puede editar.', 'Sale de la lista y queda en «Ver gastos eliminados» del mes, con quién y cuándo, y ya no se puede editar.']);
const junto = (name, texto, donde) => ambos(name, (n) => {
  const s = lee(n); const caja = avisoCon(s, texto, n);
  const sin = cambia(s, caja, '', n); const boton = pieza(sin, donde, n);
  return [s, cambia(sin, boton, caja + boton, n)];
});
junto('RW-personal-invitacion-rechazo', 'Esta persona ya activó', /<a [^>]*data-c="boton">(?=<svg(?:(?!<\/a>).)*Reenviar enlace)/);
junto('RW-personal-correo-rechazo', 'Ya no hay un cambio', /<div style="[^"]*">(?=<a [^>]*data-c="boton"><svg(?:(?!<\/a>).)*Reenviar enlace)/);
// The phone has no other way to record a movement.
for (const n of ['RW-insumos-cel', 'RW-insumos-aviso-cel', 'RW-insumos-coordinadora-cel', 'RW-insumos-stock-bajo-cel']) {
  let k = 0;
  const html = lee(n).replace(/<span style="margin-top:4px;align-self:flex-start">(?:(?!<\/span><\/span><\/span>).)*<\/span><\/span><\/span>/g, (m) => { k += 1; return `${m}${botonesInsumo.replace('display:flex;', 'display:flex;margin-top:4px;').replace(/href="(RW-insumos-\w+)\.dc\.html"/g, 'href="$1-cel.dc.html"')}`; });
  if (k < 2) throw new Error(`352: ${n} has ${k} supplies`);
  // A row with buttons of its own is not a link: the browser would not draw a link inside another.
  guarda(n, html.replace(/<a (style="[^"]*") href="RW-insumos-editar-cel\.dc\.html" (data-c="fila">.*?<svg (?:(?!<svg).)*M9 5l7 7-7 7"\/><\/svg>)<\/a>/g, '<div $1 $2</div>'));
}
const deInformes = todos.filter((n) => /^RW-informes-/.test(n) && />\+Bs/.test(lee(n)));
if (deInformes.length !== 23) throw new Error(`352: ${deInformes.length} boards of Informes with a «+»`);
for (const n of deInformes) guarda(n, lee(n).replace(/>\+Bs/g, '>Bs'));

// No Branch chosen cannot happen: the boards go, from the canvas too.
const fuera = ['RW-inicio-sin-sucursal.dc.html', 'RW-inicio-sin-sucursal-cel.dc.html'];
const lienzo = JSON.parse(fs.readFileSync(path.join(dir, 'canvas.json'), 'utf8'));
for (const f of fuera) { if (!lienzo.boards[f]) throw new Error(`352: ${f} is not on the canvas`); delete lienzo.boards[f]; fs.rmSync(path.join(dir, f)); }
lienzo.order = lienzo.order.filter((f) => !fuera.includes(f));

// --- Boards that needed more room (measured in the browser), and those that now float a notice: one screen, as every other one. ---
const ALTOS = {
  'RW-ajustes-qr-subido': 900, 'RW-ajustes-qr-subido-cel': 844, 'RW-ajustes-reglas-guardado': 900, 'RW-ajustes-reglas-guardado-cel': 844, 'RW-clientas-dejar-de-enviar-error-cel': 844,
  'RW-informes-vacio-cel': 1433, 'RW-insumos-coordinadora-cel': 964, 'RW-insumos-stock-bajo-cel': 1024,
  'RW-pagos-factura-sin-archivo': 1134, 'RW-pagos-factura-sin-archivo-cel': 864, 'RW-personal-foto-error': 1352, 'RW-personal-foto-error-cel': 1212,
};
for (const [name, alto] of Object.entries(ALTOS)) {
  const antes = Number(lee(name).match(/"\$preview":\{"width":\d+,"height":(\d+)\}/)[1]);
  if (antes !== alto) corrige(name, [new RegExp(`(?<=<div style="width:\\d+px;height:)${antes}(?=px;position:relative)`), String(alto)], [new RegExp(`(?<="\\$preview":\\{"width":\\d+,"height":)${antes}(?=\\})`), String(alto)]);
  // Cut to one screen, the menu keeps the height of the window.
  if (alto < antes && !name.endsWith('-cel')) corrige(name, [/(?<=<nav style="width:248px;flex-shrink:0;)align-self:stretch;/, `align-self:flex-start;height:${alto - 32}px;`]);
  lienzo.boards[`${name}.dc.html`].h = alto;
}
fs.writeFileSync(path.join(dir, 'canvas.json'), `${JSON.stringify(lienzo, null, 1)}\n`);
