// «Cancelar una clase» and «Cancelar clase» (administrator/cancel-class-screen.tsx, cancel-session-screen.tsx, ui/session-time.ts,
// ui/branch-field.tsx, mobile-core's OtherDateSheet): today with the next class as the main card, another day, every branch, the
// branch choice open, the empty days, «Otra» and its sheet; the confirmation with and without bookings, with the studio's rules
// missing and refused; the outcome. Both are tasks opened from Horario (no tab bar). Ending a class is never the solid button.
const A = require('./60-admin-0-piezas.cjs');

const { X, N, P, S, C, h, tx, cancelar, proxima, clase, sinClases, confirmar, cancelada } = A;
const board = X.board('Administradora · cancelar una clase');
const DO = 'Daniela Ortiz';

// --- the list --------------------------------------------------------------------------------------------------------------------------
// Today at Achumani: 08:00 and 09:00 have started, so 11:00 Cadillac leads as the main card and 18:00 follows; the count is the
// day's two classes left.
const hoy = cancelar({ body: [proxima(), P.sec('Viernes 27 de noviembre · 2 clases'), P.rows([clase('18:00', 'Mat Pilates', DO, '5 de 8')])] });
// «Todas las sucursales»: Norte has nothing left today, so the rows are Achumani's with the branch after the trainer.
const todas = cancelar({ branch: 'Todas las sucursales', body: [proxima(), P.sec('Viernes 27 de noviembre · 2 clases'), P.rows([clase('18:00', 'Mat Pilates', `${DO} · Achumani`, '5 de 8')])] });
// The branch field open: «Todas las sucursales» and each branch as chips, Achumani chosen.
const eligiendo = cancelar({ open: true, body: [proxima(), P.sec('Viernes 27 de noviembre · 2 clases'), P.rows([clase('18:00', 'Mat Pilates', DO, '5 de 8')])] });
// Saturday 28 at Achumani (E-R01d): no main card on another day, the four classes as rows with their places «N de M».
const SAB = [clase('08:00', 'Reformer Pilates', 'Andrea Suárez', '8 de 8'), clase('09:00', 'Reformer Pilates', DO, '6 de 8'), clase('10:00', 'Mat Pilates', DO, '0 de 8'), clase('11:00', 'Mat Pilates', 'Andrea Suárez', '6 de 8')];
const sabado = cancelar({ on: 28, body: [P.sec('Sábado 28 de noviembre · 4 clases'), P.rows(SAB)] });

