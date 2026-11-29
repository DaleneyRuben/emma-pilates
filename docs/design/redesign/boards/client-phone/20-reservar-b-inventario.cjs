// Reservar: the inventory states that had no board (docs/design/missing-boards-2026-11.md, «Reservar…», rows 1–11 → CP-B-1…11).
const K = require('./20-reservar-0-piezas.cjs');
const A = require('./20-reservar-a-estados.cjs');
const { P, page, list, cls } = K;
const board = K.board('Reservar · estados del inventario');
const HOY = 'Viernes 27 de noviembre';

// 1 · One branch: a fixed line with the pin, no arrow, not tappable (browse-filters.tsx, BranchLine).
const unaSucursal = page({ fixed: true, body: list(HOY, '4 clases') });
// 2 · Frozen days in the strip while a bookable day is chosen: locks on those days and the legend under the strip (FrozenLegend).
const leyenda = page({ days: { on: 27, locks: [1, 2, 3] }, legend: 'Plan congelado del mar 1 al jue 3 dic', body: list(HOY, '3 clases', K.DAY.slice(0, 3)) });
// 3 · A later day picked in «Elige otra fecha»: the last cell shows its number, selected, instead of «Otra».
const otraElegida = page({ days: { other: true, picked: 9 }, week: 'Esa semana te quedan 4 clases', body: list('Miércoles 9 de diciembre', '4 clases') });
// 5–6 · Class type filter without results: today (with the next day that has it) and another day (no later day has it).
const filtroHoy = page({ chip: 1, body: A.vacio({ title: 'Hoy no hay Cadillac', text: A.OTRO, action: 'Ver todas las clases', link: 'Ver el sábado 28' }) });
const filtroSinOtroDia = page({ days: { on: 30 }, week: 'Esa semana te quedan 3 clases', chip: 1, body: A.vacio({ title: 'El lunes no hay Cadillac', text: A.OTRO, action: 'Ver todas las clases' }) });
// 7–8 · A day without classes: today offers tomorrow; the last day of the booking window has no button.
const SIN = { title: 'Este día no hay clases', text: 'Elige otro día de la semana para reservar.' };
const hoyVacio = page({ body: A.vacio({ ...SIN, action: 'Ver mañana' }) });
const ultimoVacio = page({ days: { on: 3 }, week: 'Esa semana te quedan 3 clases', body: A.vacio(SIN) });
// 9 · Frozen day whose first day back lies outside the booking window: no white button, only the link.
const congeladoSinVuelta = page({ days: { on: 27, locks: [27, 28, 29, 30, 1, 2, 3] }, body: A.congelado({ title: 'Viernes 27: plan congelado', text: 'Pediste congelar tu plan del vie 27 nov al dom 6 dic. Tu plan ahora vence el sáb 6 mar.' }) });
// 10 · No weekly cap, no plan, or the week used with an extra class left: the notice line is absent.
const sinAviso = page({ week: null, body: list(HOY, '4 clases') });
// 4 and 11 · The default seven-day strip without «Otra», and rows with few places: the warning on its own line, the count at the end.
const pocos = page({ body: list(HOY, '3 clases', [cls('09:00', 'Cadillac', 'Daniela Ortiz', 9), cls('10:00', 'Reformer Pilates', 'Andrea Suárez', 12), cls('11:00', 'Mat Pilates', 'Daniela Ortiz', 11)]) });

module.exports = [
  board('C03h-reservar-pocos-lugares.dc.html', 'C03h · Reservar · siete días sin «Otra» y filas con pocos lugares', pocos, ['CP-B-4', 'CP-B-11']),
  board('C03i-reservar-una-sola-sucursal.dc.html', 'C03i · Reservar · estudio con una sola sucursal', unaSucursal, ['CP-B-1']),
  board('C03j-reservar-leyenda-de-congelamiento.dc.html', 'C03j · Reservar · días congelados en la tira, con su leyenda', leyenda, ['CP-B-2']),
  board('C03k-reservar-otra-fecha-elegida.dc.html', 'C03k · Reservar · día elegido en «Elige otra fecha»', otraElegida, ['CP-B-3']),
  board('C03l-reservar-filtro-vacio-hoy.dc.html', 'C03l · Reservar · filtro sin clases hoy', filtroHoy, ['CP-B-5']),
  board('C03m-reservar-filtro-vacio-sin-otro-dia.dc.html', 'C03m · Reservar · filtro sin clases y ningún otro día lo tiene', filtroSinOtroDia, ['CP-B-6']),
  board('C03n-reservar-hoy-sin-clases.dc.html', 'C03n · Reservar · hoy sin clases', hoyVacio, ['CP-B-7']),
  board('C03o-reservar-ultimo-dia-sin-clases.dc.html', 'C03o · Reservar · último día del plazo sin clases', ultimoVacio, ['CP-B-8']),
  board('C03p-reservar-congelado-sin-dia-de-vuelta.dc.html', 'C03p · Reservar · día congelado sin día de vuelta en el plazo', congeladoSinVuelta, ['CP-B-9']),
  board('C03q-reservar-sin-aviso-semanal.dc.html', 'C03q · Reservar · sin aviso de la semana', sinAviso, ['CP-B-10']),
];
