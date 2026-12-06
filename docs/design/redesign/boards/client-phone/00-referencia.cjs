// Reference boards of the client app on a phone: the screens option 3 already resolved, plus sign-in and its biometric state.
// Copy follows the code of main (packages/mobile-core, apps/client-mobile); where option 3 words something differently the
// difference is listed in docs/design/redesign-coverage.md under «Decisiones abiertas».
const { C, SOMBRA, h, tx, icon, esc } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const tabs = P.TABS.client;
const F = { inicio: 'C02-inicio-con-plan.dc.html', promo: 'C02p-inicio-con-promociones.dc.html', reservar: 'C03-reservar.dc.html', reservas: 'C05-mis-reservas.dc.html', perfil: 'C18-perfil.dc.html', login: 'C01h-iniciar-sesion-hoja-con-logo.dc.html', bio: 'C01w-bienvenida-biometrica.dc.html', bioAndroid: 'C01w2-bienvenida-biometrica-android.dc.html', visor: 'C02v-promocion-pantalla-completa.dc.html', zoom: 'C02v2-promocion-con-zoom.dc.html' };
const board = (file, title, html, section) => ({ file, title, w: 390, h: 844, html, section });

// --- Inicio -------------------------------------------------------------
const homeTop = [P.topHome({ date: 'Viernes 27 de noviembre', bell: '3', initials: 'GT', bellHref: '#', avatarHref: F.perfil }), P.greeting('Hola, Gilian')];
const nextClass = (o = {}) => P.hero({ ey: 'Tu próxima clase · lun 30', title: '09:00 · Mat Pilates', lines: [['pin', 'Achumani · Daniela Ortiz']], fig: 'cobra_w.png', figO: { w: o.compact ? 170 : 200, bottom: o.compact ? 50 : 54, right: o.compact ? -30 : -46 }, compact: o.compact, pill: 'En 3 días', link: 'Ver mi reserva', linkHref: F.reservas });
const plan = (o = {}) => P.planCard({ n: 35, of: 36, name: 'Trimestral 36 clases', lines: ['Esta semana te quedan 4 · vence el mié 24 feb'], href: '#', ...o });
const shortcuts = [P.sec('Accesos rápidos'), P.tiles([{ icon: 'leaf', label: 'Evaluación nutricional' }, { icon: 'heart', label: 'Invita a una amiga' }])];
const inicio = screen({ tabs, on: 0, body: [...homeTop, nextClass(), P.btn('Reservar otra clase', { href: F.reservar }), plan(), ...shortcuts] });
// --- La promoción en pantalla completa (seguimiento 319) ----------------
// The studio's artwork is 16:9 (the server keeps 1440 × 810); the boards draw a stand-in poster with the card's illustration.
const poster = (w, p, style = '') => { const k = w / 390; const s = (n) => `${(n * k).toFixed(1)}px`;
  return h('div', `position:relative;width:${w}px;height:${(w * 9 / 16).toFixed(1)}px;overflow:hidden;background:linear-gradient(120deg,${C.r50},${C.r200} 70%,${C.r300});color:${C.r600};${style}`,
    h('img', { src: `ill/${p.card.fig}`, alt: '', style: `position:absolute;right:${s(-20)};bottom:${s(-10)};width:${s(230)};opacity:.95` }),
    h('div', `position:absolute;left:${s(22)};top:${s(20)};width:${s(200)};display:flex;flex-direction:column;gap:${s(4)}`,
      h('span', `font-family:'Work Sans',sans-serif;font-size:${s(9)};letter-spacing:.18em;text-transform:uppercase;font-weight:600`, 'Emma Pilates Studio'),
      h('span', `font-family:Lora,serif;font-style:italic;font-size:${s(26)};line-height:1.05`, p.title),
      h('span', `font-family:'Work Sans',sans-serif;font-size:${s(11)};line-height:1.35`, p.poster)),
    h('div', `position:absolute;left:0;right:0;bottom:0;padding:${s(6)} ${s(22)};background:${C.r600};color:${C.blanco};font-family:'Work Sans',sans-serif;font-size:${s(8)};white-space:nowrap`, p.fine));
};
const PROMOS = [
  { title: 'Trae a una amiga en diciembre', text: 'Su primera clase es gratis', poster: 'Invítala con tu código desde la app y su primera clase corre por nuestra cuenta.', fine: 'Una invitada por clienta con plan activo · válido hasta el 31 de diciembre', card: { fig: 'reformer.png', figW: 150, figL: -40, figB: 20 } },
  { title: 'Plan anual', text: 'Dos meses de regalo', poster: 'Paga 10 meses y entrena 12. Congela tu plan cuando viajes.', fine: 'Cupos limitados · hasta el 15 de enero', card: { fig: 'plank.png', figW: 62, figL: 5, figB: 6 } },
  { title: 'Promoción navideña', text: '20 % de descuento en cualquier plan', poster: '20 % de descuento en el plan bimestral, trimestral o anual.', fine: 'No acumulable con otras promociones · hasta el 24 de diciembre', card: { fig: 'cobra_w.png', figW: 120, figL: -30, figB: 6 } },
];
const dark = (kids) => h('div', { style: `width:390px;height:844px;position:relative;overflow:hidden;background:#1E1716;font-family:'Work Sans',sans-serif;color:${C.blanco}`, 'data-c': 'visor' }, kids);
const count = (i) => h('span', `position:absolute;left:16px;top:74px;font-size:14px;font-weight:600;letter-spacing:.04em;opacity:.85`, `${i + 1} de ${PROMOS.length}`);
const closeX = h('a', { href: F.promo, style: 'position:absolute;right:16px;top:62px;z-index:2;width:44px;height:44px;border-radius:50%;background:rgba(255,251,251,.14);display:flex;align-items:center;justify-content:center', 'aria-label': 'Cerrar' }, icon('x', 22, C.blanco));
const slide = (p, i) => h('div', 'flex:none;width:390px;height:844px;scroll-snap-align:start;position:relative', count(i),
  h('a', { href: F.zoom, style: 'position:absolute;left:0;top:300px;display:block', 'aria-label': 'Acercar' }, poster(390, p)),
  h('div', 'position:absolute;left:20px;right:20px;top:540px;display:flex;flex-direction:column;gap:6px',
    h('span', 'font-family:Lora,serif;font-size:24px;font-weight:500;line-height:1.15', esc(p.title)), h('span', 'font-size:15px;line-height:1.45;opacity:.85', esc(p.text))));