// «Otra»: the days 7 to 30 (jue 3 to sáb 26 dic) as tiles in a sheet over today, «Cerrar» under them.
const DIAS = ['jue', 'vie', 'sáb', 'dom', 'lun', 'mar', 'mié'];
const LUEGO = Array.from({ length: 24 }, (_, i) => [DIAS[i % 7], 3 + i]);
const tile = (l, n) => h('a', { style: `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:60px;border-radius:14px;box-sizing:border-box;background:${C.blanco};border:1.5px solid ${C.r400};color:${C.r600};text-decoration:none`, href: 'E-D12e.dc.html' }, tx('pastilla', l), tx('cifra', String(n)));
const hoja = S.sheet({ title: 'Elige otra fecha', body: h('div', 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px', LUEGO.map(([l, n]) => tile(l, n))), actions: [P.link('Cerrar', { href: N.cancelar })] });
const otraFecha = cancelar({ body: [proxima(), P.sec('Viernes 27 de noviembre · 2 clases'), P.rows([clase('18:00', 'Mat Pilates', DO, '5 de 8')])], over: hoja });
// Friday 4 December picked: «Otra» turns into its day, «4», chosen; the day's three classes.
const despues = cancelar({ on: null, picked: 4, body: [P.sec('Viernes 4 de diciembre · 3 clases'), P.rows([clase('08:00', 'Mat Pilates', DO, '2 de 8'), clase('09:00', 'Mat Pilates', DO, '5 de 8'), clase('18:00', 'Reformer Pilates', 'Andrea Suárez', '4 de 8')])] });

// --- the empty days ----------------------------------------------------------------------------------------------------------------------
// Norte today: its classes were given or cancelled, none left to cancel.
const hoyNorte = cancelar({ branch: 'Norte', body: [sinClases('Hoy no hay clases para cancelar')] });
// Sunday 29 at Achumani holds no class; at Norte its three were all cancelled (E-R02a, E-R02b).
const domingo = cancelar({ on: 29, body: [sinClases('Este día no hay clases')] });
const domingoNorte = cancelar({ on: 29, branch: 'Norte', body: [sinClases('Todas las clases del dom 29 nov se cancelaron')] });
// Reformer Pilates today at Achumani: its one class (09:00) has started. «Ver todas las clases» is the step on. The type strip
// is drawn scrolled so the chosen chip shows whole.
const sinTipo = cancelar({ chip: 3, scrolled: 96, body: [sinClases('Hoy no hay Reformer Pilates', { text: 'Prueba otro día o mira todas las clases de este día.', action: P.btn('Ver todas las clases', { href: N.cancelar }) })] });

// --- Cancelar clase -------------------------------------------------------------------------------------------------------------------
const HOY18 = { type: 'Mat Pilates', when: 'Viernes 27 de noviembre · 18:00 – 18:50', who: 'Daniela Ortiz · Achumani', places: '5 de 8 lugares', booked: 5 };
const conReservas = confirmar(HOY18);
// Saturday 28's 10:00 Mat Pilates has no booking: no «Qué va a pasar», the warning says so.
const SAB10 = { type: 'Mat Pilates', when: 'Sábado 28 de noviembre · 10:00 – 10:50', who: 'Daniela Ortiz · Achumani', places: '0 de 8 lugares', booked: 0 };
const vacia = confirmar(SAB10);
// Monday 30's 07:00 Reformer Pilates at Norte holds one booking.
const LUN07 = { type: 'Reformer Pilates', when: 'Lunes 30 de noviembre · 07:00 – 07:50', who: 'Camila Rojas · Norte', places: '1 de 8 lugares', booked: 1 };
const una = confirmar(LUN07);
// The studio's rules did not load: the window is not named.
const sinReglas = confirmar({ ...HOY18, rules: false });
// The refusal in the footer, one of five lines: «No hay conexión con el estudio. Revisa tu internet e inténtalo de nuevo.» (drawn),
// «Tu cuenta no puede cancelar clases.», «El servidor todavía no deja cancelar una clase sin reservas.», «Esta clase ya empezó o ya
// está cancelada.», «El servidor no aceptó la cancelación. Inténtalo de nuevo en un momento.».
const rechazo = confirmar({ ...HOY18, failure: 'No hay conexión con el estudio. Revisa tu internet e inténtalo de nuevo.' });

// --- Clase cancelada --------------------------------------------------------------------------------------------------------------------
const hecho = cancelada('Avisamos a las 5 clientas y cada una recuperó su clase.', 'Mat Pilates', 'Viernes 27 de noviembre · 18:00');
const hechoVacia = cancelada('La clase no tenía reservas.', 'Mat Pilates', 'Sábado 28 de noviembre · 10:00');
const hechoUna = cancelada('Avisamos a la clienta y recuperó su clase.', 'Reformer Pilates', 'Lunes 30 de noviembre · 07:00');

module.exports = [
  board('E-D12.dc.html', 'D12 · Cancelar una clase · otro día', sabado),
  board('E-D12a.dc.html', 'D12a · Cancelar una clase · hoy, la próxima clase arriba', hoy, ['EP-C-27']),
  board('E-D12b.dc.html', 'D12b · Cancelar una clase · todas las sucursales', todas, ['EP-C-28']),
  board('E-D12c.dc.html', 'D12c · Cancelar una clase · eligiendo la sucursal', eligiendo, ['EP-C-29']),
  board('E-D12d.dc.html', 'D12d · Cancelar una clase · elige otra fecha', otraFecha, ['EP-C-34']),
  board('E-D12e.dc.html', 'D12e · Cancelar una clase · fecha posterior elegida', despues, ['EP-C-35']),
  board('E-D13.dc.html', 'D13 · Cancelar una clase · hoy ya no hay (Norte)', hoyNorte, ['EP-C-30']),
  board('E-D13a.dc.html', 'D13a · Cancelar una clase · otro día sin clases', domingo, ['EP-C-31']),
  board('E-D13b.dc.html', 'D13b · Cancelar una clase · todas las clases del día canceladas', domingoNorte, ['EP-C-32']),
  board('E-D13c.dc.html', 'D13c · Cancelar una clase · sin clases de ese tipo', sinTipo, ['EP-C-33']),
  board('E-D14.dc.html', 'D14 · Cancelar clase · confirmación', conReservas),
  board('E-D14a.dc.html', 'D14a · Cancelar clase · clase sin reservas', vacia, ['EP-C-36']),
  board('E-D14b.dc.html', 'D14b · Cancelar clase · una reserva', una, ['EP-C-37']),
  board('E-D14c.dc.html', 'D14c · Cancelar clase · reglas del estudio sin cargar', sinReglas, ['EP-C-38']),
  board('E-D14d.dc.html', 'D14d · Cancelar clase · rechazada (uno de cinco textos)', rechazo, ['EP-C-39']),
  board('E-D15.dc.html', 'D15 · Cancelar clase · hecho', hecho),
  board('E-D15a.dc.html', 'D15a · Cancelar clase · hecho, no tenía reservas', hechoVacia, ['EP-C-40']),
  board('E-D15b.dc.html', 'D15b · Cancelar clase · hecho, tenía una reserva', hechoUna, ['EP-C-41']),
];
