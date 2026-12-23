// Batch 17 · Ajustes (apps/admin-web/src/catalog/, studio-rules/, studio-qr/): class types, plans and branches (lists whose rows
// open a side panel: the catalog convention), the studio rules (a form beside the fixed rules) and the studio QR. The Coordinator
// opens only «Reglas del estudio», read-only (navigation.ts). Lists stay rows on the phone; on the laptop they are short catalogs,
// so they are tables without sorting (owner's decision 3: sorting only on many-record pages), and become rows while a panel is open.
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, drawer, pager, table, cell, cell2 } = W;

const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const box = (x) => [P.card(x, 'padding:8px 16px')];
const TABS = ['Tipos de clase', 'Planes', 'Sucursales', 'Reglas del estudio', 'QR del estudio'];
const err = (what) => box(S.error({ icon: 'alert', text: `No pudimos cargar ${what}.`, retry: 'Reintentar' }));
const fail = (text) => P.note('alert', text, { danger: true });
const info = (text) => P.note('info', text);
const filter = (label, value) => P.select(`${label}: ${value}`, 'filter');

const ALTO = { Planes: 1130, Sucursales: 1000 };
// A catalog page: header with the one primary action (outline while its panel is open), the page tabs, the filter, the list.
const catalog = (o) => (id, title, b = {}) => page({ id, title: `Ajustes · ${o.title} · ${title}`, section: `Ajustes · ${o.title}`, lot: 17, group: 'Ajustes', page: o.title, branch: 'Todo el estudio',
  covers: b.covers, phoneCovers: b.covers, phoneReplaces: b.phoneReplaces, fixed: !!b.form || !!b.over, phoneFixed: b.over && !b.form ? true : b.form ? false : undefined, laptopH: b.laptopH || b.form ? b.laptopH || (MARCA && ALTO[o.title]) || 1000 : undefined,
  head: { title: o.title, sub: o.sub, actions: [act(o.create, { icon: 'plus', kind: b.form ? 'outline' : 'solid', href: `${o.newId}.dc.html` })] },
  top: [views(TABS, TABS.indexOf(o.title)), filter(o.filterLabel, b.filter || o.filterOn)],
  main: b.main || [b.notice && P.note('check', b.notice), o.list(b), pager(b.pager || o.pager)],
  phoneHead: b.form ? { title: b.form.title, back: o.title, backHref: `${o.listId}-cel.dc.html` } : undefined, tab: b.form ? false : undefined, phoneTop: b.form ? [] : undefined,
  phoneMain: b.form ? o.form(b.form) : undefined,
  over: (b.form || b.over) && ((ctx) => W.R([ctx.wide && b.form && drawer({ title: b.form.title, sub: b.form.sub, body: o.form(b.form), w: 480 }), b.over], ctx)) });
// Under a phone form the second action is a small outlined button, as in the approved «Editar plan»: a link fails contrast there.
const segunda = (text, o) => (ctx) => (MARCA && !ctx.wide ? P.smallBtn(text, null, o.href).replace(`color:${C.r600};border:1px solid ${C.r400}`, o.danger ? `color:${C.destructivo};border:1px solid ${C.destructivo}` : `color:${C.r600};border:1px solid ${C.r400}`) : linkBtn(text, o));
const footer = (save, link) => (ctx) => h('div', `display:flex;${ctx.wide ? 'align-items:center;gap:16px' : 'flex-direction:column;gap:8px'};margin-top:4px`, R1(act(save, { busy: false }), ctx), link && R1(link, ctx));
const R1 = (b, ctx) => W.R([b], ctx);
const summary = (n) => fail(`Faltan ${n} datos para guardar`);

// --- Tipos de clase -----------------------------------------------------------------------------------------------------------------
const TYPES = [['Mat Pilates', 'Clase de mat en grupos pequeños.', '10', 'Mat'], ['Reformer Pilates', 'Clase de reformer, un equipo por persona.', '8', 'Reformer']];
const ARCH_TYPE = ['Pilates prenatal', 'Clase suave para embarazadas, con apoyo en la pelota.', '6', 'Pelota'];
const typeTable = (b = {}) => {
  const list = b.archived ? [...TYPES, ARCH_TYPE] : TYPES;
  return table({ cols: [{ label: 'Nombre', w: 'minmax(0,1.6fr)', sortable: false }, { label: 'Capacidad', w: '120px', sortable: false }, { label: 'Equipo necesario', w: 'minmax(0,1fr)', sortable: false }],
    rows: list.map(() => ''), sel: b.sel, asRows: !MARCA && b.sel !== undefined,
    tableRow: (i, sel) => { const t = list[i]; return [h('span', 'display:flex;flex-direction:column;gap:2px;min-width:0', h('span', 'display:flex;gap:8px;align-items:center;flex-wrap:wrap', tx('titulo-fila', t[0]), t === ARCH_TYPE && P.pill('Archivado', sel ? 'white' : 'outline')), tx('secundario', t[1])), cell(t[2]), cell(t[3])]; },
    phone: (i) => { const t = list[i]; return { icon: 'star', title: t[0], sub: t[1], sub2: `Capacidad ${t[2]} · ${t[3]}`, pill: t === ARCH_TYPE ? ['Archivado'] : undefined, href: t === ARCH_TYPE ? 'RW-ajustes-tipo-archivado-cel.dc.html' : 'RW-ajustes-tipo-editar-cel.dc.html' }; } });
};
const typeForm = (o = {}) => [o.summary && summary(o.summary),
  S.field({ label: 'Nombre', value: o.name ?? '', placeholder: 'Ej.: Reformer Pilates', error: o.nameErr }),
  S.field({ label: 'Descripción', value: o.desc ?? '', area: true, error: o.descErr, hint: 'Una o dos frases que la clienta lee en el detalle de la clase.' }),
  S.field({ label: 'Capacidad', value: o.cap ?? '', placeholder: 'Ej.: 10', error: o.capErr, hint: 'Capacidad por defecto; cada clase puede ajustarla desde el horario.' }),
  S.field({ label: 'Equipo necesario', value: o.equip ?? '', placeholder: 'Ej.: Reformer', error: o.equipErr }),
  o.edit && info('Los cambios se aplican a las clases que se generen desde ahora; las ya programadas no cambian.'),
  o.fail && fail(o.fail), footer('Guardar', o.edit && !o.archived && segunda('Archivar tipo de clase', { danger: MARCA, href: 'RW-ajustes-tipo-archivar.dc.html' }))];
