// Follow-up 356: an invitation is promised only while the month has one left, and the studio sets how many.
// Starts from the approved boards and changes only the lines that say so; no new piece is drawn.
// Runs once. Usage: node invitaciones-del-mes.cjs [design folder]
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || path.join(__dirname, '../../../../design');
const file = (id) => path.join(dir, `${id}.dc.html`);
const lee = (id) => fs.readFileSync(file(id), 'utf8');
const cambia = (s, a, b, from) => {
  const n = typeof a === 'string' ? s.split(a).length - 1 : [...s.matchAll(new RegExp(a.source, 'g'))].length;
  if (n !== 1) throw new Error(`356: ${from} has ${n} times ${a}`);
  return s.replace(a, typeof b === 'function' ? b : () => b);
};
const [PHONE, TABLET] = ['client/phone', 'client/tablet'];

// ── «Invita a una amiga»
const UNA = 'Puedes invitar a una amiga por mes.';
const TRES = 'Puedes invitar hasta 3 amigas por mes.';
const hastaTres = (s, from) => cambia(s, `>${UNA}<`, `>${TRES}<`, from);
// The month is used: the card of a code that is not active yet, with its own line and no button. The code keeps the letter it has all month.
const CODIGO = /<span style="[^"]*">GILIAN<\/span>/;
const usadas = (linea) => (s, from) => {
  let r = cambia(s, '>Se activa cuando compres un plan.<', `>${linea}<`, from);
  r = cambia(r, CODIGO, lee(`${PHONE}/C16b-invita-sin-invitadas`).match(CODIGO)[0], from);
  return cambia(r, /<div style="[^"]*" data-c="acciones-de-la-tarjeta">(?:(?!<\/div>)[\s\S])*<\/div>/, '', from);
};
const DIVISOR = '<div style="height:1px;background:#DABDB8;margin:0"></div>';
const FILAS = /(<div style="[^"]*" data-c="invitadas">)([\s\S]*?)(<\/div>)(?=<\/div>(?:<\/div><\/div>)?<div style="position:absolute;left:0;right:0;bottom:0;height:126px)/;
const conTres = (s, from) => {
  const [sofia, carla] = lee(`${TABLET}/16Ts-invita-con-invitadas`).match(FILAS)[2].split(DIVISOR);
  const valeria = cambia(cambia(cambia(carla, '>C<', '>V<', from), 'Carla M.', 'Valeria T.', from), 'Clase reservada', 'Registrada', from);
  return cambia(hastaTres(s, from), FILAS, (_, a, _filas, z) => a + [sofia, carla, valeria].join(DIVISOR) + z, from);
};
const usadaUna = usadas('Ya invitaste este mes. Puedes volver a invitar desde el 1 de diciembre.');
const usadasTres = (s, from) => usadas('Ya invitaste a 3 amigas este mes. Puedes volver a invitar desde el 1 de diciembre.')(conTres(s, from), from);

// ── Inicio, registered with the code of a friend whose month was used
const MOTIVO = 'Las invitaciones de noviembre ya se usaron';
const inicio = (s, from) => cambia(s, 'El código de Lucía todavía no está activo', MOTIVO, from);
const aviso = () => inicio(lee(`${PHONE}/C02j-inicio-codigo-no-activo`), 'C02j').match(/<div style="[^"]*" data-c="aviso">[\s\S]*?<\/span><\/span><\/div>/)[0];
const inicioTablet = (s, from) => cambia(s, /<div style="[^"]*" data-c="columna">(?=<div style="[^"]*" data-c="tarjeta-principal">)/, (m) => m + aviso(), from);

const NUEVOS = [
  [`${PHONE}/C16m-invita-hasta-tres-amigas`, `${PHONE}/C16b-invita-sin-invitadas`, 'C16m · Invita a una amiga · hasta 3 amigas por mes', hastaTres],
  [`${PHONE}/C16u-invitacion-del-mes-usada`, `${PHONE}/C16h2-invita-inactivo-con-invitadas`, 'C16u · Invita a una amiga · la invitación del mes ya se usó', usadaUna],
  [`${PHONE}/C16u2-invitaciones-del-mes-usadas`, `${PHONE}/C16h2-invita-inactivo-con-invitadas`, 'C16u2 · Invita a una amiga · las 3 invitaciones del mes ya se usaron', usadasTres],
  [`${PHONE}/C02j2-inicio-invitaciones-usadas`, `${PHONE}/C02j-inicio-codigo-no-activo`, 'C02j2 · Inicio · sin clase gratis: las invitaciones del mes ya se usaron', inicio],
  [`${TABLET}/16Tm-invita-hasta-tres-amigas`, `${TABLET}/16T Mis Referidos (Tablet)`, '16Tm · Invita a una amiga · hasta 3 amigas por mes', hastaTres],
  [`${TABLET}/16Tu-invitacion-del-mes-usada`, `${TABLET}/16Th2-invita-inactivo-con-invitadas`, '16Tu · Invita a una amiga · la invitación del mes ya se usó', usadaUna],
  [`${TABLET}/16Tu2-invitaciones-del-mes-usadas`, `${TABLET}/16Th2-invita-inactivo-con-invitadas`, '16Tu2 · Invita a una amiga · las 3 invitaciones del mes ya se usaron', usadasTres],
  [`${TABLET}/02Tj2-inicio-invitaciones-usadas`, `${TABLET}/02Tb-inicio-sin-plan`, '02Tj2 · Inicio · sin clase gratis: las invitaciones del mes ya se usaron', inicioTablet],
];

