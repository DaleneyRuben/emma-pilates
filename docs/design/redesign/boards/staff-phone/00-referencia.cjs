// Reference boards of the staff app on a phone: the trainer's agenda and attendance list, the administrator's day and
// pending payments, and the staff sign-in with its biometric state. Copy follows apps/staff-mobile on main.
const { C, SOMBRA, h, tx } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const F = { agenda: 'E-I01.dc.html', lista: 'E-I06.dc.html', hoy: 'E-D01.dc.html', pagos: 'E-D02a.dc.html', login: 'E-A14.dc.html', bio: 'E-A15.dc.html' };
const board = (file, title, html) => ({ file, title, w: 390, h: 844, html, section: 'Referencia · equipo' });
const role = (text) => h('div', { style: 'display:flex;min-height:26px', 'data-c': 'rol' }, h('span', `display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${C.blanco};box-shadow:${SOMBRA.disco}`, tx('etiqueta', text)));
// Home header of a staff role: role capsule, then the title with the bell at the end of its line.
const head = (roleText, title, bell) => h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'encabezado-inicio' }, role(roleText),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:10px', h('h1', 'font-family:Lora,serif;font-size:30px;font-weight:500;line-height:1.1;margin:0', title), P.disc('bell', { badge: bell, href: '#', label: 'Notificaciones' })));

// --- Instructora · Mi agenda --------------------------------------------
const agenda = screen({ tabs: P.TABS.trainer, on: 0, gap: 10, body: [head('Instructora · Viernes 27 de noviembre', 'Hola, Daniela', '2'),
  P.hero({ ey: 'Próxima', title: '11:00 · Cadillac', lines: [['pin', 'Achumani · 50 min'], ['users', '3 de 8']], fig: 'plank_w.png', figO: { w: 118, bottom: 50, right: 0 }, compact: true, link: 'Ver la lista', linkHref: F.lista }),
  P.card([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', tx('etiqueta', 'Esta semana · clases por día', 'padding-left:4px'), P.smallBtn('Hoy')),
    P.days([{ l: 'Hoy', n: 27, c: 4, on: 1 }, { l: 'sáb', n: 28, c: 2 }, { l: 'dom', n: 29, c: '—' }, { l: 'lun', n: 30, c: 3 }, { l: 'mar', n: 1, c: 4 }, { l: 'mié', n: 2, c: 1 }, { l: 'jue', n: 3, c: 3 }], 4)], 'padding:10px 8px 10px;display:flex;flex-direction:column;gap:8px'),
  P.sec('Hoy · 4 clases'),
  P.rows([{ type: 'Mat Pilates', top: '08:00', title: 'Mat Pilates', sub: 'Achumani', right: '4 de 8', href: F.lista }, { type: 'Reformer Pilates', top: '09:00', title: 'Reformer Pilates', sub: 'Achumani', right: '8 de 8', href: F.lista }, { type: 'Mat Pilates', top: '18:00', title: 'Mat Pilates', sub: 'Achumani', right: '5 de 8', href: F.lista }])] });