const MAT = { title: 'Editar tipo de clase', edit: true, name: 'Mat Pilates', desc: 'Clase de mat en grupos pequeños.', cap: '10', equip: 'Mat' };
const tipos = catalog({ title: 'Tipos de clase', sub: 'Cada clase del horario se programa desde un tipo de clase.', create: 'Nuevo tipo de clase', newId: 'RW-ajustes-tipo-nuevo', listId: 'RW-ajustes-tipos',
  filterLabel: 'Estado', filterOn: 'Activos', list: typeTable, form: typeForm, pager: 'Mostrando 1–2 de 2 · página 1 de 1' });
const archiveType = dialog({ title: '¿Archivar Mat Pilates?', text: 'Ya no se podrá elegir para clases nuevas. Las clases que ya existen se mantienen.', actions: [W.act('Archivar', { kind: 'danger' }), W.linkBtn('Cancelar')] });

// --- Planes -------------------------------------------------------------------------------------------------------------------------
// [name, validity, weekly cap, classes, price, visible]
const PLANS = [['Pase de invitada', '30 días', 'Sin tope', '1 clase', 'Bs 0', false], ['Clase suelta', '30 días', 'Sin tope', '1 clase', 'Bs 80', true], ['4 clases', '30 días', 'Sin tope', '4 clases', 'Bs 290', true],
  ['8 clases', '30 días', 'Sin tope', '8 clases', 'Bs 590', true], ['12 clases', '30 días', 'Sin tope', '12 clases', 'Bs 820', true], ['Bimestral 16 clases', '60 días', '3 por semana', '16 clases', 'Bs 1.120', true],
  ['Bimestral 24 clases', '60 días', '4 por semana', '24 clases', 'Bs 1.560', true], ['Trimestral 24 clases', '90 días', '3 por semana', '24 clases', 'Bs 1.590', true], ['Trimestral 36 clases', '90 días', '4 por semana', '36 clases', 'Bs 2.190', true]];
// The catalog of follow-up 333: a recommendation of classes a week (never a limit) and an optional tag.
const PLANS_333 = [['Pase de invitada', '30 días', '—', '1 clase', 'Bs 0', false], ['Clase suelta', '30 días', '—', '1 clase', 'Bs 80', true], ['4 clases', '30 días', '—', '4 clases', 'Bs 290', true], ['8 clases', '30 días', '—', '8 clases', 'Bs 590', true, 'Ideal para empezar'], ['12 clases', '30 días', '—', '12 clases', 'Bs 820', true],
  ['Bimestral 16 clases', '60 días', '3 por semana', '16 clases', 'Bs 1.120', true], ['Bimestral 24 clases', '60 días', '4 por semana', '24 clases', 'Bs 1.560', true], ['Trimestral 24 clases', '90 días', '3 por semana', '24 clases', 'Bs 1.590', true], ['Trimestral 36 clases', '90 días', '4 por semana', '36 clases', 'Bs 2.190', true, 'Mejor precio']];