// ── Boards that only change a sentence
const FRASES = [
  [`${PHONE}/C16g-compartir-enlace`, 'con mi código GILIAN: tu primera clase es gratis. ', 'con mi código GILIAN. '],
  [`${PHONE}/CW01b-invitacion-android`, 'con mi código LUCIA: tu primera clase es gratis.', 'con mi código LUCIA.'],
  [`${PHONE}/C01b8-codigo-copiado-de-una-amiga`, 'Usa su código y tu primera clase es gratis.', 'Usa su código al crear tu cuenta.'],
  ...[`${PHONE}/C28-como-funciona-el-estudio`, `${PHONE}/C28b-como-funciona-el-estudio-invitada`, `${TABLET}/28T-como-funciona-el-estudio`, `${TABLET}/28Tb-como-funciona-el-estudio-invitada`].map((id) => [id, 'Una amiga al mes: clase de regalo.', 'Con un plan, una amiga por mes.']),
];

// ── Web, «Reglas del estudio»: the number is a field, right after the days a Client can book ahead
const CAMPO = 'Amigas que cada clienta puede invitar por mes';
const DIAS = /<label (?:(?!<\/label>)[\s\S])*Días adelante que una clienta puede reservar(?:(?!<\/label>)[\s\S])*<\/label>/;
const ALTO = { form: { '': 117, '-cel': 95 }, error: { '': 141, '-cel': 120 }, lee: { '': 0, '-cel': 25 } };
const crece = (s, mas, from) => {
  const [, h] = s.match(/"\$preview":\{"width":\d+,"height":(\d+)\}/).map(Number);
  const r = cambia(s, `"height":${h}}`, `"height":${h + mas}}`, from);
  return cambia(r, new RegExp(`(<div style="width:\\d+px;height:)${h}(px;[^"]*" data-c="pantalla")`), (_, a, b) => `${a}${h + mas}${b}`, from);
};
const sinFija = (s, from) => cambia(s, '\u00a0· 1 invitación al mes', '', from);
const conCampo = (s, from) => {
  const conError = from.includes('-errores');
  const ayuda = 'Contando hoy. Las apps solo dejan reservar dentro de esos días.';
  return cambia(s, DIAS, (dias) => {
    let c = cambia(dias, 'Días adelante que una clienta puede reservar', CAMPO, from);
    c = cambia(c, ayuda, 'Cada una toma una clase gratis.', from);
    c = conError ? cambia(cambia(c, '>45<', '>12<', from), 'Entre 1 y 30 días.', 'Entre 1 y 10 amigas.', from) : cambia(c, />\d+</, '>1<', from);
    return dias + c;
  }, from);
};
const FILA = /<div style="[^"]*"><span style="[^"]*">Días adelante que una clienta puede reservar<\/span><span style="[^"]*">7 días<\/span><\/div><div style="height:1px[^"]*"><\/div>/;
const conFila = (s, from) => cambia(s, FILA, (f) => f + cambia(cambia(f, 'Días adelante que una clienta puede reservar', CAMPO, from), '7 días', '1 amiga', from), from);

// The «Guardado» boards are one screen high, with their notice over it.
const web = [];
for (const x of ['', '-cel']) {
  for (const v of ['', '-guardado', '-guardar-error', '-conflicto', '-sin-tope', '-errores']) web.push([`web/RW-ajustes-reglas${v}${x}`, conCampo, v === '-guardado' ? 0 : ALTO[v === '-errores' ? 'error' : 'form'][x]]);
  web.push([`web/RW-ajustes-reglas-coordinadora${x}`, conFila, ALTO.lee[x]]);
}

// Every board is worked out before any is written.
const salida = [
  ...NUEVOS.map(([id, base, title, dibuja]) => [id, cambia(dibuja(lee(base), base), /<title>[^<]*<\/title>/, `<title>${title}</title>`, base)]),
  ...FRASES.map(([id, a, b]) => [id, cambia(lee(id), a, b, id)]),
  ...web.map(([id, dibuja, mas]) => [id, crece(sinFija(dibuja(lee(id), id), id), mas, id)]),
];
salida.forEach(([id, html]) => fs.writeFileSync(file(id), html));

for (const d of [PHONE, TABLET, 'web']) {
  const lienzo = path.join(dir, d, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(lienzo, 'utf8'));
  const y = Math.max(...Object.values(canvas.boards).map((b) => b.y + b.h)) + 200;
  let x = 0;
  salida.filter(([id]) => path.dirname(id) === d).forEach(([id, html]) => {
    const f = `${path.basename(id)}.dc.html`;
    const [w, h] = html.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/).slice(1).map(Number);
    if (canvas.boards[f]) return void (canvas.boards[f].h = h);
    canvas.boards[f] = { x, y, w, h, title: html.match(/<title>([^<]*)/)[1] };
    canvas.order.push(f);
    x += w + 80;
  });
  fs.writeFileSync(lienzo, `${JSON.stringify(canvas, null, 1)}\n`);
}
