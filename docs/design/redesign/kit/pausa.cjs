// Follow-up 346 (owner, 2026-12-22): the word «Congelamiento» leaves everything people read; it is a «Pausa» now.
// Words and one icon. `pausar(html, file)` rewrites the texts, titles and accessibility labels of one board and never its links or file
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
// 346, question 0 (owner, 2026-12-22): a plan held by an observed payment is not a pause, its days keep running. Only these boards.
const PAGO = [
  [/^client\/phone\/(C02n|C02n2|C04p|C12s|C19j)-/, [
    [/^Tu plan está en pausa$/, 'Tienes un pago por regularizar'],
    [/^Tu plan sigue en pausa hasta que el estudio lo confirme\.$/, 'Podrás reservar cuando el estudio lo confirme.'],
    [/^Tu plan (.+) quedó en pausa\.$/, 'Regulariza el pago de tu plan $1 para reservar.'],
    [/regularización en revisión, sigue en pausa/, 'pago regularizado, en revisión'],
    [/(· )(plan )?en pausa/, '$1pago por regularizar'],
  ]],
  [/^staff\/phone\/E-D06d/, [[/^El plan de (.+) queda en pausa\.$/, '$1 no podrá reservar hasta regularizar su pago.']]],
];
// 346, open point B (owner, 2026-12-22): two bars in a circle, instead of the snowflake and of the sun of «Mi plan». In the apps it is
// the new glyph `circlePause`, drawn with the circle of `clock`; in the web, `CirclePause` of lucide-react.
const PAUSA = '<circle cx="12" cy="12" r="8.500"/><path d="M10 9v6M14 9v6"/>';
const COPO = /M12 3v18M4\.2(00)? 7\.5/, SOL = /M12 3\.500v2M12 18\.500v2/;
const iconos = (html, file) => html.replace(/(<svg[^>]*>)([\s\S]*?)(<\/svg>)/g, (all, open, inner, close) =>
  COPO.test(inner) || (SOL.test(inner) && /^client\/(phone\/C12|tablet\/12T)/.test(file)) ? open + PAUSA + close : all);

// 346, the owner's last words (2026-12-22): the five sentences that were unclear, the clock of a payment that waits, and no label in the card of
// «Mi plan» for an observed payment: «Trimestral 36 clases» needs 214 of its 318 points and «Por regularizar» 142, so they never share a line.
const FRASES = [
  // 347, rule 47 (owner): a pause that has started says only its last day on Inicio and Reservar.
  [/^client\/phone\/(C02g|C03g|C03p)-/, [[/^Del [a-z]+ \d+(?: [a-z]+)? al (?=[a-zé]+ \d+ [a-z]+)/, 'Hasta el ']]],
  [/^client\/(phone\/C28|tablet\/28T)-/, [[/^Hasta 15 días: tu plan se alarga\.$/, 'En planes de 90 días, hasta 15 días. Tu plan se alarga.']]],
  [/^client\/phone\/C12f/, [[/^Pedir otra pausa$/, 'Volver a pedir una pausa']]],
  [/^staff\/phone\/E-D09a/, [[/recházala y pide una desde mañana/, 'recházala y dile que pida otra desde mañana']]],
  [/^staff\/phone\/E-R06a/, [[/^Tu plan está en pausa/, 'Su plan está en pausa']]],
];
// 347, case 28 (owner, 2026-12-22): the way to ask for a longer pause is one line under the pause rule of C28, with a text link of 44 points to touch.
const MAS = '<span style="font-family:\'Fira Sans\',sans-serif;font-size:14px;font-weight:400;line-height:1.4" data-c="mas-tiempo">¿Necesitas más tiempo por salud? <a style="display:inline-flex;align-items:center;min-height:44px;margin:-12px 0;color:#93615D;font-weight:600;text-decoration:none" href="#" data-c="enlace">Escríbenos</a></span>';
const REGLA = /(<span[^>]*>Hasta 15 días: tu plan se alarga\.<\/span>)/;
const piezas = (html, file) => (/^client\/(phone\/C28|tablet\/28T)-/.test(file) ? html.replace(REGLA, `$1${MAS}`)
  : /^client\/phone\/C12e/.test(file) ? html.replace(/>Activo</, '>En pausa<') // «Activo» until the first day of a pause, «En pausa» while it runs
  : /^client\/phone\/C12s/.test(file) ? html.replace(/<span style="[^"]*" data-c="etiqueta"><span[^>]*>En pausa<\/span><\/span>/, '')
  : /^staff\/phone\/E-D02d/.test(file) ? html.replace('stroke-width="2.2" stroke-linecap="round" aria-hidden="true" style="flex-shrink:0;margin-top:2px"><path d="M9 6v12M15 6v12"/>', 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;margin-top:2px"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>') : html);

const cambiar = (text, file) => {
  let t = text;
  if (VIEJA.test(t)) for (const [from, to] of TEXTOS) t = t.replace(from, to);
  for (const [boards, words] of [...GENERO, ...PAGO, ...FRASES]) if (boards.test(file)) for (const [from, to] of words) t = t.replace(from, to);
  if (VIEJA.test(t)) throw new Error(`${file}: «${t}» still says the old word`);
  return t;
};
const pausar = (html, file) => piezas(iconos(html, file), file)
  .replace(/>([^<>]+)(?=<)/g, (m, t) => { const core = t.trim(); return core ? `>${t.replace(core, () => cambiar(core, file))}` : m; })
  .replace(/\b(aria-label|title|alt|placeholder)="([^"]*)"/g, (_, k, v) => `${k}="${cambiar(v, file)}"`);

module.exports = { pausar, cambiar, PAUSA };
