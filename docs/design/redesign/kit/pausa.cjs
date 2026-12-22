// Follow-up 346 (owner, 2026-12-22): the word «Congelamiento» leaves everything people read; it is a «Pausa» now.
// Words only. `pausar(html, file)` rewrites the texts, titles and accessibility labels of one board and never its links or file
// names, which keep «congelar». It throws when a text with the old word is left, so a new board cannot bring it back.
const VIEJA = /congel/i;

// In order: the whole sentence first, the loose word last. Masculine words that agree with the old noun change with it.
const TEXTOS = [
  // Client app
  [/Pedir otro congelamiento/g, 'Pedir otra pausa'],
  [/Ya pediste un congelamiento/g, 'Ya pediste una pausa'],
  [/el congelamiento tiene que terminar/g, 'la pausa tiene que terminar'],
  [/Ver mi congelamiento/g, 'Ver mi pausa'],
  [/Días congelados/g, 'Días en pausa'],
  [/días congelados/g, 'días en pausa'],
  [/día congelado/g, 'día en pausa'],
  [/Congela tu plan/g, 'Pausa tu plan'],
  [/Congelable/g, 'Se puede pausar'],
  [/está congelado en esa fecha/g, 'está en pausa ese día'],
  [/está congelado/g, 'está en pausa'],
  [/congelamiento en revisión, abierto/g, 'pausa en revisión, abierta'],
  // Staff app and web
  [/otro congelamiento/g, 'otra pausa'],
  [/su congelamiento/g, 'su pausa'],
  [/pedidos de congelamiento/g, 'pedidos de pausa'],
  [/un congelamiento retirado/g, 'una pausa retirada'],
  [/un congelamiento/g, 'una pausa'],
  [/no se pudo cargar el congelamiento/g, 'no se pudo cargar la pausa'],
  [/Este congelamiento ya fue decidido/g, 'Esta pausa ya fue decidida'],
  [/El congelamiento ya empezó\. Recházalo y pide uno/g, 'La pausa ya empezó. Recházala y pide una'],
  [/Congelamiento de ([^·<]+?) aprobado/g, 'Pausa de $1 aprobada'],
  [/Congelamiento de ([^·<]+?) rechazado/g, 'Pausa de $1 rechazada'],
  [/Congelamiento de ([^·<]+?) retirado/g, 'Pausa de $1 retirada'],
  [/ongelamiento( aprobado de un solo día)/g, 'ongelamiento aprobada de un solo día'],
  [/([Cc])ongelamiento · ya fue (decidid|aprobad|rechazad)o/g, '$1ongelamiento · ya fue $2a'],
  [/([Cc])ongelamiento · (aprobad|rechazad|retirad)o/g, '$1ongelamiento · $2a'],
  [/([Cc])ongelamiento (no )?(aprobad|rechazad|pedid)o/g, '$1ongelamiento $2$3a'],
  [/\b([Ee])l congelamiento/g, (_, e) => (e === 'E' ? 'La pausa' : 'la pausa')],
  [/\blos congelamientos/g, 'las pausas'],
  [/congelamientos decididos/g, 'pausas decididas'],
  [/Congelamientos/g, 'Pausas'], [/congelamientos/g, 'pausas'],
  [/Congelamiento/g, 'Pausa'], [/congelamiento/g, 'pausa'],
  // The verb and the state
  [/Congelar/g, 'Pausar'], [/congelar/g, 'pausar'],
  [/Congelad[oa]/g, 'En pausa'], [/congelad[oa]/g, 'en pausa'],
];
// Words of the freeze that do not carry it, only on the boards that are about one.
const GENERO = [
  [/^client\/phone\/C12(d|g2)/, [[/^Aprobado$/, 'Aprobada']]],
  [/^client\/phone\/C12f/, [[/^No aprobado$/, 'No aprobada']]],
  [/^client\/phone\/C12c2/, [[/Podrás pedir otro después/, 'Podrás pedir otra después']]],
  [/^staff\/phone\/E-C09\./, [[/^Aprobado$/, 'Aprobada']]],
  [/^staff\/(phone|tablet)\/E-D09b/, [[/^Aprobado por/, 'Aprobada por'], [/^Rechazado por/, 'Rechazada por']]],
  [/^staff\/phone\/E-D09a/, [[/recházalo y pide uno/, 'recházala y pide una']]],
  [/^staff\/phone\/E-F07a/, [[/y retirado por la clienta/, 'y una pausa retirada por la clienta'], [/retirado por la clienta/, 'retirada por la clienta']]],
];

const cambiar = (text, file) => {
  let t = text;
  if (VIEJA.test(t)) for (const [from, to] of TEXTOS) t = t.replace(from, to);
  for (const [boards, words] of GENERO) if (boards.test(file)) for (const [from, to] of words) t = t.replace(from, to);
  if (VIEJA.test(t)) throw new Error(`${file}: «${t}» still says the old word`);
  return t;
};
const pausar = (html, file) => html
  .replace(/>([^<>]+)(?=<)/g, (m, t) => { const core = t.trim(); return core ? `>${t.replace(core, () => cambiar(core, file))}` : m; })
  .replace(/\b(aria-label|title|alt|placeholder)="([^"]*)"/g, (_, k, v) => `${k}="${cambiar(v, file)}"`);

module.exports = { pausar, cambiar };
