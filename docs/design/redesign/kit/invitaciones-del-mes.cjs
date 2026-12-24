// Follow-up 356: a free class is promised only while the month has one left, and the studio sets how many each Client gives.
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

// ── «Invita a una amiga»: she always shares; what the month limits is the free classes she gives.
const PASOS = [
  ['2. Tu amiga toma una clase gratis.', '2. Tu amiga lo usa al crear su cuenta.'],
  ['3. Si compra su primer plan, tú ganas una clase.', '3. Si compra su primer plan, puedes ganar una clase.'],
];
const HOY = 'Puedes invitar a una amiga por mes.';
const LIBRE = 'Este mes regalas 1 clase gratis.';
const SIN_PLAN = 'Con un plan, regalas 1 clase gratis por mes.';
const conPasos = (s, linea, from) => [...PASOS, [HOY, linea]].reduce((r, [a, b]) => cambia(r, `>${a}<`, `>${b}<`, from), s);

// Every board that draws «Cómo funciona», by what it is: a code with a paid plan or without one.
const tableros = (d) => fs.readdirSync(path.join(dir, d)).filter((f) => f.endsWith('.dc.html')).map((f) => `${d}/${f.slice(0, -'.dc.html'.length)}`);
const pantallas = [PHONE, TABLET].flatMap(tableros).filter((id) => lee(id).includes(HOY));
const sinPlan = (id) => /\/(C16h2?|16Th2?)-/.test(id);

const DIVISOR = '<div style="height:1px;background:#DABDB8;margin:0"></div>';
const LISTA = /<div style="[^"]*" data-c="invitadas">[\s\S]*?<\/div>(?=<\/div>(?:<\/div><\/div>)?<div style="position:absolute;left:0;right:0;bottom:0;height:126px)/;
const VACIA = /<div style="[^"]*"[^>]*><span style="[^"]*">Aún no invitaste a nadie\.<\/span><\/div>/;
const [, abre, filas] = lee(`${TABLET}/16Ts-invita-con-invitadas`).match(LISTA)[0].match(/^(<div [^>]*>)([\s\S]*)<\/div>$/);
const [sofia, carla, paola] = filas.split(DIVISOR);
const valeria = ['>C<|>V<', 'Carla M.|Valeria T.', 'Clase reservada|Registrada'].reduce((r, x) => cambia(r, ...x.split('|'), '16Ts'), carla);
const con = (linea, ...lista) => (s, from) => {
  const r = conPasos(s, linea, from);
  return lista.length === 0 ? r : cambia(r, VACIA, `${abre}${lista.join(DIVISOR)}</div>`, from);
};
const tres = con('Este mes regalas 3 clases gratis.');
const dadaUna = con('Ya regalaste tu clase gratis de este mes. Puedes seguir invitando.', carla, paola);
const dadasTres = con('Ya regalaste tus 3 clases gratis de este mes. Puedes seguir invitando.', sofia, carla, valeria);

// ── Inicio of a friend who registered when the month's free classes were already given
const MOTIVO = 'Las clases gratis de noviembre ya se dieron';
const inicio = (s, from) => cambia(s, 'El código de Lucía todavía no está activo', MOTIVO, from);
const aviso = () => inicio(lee(`${PHONE}/C02j-inicio-codigo-no-activo`), 'C02j').match(/<div style="[^"]*" data-c="aviso">[\s\S]*?<\/span><\/span><\/div>/)[0];
const inicioTablet = (s, from) => cambia(s, /<div style="[^"]*" data-c="columna">(?=<div style="[^"]*" data-c="tarjeta-principal">)/, (m) => m + aviso(), from);

