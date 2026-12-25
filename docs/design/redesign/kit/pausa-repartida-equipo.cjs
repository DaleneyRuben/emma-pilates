// Follow-up 355: a health pause that a renewal left on two plans is one pause in the staff app too.
// Starts from the approved boards of follow-up 347 and changes only the lines that say so; no new piece is drawn.
// Runs once. Usage: node pausa-repartida-equipo.cjs [design folder]
const fs = require('fs');
const path = require('path');

const dir = path.join(process.argv[2] || path.join(__dirname, '../../../../design'), 'staff');
const real = (id) => {
  const [d, base] = id.split('/');
  const hay = fs.readdirSync(path.join(dir, d)).filter((f) => f === `${base}.dc.html` || f.startsWith(`${base}-`));
  if (hay.length !== 1) throw new Error(`355: ${id} names ${hay.length} boards`);
  return path.join(dir, d, hay[0]);
};
const lee = (id) => fs.readFileSync(real(id), 'utf8');
const cambia = (s, a, b, from) => {
  const n = typeof a === 'string' ? s.split(a).length - 1 : [...s.matchAll(new RegExp(a.source, 'g'))].length;
  if (n !== 1) throw new Error(`355: ${from} has ${n} times ${a}`);
  return s.replace(a, typeof b === 'function' ? b : () => b);
};

// Andrea spent her 8 classes and renewed with 12. The pause runs from Nov 25 to Dec 20 and the new plan begins inside it, on Mon Nov 30.
const TODA = 'mié 25 nov al dom 20 dic · 26 días';
const ANTES = 'mar 17 nov al dom 20 dic · 34 días';
const [OCHO, DOCE] = ['Paquete de 8 clases', 'Paquete de 12 clases'];
const DIVISOR = '<div style="height:1px;background:#DABDB8;margin:0"></div>';

// The rows of «¿Terminar la pausa hoy?» say when each plan ends; its first one is the piece.
const hoja = lee('phone/E-C23').match(/data-c="hoja"[\s\S]*?<div style="[^"]*" data-c="lista">([\s\S]*?)<\/div><div style="[^"]*" data-c="pie-de-accion"/)[1];
const primera = hoja.split(DIVISOR)[0];
const COMPLETA = 'Con la pausa completa, el jue 14 ene';
const linea = primera.match(new RegExp(`<span style="[^"]*">${COMPLETA}</span>`))[0];
const fila = (vence, ...lineas) =>
  cambia(cambia(primera, 'El plan vence el lun 21 dic', `El plan vence el ${vence}`, 'E-C23'), linea, lineas.map((x) => linea.replace(COMPLETA, x)).join(''), 'E-C23');

const detalle = (s, from) => {
  let r = cambia(s, `Del ${ANTES}`, `Del ${TODA}`, from);
  const planes = [fila('dom 29 nov', OCHO, 'Antes, el vie 4 dic'), fila('mar 19 ene', DOCE, 'Antes, el mar 29 dic')].join(DIVISOR);
  r = cambia(r, /(?<=<div style="[^"]*" data-c="datos">)<div [^>]*><span[^>]*>Vence<\/span><span[^>]*>[^<]*<\/span><\/div>/, planes, from);
  return cambia(r, /<a [^>]*data-c="boton-solido"[^>]*><span[^>]*>Cambiar pausa<\/span><\/a>/, '', from);
};
const terminar = (s, from) => {
  const i = s.indexOf('data-c="hoja"');
  const filas = [fila('dom 29 nov', OCHO), fila('mar 29 dic', DOCE, 'Con la pausa completa, el mar 19 ene')].join(DIVISOR);
  return detalle(s.slice(0, i), from) + cambia(s.slice(i), primera, filas, from);
};
// Her first plan has no classes left, and under it the one she bought.
const proximo = `<div style="height:1px;background:#C8A09D;margin-top:8px"></div><span style="font-family:'Fira Sans',sans-serif;font-size:14px;font-weight:400;line-height:1.4;margin-top:6px">Próximo plan ya pagado: ${DOCE}, desde el lun 30 nov.</span>`;
const ficha = (s, from) => {
  let r = cambia(s, `>${DOCE}<`, `>${OCHO}<`, from);
  r = cambia(r, '>9</span>', '>0</span>', from);
  r = cambia(r, 'Vence el jue 14 ene</span>', `Vence el dom 29 nov</span>${proximo}`, from);
  // Only the tablet's board is drawn right after giving it, with its notice.
  return from.startsWith('tablet/') ? cambia(r, /<div [^>]*data-c="aviso-breve"[\s\S]*?<\/a><\/div>/, '', from) : r;
};
const lista = (s, from) => cambia(s, />mar 17 nov al dom 20 dic · 34 días</, `>${TODA}<`, from);

const NUEVOS = [
  ['phone/E-C20e', 'phone/E-C20a', 'C20e · Ficha · una pausa por salud en dos planes', ficha],
  ['phone/E-C21c', 'phone/E-C21', 'C21c · Pausa por salud · en dos planes', detalle],
  ['phone/E-C23f', 'phone/E-C23', 'C23f · ¿Terminar la pausa hoy? · en dos planes', terminar],
  ['phone/E-D45a', 'phone/E-D45', 'D45a · Pausas · una por salud en dos planes', lista],
  ['tablet/E-C20eT-ficha-pausa-en-dos-planes', 'tablet/E-C20T', 'C20eT · Ficha · una pausa por salud en dos planes', ficha],
  ['tablet/E-C21cT-pausa-por-salud-en-dos-planes', 'tablet/E-C21T', 'C21cT · Pausa por salud · en dos planes', detalle],
  ['tablet/E-C23fT-terminar-la-pausa-en-dos-planes', 'tablet/E-C23T', 'C23fT · ¿Terminar la pausa hoy? · en dos planes', terminar],
  ['tablet/E-D45aT-pausas-una-en-dos-planes', 'tablet/E-D45T', 'D45aT · Pausas · una por salud en dos planes', (s, from) => detalle(lista(s, from), from)],
];

for (const d of ['phone', 'tablet']) {
  const file = path.join(dir, d, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(file, 'utf8'));
  const y = Math.max(...Object.values(canvas.boards).map((b) => b.y + b.h)) + 200;
  NUEVOS.filter(([id]) => id.startsWith(`${d}/`)).forEach(([id, base, title, dibuja], i) => {
    const f = `${id.split('/')[1]}.dc.html`;
    const html = cambia(dibuja(lee(base), base), /<title>[^<]*<\/title>/, `<title>${title}</title>`, base);
    const [w, h] = html.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/).slice(1).map(Number);
    fs.writeFileSync(path.join(dir, d, f), html);
    canvas.boards[f] = { x: i * (w + 80), y, w, h, title };
    canvas.order.push(f);
  });
  fs.writeFileSync(file, `${JSON.stringify(canvas, null, 1)}\n`);
}
