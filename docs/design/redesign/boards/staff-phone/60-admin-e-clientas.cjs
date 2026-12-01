// Two failures of a client's records as the assistant sees them (assistant/client-overview-screen.tsx, client-history-screen.tsx):
// her file and her class history failed to load. QueryFailure where the content goes; the tab bar stays on Clientas (neither is a
// task). Composition of E-C08 (30-clientas-0-piezas.cjs) and E-R10 (35-reservas-0-piezas.cjs).
const A = require('./60-admin-0-piezas.cjs');
const Y = require('./30-clientas-0-piezas.cjs');
const RZ = require('./35-reservas-0-piezas.cjs');

const { X, I, h } = A;
const board = X.board('Clientas · errores al cargar');

// Her file failed: only the way back to Clientas above it (BackBar without a title, as the code draws it while loading).
const ficha = Y.conBarra('asistente', { gap: 12, deco: 'none', body: [h('div', { style: 'display:flex', 'data-c': 'encabezado' }, X.volver('Clientas', Y.N.buscar)), I.falla('No pudimos cargar a la clienta.')] });
// Lucía Fernández's history failed: her records header with «Historial» open, QueryFailure under it.
const historial = RZ.registros({ hist: true, body: [I.falla('No pudimos cargar el historial.')] });

module.exports = [
  board('E-C08a.dc.html', 'C08a · Ficha · no se pudo cargar a la clienta', ficha, ['EP-C-169']),
  board('E-R10a.dc.html', 'R10a · Historial de clases · no se pudo cargar', historial, ['EP-C-168']),
];
