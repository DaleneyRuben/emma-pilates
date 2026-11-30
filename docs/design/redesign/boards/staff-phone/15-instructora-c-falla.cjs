// «Reportar una falla» from the class's list: a type tracked by unit (Reformer, Silla) or by quantity (Balones), what the
// disabled «Enviar reporte» still needs, the send failures, the branch without equipment, the load failure and the thanks.
// Copy: apps/staff-mobile/src/trainer/report-fault-screen.tsx and report-fault-pieces.tsx. It is a task route: no tab bar.
// Sample: the 08:00 Mat Pilates class at Achumani; Reformer N.º 1–4 (N.º 4 out of service), one Silla, 11 Balones in use.
const K = require('./15-instructora-0-piezas.cjs');

const { P, S, C, RADIO, h, tx, X, I, aviso, falla } = K;
const board = X.board('Instructora · reportar una falla');
const BACK = 'Mat Pilates · 08:00';

// --- pieces built here (the kit has no tile grid nor stepper) -------------------------------------------------------------------------
const TIPOS = ['Reformer', 'Mat', 'Silla', 'Balones'];
const cardStyle = 'padding:16px;display:flex;flex-direction:column;gap:10px';
// BackBar: the class it came from, the title and the branch whose equipment it lists.
const cabeza = (back = BACK, branch = 'Achumani') => P.title('Reportar una falla', { back, href: I.asistencia, sub: `Equipos de la sucursal ${branch}` });
const tipos = (on) => P.card([tx('etiqueta', '¿Qué equipo?'), P.chips(TIPOS, on, true)], cardStyle);
// UnitTiles: «N.º n» tiles, selected = rosa profundo fill; an out-of-service unit says so inside its tile.
const tile = (n, o = {}) => h('a', { style: `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:72px;min-height:${o.out ? 62 : 44}px;padding:4px;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;text-align:center;${o.on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r400}`}`, href: '#', 'data-sel': o.on ? '1' : undefined, 'aria-label': o.out ? `Reformer ${n}, fuera de servicio` : undefined },
  tx('titulo-fila', `N.º ${n}`), o.out && tx('pastilla', 'fuera de servicio'));
const unidades = (tiles, only) => P.card([tx('etiqueta', 'Número del equipo'), h('div', 'display:flex;flex-wrap:wrap;align-items:center;gap:8px', tiles), only && tx('secundario', 'Es el único de esta sucursal.')], cardStyle);
const reformers = (chosen) => unidades([1, 2, 3, 4].map((n) => tile(n, { on: n === chosen, out: n === 4 })));
const que = (value, hint = 'Ej.: el resorte rojo se soltó') => P.card(S.field({ label: '¿Qué pasó?', area: true, value, hint, focus: false }), 'padding:16px');
const fuera = (on) => P.card([h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'No se puede usar'), tx('secundario', 'Nadie debería usarlo hasta que lo arreglen.')), X.interruptor(on, 'No se puede usar')], 'padding:12px 14px 12px 16px;display:flex;align-items:center;gap:12px');
// DamageCounter: how many are usable, the question, and the stepper (square buttons; an unavailable one takes the 50 ground).
const paso = (symbol, label, off) => h('a', { style: `display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;color:${C.r600};${off ? `background:${C.r50};border:1.5px solid ${C.r400}` : `background:${C.blanco};border:1.5px solid ${C.r600}`}`, href: '#', 'aria-label': label, 'aria-disabled': off ? 'true' : undefined }, tx('boton', symbol));
const contador = (usable, n) => P.card([tx('titulo-fila', `Hay ${usable} que se pueden usar`), tx('cuerpo', '¿Cuántos se dañaron?'),
  h('div', 'display:flex;align-items:center;gap:20px', paso('−', 'Uno menos', n <= 1), tx('cifra-grande', String(n), 'min-width:40px;text-align:center', { attrs: { 'aria-label': `${n} dañados` } }), paso('+', 'Uno más', n >= usable))], cardStyle);
const ninguno = () => P.card(tx('cuerpo', 'No hay ninguno que se pueda usar: ya están todos reportados.'), cardStyle);
// The end of the form (the code's footer): its notice, what is still missing, and «Enviar reporte».
const enviar = (o) => [o.notice && aviso(o.notice), o.missing && tx('secundario', o.missing, 'text-align:center'), P.btn('Enviar reporte', o.missing ? { kind: 'off' } : { href: 'E-I13.dc.html' })];
// A long form keeps only the top-right blob of the ground, so its small text near the bottom stays on near-white (rule 7).
const FORM_BG = `background-color:${C.r50};background-image:radial-gradient(242px 169px at 100% 0,rgba(231,204,191,.95),rgba(231,204,191,0) 72%);`;
const form = (cards, end) => X.screen({ deco: 'none', bg: FORM_BG, gap: 10, body: [cabeza(), ...cards, ...enviar(end)] });

// --- per unit ---------------------------------------------------------------------------------------------------------------------------
const unidad = form([tipos(0), reformers(3), que(), fuera(false)], { missing: 'Para enviarlo, cuenta qué pasó.' });
const nada = form([tipos(0), reformers(), que(), fuera(false)], { missing: 'Para enviarlo, elige el número y cuenta qué pasó.' });
const sinNumero = form([tipos(0), reformers(), que('El resorte rojo se soltó en la clase de las 08:00.'), fuera(false)], { missing: 'Para enviarlo, elige el número del Reformer.' });
// FIX-076: a type with a single unit comes with it chosen, and says it is the only one.
const unica = form([tipos(2), unidades([tile(1, { on: true })], true), que(), fuera(false)], { missing: 'Para enviarlo, cuenta qué pasó.' });

// --- by quantity ------------------------------------------------------------------------------------------------------------------------
const qHint = 'Ej.: uno se pinchó';
const cantidad = form([tipos(3), contador(11, 2), que('Dos se pincharon en la clase de las 08:00.', qHint)], {});
// The send failed (either kind of type): NoticeRow above the button, which stays available to try again.
const fallo = form([tipos(3), contador(11, 2), que('Dos se pincharon en la clase de las 08:00.', qHint)], { notice: 'No pudimos enviar el reporte. Inténtalo de nuevo.' });
const agotados = form([tipos(3), ninguno(), que('', qHint)], { missing: 'No hay ninguno que se pueda usar.' });
// 409: someone reported meanwhile; the list is read again (1 usable now) and the counter comes back clamped to it.
const conflicto = form([tipos(3), contador(1, 1), que('Dos se pincharon en la clase de las 08:00.', qHint)], { notice: 'Solo hay 1 que se pueden usar.' });

// --- the branch, the load, the thanks ---------------------------------------------------------------------------------------------------
// A class at Norte, whose equipment administration has not loaded yet.
const sinEquipos = X.screen({ deco: 'none', gap: 12, body: [cabeza('Mat Pilates · 10:00', 'Norte'), P.card(S.empty({ fig: 'side.png', title: 'Sin equipos registrados', text: 'Administración todavía no cargó los equipos de esta sucursal.' }), 'padding:0 16px 4px')] });
const errorCarga = X.screen({ deco: 'none', gap: 12, body: [cabeza(), falla('No pudimos cargar los equipos.')] });
// StateScreen «card» in the middle of the space under a header that keeps only the way back.
const gracias = (text) => X.screen({ deco: 'none', gap: 12, body: [h('div', { style: 'display:flex', 'data-c': 'encabezado' }, X.volver(BACK, I.asistencia)), h('div', 'flex:1'),
  P.card([h('span', `width:56px;height:56px;border-radius:28px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, K.icon('check', 28)), tx('titulo-bloque', 'Gracias por avisar'), tx('cuerpo', text), h('div', 'align-self:stretch;margin-top:6px', P.btn('Volver a la lista', { href: I.asistencia }))],
    'display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 18px 18px;text-align:center'), h('div', 'flex:1')] });

