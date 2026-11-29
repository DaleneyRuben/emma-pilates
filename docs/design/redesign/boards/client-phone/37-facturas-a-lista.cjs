// «Mis facturas» (my-invoices-screen.tsx, invoice-profile-card.tsx): the boards that existed (C17, C17b, C17e), redrawn, and
// inventory rows 64–71 (CP-C-64…71).
// Audit row 36: the empty list keeps «Datos de facturación» and «Tus facturas» over the empty state (follow-up 294 §3). The empty
// state has no button in the code: its next step is the sentence (invoices arrive when she asks for one when paying).
const V = require('./37-facturas-0-piezas.cjs');
const { P, S, h, facturas, lista, datos, hoja, L } = V;
const board = V.board('Mis facturas');

// --- Cargando y error ---------------------------------------------------------
const cargando = facturas(h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando facturas', 'data-c': 'cargando' },
  P.card(h('div', 'display:flex;align-items:center;gap:12px', S.bone(36, 36, 18), h('span', 'flex:1;display:flex;flex-direction:column;gap:7px', S.bone('52%', 14), S.bone('64%', 12))), 'padding:14px'),
  S.bone(120, 18, 8, 'margin-top:6px'), S.boneList(3)));
const error = facturas(S.error({ icon: 'alert', text: 'No pudimos cargar tus facturas.', retry: 'Reintentar', retryKind: 'solid' }));

// --- Vacío: her data and «Tus facturas» stay over the empty state -------------
const vacio = facturas([datos(), P.sec('Tus facturas'), S.empty({ fig: 'side.png', title: 'Aún no tienes facturas', text: 'Cuando pidas factura al pagar, el estudio la sube aquí y te avisamos.' })]);

module.exports = [
  board('C17-mis-facturas.dc.html', 'C17 · Mis facturas · datos de facturación y lista', facturas(lista())),
  board('C17a-mis-facturas-cargando.dc.html', 'C17a · Mis facturas · cargando', cargando, ['CP-C-64']),
  board('C17a2-mis-facturas-error.dc.html', 'C17a2 · Mis facturas · error al cargar', error, ['CP-C-65']),
  board('C17b-mis-facturas-vacio.dc.html', 'C17b · Mis facturas · vacío, con la tarjeta de datos encima', vacio, ['CP-C-66']),
  board('C17f-mis-facturas-sin-datos-guardados.dc.html', 'C17f · Mis facturas · tarjeta de datos sin nada guardado', facturas(lista({ datos: { saved: false } })), ['CP-C-67']),
  board('C17g-mis-facturas-datos-sin-factura-en-cada-pago.dc.html', 'C17g · Mis facturas · datos guardados, sin factura en cada pago', facturas(lista({ datos: { every: false } })), ['CP-C-68']),
  board('C17h-mis-facturas-no-se-guardaron-los-datos.dc.html', 'C17h · Mis facturas · no se pudieron guardar los datos', facturas(lista({ datos: { error: 'No pudimos guardar tus datos. Inténtalo de nuevo.' } })), ['CP-C-71']),
  board('C17e-mis-facturas-editar-datos.dc.html', 'C17e · Mis facturas · hoja «Datos de facturación», editar', facturas(lista(), { over: hoja({ nit: '78228282', name: 'Tejada', every: true }) })),
  board('C17e2-mis-facturas-hoja-vacia.dc.html', 'C17e2 · Mis facturas · hoja «Datos de facturación» vacía', facturas(lista({ datos: { saved: false } }), { over: hoja({ every: false }) }), ['CP-C-69']),
  board('C17e3-mis-facturas-hoja-falta-el-nit.dc.html', 'C17e3 · Mis facturas · hoja con factura en cada pago y sin NIT o CI (igual con «Revisa el NIT o CI.» y «Completa el nombre o razón social.»)', facturas(lista({ datos: { saved: false } }), { over: hoja({ name: 'Tejada', every: true, why: 'Completa el NIT o CI.' }) }), ['CP-C-70']),
];