const [C16B, T16] = [`${PHONE}/C16b-invita-sin-invitadas`, `${TABLET}/16T Mis Referidos (Tablet)`];
const NUEVOS = [
  [`${PHONE}/C16m-regala-tres-clases`, C16B, 'C16m · Invita a una amiga · 3 clases gratis por mes', tres],
  [`${PHONE}/C16u-clase-del-mes-regalada`, C16B, 'C16u · Invita a una amiga · ya regaló la clase gratis del mes', dadaUna],
  [`${PHONE}/C16u2-clases-del-mes-regaladas`, C16B, 'C16u2 · Invita a una amiga · ya regaló las 3 clases gratis del mes', dadasTres],
  [`${PHONE}/C02j2-inicio-clases-gratis-dadas`, `${PHONE}/C02j-inicio-codigo-no-activo`, 'C02j2 · Inicio · sin clase gratis: las del mes ya se dieron', inicio],
  [`${TABLET}/16Tm-regala-tres-clases`, T16, '16Tm · Invita a una amiga · 3 clases gratis por mes', tres],
  [`${TABLET}/16Tu-clase-del-mes-regalada`, T16, '16Tu · Invita a una amiga · ya regaló la clase gratis del mes', dadaUna],
  [`${TABLET}/16Tu2-clases-del-mes-regaladas`, T16, '16Tu2 · Invita a una amiga · ya regaló las 3 clases gratis del mes', dadasTres],
  [`${TABLET}/02Tj2-inicio-clases-gratis-dadas`, `${TABLET}/02Tb-inicio-sin-plan`, '02Tj2 · Inicio · sin clase gratis: las del mes ya se dieron', inicioTablet],
];

// ── Boards that only change a sentence
const FRASES = [
  [`${PHONE}/C16g-compartir-enlace`, 'con mi código GILIAN: tu primera clase es gratis. ', 'con mi código GILIAN. '],
  [`${PHONE}/CW01b-invitacion-android`, 'con mi código LUCIA: tu primera clase es gratis.', 'con mi código LUCIA.'],
  [`${PHONE}/C01b8-codigo-copiado-de-una-amiga`, 'Usa su código y tu primera clase es gratis.', 'Usa su código al crear tu cuenta.'],
  ...[`${PHONE}/C28-como-funciona-el-estudio`, `${PHONE}/C28b-como-funciona-el-estudio-invitada`, `${TABLET}/28T-como-funciona-el-estudio`, `${TABLET}/28Tb-como-funciona-el-estudio-invitada`].map((id) => [id, 'Una amiga al mes: clase de regalo.', SIN_PLAN]),
];

// ── Web, «Reglas del estudio»: the number is a field, right after the days a Client can book ahead
const CAMPO = 'Clases gratis que cada clienta puede regalar por mes';
const DIAS = /<label (?:(?!<\/label>)[\s\S])*Días adelante que una clienta puede reservar(?:(?!<\/label>)[\s\S])*<\/label>/;
const ALTO = { form: { '': 117, '-cel': 76 }, error: { '': 141, '-cel': 101 }, lee: { '': 0, '-cel': 44 } };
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
    c = cambia(c, ayuda, 'Una por amiga.', from);
    c = conError ? cambia(cambia(c, '>45<', '>12<', from), 'Entre 1 y 30 días.', 'Entre 1 y 10 clases.', from) : cambia(c, />\d+</, '>1<', from);
    return dias + c;
  }, from);
};
const FILA = /<div style="[^"]*"><span style="[^"]*">Días adelante que una clienta puede reservar<\/span><span style="[^"]*">7 días<\/span><\/div><div style="height:1px[^"]*"><\/div>/;
const conFila = (s, from) => cambia(s, FILA, (f) => f + cambia(cambia(f, 'Días adelante que una clienta puede reservar', CAMPO, from), '7 días', '1\u00a0clase', from), from);

// The «Guardado» boards are one screen high, with their notice over it.
const web = [];
for (const x of ['', '-cel']) {
  for (const v of ['', '-guardado', '-guardar-error', '-conflicto', '-sin-tope', '-errores']) web.push([`web/RW-ajustes-reglas${v}${x}`, conCampo, v === '-guardado' ? 0 : ALTO[v === '-errores' ? 'error' : 'form'][x]]);
  web.push([`web/RW-ajustes-reglas-coordinadora${x}`, conFila, ALTO.lee[x]]);
}

// Every board is worked out before any is written.
const salida = [
  ...NUEVOS.map(([id, base, title, dibuja]) => [id, cambia(dibuja(lee(base), base), /<title>[^<]*<\/title>/, `<title>${title}</title>`, base)]),
  ...pantallas.map((id) => {
    const frase = FRASES.find(([otra]) => otra === id);
    return [id, conPasos(frase ? cambia(lee(id), frase[1], frase[2], id) : lee(id), sinPlan(id) ? SIN_PLAN : LIBRE, id)];
  }),
  ...FRASES.filter(([id]) => !pantallas.includes(id)).map(([id, a, b]) => [id, cambia(lee(id), a, b, id)]),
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