module.exports = [
  board(I.falla, 'I10 · Reportar una falla · por unidad, falta contar qué pasó', unidad),
  board('E-I10a.dc.html', 'I10a · Reportar una falla · por unidad, nada elegido', nada, ['EP-A-30']),
  board('E-I10b.dc.html', 'I10b · Reportar una falla · descrita, sin número', sinNumero, ['EP-A-31']),
  board('E-I10c.dc.html', 'I10c · Reportar una falla · el único equipo de su tipo, ya elegido', unica, ['EP-A-32']),
  board('E-I10d.dc.html', 'I10d · Reportar una falla · no se pudo enviar (igual por unidad)', fallo, ['EP-A-34']),
  board('E-I11.dc.html', 'I11 · Reportar una falla · por cantidad', cantidad),
  board('E-I11a.dc.html', 'I11a · Reportar una falla · por cantidad, ninguno utilizable', agotados, ['EP-A-33']),
  board('E-I11b.dc.html', 'I11b · Reportar una falla · por cantidad, más dañados que utilizables', conflicto, ['EP-A-35']),
  board('E-I12.dc.html', 'I12 · Reportar una falla · sucursal sin equipos', sinEquipos),
  board('E-I12a.dc.html', 'I12a · Reportar una falla · no se pudieron cargar los equipos', errorCarga, ['EP-A-37']),
  board('E-I13.dc.html', 'I13 · Reportar una falla · enviado (por unidad)', gracias('Administración ya puede ver la falla del Reformer 3 y lo marcará cuando esté resuelto.')),
  board('E-I13a.dc.html', 'I13a · Reportar una falla · enviado (por cantidad)', gracias('Administración ya puede ver el daño de Balones (2) y lo marcará cuando esté resuelto.'), ['EP-A-36']),
];
