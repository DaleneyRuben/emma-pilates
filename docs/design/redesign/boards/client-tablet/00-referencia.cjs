// Reference boards of the client app on a tablet (834 × 1194): two columns instead of a stretched phone (rules 31–33).
const { C, SOMBRA, h, tx } = require('../../kit/base.cjs');
const { screen, cols, panel } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const tabs = P.TABS.client.map(([i, l]) => [i, l]);
const board = (file, repoName, title, html) => ({ file, repoName, title, w: 834, h: 1194, html, section: 'Referencia · clientas en tablet' });
const T = (o) => screen({ w: 834, h: 1194, tabs, ...o });

const inicio = T({ on: 0, gap: 16, body: [P.topHome({ date: 'Viernes 27 de noviembre', bell: '3', initials: 'GT' }), P.greeting('Hola, Gilian'),
  cols([P.hero({ ey: 'Tu próxima clase · lun 30', title: '09:00 · Mat Pilates', lines: [['pin', 'Achumani · Daniela Ortiz']], fig: 'cobra_w.png', figO: { w: 230, bottom: 56, right: -40 }, pill: 'En 3 días', link: 'Ver mi reserva' })],
    [P.planCard({ n: 35, of: 36, name: 'Trimestral 36 clases', lines: ['Esta semana te quedan 4', 'Vence el mié 24 feb'], href: '#' }), P.btn('Reservar otra clase')], '1.15fr 1fr'),
  cols([P.sec('Tus próximas clases'), P.rows([{ type: 'Mat Pilates', top: 'lun 30 nov · 09:00', title: 'Mat Pilates', sub: 'Achumani · Daniela Ortiz', href: '#' }, { type: 'Reformer Pilates', top: 'mié 2 dic · 18:30', title: 'Reformer Pilates', sub: 'Achumani · Camila Rojas', href: '#' }, { type: 'Mat Pilates', top: 'vie 4 dic · 09:00', title: 'Mat Pilates', sub: 'Achumani · Daniela Ortiz', href: '#' }])],
    [P.sec('Accesos rápidos'), P.tiles([{ icon: 'leaf', label: 'Evaluación nutricional' }, { icon: 'heart', label: 'Invita a una amiga' }], 1)], '1.15fr 1fr'),
  h('img', { src: 'ill/reformer.png', alt: '', style: 'width:520px;opacity:.5;align-self:center;margin-top:40px;pointer-events:none' })] });

const cls = (top, type, trainer, state, sel) => ({ type, top, title: type, sub: `${trainer} · 50 min`, sel, ...(state === 'llena' ? { pill: ['Llena'] } : state === '1' ? { pill: ['1 lugar', 'solid'], href: '#' } : { right: state, href: '#' }) });
const reservar = T({ on: 1, gap: 14, body: [cols(
  [P.title('Reservar'), P.select('Sucursal: Achumani'),
    P.days([{ l: 'Hoy', n: 27 }, { l: 'sáb', n: 28 }, { l: 'dom', n: 29 }, { l: 'lun', n: 30, dot: 1 }, { l: 'mar', n: 1, on: 1 }, { l: 'mié', n: 2 }, { l: 'jue', n: 3 }]),
    P.note('cal', `Esa semana te quedan ${P.b('3 clases')}`), P.chips(['Todas', 'Cadillac', 'Mat Pilates', 'Reformer Pilates'], 0, true),
    P.sec('Martes 1 de diciembre', '10 clases'),
    P.rows([cls('09:00', 'Cadillac', 'Daniela Ortiz', '7 lugares'), cls('10:00', 'Reformer Pilates', 'Andrea Suárez', 'llena'), cls('11:00', 'Mat Pilates', 'Daniela Ortiz', '1', true), cls('12:00', 'Mat Pilates', 'Camila Rojas', '5 lugares'), cls('13:00', 'Reformer Pilates', 'Camila Rojas', '7 lugares'), cls('16:00', 'Cadillac', 'Andrea Suárez', '6 lugares'), cls('17:00', 'Mat Pilates', 'Andrea Suárez', '4 lugares')])],
  [h('div', 'height:66px'), panel([P.heroBig({ pill: 'Martes 1 de diciembre', hour: '11:00', name: 'Mat Pilates', lines: [['clock', '50 minutos · termina 11:50']], fig: 'side_w.png', figW: 150 }),
    S.facts([['Instructora', 'Daniela Ortiz'], ['Sucursal', 'Achumani'], ['Lugares', '1 de 8 libres'], ['Cancelas gratis hasta', 'mar 1 dic · 08:30']]),
    P.card([tx('titulo-fila', 'Sobre la clase'), tx('compacto', 'Pilates en colchoneta para fortalecer el centro, mejorar la postura y ganar movilidad, en grupos pequeños.')], 'padding:14px;display:flex;flex-direction:column;gap:6px'),
    P.btn('Reservar esta clase'), tx('compacto', 'Usarás 1 de tus 35 clases.', 'text-align:center')])])] });

