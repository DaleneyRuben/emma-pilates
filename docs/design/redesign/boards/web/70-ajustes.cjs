// Batch 17 · Ajustes (apps/admin-web/src/studio-rules/, catalog/, studio-qr/): class types, plans, branches, studio rules, studio QR.
const W = require('./00-piezas.cjs');
const { P, S, C, h, tx, icon, page, act, acts, linkBtn, h2, views, panel } = W;

const SECTION = 'Ajustes';
const FIXED = [['Ventana de cancelación', '2 h 30 antes de cada clase'], ['Revisión del mínimo de reservas', '3 h antes de cada clase'], ['Fecha de inicio de un plan', 'Hasta 14 días después de la compra'], ['Membresía fundadora', '40 lugares · 15 % de descuento · se pierde con más de 7 días sin plan'], ['Invita a una amiga', '1 clase de invitada por persona · 1 invitación al mes · +1 clase cuando la amiga compra'], ['Evaluación nutricional pagada', 'Bs 70 · Bs 50 para la nutricionista']];
const rules = (o = {}) => (ctx) => W.R([
  S.field({ label: 'Mínimo de reservas por clase', value: '2', hint: 'Una clase con menos reservas se cancela sola 3 h antes de empezar.' }),
  S.field({ label: 'Días adelante que una clienta puede reservar', value: o.err ? '45' : '7', error: o.err && 'Entre 1 y 30 días.', hint: 'Contando hoy. Las apps solo dejan reservar dentro de esos días.' }),
  S.field({ label: 'Impuestos sobre las ventas (%)', value: '16', hint: 'La parte de cada venta que se separa para impuestos.' }),
  h2('Meta de renovación de la coordinadora'),
  h('div', `display:grid;grid-template-columns:${ctx.wide ? 'repeat(3,minmax(0,1fr))' : '1fr'};gap:12px`, S.field({ label: 'Meses 1 a 6 (%)', value: '80' }), S.field({ label: 'Meses 7 a 12 (%)', value: '85' }), S.field({ label: 'Desde el mes 13 (%)', value: '90' })),
  tx('secundario', 'Los meses se cuentan desde la fecha de apertura.'),
  S.field({ label: 'Fecha de apertura', placeholder: 'dd/mm/aaaa', icon: 'cal' }),
  tx('secundario', 'Déjala vacía hasta conocerla. Antes de esa fecha, las clientas pueden comprar con inicio el día de la apertura.'),
  h('div', 'height:4px'), acts(act('Guardar cambios', { busy: o.busy }), linkBtn('Descartar cambios')),
], ctx);
const fijas = () => [h('div', 'display:flex;align-items:center;gap:10px', P.icoDisc('lock', 40), h('div', 'display:flex;flex-direction:column', tx('titulo-lista', 'Reglas fijas'), tx('secundario', 'Solo cambian con una actualización del sistema.'))), S.facts(FIXED)];
const reglasHead = { title: 'Reglas del estudio', sub: 'Las reglas que siguen las apps y el sistema. Un cambio llega a las apps en un minuto, sin actualizarlas.' };
const reglas = (o = {}) => ({ section: SECTION, group: 'Ajustes', page: 'Reglas del estudio', branch: 'Todo el estudio', layout: 'half', head: reglasHead,
  main: [panel([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap', tx('titulo-bloque', 'Reglas configurables'), P.pill('Versión 1 · valores iniciales')), o.top, rules(o)], 'padding:24px')], side: fijas() });

module.exports = [
  ...page({ id: 'RW-ajustes-reglas-errores', title: 'Ajustes · reglas del estudio · error en un campo', lot: 17, ...reglas({ err: true }) }),
];
Object.assign(module.exports, { FIXED, rules, fijas, reglas, reglasHead });
