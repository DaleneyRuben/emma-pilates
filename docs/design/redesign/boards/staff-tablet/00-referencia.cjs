// Reference boards of the staff app on a tablet (834 × 1194): list and detail side by side, the way it is used at the desk.
const { C, SOMBRA, h, tx } = require('../../kit/base.cjs');
const { screen, cols, panel } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const board = (file, title, html) => ({ file, title, w: 834, h: 1194, html, section: 'Referencia · equipo en tablet' });
const T = (o) => screen({ w: 834, h: 1194, ...o });
const strip = (tabs) => tabs.map(([i, l]) => [i, l]);
const role = (text) => h('div', 'display:flex;min-height:26px', h('span', `display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${C.blanco};box-shadow:${SOMBRA.disco}`, tx('etiqueta', text)));
const head = (roleText, title, bell) => h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'encabezado-inicio' }, role(roleText),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:10px', h('h1', 'font-family:Lora,serif;font-size:30px;font-weight:500;line-height:1.1;margin:0', title), P.disc('bell', { badge: bell, href: '#', label: 'Notificaciones' })));
const bare = (html) => html.replace(/<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:\d+px;position:relative;min-height:44px"><span><\/span><\/div>/, '<div style="height:12px"></div>');

// --- Instructora · agenda con la lista de la clase elegida ---------------
const who = (initials, name, sub, on) => ({ initials, title: name, sub, chev: false, after: P.pair(['Vino', 'No vino'], on) });
const agenda = T({ tabs: strip(P.TABS.trainer), on: 0, gap: 14, body: [head('Instructora · Viernes 27 de noviembre', 'Hola, Daniela', '2'), cols(
  [P.card([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', tx('etiqueta', 'Esta semana · clases por día', 'padding-left:4px'), P.smallBtn('Hoy')),
    P.days([{ l: 'Hoy', n: 27, c: 4, on: 1 }, { l: 'sáb', n: 28, c: 2 }, { l: 'dom', n: 29, c: '—' }, { l: 'lun', n: 30, c: 3 }, { l: 'mar', n: 1, c: 4 }, { l: 'mié', n: 2, c: 1 }, { l: 'jue', n: 3, c: 3 }], 4)], 'padding:10px 8px;display:flex;flex-direction:column;gap:8px'),
    P.sec('Hoy · 4 clases'),
    P.rows([{ type: 'Mat Pilates', top: '08:00', title: 'Mat Pilates', sub: 'Achumani', right: '6 de 8', sel: true, href: '#' }, { type: 'Reformer Pilates', top: '09:00', title: 'Reformer Pilates', sub: 'Achumani', right: '8 de 8', href: '#' }, { type: 'Cadillac', top: '11:00', title: 'Cadillac', sub: 'Achumani', right: '3 de 8', href: '#' }, { type: 'Mat Pilates', top: '18:00', title: 'Mat Pilates', sub: 'Achumani', right: '5 de 8', href: '#' }])],
  [panel([bare(P.hero({ ey: 'En curso · termina 08:50', title: '08:00 · Mat Pilates', lines: [['check', 'Marcadas 4 de 6']], fig: 'side_w.png', figO: { w: 130, top: 10, right: -16 }, textW: 220 })),
    P.sec('Asistencia'),
    P.rows([who('LF', 'Lucía Fernández', '12.ª clase', 0), who('VQ', 'Valeria Quiroga', 'Primera clase', 0), who('IA', 'Isabel Arce', '3.ª clase', 1), who('SG', 'Sofía Guzmán', '7.ª clase', 0), who('MP', 'Mariana Peña', '21.ª clase'), who('PM', 'Paola Méndez', '5.ª clase')]),
    tx('compacto', 'Falta marcar a 2 clientas.', 'text-align:center'), P.btn('Guardar asistencia', { kind: 'off' }), P.link('Reportar una falla de equipo')])], '1fr 1fr')] });

// --- Administradora · pagos con la revisión al lado ----------------------
const pay = (initials, name, sub, amount, sel) => ({ initials, title: name, sub, amount, sel, href: '#' });
const pagos = T({ tabs: strip(P.TABS.admin), on: 0, gap: 14, body: [P.title('Pagos pendientes', { back: 'Hoy' }), cols(
  [bare(P.hero({ ey: 'Por confirmar · 3', title: `Bs 1.428 <span style="font-family:'Work Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.4">en total</span>`, raw: true, big: true, textW: 300 })),
    P.sec('Por revisar', '3 pagos'),
    P.rows([pay('MP', 'Mariana Peña', 'Paquete de 8 clases · hace 34 minutos', 'Bs 476', true), pay('SG', 'Sofía Guzmán', 'Trimestral 36 clases · hace 1 hora', 'Bs 560'), pay('IA', 'Isabel Arce', 'Paquete de 12 clases · hace 2 horas', 'Bs 392')])],
  [panel([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', tx('titulo-bloque', 'Revisar pago'), P.pill('Pendiente')),
    P.card([tx('etiqueta', 'Monto a verificar'), tx('cifra-grande', 'Bs 476'), tx('compacto', 'Mariana Peña · Paquete de 8 clases')], 'padding:16px;display:flex;flex-direction:column;gap:6px'),
    S.facts([['Precio del plan', 'Bs 560'], ['Descuento 15 %', '−Bs 84'], ['Total', 'Bs 476'], ['Transferencia', 'Enviado el vie 27 nov · 09:07']]),
    h('div', { style: `height:230px;border-radius:16px;border:1px solid ${C.r200};background:${C.r50};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px`, 'data-c': 'comprobante' }, P.icoDisc('doc', 48), tx('compacto-600', 'Comprobante'), h('a', { style: `color:${C.r600};min-height:44px;display:inline-flex;align-items:center`, href: '#' }, tx('enlace', 'Ampliar'))),
    P.btn('Confirmar pago'), P.btn('Rechazar', { kind: 'danger' })])], '1fr 1fr')] });

// --- Administradora · Hoy ------------------------------------------------
const hoy = T({ tabs: strip(P.TABS.admin), on: 0, gap: 14, body: [head('Administradora', 'Hoy', '2'), cols(
  [P.hero({ ey: 'Por confirmar · 3', title: `Bs 1.428 <span style="font-family:'Work Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.4">en total</span>`, raw: true, big: true, link: 'Revisar', textW: 300, fig: 'reformer_w.png', figO: { w: 220, bottom: 60, right: -60 } }),
    P.rows([{ icon: 'doc', title: 'Facturas por subir', pill: ['4'], href: '#', chev: true }])],
  [h('div', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px', [P.statTile({ icon: 'money', figure: 'Bs 4.200', label: 'Sueldos', pill: ['2 por pagar'] }), P.statTile({ icon: 'lock', figure: 'Bs 850', label: 'Caja de hoy', pill: ['Sin cerrar'] }), P.statTile({ icon: 'tool', figure: '2', label: 'Fallas de equipos', pill: ['Abiertas'] }), P.statTile({ icon: 'snow', figure: '1', label: 'Congelamientos', pill: ['Por revisar'] })])], '1fr 1fr')] });

const login = T({ gap: 0, body: [h('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px', h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:340px' }), role('Acceso del equipo')),
  h('div', { style: `align-self:center;width:560px;box-sizing:border-box;margin-bottom:-34px;padding:34px 36px 52px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px`, 'data-c': 'hoja-de-acceso' }, [S.field({ label: 'Correo electrónico' }), S.field({ label: 'Contraseña', right: 'eye' }), h('div', 'height:2px'), P.btn('Iniciar sesión'), P.link('¿Olvidaste tu contraseña?')])] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

module.exports = [
  board('E-A14T-iniciar-sesion.dc.html', 'A14T · Iniciar sesión del equipo', login),
  board('E-I01T-mi-agenda-con-lista.dc.html', 'I01T · Mi agenda con la lista de la clase', agenda),
  board('E-D01T-hoy.dc.html', 'D01T · Inicio de la administradora · Hoy', hoy),
  board('E-D02aT-pagos-con-revision.dc.html', 'D02aT · Pagos pendientes con la revisión al lado', pagos),
];
