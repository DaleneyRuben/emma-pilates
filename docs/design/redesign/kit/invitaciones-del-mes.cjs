// Follow-up 356: a free class is promised only while the month has one left, and the studio sets how many each Client gives.
// Starts from the approved boards and changes only the lines that say so. «Invita a una amiga» itself is drawn again apart.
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

const SIN_PLAN = 'Con un plan, regalas 1 clase gratis por mes.';

// ── Boards that only change a sentence
const FRASES = [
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
  ...FRASES.map(([id, a, b]) => [id, cambia(lee(id), a, b, id)]),
  ...web.map(([id, dibuja, mas]) => [id, crece(sinFija(dibuja(lee(id), id), id), mas, id)]),
];
salida.forEach(([id, html]) => fs.writeFileSync(file(id), html));

// Only the height of a board can change here: none is new.
for (const d of [PHONE, TABLET, 'web']) {
  const lienzo = path.join(dir, d, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(lienzo, 'utf8'));
  for (const [id, html] of salida.filter(([one]) => path.dirname(one) === d)) {
    canvas.boards[`${path.basename(id)}.dc.html`].h = Number(html.match(/"\$preview":\{"width":\d+,"height":(\d+)\}/)[1]);
  }
  fs.writeFileSync(lienzo, `${JSON.stringify(canvas, null, 1)}\n`);
}
