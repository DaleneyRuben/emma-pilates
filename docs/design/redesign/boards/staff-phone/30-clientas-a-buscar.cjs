// «Buscar clienta» in its other states: the assistant's tab before a search (E-C01), the administrator's variant, a search that
// finds nobody (E-C03), the one that is loading and the one that failed. Copy: assistant/client-search-screen.tsx and
// client-search-parts.tsx (ClientSearchShortcuts, ClientSearchResults, SearchHint, QueryFailure, StateScreen «inList»).
const Z = require('./30-clientas-0-piezas.cjs');
const H = require('./25-hoy-y-caja-0-piezas.cjs');

const { X, K, P, S, h, buscar, atajos, N } = Z;
const board = X.board('Clientas · buscar');

// Before a search the assistant sees the coordinator's two shortcuts (E-C04); her capsule names her one branch.
const inicio = buscar({ body: [atajos()] });
// The administrator holds every branch: her capsule names the role alone; her bar is Pagos, Clientas, Horario, Perfil.
const admin = buscar({ role: 'admin', body: [atajos()] });
// Nobody matches: the empty state with its illustration, the sentence and «Nueva clienta» as the next step.
const nadie = buscar({ query: 'Vlaeria', body: [S.empty({ fig: 'side.png', title: 'No encontramos a nadie', text: 'Revisa cómo lo escribiste o crea una ficha nueva.', action: P.btn('Nueva clienta', { href: N.nueva }) })] });
// While the results load: SearchHint, one quiet sentence on its white card (the same drawing as E-S03a).
const buscando = buscar({ query: 'Vale', body: [h('div', { role: 'status', 'aria-label': 'Buscando clientas' }, H.frase('Buscando…'))] });
// The search failed: QueryFailure, then «Crear clienta nueva» under it (as E-S03b).
const fallo = buscar({ query: 'Vale', body: [K.falla('No pudimos buscar clientas.'), X.crear()] });

module.exports = [
  board('E-C01.dc.html', 'C01 · Buscar clienta · inicio', inicio),
  board('E-C01a.dc.html', 'C01a · Buscar clienta · buscando…', buscando, ['EP-B-1']),
  board('E-C01b.dc.html', 'C01b · Buscar clienta · no se pudo buscar', fallo, ['EP-B-2']),
  board('E-C01c.dc.html', 'C01c · Buscar clienta · administradora, antes de buscar', admin, ['EP-B-3']),
  board('E-C03.dc.html', 'C03 · Buscar clienta · sin resultados', nadie),
];