const reservas = T({ on: 2, gap: 14, body: [P.title('Mis reservas'), cols(
  [P.sec('Próximas'), P.heroBig({ pill: 'Próxima · lun 30', hour: '09:00', name: 'Mat Pilates', lines: [['pin', 'Achumani · Daniela Ortiz']], fig: 'side_w.png', figW: 160, note: 'Cancelas gratis hasta el dom 29 nov a las 09:00.', cancel: 'Cancelar reserva' }),
    P.sec('Después'), P.rows([{ type: 'Reformer Pilates', top: 'mié 2 dic · 18:30', title: 'Reformer Pilates', sub: 'Achumani · Camila Rojas', href: '#' }, { type: 'Mat Pilates', top: 'vie 4 dic · 09:00', title: 'Mat Pilates', sub: 'Achumani · Daniela Ortiz', href: '#' }]),
    P.btn('Reservar otra clase', { kind: 'outline' })],
  [P.sec('Historial'), P.rows([{ type: 'Reformer Pilates', top: 'mié 25 nov · 18:30', title: 'Reformer Pilates', sub: 'Achumani · Camila Rojas', pillBelow: ['Asististe'] }, { type: 'Mat Pilates', top: 'lun 23 nov · 09:00', title: 'Mat Pilates', sub: 'Achumani · Daniela Ortiz', pillBelow: ['Asististe'] }, { type: 'Mat Pilates', top: 'vie 20 nov · 09:00', title: 'Mat Pilates', sub: 'Achumani · Daniela Ortiz', pillBelow: ['Cancelada'] }, { type: 'Cadillac', top: 'mié 18 nov · 18:30', title: 'Cadillac', sub: 'Achumani · Andrea Suárez', pillBelow: ['Asististe'] }]),
    P.link('Ver todo el historial')], '1.1fr 1fr')] });

const perfil = T({ on: 3, deco: 'plank', gap: 14, body: [P.title('Perfil'), cols(
  [P.card([h('span', `width:84px;height:84px;border-radius:42px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px ${C.r100}`, tx('cifra-grande', 'GT')), tx('titulo-seccion', 'Gilian Tejada', 'margin-top:6px'), tx('compacto', 'gilian@ejemplo.com'), tx('compacto', '+591 62300013'), h('div', 'margin-top:8px', P.smallBtn('Editar', 'pen'))], 'padding:22px 16px;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center'),
    P.planCard({ n: 35, of: 36, size: 60, ringLabel: false, ey: 'Plan actual', name: 'Trimestral 36 clases', lines: ['35 de 36 · vence el mié 24 feb'], leaf: false, href: '#' }),
    P.btn('Cerrar sesión', { kind: 'danger' }),
    tx('secundario', 'Emma Pilates Studio · versión 1.3.0', 'text-align:center'), h('div', 'display:flex;justify-content:center;gap:14px', P.link('Política de privacidad', { style: 'enlace-secundario' }), P.link('Cerrar mi cuenta', { style: 'enlace-secundario' }))],
  [P.sec('Tu plan'), P.menu([{ icon: 'leaf', label: 'Evaluación nutricional' }, { icon: 'heart', label: 'Invita a una amiga' }, { icon: 'doc', label: 'Facturas' }]),
    P.sec('Ajustes'), P.menu([{ icon: 'bell', label: 'Notificaciones', pill: ['3 sin leer', 'solid'] }, { icon: 'lock', label: 'Cambiar contraseña' }]),
    P.sec('Ayuda'), P.menu([{ icon: 'chat', label: 'Envíanos tu opinión' }, { icon: 'mail', label: 'Preguntas frecuentes' }])], '.82fr 1.18fr')] });

const login = screen({ w: 834, h: 1194, gap: 0, body: [h('div', 'flex:1;display:flex;align-items:center;justify-content:center', h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:340px' })),
  h('div', { style: `align-self:center;width:560px;box-sizing:border-box;margin-bottom:-34px;padding:34px 36px 52px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px`, 'data-c': 'hoja-de-acceso' }, [S.field({ label: 'Correo electrónico' }), S.field({ label: 'Contraseña', right: 'eye' }), h('div', 'height:2px'), P.btn('Iniciar sesión'), P.link('¿Olvidaste tu contraseña?'),
    h('div', 'display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px', tx('compacto', '¿No tienes una cuenta?'), h('a', { style: `color:${C.r600};display:inline-flex;align-items:center;min-height:44px`, href: '#' }, tx('enlace', 'Regístrate')))])] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

module.exports = [
  board('01T-iniciar-sesion.dc.html', '01T Iniciar Sesión (Tablet).dc.html', '01T · Iniciar sesión', login),
  board('02T-inicio.dc.html', '02T Inicio (Tablet).dc.html', '02T · Inicio', inicio),
  board('03T-reservar.dc.html', '03T Reservar (Tablet).dc.html', '03T · Reservar con el detalle al lado', reservar),
  board('05T-mis-reservas.dc.html', '05T Mis Reservas (Tablet).dc.html', '05T · Mis reservas', reservas),
  { ...board('18T-perfil.dc.html', '18T Perfil (Tablet).dc.html', '18T · Perfil', perfil), covers: ['CT-A-1'] },
];