// --- Instructora · Tomar asistencia -------------------------------------
const who = (initials, name, sub, on) => ({ initials, title: name, sub, chev: false, after: P.pair(['Vino', 'No vino'], on) });
const lista = screen({ tabs: P.TABS.trainer, on: 0, gap: 10, body: [P.title('Asistencia', { back: 'Agenda', href: F.agenda }),
  P.hero({ ey: 'Terminó a las 08:50', title: '08:00 · Mat Pilates', lines: [['check', 'Marcadas 2 de 4']], fig: 'side_w.png', figO: { w: 150, top: 8, right: -20 }, textW: 220 }).replace(/<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:\d+px;position:relative;min-height:44px"><span><\/span><\/div>/, '<div style="height:10px"></div>'),
  P.rows([who('LF', 'Lucía Fernández', '12.ª clase', 0), who('VQ', 'Valeria Quiroga', 'Primera clase', 0), who('IA', 'Isabel Arce', '3.ª clase'), who('SG', 'Sofía Guzmán', '7.ª clase')]),
  tx('compacto', 'Falta marcar a 2 clientas.', 'text-align:center'),
  P.btn('Guardar asistencia', { kind: 'off' }),
  P.link('Reportar una falla de equipo')] });

// --- Administradora · Hoy y Pagos pendientes ----------------------------
const total = (link) => P.hero({ ey: 'Por confirmar · 3', title: `Bs 3.035 <span style="font-family:'Work Sans',sans-serif;font-size:14px;font-weight:600;line-height:1.4">en total</span>`, raw: true, big: true, link, linkHref: F.pagos, textW: 300 });
const hoy = screen({ tabs: P.TABS.admin, on: 0, gap: 10, body: [head('Administradora', 'Hoy', '2'), total('Revisar'),
  h('div', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px', [P.statTile({ icon: 'money', figure: 'Bs 4.200', label: 'Sueldos', pill: ['2 por pagar'] }), P.statTile({ icon: 'lock', figure: 'Bs 850', label: 'Caja de hoy', pill: ['Sin cerrar'] }), P.statTile({ icon: 'tool', figure: '2', label: 'Fallas de equipos', pill: ['Abiertas'] }), P.statTile({ icon: 'snow', figure: '1', label: 'Congelamientos', pill: ['Por revisar'] })]),
  P.rows([{ icon: 'doc', title: 'Facturas por subir', pill: ['4'], href: '#', chev: true }])] });
const pay = (initials, name, sub, amount) => ({ initials, title: name, sub, amount, href: '#' });
const pagos = screen({ tabs: P.TABS.admin, on: 0, gap: 10, body: [P.title('Pagos pendientes', { back: 'Hoy', href: F.hoy }), total().replace(/<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:\d+px;position:relative;min-height:44px"><span><\/span><\/div>/, '<div style="height:12px"></div>'),
  P.sec('Por revisar', '3 pagos'),
  P.rows([pay('MP', 'Mariana Peña', 'Paquete de 8 clases · hace 34 minutos', 'Bs 476'), pay('SG', 'Sofía Guzmán', 'Trimestral 36 clases · hace 1 hora', 'Bs 1.862'), pay('FT', 'Fabiola Torrez', 'Paquete de 12 clases · hace 2 horas', 'Bs 697')])] });

// --- Iniciar sesión del equipo ------------------------------------------
const logo = h('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;min-height:0', h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:250px' }), role('Acceso del equipo'));
const auth = (kids) => screen({ gap: 0, body: [logo, h('div', { style: `margin:0 -16px -34px;padding:26px 20px 40px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px`, 'data-c': 'hoja-de-acceso' }, kids)] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');
const login = auth([S.field({ label: 'Correo electrónico' }), S.field({ label: 'Contraseña', right: 'eye' }), h('div', 'height:2px'), P.btn('Iniciar sesión', { href: F.agenda }), P.link('¿Olvidaste tu contraseña?')]);
const bio = auth([h('h1', 'font-family:Lora,serif;font-size:24px;font-weight:500;line-height:1.15;margin:0;text-align:center', 'Hola de nuevo'), h('div', 'height:2px'), P.btn('Entrar con Face ID', { icon: 'face', href: F.hoy }), P.btn('Usar otra cuenta', { kind: 'outline', href: F.login })]);

module.exports = [
  board(F.agenda, 'I01 · Mi agenda · hoy con próxima clase', agenda), board(F.lista, 'I06 · Tomar asistencia · falta marcar', lista),
  board(F.hoy, 'D01 · Inicio de la administradora · Hoy con pendientes', hoy), { ...board(F.pagos, 'D02a · Pagos pendientes · por confirmar', pagos), covers: ['EP-C-7'] },
  board(F.login, 'A14 · Iniciar sesión del equipo', login), { ...board(F.bio, 'A15 · Bienvenida con Face ID', bio), covers: ['EP-A-3'] },
];
module.exports.F = F;
