// Follow-up 354: a health pause that a renewal left on two plans is one pause in the client's file.
// Starts from the approved boards of follow-up 347 and changes only the lines that say so; no new piece is drawn.
// Runs once. Usage: node pausa-repartida.cjs [design folder]
const fs = require('fs');
const path = require('path');

const dir = path.join(process.argv[2] || path.join(__dirname, '../../../../design'), 'web');
const lee = (name) => fs.readFileSync(path.join(dir, `${name}.dc.html`), 'utf8');
const cambia = (s, a, b, from) => {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(`354: ${from} has ${n} times ${a}`);
  return s.split(a).join(b);
};
// The whole element that opens at `desde`, with everything in it.
const pieza = (s, desde, from) => {
  const etiqueta = desde < 0 ? null : s.slice(desde).match(/^<(\w+)/)[1];
  let hondo = 0;
  for (const t of etiqueta ? s.slice(desde).matchAll(new RegExp(`<${etiqueta}\\b|</${etiqueta}>`, 'g')) : []) {
    hondo += t[0].startsWith('</') ? -1 : 1;
    if (hondo === 0) return s.slice(desde, desde + t.index + t[0].length);
  }
  throw new Error(`354: ${from} has a piece missing`);
};
const boton = (s, texto, from) => pieza(s, s.lastIndexOf('<a ', s.indexOf(`>${texto}<`)), from);
const fila = (s, texto, from) => pieza(s, s.lastIndexOf('<div style="display:flex;align-items:center;gap:10px;padding:10px 16px', s.indexOf(`>${texto}<`)), from);

// Mariana spent her 8 classes and renewed with 12. The pause runs from Nov 25 to Dec 20 and the new plan begins inside it, on Mon Nov 30: thirty days
// to Tue Dec 29, and the twenty-one it is paused. The one still to start runs from Dec 1, and that plan begins on Thu Dec 3.
const EN_CURSO = { fin: 'dom 29 nov', empieza: 'lun 30 nov', antes: 'mar 29 dic', vence: 'mar 19 ene' };
const FUTURA = { fin: 'mié 2 dic', empieza: 'jue 3 dic', antes: 'vie 1 ene', vence: 'mar 19 ene' };

// Her plan has no classes left and the next one is bought; the block says the end of the plan the pause reaches.
const ficha = (s, from, { vencia, arco }, o) => {
  let r = cambia(s, `>${vencia} (antes vie 4 dic)<`, `>${o.vence} (antes ${o.antes})<`, from);
  r = cambia(r, `Vigencia jue 5 nov – ${vencia}`, `Vigencia jue 5 nov – ${o.fin}`, from);
  r = cambia(r, `stroke-dasharray="${arco} 194.8"`, 'stroke-dasharray="0.0 194.8"', from);
  r = r.replace(/aria-label="\d de 8"/, 'aria-label="0 de 8"').replace(/(font-size:26px;font-weight:600;line-height:1;">)\d(?=<\/span><span[^>]*>de 8<)/, '$10');
  r = r.replace(/<span style="[^"]*">Más 1 clase extra[^<]*<\/span>/, '');
  if (!from.endsWith('-cel')) r = cambia(r.replace(/(?<=>8 clases\s·\s)le quedan \d de 8 \+ 1(?=<)/, 'no le quedan clases'), `Vence ${vencia}<`, `Vence ${o.fin}<`, from);
  return cambia(r, boton(r, 'Cambiar pausa', from), '', from);
};

const lienzo = JSON.parse(fs.readFileSync(path.join(dir, 'canvas.json'), 'utf8'));
const y = Math.max(...Object.values(lienzo.boards).map((b) => b.y + b.h)) + 200;
let x = 0;
const pon = (from, to, titulo, dibujo, mas = 0) => {
  const base = lienzo.boards[`${from}.dc.html`];
  const h = base.h + mas; // the line of the next plan, on a computer
  const html = dibujo.replace(new RegExp(`(<div style="width:\\d+px;height:)${base.h}(?=px;position:relative)`), `$1${h}`).replace(new RegExp(`("\\$preview":\\{"width":\\d+,"height":)${base.h}(?=\\})`), `$1${h}`);
  const nombre = `Clientas · pausa por salud · ${titulo} · ${to.endsWith('-cel') ? 'celular' : 'laptop'}`;
  fs.writeFileSync(path.join(dir, `${to}.dc.html`), html.replace(/<title>[^<]*<\/title>/, `<title>${nombre}</title>`));
  lienzo.boards[`${to}.dc.html`] = { x, y, w: base.w, h, title: nombre };
  lienzo.order.push(`${to}.dc.html`);
  x += base.w + (to.endsWith('-cel') ? 160 : 80);
};

for (const suf of ['', '-cel']) {
  const conPlan = lee(`RW-pausa-salud-terminar-plan-siguiente${suf}`);
  // «Próximo plan», as the boards with a next plan draw it.
  const proximo = pieza(conPlan, conPlan.lastIndexOf('<div style="', conPlan.lastIndexOf('data-c="datos"', conPlan.indexOf('>Próximo plan<'))), 'plan siguiente');
  const EMPIEZA = 'empieza el jue 31 dic';

  // The plan's card and, under it, the plan that follows.
  const conProximo = (s, from, o) => {
    const tarjeta = pieza(s, s.lastIndexOf('<div style="', s.indexOf('data-c="plan"')), from);
    return cambia(s, tarjeta, tarjeta + cambia(proximo, EMPIEZA, `empieza el ${o.empieza}`, from), from);
  };

  const enCurso = `RW-pausa-salud-en-curso${suf}`;
  pon(enCurso, `RW-pausa-salud-repartida${suf}`, 'en dos planes · en pausa', conProximo(ficha(lee(enCurso), enCurso, { vencia: 'mié 30 dic', arco: '170.4' }, EN_CURSO), enCurso, EN_CURSO), suf ? 0 : 56);

  const from = `RW-pausa-salud-terminar-plan-siguiente${suf}`;
  // The question names both plans (R14): only the second one moves.
  let q = cambia(ficha(conPlan, from, { vencia: 'mié 30 dic', arco: '170.4' }, EN_CURSO), EMPIEZA, `empieza el ${EN_CURSO.empieza}`, from);
  const uno = fila(q, 'El plan vence el dom 6 dic', from);
  const dos = fila(q, 'Su próximo plan empieza el lun 7 dic', from);
  q = cambia(q, uno, uno.replace('dom 6 dic', EN_CURSO.fin).replace('Con la pausa completa, el mié 30 dic', '8 clases'), from);
  const linea = dos.match(/<span style="[^"]*">(?=Con la pausa)/)[0];
  q = cambia(q, dos, dos.replace('Su próximo plan empieza el lun 7 dic', `El plan vence el ${EN_CURSO.antes}`).replace(`${linea}Con la pausa completa, el jue 31 dic`, `${linea}12 clases</span>${linea}Con la pausa completa, el ${EN_CURSO.vence}`), from);
  pon(from, `RW-pausa-salud-repartida-terminar${suf}`, 'en dos planes · terminar hoy', q);

  const futura = `RW-pausa-salud-futura${suf}`;
  const r = conProximo(ficha(lee(futura), futura, { vencia: 'jue 24 dic', arco: '121.7' }, FUTURA), futura, FUTURA);
  pon(futura, `RW-pausa-salud-repartida-futura${suf}`, 'en dos planes · todavía no empieza', r, suf ? 0 : 56);
}
fs.writeFileSync(path.join(dir, 'canvas.json'), `${JSON.stringify(lienzo, null, 1)}\n`);