const planTable333 = (b = {}) => { const list = b.list || PLANS_333;
  return table({ gap: 20, cols: [['Nombre', 'minmax(0,1.6fr)'], ['Vigencia', '100px'], ['Recomendado', '130px'], ['Clases incluidas', '130px'], ['Precio', '110px', 'right'], ['Visibilidad', '110px']].map(([label, w, align]) => ({ label, w, align, sortable: false })),
    rows: list.map(() => ''), sel: b.sel, asRows: !MARCA && b.sel !== undefined,
    tableRow: (i, sel) => { const p = list[i]; return [h('span', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap', tx('titulo-fila', p[0]), p[6] && P.pill(p[6], sel ? 'white' : 'outline')), cell(p[1]), cell(p[2]), cell(p[3]), cell(p[4], 'compacto-600', 'text-align:right'), h('span', '', P.pill(p[5] ? 'Visible' : 'Oculto', sel ? 'white' : p[5] ? 'solid' : 'outline'))]; },
    phone: (i) => { const p = list[i]; return { icon: 'doc', title: p[0], sub: `${p[1]} · ${p[3]}`, sub2: [p[2] !== '—' && `Recomendado: ${p[2]}`, p[6] && `Etiqueta: ${p[6]}`].filter(Boolean).join(' · ') || undefined, amount: p[4], pillBelow: [p[5] ? 'Visible' : 'Oculto', p[5] ? 'solid' : 'outline'], href: p[5] ? 'RW-ajustes-plan-editar-cel.dc.html' : 'RW-ajustes-plan-oculto-cel.dc.html' }; } }); };
const planTable = (b = {}) => {
  if (MARCA) return planTable333(b);
  const list = b.list || PLANS;
  return table({ cols: [{ label: 'Nombre', w: 'minmax(0,1.4fr)', sortable: false }, { label: 'Vigencia', w: '100px', sortable: false }, { label: 'Tope semanal', w: '130px', sortable: false }, { label: 'Clases incluidas', w: '130px', sortable: false }, { label: 'Precio', w: '110px', align: 'right', sortable: false }, { label: 'Visibilidad', w: '110px', sortable: false }],
    rows: list.map(() => ''), sel: b.sel, asRows: !MARCA && b.sel !== undefined,
    tableRow: (i, sel) => { const p = list[i]; return [tx('titulo-fila', p[0]), cell(p[1]), cell(p[2]), cell(p[3]), cell(p[4], 'compacto-600', 'text-align:right'), P.pill(p[5] ? 'Visible' : 'Oculto', sel ? 'white' : p[5] ? 'solid' : 'outline')]; },
    phone: (i) => { const p = list[i]; return { icon: 'doc', title: p[0], sub: `${p[1]} · ${p[3]}`, amount: p[4], pillBelow: [p[5] ? 'Visible' : 'Oculto', p[5] ? 'solid' : 'outline'], href: p[5] ? 'RW-ajustes-plan-editar-cel.dc.html' : 'RW-ajustes-plan-oculto-cel.dc.html' }; } });
};
const tagField = (tag = '', rep) => h('div', 'display:flex;flex-direction:column;gap:6px', h('div', 'display:flex;justify-content:space-between;align-items:baseline;gap:8px', tx('compacto-600', 'Etiqueta (opcional)'), tx('secundario', `${tag.length}/20`)), S.field({ value: tag }),
  h('span', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap', tx('secundario', 'Hasta 20 caracteres. En la app el plan se destaca con borde y esta etiqueta:'), tag && P.pill(tag, 'solid')), rep && P.note('info', rep));
const planForm = (o = {}) => (MARCA ? planForm333(o) : planFormViejo(o));
const planForm333 = (o = {}) => [o.summary && summary(o.summary),
  S.field({ label: 'Nombre', value: o.name ?? '', placeholder: 'Ej.: Paquete de 8 clases', error: o.nameErr }), tagField(o.tag, o.tagRep),
  h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start', S.field({ label: 'Vigencia', value: o.days || '30 días', right: 'down' }), S.field({ label: 'Clases incluidas', value: o.classes ?? '', placeholder: 'Ej.: 8', error: o.classesErr })),
  tx('secundario', 'Cantidad fija para todo el periodo.'),
  S.field({ label: 'Clases recomendadas por semana (opcional)', value: o.cap || 'Sin recomendación', right: 'down', hint: 'Solo es una sugerencia para la clienta; no limita sus reservas.' }),
  S.field({ label: 'Precio', value: o.price ?? '', placeholder: 'Ej.: 560,00', error: o.priceErr, hint: 'En bolivianos.' }),
  S.field({ label: 'Orden en la app', value: o.order ?? '', placeholder: 'Ej.: 1', error: o.orderErr, hint: 'Los planes se muestran a las clientas de menor a mayor.' }),
  o.edit && info('Las suscripciones vigentes y las compras ya iniciadas conservan su precio.'),
  o.fail && fail(o.fail), footer('Guardar', o.edit && segunda(o.hidden ? 'Mostrar en la app' : 'Ocultar en la app', { href: o.hidden ? '#' : 'RW-ajustes-plan-ocultar.dc.html' }))];
const planFormViejo = (o = {}) => [o.summary && summary(o.summary),
  S.field({ label: 'Nombre', value: o.name ?? '', placeholder: 'Ej.: Paquete de 8 clases', error: o.nameErr }),
  (ctx) => h('div', `display:grid;grid-template-columns:${ctx.wide ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr'};gap:10px;align-items:start`,
    S.field({ label: 'Vigencia', value: o.days || '30 días', right: 'down' }),
    h('div', o.days && o.days !== '30 días' ? '' : 'opacity:.55', S.field({ label: 'Tope semanal', value: o.cap || 'Sin tope', right: 'down', hint: 'Solo en planes de 60 y 90 días. Las clases extra no cuentan.' }))),
  S.field({ label: 'Clases incluidas', value: o.classes ?? '', placeholder: 'Ej.: 8', error: o.classesErr, hint: 'Cantidad fija para todo el periodo; ningún plan es ilimitado.' }),
  S.field({ label: 'Precio', value: o.price ?? '', placeholder: 'Ej.: 560,00', error: o.priceErr, hint: 'En bolivianos.' }),
  S.field({ label: 'Orden en la app', value: o.order ?? '', placeholder: 'Ej.: 1', error: o.orderErr, hint: 'Los planes se muestran a las clientas de menor a mayor.' }),
  o.edit && info('Las suscripciones vigentes y las compras ya iniciadas conservan su precio.'),
  o.fail && fail(o.fail), footer('Guardar', o.edit && segunda(o.hidden ? 'Mostrar en la app' : 'Ocultar en la app', { href: o.hidden ? '#' : 'RW-ajustes-plan-ocultar.dc.html' }))];
const BIM = { title: 'Editar plan', edit: true, name: 'Bimestral 16 clases', days: '60 días', cap: '3 clases por semana', classes: '16', price: '1.120,00', order: '6' };
const planes = catalog({ title: 'Planes', sub: 'El catálogo que las clientas ven al comprar un plan en la app.', create: 'Nuevo plan', newId: 'RW-ajustes-plan-nuevo', listId: 'RW-ajustes-planes',
  filterLabel: 'Visibilidad', filterOn: 'Todos', list: planTable, form: planForm, pager: 'Mostrando 1–9 de 9 · página 1 de 1' });
const hidePlan = dialog({ title: '¿Ocultar Bimestral 16 clases en la app?', text: 'Las clientas dejan de verlo para comprarlo. Quien ya lo tiene lo conserva, y puedes mostrarlo de nuevo cuando quieras.', actions: [W.act('Ocultar'), W.linkBtn('Cancelar')] });

// --- Sucursales ---------------------------------------------------------------------------------------------------------------------
const DIR = 'Av. García Lanza esq. calle 9, N.º 80, frente a Farmacorp';
const BRANCHES = [['Achumani', MARCA ? DIR : 'Calle 10 de Achumani'], ['Norte', 'Av. Norte 123']];
const ARCH_BRANCH = ['San Miguel', 'Calle Claudio Aliaga 1240'];
const branchTable = (b = {}) => {
  const list = b.archived ? [...BRANCHES, ARCH_BRANCH] : BRANCHES;
  return table({ cols: [{ label: 'Nombre', w: 'minmax(0,1fr)', sortable: false }, { label: 'Dirección', w: 'minmax(0,1.4fr)', sortable: false }],
    rows: list.map(() => ''), sel: b.sel, asRows: !MARCA && b.sel !== undefined,
    tableRow: (i, sel) => { const r = list[i]; return [h('span', 'display:flex;gap:8px;align-items:center;flex-wrap:wrap', tx('titulo-fila', r[0]), r === ARCH_BRANCH && P.pill('Archivada', sel ? 'white' : 'outline')), cell(r[1])]; },
    phone: (i) => { const r = list[i]; return { icon: 'pin', title: r[0], sub: r[1], pill: r === ARCH_BRANCH ? ['Archivada'] : undefined, href: r === ARCH_BRANCH ? 'RW-ajustes-sucursal-archivada-cel.dc.html' : 'RW-ajustes-sucursal-editar-cel.dc.html' }; } });
};
// Contact of a branch (follow-up 333): the Maps link and up to five WhatsApp numbers, each with its label.
const contacto = (o = {}) => { const nums = o.nums || []; const cols = 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:8px;align-items:start';
  return [S.field({ label: 'Link de Google Maps', value: o.maps ?? '', error: o.mapsErr, hint: 'Opcional. Lo abre el botón «Cómo llegar» en la app de clientas.' }),
    h('div', 'display:flex;flex-direction:column;gap:8px', tx('compacto-600', 'WhatsApp'), nums.length > 0 && h('div', cols, tx('secundario', 'Número'), tx('secundario', 'Etiqueta (opcional)'), h('span', 'width:48px')),
      nums.map(([n, l, e], i) => h('div', cols, S.field({ value: n, placeholder: '+591 69041516', error: e }), S.field({ value: l || '', placeholder: 'Ej.: Recepción' }), h('span', 'width:48px;height:52px;display:flex;align-items:center;justify-content:center', linkBtn('Quitar', { center: MARCA || false, danger: true, style: 'enlace-secundario' })))),
      nums.length < 5 ? h('span', '', P.smallBtn('Agregar número', 'plus')) : tx('secundario', 'Hasta 5 números.'), tx('secundario', 'Cada número sale en la app como «Escríbenos por WhatsApp». Con la etiqueta la clienta sabe a quién escribe.'))]; };
const branchForm = (o = {}) => [o.summary && summary(o.summary),
  S.field({ label: 'Nombre', value: o.name ?? '', placeholder: 'Ej.: Equipetrol', error: o.nameErr, hint: o.edit ? undefined : 'Aparecerá en el selector de sucursal al guardarla.' }),
  S.field({ label: 'Dirección', value: o.address ?? '', error: o.addressErr }), MARCA && contacto(o),
  o.edit && info('Esta sucursal ya aparece en el selector de la barra superior y en cada registro que depende de ella (clases, insumos, gastos); renombrarla no mueve esos datos.'),
  o.fail && fail(o.fail), footer('Guardar', o.edit && !o.archived && segunda('Archivar sucursal', { danger: MARCA, href: 'RW-ajustes-sucursal-archivar.dc.html' }))];
const ACH = { title: 'Editar sucursal', edit: true, name: 'Achumani', address: MARCA ? DIR : 'Calle 10 de Achumani', maps: 'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7', nums: [['+591 69041516', '']] };
const sucursales = catalog({ title: 'Sucursales', sub: 'Cada sucursal tiene una sola sala y alimenta el selector de la barra superior.', create: 'Nueva sucursal', newId: 'RW-ajustes-sucursal-nueva', listId: 'RW-ajustes-sucursales',
  filterLabel: 'Estado', filterOn: 'Activas', list: branchTable, form: branchForm, pager: 'Mostrando 1–2 de 2 · página 1 de 1' });
const archiveBranch = dialog({ title: '¿Archivar Achumani?', text: 'Deja de aparecer en el selector y no recibe clases nuevas. Su historial se conserva.', actions: [W.act('Archivar', { kind: 'danger' }), W.linkBtn('Cancelar')] });

// --- Reglas del estudio -------------------------------------------------------------------------------------------------------------
const FIXED = [...(MARCA ? [['Clases por semana', 'Sin límite · cada plan puede recomendar cuántas'], ['Ventana de cancelación', 'Hasta 2 h 30 antes la clase vuelve al plan; después se puede cancelar y la clase se descuenta']] : [['Ventana de cancelación', '2 h 30 antes de cada clase']]), ['Revisión del mínimo de reservas', '3 h antes de cada clase'], ['Fecha de inicio de un plan', 'Hasta 14 días después de la compra'], ['Membresía fundadora', '40 lugares · 15 % de descuento · se pierde con más de 7 días sin plan'], ['Invita a una amiga', '1 clase de invitada por persona · 1 invitación al mes · +1 clase cuando la amiga compra'], ['Evaluación nutricional pagada', 'Bs 70 · Bs 50 para la nutricionista']];
const FIXED_COORD = [...FIXED.slice(0, -1), ['Evaluación nutricional pagada', 'Con precio · el monto y el pago a la nutricionista los ve la administración']];
const CONFIG = [['Mínimo de reservas por clase', '2 reservas'], ['Días adelante que una clienta puede reservar', '7 días'], ['Impuestos sobre las ventas', '16 %'], ['Meta de renovación de la coordinadora', '80 % en los meses 1 a 6 · 85 % en los meses 7 a 12 · 90 % desde el mes 13'], ['Fecha de apertura', 'Todavía sin fecha']];
const VERSION = 'Versión 1 · valores iniciales';
const SAVED = 'Versión 2 · guardada el vie 27 nov por Ana Méndez';
const rules = (o = {}) => (ctx) => W.R([
  S.field({ label: 'Mínimo de reservas por clase', value: o.min || '2', error: o.minErr, hint: 'Una clase con menos reservas se cancela sola 3 h antes de empezar.' }),
  S.field({ label: 'Días adelante que una clienta puede reservar', value: o.err ? '45' : o.days || '7', error: o.err && 'Entre 1 y 30 días.', hint: 'Contando hoy. Las apps solo dejan reservar dentro de esos días.' }),
  S.field({ label: 'Impuestos sobre las ventas (%)', value: '16', hint: 'La parte de cada venta que se separa para impuestos.' }),
  tx('titulo-lista', 'Meta de renovación de la coordinadora'),
  h('div', `display:grid;grid-template-columns:${ctx.wide ? 'repeat(3,minmax(0,1fr))' : '1fr'};gap:12px`, S.field({ label: 'Meses 1 a 6 (%)', value: '80' }), S.field({ label: 'Meses 7 a 12 (%)', value: '85' }), S.field({ label: 'Desde el mes 13 (%)', value: '90' })),
  tx('secundario', 'Los meses se cuentan desde la fecha de apertura.'),
  S.field({ label: 'Fecha de apertura', placeholder: 'dd/mm/aaaa', icon: 'cal', hint: 'Déjala vacía hasta conocerla. Antes de esa fecha, las clientas pueden comprar con inicio el día de la apertura.' }),
  o.fail && fail(o.fail), h('div', ctx.wide ? 'display:flex' : 'display:flex;flex-direction:column', W.R([act('Guardar cambios', { busy: o.busy })], ctx)),
], ctx);
const suelta = (kids) => (ctx) => (MARCA && !ctx.wide ? W.R(kids, ctx) : panel(kids, 'padding:24px')(ctx));
const ruleCard = (title, note, list) => suelta([h('div', 'display:flex;flex-direction:column;gap:4px', tx('titulo-seccion', title), tx('secundario', note)), (ctx) => (ctx.wide ? W.sinCaja(S.facts(list)) : S.facts(list))]);
const fijas = (coord) => ruleCard('Reglas fijas', 'Solo cambian con una actualización del sistema.', coord ? FIXED_COORD : FIXED);
const reglasHead = { title: 'Reglas del estudio', sub: 'Las reglas que siguen las apps y el sistema. Un cambio llega a las apps en un minuto, sin actualizarlas.' };
const reglas = (id, title, o = {}) => page({ id, title: `Ajustes · Reglas del estudio · ${title}`, section: 'Ajustes · Reglas del estudio', lot: 17, group: 'Ajustes', page: 'Reglas del estudio', role: o.coord ? 'coord' : undefined, branch: 'Todo el estudio',
  covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces, layout: o.main ? 'wide' : 'half', head: reglasHead, top: [!o.coord && views(TABS, 3), o.notice],
  main: o.main || [o.coord ? ruleCard('Reglas configurables', `${VERSION}. Solo administración las cambia.`, CONFIG) : suelta([h('div', 'display:flex;flex-direction:column;gap:4px', tx('titulo-seccion', 'Puedes cambiar'), tx('secundario', o.version || VERSION)), rules(o)])],
  side: o.main ? undefined : [fijas(o.coord)] });

// --- QR del estudio -----------------------------------------------------------------------------------------------------------------
// A drawn stand-in for the bank's QR image (decoration: the real one is the image the Administrator uploads).
const qrArt = (() => {
  const n = 21; let cells = '';
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#93615D"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#93615D"/>`;
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
    if (!inFinder && ((x * 7 + y * 11 + x * y) % 5 < 2)) cells += `<rect x="${x}" y="${y}" width="1" height="1" fill="#93615D"/>`;
  }
  return `<svg viewBox="-1 -1 23 23" width="188" height="188" role="img" aria-label="QR de transferencia del estudio"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/>${cells}${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}</svg>`;
})();
const qrBox = (o = {}) => h('div', `width:220px;height:220px;flex-shrink:0;border-radius:${RADIO.principal}px;background:${C.crema};display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:inset 0 0 0 1px ${C.r200}`,
  o.image === 'error' ? tx('cuerpo', 'No pudimos mostrar el QR.', 'padding:0 16px;text-align:center') : o.image === 'loading' ? h('span', { style: `color:${C.r400}`, 'aria-hidden': 'true' }, icon('qr', 120)) : qrArt);
const qrCard = (o = {}) => (ctx) => P.card([qrBox(o), h('div', 'flex:1;min-width:200px;display:flex;flex-direction:column;align-items:flex-start;gap:10px',
  tx('titulo-seccion', 'QR de transferencia'), tx('cuerpo', MARCA ? 'Al subir uno nuevo, la app lo usa al instante.' : 'Es el QR que ven las clientas al pagar desde la app. Al subir uno nuevo, la app lo usa al instante.'),
  h('div', ctx.wide ? '' : 'align-self:stretch', W.R([act(o.busy ? 'Subiendo el QR…' : 'Subir un QR nuevo', { icon: o.busy ? undefined : 'upload', busy: o.busy })], ctx)),
  o.fail && fail(o.fail), o.image !== 'loading' && tx('secundario', o.test ? 'Es el QR de prueba del servidor' : o.done ? 'Actualizado el vie 27 nov' : 'Actualizado el mié 4 nov'))],
  `display:flex;${ctx.wide ? 'align-items:center' : 'flex-direction:column;align-items:stretch'};gap:20px;padding:${ctx.wide ? 24 : 16}px;max-width:1000px`);
const qr = (id, title, o = {}) => page({ id, title: `Ajustes · QR del estudio · ${title}`, section: 'Ajustes · QR del estudio', lot: 17, group: 'Ajustes', page: 'QR del estudio', branch: 'Todo el estudio',
  covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces, head: { title: 'QR del estudio', sub: 'El QR de transferencia que ven las clientas.' }, top: [views(TABS, 4)],
  main: o.main || [o.done && P.note('check', 'Subimos el QR nuevo. La app ya lo muestra.'), qrCard(o)] });

module.exports = [
  // Tipos de clase
  ...tipos('RW-ajustes-tipos', 'activos', { phoneReplaces: ['RW-ajustes-tipos-420.dc.html'] }),
  ...tipos('RW-ajustes-tipos-todos', 'filtro Todos con un tipo archivado', { filter: 'Todos', archived: true, pager: 'Mostrando 1–3 de 3 · página 1 de 1', covers: G(64) }),
  ...tipos('RW-ajustes-tipos-vacio', 'filtro sin resultados', { filter: 'Archivados', main: box(S.empty({ fig: 'side.png', title: 'No hay tipos de clase con este filtro.' })) }),
  ...tipos('RW-ajustes-tipos-cargando', 'cargando', { main: [h('div', { role: 'status', 'aria-label': 'Cargando tipos de clase…' }, W.skelList(2))], covers: A(131) }),
  ...tipos('RW-ajustes-tipos-error', 'error al cargar', { main: err('los tipos de clase'), covers: A(132) }),
  ...tipos('RW-ajustes-tipo-nuevo', 'nuevo tipo de clase', { form: { title: 'Nuevo tipo de clase' } }),
  ...tipos('RW-ajustes-tipo-errores', 'nuevo · faltan datos', { form: { title: 'Nuevo tipo de clase', summary: 3, nameErr: 'Escribe el nombre.', descErr: 'Escribe una descripción.', capErr: 'Entre 1 y 100 lugares.' } }),
  ...tipos('RW-ajustes-tipo-rechazo', 'nuevo · nombre repetido y límite', { form: { title: 'Nuevo tipo de clase', name: 'Reformer Pilates', nameErr: 'Ya existe un tipo de clase activo con ese nombre.', desc: 'Clase de reformer para quienes ya conocen el equipo.', cap: '8', equip: 'Reformer, con las cuerdas largas, la caja, la barra de pies ajustable y una colchoneta extra para la parte final de estiramientos en el piso', equipErr: 'Escribe hasta 160 caracteres.' }, covers: A(133) }),
  ...tipos('RW-ajustes-tipo-invalido', 'editar · valor no válido', { sel: 0, form: { ...MAT, cap: '10', fail: 'Revisa los datos: hay un valor que no es válido.' }, covers: G(66) }),
  ...tipos('RW-ajustes-tipo-editar', 'editar tipo de clase', { sel: 0, form: MAT, phoneReplaces: ['RW-ajustes-tipo-editar-420.dc.html'] }),
  ...tipos('RW-ajustes-tipo-archivar', 'confirmar archivar', { sel: 0, form: MAT, over: archiveType }),
  ...tipos('RW-ajustes-tipo-en-uso', 'no se puede archivar', { sel: 0, form: { ...MAT, fail: 'No puedes archivarlo: un horario semanal vigente lo usa.' } }),
  ...tipos('RW-ajustes-tipo-archivado', 'editar un tipo archivado', { filter: 'Todos', archived: true, sel: 2, pager: 'Mostrando 1–3 de 3 · página 1 de 1', form: { title: 'Editar tipo de clase', edit: true, archived: true, name: ARCH_TYPE[0], desc: ARCH_TYPE[1], cap: ARCH_TYPE[2], equip: ARCH_TYPE[3] }, covers: G(65) }),
  // Planes
  ...planes('RW-ajustes-planes', 'todos', { phoneReplaces: ['RW-ajustes-planes-420.dc.html'] }),
  ...planes('RW-ajustes-planes-vacio', 'filtro sin resultados', { filter: 'Ocultos', main: box(S.empty({ fig: 'side.png', title: 'No hay planes con este filtro.' })), covers: A(136) }),
  ...planes('RW-ajustes-planes-cargando', 'cargando', { main: [h('div', { role: 'status', 'aria-label': 'Cargando planes…' }, W.skelList(5))], covers: A(134) }),
  ...planes('RW-ajustes-planes-error', 'error al cargar', { main: err('los planes'), covers: A(135) }),
  ...planes('RW-ajustes-plan-nuevo', 'nuevo plan', { form: { title: 'Nuevo plan' } }),
  ...planes('RW-ajustes-plan-errores', 'nuevo · faltan datos', { form: { title: 'Nuevo plan', summary: 4, nameErr: 'Escribe el nombre.', classesErr: 'Entre 1 y 1.000 clases.', price: '0', priceErr: 'El precio debe ser mayor a cero.', orderErr: 'Un número desde 0.' }, covers: A(137) }),
  ...planes('RW-ajustes-plan-rechazo', 'editar · rechazo del servidor', { sel: 5, form: { ...BIM, fail: 'Revisa los datos: hay un valor que no es válido.' }, covers: [...A(138), ...G(66)] }),
  ...planes('RW-ajustes-plan-editar', 'editar plan', { sel: 5, form: BIM }),
  ...planes('RW-ajustes-plan-ocultar', 'confirmar ocultar', { sel: 5, form: BIM, over: hidePlan }),
  ...planes('RW-ajustes-plan-oculto', 'editar un plan oculto', { sel: 0, form: { title: 'Editar plan', edit: true, hidden: true, name: 'Pase de invitada', days: '30 días', classes: '1', price: '0,00', order: '0' } }),
  // Sucursales
  ...sucursales('RW-ajustes-sucursales', 'activas', { phoneReplaces: ['RW-ajustes-sucursales-420.dc.html'] }),
  ...sucursales('RW-ajustes-sucursales-todas', 'filtro Todas con una sucursal archivada', { filter: 'Todas', archived: true, pager: 'Mostrando 1–3 de 3 · página 1 de 1', covers: A(142) }),
  ...sucursales('RW-ajustes-sucursales-vacio', 'filtro sin resultados', { filter: 'Archivadas', main: box(S.empty({ fig: 'side.png', title: 'No hay sucursales con este filtro.' })), covers: A(141) }),
  ...sucursales('RW-ajustes-sucursales-cargando', 'cargando', { main: [h('div', { role: 'status', 'aria-label': 'Cargando sucursales…' }, W.skelList(2))], covers: A(139) }),
  ...sucursales('RW-ajustes-sucursales-error', 'error al cargar', { main: err('las sucursales'), covers: A(140) }),
  ...sucursales('RW-ajustes-sucursal-nueva', 'nueva sucursal', { form: { title: 'Nueva sucursal' } }),
  ...sucursales('RW-ajustes-sucursal-errores', 'nueva · faltan datos', { form: { title: 'Nueva sucursal', summary: 2, nameErr: 'Escribe el nombre.', addressErr: 'Escribe la dirección.' }, covers: A(143) }),
  ...sucursales('RW-ajustes-sucursal-editar', 'editar sucursal', { sel: 0, form: ACH }),
  ...sucursales('RW-ajustes-sucursal-archivar', 'confirmar archivar', { sel: 0, form: ACH, over: archiveBranch }),
  ...sucursales('RW-ajustes-sucursal-en-uso', 'no se puede archivar', { sel: 0, form: { ...ACH, fail: 'No puedes archivarla: tiene clases programadas o un horario semanal vigente.' }, covers: A(144) }),
  ...sucursales('RW-ajustes-sucursal-rechazo', 'editar · valor no válido', { sel: 1, form: { title: 'Editar sucursal', edit: true, name: 'Norte', address: 'Av. Norte 123', fail: 'Revisa los datos: hay un valor que no es válido.' }, covers: [...A(144), ...G(66)] }),
  ...sucursales('RW-ajustes-sucursal-archivada', 'editar una sucursal archivada', { filter: 'Todas', archived: true, sel: 2, pager: 'Mostrando 1–3 de 3 · página 1 de 1', form: { title: 'Editar sucursal', edit: true, archived: true, name: ARCH_BRANCH[0], address: ARCH_BRANCH[1] }, covers: G(65) }),
  // Reglas del estudio
  ...reglas('RW-ajustes-reglas', 'administradora', { phoneReplaces: ['RW-ajustes-reglas-420.dc.html'] }),
  ...reglas('RW-ajustes-reglas-errores', 'un dato fuera de rango', { err: true }),
  ...reglas('RW-ajustes-reglas-guardado', 'guardadas', { version: SAVED, days: '10', notice: P.note('check', 'Guardamos las reglas del estudio.') }),
  ...reglas('RW-ajustes-reglas-conflicto', 'otra persona guardó', { version: SAVED, days: '10', notice: P.note('alert', 'Alguien guardó otras reglas mientras editabas. Te mostramos las actuales: revisa y vuelve a guardar.') }),
  ...reglas('RW-ajustes-reglas-guardar-error', 'error al guardar', { fail: 'No pudimos guardar. Inténtalo de nuevo.', days: '10', covers: [...A(148), ...G(66)] }),
  ...reglas('RW-ajustes-reglas-cargando', 'cargando', { main: [(ctx) => h('div', { style: 'display:flex;flex-direction:column;gap:12px', role: 'status', 'aria-label': 'Cargando las reglas…' }, W.skelPanel()(ctx), W.skelPanel()(ctx))], covers: A(145) }),
  ...reglas('RW-ajustes-reglas-error', 'error al cargar', { main: err('las reglas del estudio'), covers: A(146) }),
  ...reglas('RW-ajustes-reglas-coordinadora', 'coordinadora · solo lectura', { coord: true, covers: A(147) }),
  // QR del estudio
  ...qr('RW-ajustes-qr', 'QR vigente', { phoneReplaces: ['RW-ajustes-qr-420.dc.html'] }),
  ...qr('RW-ajustes-qr-cargando', 'cargando', { image: 'loading', covers: G(67) }),
  ...qr('RW-ajustes-qr-prueba', 'todavía con el QR de prueba', { test: true, covers: A(151) }),
  ...qr('RW-ajustes-qr-subiendo', 'subiendo', { busy: true }),
  ...qr('RW-ajustes-qr-subido', 'QR nuevo subido', { done: true }),
  ...qr('RW-ajustes-qr-error', 'archivo no válido', { fail: 'Ese archivo no es una imagen que podamos usar. Elige un JPG, PNG o WEBP.' }),
  ...qr('RW-ajustes-qr-grande', 'imagen muy grande o fallo al subir', { fail: 'La imagen es muy grande. Elige una de hasta 5 MB y 4096 píxeles por lado.', covers: A(152) }),
  ...qr('RW-ajustes-qr-imagen-error', 'la imagen no se pudo mostrar', { image: 'error', covers: A(150) }),
  ...qr('RW-ajustes-qr-carga-error', 'error al cargar', { main: err('el QR del estudio'), covers: A(149) }),
  // Follow-up 333, whose boards had no phone, and the errors of its fields.
  ...(MARCA ? [
    ...planes('RW-ajustes-planes-recomendacion', 'recomendación y etiqueta'),
    ...planes('RW-ajustes-plan-editar-recomendacion', 'editar · recomendación y etiqueta', { sel: 5, form: { ...BIM, tag: 'Mejor precio' } }),
    ...planes('RW-ajustes-plan-etiqueta-repetida', 'editar · etiqueta repetida en la duración', { sel: 5, form: { ...BIM, tag: 'Mejor precio', tagRep: '«Bimestral 24 clases» también tiene etiqueta en Bimestral. Te recomendamos una sola etiqueta por duración para que destaque. Puedes guardar igual.' } }),
    ...sucursales('RW-ajustes-sucursal-editar-contacto', 'editar · mapa y WhatsApp', { sel: 0, form: ACH }),
    ...sucursales('RW-ajustes-sucursal-dos-numeros', 'editar · dos números', { sel: 0, form: { ...ACH, nums: [['+591 69041516', 'Recepción'], ['+591 70000014', 'Instructora de turno']] } }),
    ...sucursales('RW-ajustes-sucursal-contacto-errores', 'editar · mapa y números por corregir', { sel: 0, laptopH: 1130, form: { ...ACH, summary: 3, maps: 'maps.app.goo.gl/mnNDYQfm1F5TAUGy7', mapsErr: 'Pega un link que empiece con https://.', nums: [['69041516', 'Recepción', 'Escribe el número con el código del país, como +591 69041516.'], ['+591 70000014', 'Instructora de turno'], ['+591 70000014', '', 'Este número ya está en la lista.']] } }),
    ...sucursales('RW-ajustes-sucursal-cinco-numeros', 'editar · cinco números', { sel: 0, laptopH: 1130, form: { ...ACH, nums: [['+591 69041516', 'Recepción'], ['+591 70000014', 'Instructora de turno'], ['+591 70000015', 'Ventas'], ['+591 70000016', 'Nutrición'], ['+591 70000017', '']] } }),
    ...reglas('RW-ajustes-reglas-sin-tope', 'sin límite de clases por semana'),
  ] : []),
];
