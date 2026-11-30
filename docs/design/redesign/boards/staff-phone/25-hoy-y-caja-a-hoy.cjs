// The assistant's «Hoy» in its other states: no classes left, a client search (its results, while it searches, its failure), the
// branch card of an assistant with two branches (closed and open), the branches that failed to load, and the day's classes loading
// or failing in their place with «Pendientes» still under them.
// Copy: apps/staff-mobile/src/assistant/today-screen.tsx, today-agenda.tsx, today-pending.tsx, client-search-parts.tsx,
// assistant-format.ts and ui/branch-field.tsx.
const H = require('./25-hoy-y-caja-0-piezas.cjs');

const { X, K, F, P, S, h, hoy, dia, proxima, rama, frase } = H;
const board = X.board('Asistente · Hoy');

// --- the day ------------------------------------------------------------------------------------------------------------------------
// An assistant of Achumani and Norte on Norte, whose classes today are over: the quiet sentence in the main card's place. The
// invoices are global (still 4); Norte's box is still open.
const sinClases = hoy({ title: 'Hoy en Norte', branch: rama(false, 'Norte'), day: dia(frase('Hoy no quedan clases en esta sucursal.'), { later: false }) });
// The classes load in the main card's place; «Pendientes» reads on its own under it.
const cargando = hoy({ day: dia(S.boneHero(150), { later: false }) });
// They failed in place: QueryFailure where the card goes, «Pendientes» still under it.
const errorClases = hoy({ day: dia(K.falla('No pudimos cargar las clases de hoy.'), { later: false }) });

// --- two branches -----------------------------------------------------------------------------------------------------------------------
// BranchField on its white card under the header: closed it names the branch; open it shows the chips to change it.
// Drawn scrolled (header, branch card and search fixed) so «Más tarde» shows as on E-S01; open, the card pushes the day down,
// so the main card has scrolled out of view.
const dosSucursales = hoy({ branch: rama(false), scroll: 52, headH: 196, day: dia(proxima()) });
const sucursalAbierta = hoy({ branch: rama(true), scroll: 222, headH: 248, day: dia(proxima()) });
// The branches failed: «Hoy» alone as the title, the search stays, QueryFailure replaces the day.
const errorSucursales = hoy({ title: 'Hoy', day: [K.falla('No pudimos cargar las sucursales.')] });

// --- the search ---------------------------------------------------------------------------------------------------------------------------
// From two letters the results replace the day (as the coordinator's E-C02): her initials, name, phone and email, «Pendiente» while
// she has not activated her account, and «Crear clienta nueva» under them.
const quien = (initials, name, phone, email, pending) => ({ initials, title: name, sub: phone || email, sub2: phone && email, pill: pending && ['Pendiente'], href: F.ficha });
const resultados = hoy({ query: 'Vale', day: [P.rows([quien('VQ', 'Valeria Quiroga', '🇧🇴 +591 70123456', 'valeria@ejemplo.com'), quien('VM', 'Valeria Mendoza', 'Celular incompleto', 'vale.mendoza@ejemplo.com'),
  quien('VA', 'Valentina Arce', null, 'valentina@ejemplo.com', true)]), X.crear()] });
// While the results load: one quiet card.
const buscando = hoy({ query: 'Vale', day: [h('div', { role: 'status', 'aria-label': 'Buscando clientas' }, frase('Buscando…'))] });
// The search failed: QueryFailure, then «Crear clienta nueva».
const errorBusqueda = hoy({ query: 'Vale', day: [K.falla('No pudimos buscar clientas.'), X.crear()] });

module.exports = [
  board('E-S01a.dc.html', 'S01a · Hoy · dos sucursales, tarjeta de sucursal cerrada', dosSucursales, ['EP-A-49']),
  board('E-S01b.dc.html', 'S01b · Hoy · tarjeta de sucursal abierta', sucursalAbierta, ['EP-A-50']),
  board('E-S01c.dc.html', 'S01c · Hoy · cargando las clases', cargando, ['EP-A-54']),
  board('E-S01d.dc.html', 'S01d · Hoy · no se pudieron cargar las clases', errorClases, ['EP-A-55']),
  board('E-S01e.dc.html', 'S01e · Hoy · no se pudieron cargar las sucursales', errorSucursales, ['EP-A-53']),
  board('E-S02.dc.html', 'S02 · Hoy · ya no quedan clases (Norte, con dos sucursales)', sinClases),
  board('E-S03.dc.html', 'S03 · Hoy · buscando una clienta', resultados),
  board('E-S03a.dc.html', 'S03a · Hoy · buscando… (cargan los resultados)', buscando, ['EP-A-51']),
  board('E-S03b.dc.html', 'S03b · Hoy · no se pudo buscar', errorBusqueda, ['EP-A-52']),
];