const visor = dark([h('div', 'display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;width:100%;height:100%', PROMOS.map(slide)), closeX]);
const zoom = dark([count(0), h('a', { href: F.visor, style: 'position:absolute;left:0;top:200px;display:block;width:390px;height:483px;overflow:hidden', 'aria-label': 'Alejar' }, poster(940, PROMOS[0], 'position:absolute;left:-120px;top:-60px')), closeX]);
const inicioPromo = screen({ tabs, on: 0, gap: 10, body: [...homeTop, nextClass({ compact: true }), P.btn('Reservar otra clase', { href: F.reservar }),
  S.pstrip(PROMOS.map((p, i) => ({ ...p.card, ey: `Promoción · ${i + 1} de ${PROMOS.length}`, title: p.title, text: p.text, href: F.visor }))),
  plan({ leaf: false }), ...shortcuts] });

// --- Reservar -----------------------------------------------------------
const cls = (top, type, trainer, state) => ({ type, top, title: type, sub: `${trainer} · 50 min`, ...(state === 'llena' ? { pill: ['Llena'] } : state === '1' ? { pill: ['1 lugar', 'solid'], href: '#' } : { right: state, href: '#' }) });
const reservar = screen({ tabs, on: 1, gap: 10, body: [P.title('Reservar'), P.select('Sucursal: Achumani'),
  P.days([{ l: 'Hoy', n: 27 }, { l: 'sáb', n: 28 }, { l: 'dom', n: 29 }, { l: 'lun', n: 30, dot: 1 }, { l: 'mar', n: 1, on: 1 }, { l: 'mié', n: 2, dot: 1 }, { l: 'jue', n: 3 }]),
  P.note('cal', `Esa semana te quedan ${P.b('3 clases')}`),
  P.chips(['Todas', 'Cadillac', 'Mat Pilates', 'Reformer Pilates']),
  P.sec('Martes 1 de diciembre', '10 clases'),
  P.rows([cls('09:00', 'Cadillac', 'Daniela Ortiz', '7 lugares'), cls('10:00', 'Reformer Pilates', 'Andrea Suárez', 'llena'), cls('11:00', 'Mat Pilates', 'Daniela Ortiz', '1'), cls('12:00', 'Mat Pilates', 'Camila Rojas', '5 lugares'), cls('13:00', 'Reformer Pilates', 'Camila Rojas', '7 lugares')])] });

// --- Mis reservas -------------------------------------------------------
const reservas = screen({ tabs, on: 2, gap: 10, body: [P.title('Mis reservas'), P.seg(['Próximas', 'Historial']),
  P.heroBig({ pill: 'Próxima · lun 30', hour: '09:00', name: 'Mat Pilates', lines: [['pin', 'Achumani · Daniela Ortiz']], fig: 'side_w.png', figW: 150, cancel: 'Cancelar reserva' }),
  P.sec('Después'),
  P.rows([{ type: 'Reformer Pilates', top: 'mié 2 dic · 18:30', title: 'Reformer Pilates', sub: 'Achumani · Camila Rojas', href: '#' }, { type: 'Mat Pilates', top: 'vie 4 dic · 09:00', title: 'Mat Pilates', sub: 'Achumani · Daniela Ortiz', href: '#' }]),
  P.btn('Reservar otra clase', { kind: 'outline', href: F.reservar })] });

