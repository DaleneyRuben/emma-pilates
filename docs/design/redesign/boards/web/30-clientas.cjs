// Batch 13 · Clientas (apps/admin-web/src/people/clients/): every client, a client's file beside the list, to contact, freezes.
const W = require('./00-piezas.cjs');
const M = require('./01-muestra.cjs');
const { P, S, C, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, search, filters, pager } = W;

const SECTION = 'Clientas';
const FILTERS = ['Todas · 48', 'Por vencer · 4', 'Sin reservar · 6', 'Con plan', 'Sin plan', 'Plan vencido', 'Fundadoras', 'Cuenta cerrada'];
const cliRow = (c, sel, wide) => ({ initials: c[0], title: c[1], sub: c[2], sub2: c[3], pill: [c[4], c[5]], sel, href: wide ? 'RW-clientas-ficha.dc.html' : 'RW-clientas-ficha-cel.dc.html' });
const list = (selName) => (ctx) => P.rows(M.CLIENTS.map((c) => cliRow(c, ctx.wide && c[1] === selName, ctx.wide)));
const subTabs = (on = 0) => views(['Todas', 'Para contactar · 5', 'Congelamientos'], on);
const fichaTop = () => h('div', 'display:flex;align-items:center;gap:14px', h('span', `width:64px;height:64px;border-radius:32px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tx('titulo-bloque', 'MQ')),
  h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-bloque', 'Mariana Quiroga'), tx('secundario', 'Fundadora n.º 3 · clienta desde jue 5 nov')), P.pill('Por vencer', 'solid'));
const resumen = () => [
  P.planCard({ n: 5, of: 8, ey: 'Plan actual', name: '8 clases', lines: ['Vigencia jue 5 nov – vie 4 dic', 'Más 1 clase extra · Campaña de noviembre'], chev: false }),
  h2('Próxima clase'),
  P.rows([{ type: 'Reformer', top: '09:00', title: 'Reformer Pilates · sáb 28 nov', sub: 'Daniela Ortiz', href: '#' }]),
  h2('Contacto'),
  S.facts([['Correo', 'mariana.quiroga@gmail.com'], ['Teléfono', '+591 70123456'], ['Invitada por', 'Lucía Fernández'], ['Clientas referidas', 'Ninguna todavía']]),
  acts(act('Reservar una clase'), act('Registrar pago', { kind: 'outline' }), act('Editar datos', { kind: 'outline' })),
];
const ficha = (tab = 0, body = resumen()) => [fichaTop(), P.seg(['Resumen', 'Reservas', 'Pagos', 'Evaluaciones'], tab), body];

module.exports = [
  ...page({ id: 'RW-clientas-ficha', title: 'Clientas · ficha · resumen', section: SECTION, lot: 13, group: 'Clientas', page: 'Todas', branch: 'Todo el estudio', sideW: 460,
    head: { title: 'Clientas', sub: '48 clientas · 41 con plan activo · 32 fundadoras', actions: [P.smallBtn('Exportar CSV', 'share')] },
    top: [search('Buscar por nombre, correo o teléfono'), filters(FILTERS, 0)],
    main: [list('Mariana Quiroga'), pager('Mostrando 8 de 48 clientas · página 1 de 6')], side: [panel(ficha())],
    phoneHead: { title: 'Mariana Quiroga', back: 'Clientas', backHref: 'RW-clientas-cel.dc.html' }, tab: false, phoneTop: [],
    phoneMain: [h('div', 'display:flex;align-items:center;gap:8px', tx('secundario', 'Fundadora n.º 3 · clienta desde jue 5 nov', 'flex:1'), P.pill('Por vencer', 'solid')), P.seg(['Resumen', 'Reservas', 'Pagos', 'Evaluaciones'], 0), resumen()] }),
];
Object.assign(module.exports, { FILTERS, cliRow, list, subTabs, fichaTop, resumen, ficha });
