// «Reservar una clase» for a client in its other states (browse-sessions-screen.tsx, ui/session-time.ts, mobile-core's
// other-date-sheet.tsx and class-card.tsx): a type with no class that day, few places left, a booking window wider than a week with
// «Otra» and its sheet, another day picked, a day without classes and a day whose classes were all cancelled.
const Z = require('./35-reservas-0-piezas.cjs');

const { X, V, P, S, C, h, tx, reservar, proxima, CAD11, M18, vacio } = Z;
const board = X.board('Reservas · reservar una clase');

// Reformer Pilates today: its one class (09:00) has started, so nothing of that type is left: StateScreen with «Ver todas las clases».
// The type strip is drawn scrolled so the chosen chip shows whole.
const sinTipo = reservar({ chip: 3, scrolled: 96, body: [vacio('Hoy no hay Reformer Pilates', 'Prueba otro día o mira todas las clases de este día.', 'Ver todas las clases')] });

// Mat Pilates chosen today: 08:00 has started, so 18:00 is the day's next Mat class and leads as the main card, with its few-places
// warning as its one label («Quedan 3 lugares»); alone, the day's count stays a title above it. (The warning under a row is E-R01's.)
const pocos = reservar({ chip: 2, body: [P.sec('Hoy · 1 clase'), proxima({ title: '18:00 · Mat Pilates', detail: 'Achumani · Daniela Ortiz', places: 'Quedan 3 lugares', fig: 'cobra_w.png', figO: { top: 40, w: 150, right: -30 } })] });

// A booking window of 14 days: six days and «Otra» close the strip; the day is E-R01's.
const dia = [proxima(CAD11), P.sec('Hoy · 2 clases'), P.rows([M18])];
const otra = reservar({ otra: true, body: dia });
// «Elige otra fecha»: the days after the strip (3 to 10 Dec) as white tiles ringed in 400, «Cerrar».
const LATER = [['jue', 3], ['vie', 4], ['sáb', 5], ['dom', 6], ['lun', 7], ['mar', 8], ['mié', 9], ['jue', 10]];
const tile = (l, n) => h('a', { style: `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:60px;border-radius:14px;box-sizing:border-box;background:${C.blanco};border:1.5px solid ${C.r400};color:${C.r600};text-decoration:none`, href: '#' }, tx('pastilla', l), tx('cifra', String(n)));
const hoja = S.sheet({ title: 'Elige otra fecha', body: h('div', 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px', LATER.map(([l, n]) => tile(l, n))), actions: [P.link('Cerrar')] });
const otraHoja = reservar({ otra: true, body: dia, over: hoja });

// Saturday picked: no «Próxima» card (it is not today); the day's heading with its full date and count, then its classes.
const sabado = reservar({ on: 28, body: [P.sec('Sábado 28 de noviembre · 4 clases'), P.rows([
  X.cls({ hour: '08:00', type: 'Reformer Pilates', sub: 'Andrea Suárez', pill: 'Completa', href: Z.N.detalle }),
  X.cls({ hour: '09:00', type: 'Reformer Pilates', sub: 'Daniela Ortiz', note: 'Quedan 2 lugares', places: '6 de 8', href: Z.N.detalle }),
  X.cls({ hour: '10:00', type: 'Mat Pilates', sub: 'Daniela Ortiz', places: '0 de 8', href: Z.N.detalle }),
  X.cls({ hour: '11:00', type: 'Mat Pilates', sub: 'Andrea Suárez', note: 'Quedan 2 lugares', places: '6 de 8', href: Z.N.detalle })])] });

// Sunday at Achumani holds no class: «Este día no hay clases» and «Ver mañana».
const domingo = reservar({ on: 29, body: [vacio('Este día no hay clases', 'Elige otro día de la semana para reservar.', 'Ver mañana')] });
// Sunday at Norte: its classes were all cancelled, so the title says so instead.
const canceladas = reservar({ on: 29, branch: 'Norte', body: [vacio('Todas las clases del dom 29 nov se cancelaron', 'Elige otro día de la semana para reservar.', 'Ver mañana')] });

module.exports = [
  board('E-R01a.dc.html', 'R01a · Reservar una clase · quedan pocos lugares en la tarjeta principal', pocos, ['EP-B-29']),
  board('E-R01b.dc.html', 'R01b · Reservar una clase · plazo de más de 7 días, «Otra»', otra, ['EP-B-30']),
  board('E-R01c.dc.html', 'R01c · Reservar una clase · elige otra fecha', otraHoja, ['EP-B-31']),
  board('E-R01d.dc.html', 'R01d · Reservar una clase · otro día elegido', sabado, ['EP-B-32']),
  board('E-R02.dc.html', 'R02 · Reservar una clase · sin clases de ese tipo', sinTipo),
  board('E-R02a.dc.html', 'R02a · Reservar una clase · día sin clases', domingo, ['EP-B-33']),
  board('E-R02b.dc.html', 'R02b · Reservar una clase · todas las clases del día canceladas', canceladas, ['EP-B-34']),
];