// --- Perfil -------------------------------------------------------------
const perfil = screen({ tabs, on: 3, deco: 'plank', gap: 10, body: [P.title('Perfil'),
  h('div', 'display:flex;align-items:center;gap:14px;margin-top:4px', h('span', `width:68px;height:68px;border-radius:34px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 0 0 4px ${C.blanco}`, tx('cifra', 'GT')),
    h('div', 'display:flex;flex-direction:column;gap:2px;min-width:0', tx('titulo-bloque', 'Gilian Tejada'), tx('secundario', 'gilian@ejemplo.com'), tx('secundario', '🇧🇴 +591 62300013'))),
  P.smallBtn('Editar', 'pen'),
  P.planCard({ n: 35, of: 36, ey: 'Plan actual', name: 'Trimestral 36 clases', lines: ['Vence el mié 24 feb'], leaf: false, href: '#' }),
  P.sec('Tu plan'), P.menu([{ icon: 'leaf', label: 'Evaluación nutricional' }, { icon: 'heart', label: 'Invita a una amiga' }, { icon: 'doc', label: 'Facturas' }]),
  P.sec('Ajustes'), P.menu([{ icon: 'bell', label: 'Notificaciones', pill: ['3 sin leer', 'solid'] }, { icon: 'lock', label: 'Cambiar contraseña' }])] });

// --- Iniciar sesión -----------------------------------------------------
// Logo on the ground, the form in a white sheet anchored to the bottom (follow-up 288). No system header: the logo is the header.
const logo = h('div', 'flex:1;display:flex;align-items:center;justify-content:center;min-height:0', h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:250px' }));
const sheetBox = (kids) => h('div', { style: `margin:0 -16px -34px;padding:26px 20px 40px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px`, 'data-c': 'hoja-de-acceso' }, kids);
const auth = (kids) => screen({ gap: 0, body: [logo, sheetBox(kids)] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');
const login = auth([S.field({ label: 'Correo electrónico' }), S.field({ label: 'Contraseña', right: 'eye' }), h('div', 'height:2px'), P.btn('Iniciar sesión', { href: F.inicio }), P.link('¿Olvidaste tu contraseña?'),
  h('div', 'display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px', tx('compacto', '¿No tienes una cuenta?'), h('a', { style: `color:${C.r600};display:inline-flex;align-items:center;min-height:44px`, href: '#' }, tx('enlace', 'Regístrate')))]);
const bio = (ic, action, noteText) => auth([tx('titulo-seccion', 'Hola de nuevo', 'text-align:center', { tag: 'h1', attrs: { style: 'font-family:Lora,serif;font-size:24px;font-weight:500;line-height:1.15;margin:0;text-align:center' } }), h('div', 'height:2px'),
  P.btn(action, { icon: ic, href: F.inicio }), P.btn('Usar otra cuenta', { kind: 'outline', href: F.login }), noteText && tx('secundario', noteText, 'text-align:center')]);

module.exports = [
  board(F.inicio, 'C02 · Inicio con plan y próxima clase', inicio, 'Referencia · clientas'),
  board(F.promo, 'C02p · Inicio con promociones', inicioPromo, 'Referencia · clientas'),
  { ...board(F.visor, 'C02v · La promoción en pantalla completa', visor, 'Referencia · clientas') },
  { ...board(F.zoom, 'C02v2 · La promoción con zoom', zoom, 'Referencia · clientas') },
  board(F.reservar, 'C03 · Reservar', reservar, 'Referencia · clientas'),
  board(F.reservas, 'C05 · Mis reservas', reservas, 'Referencia · clientas'),
  board(F.perfil, 'C18 · Perfil', perfil, 'Referencia · clientas'),
  board(F.login, 'C01h · Iniciar sesión', login, 'Referencia · clientas'),
  { ...board(F.bio, 'C01w · Bienvenida con Face ID', bio('face', 'Entrar con Face ID'), 'Referencia · clientas'), covers: ['CP-A-2'] },
  { ...board(F.bioAndroid, 'C01w2 · Bienvenida con huella (Android)', bio('huella', 'Entrar con tu huella', '«Usar otra cuenta» quita la huella de este celular.'), 'Referencia · clientas'), covers: ['CP-A-3'] },
];
module.exports.F = F;
