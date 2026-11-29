// The invite link (links.emmapilatesstudio.com/client/invite/CODE) when the app is not installed. It is a web page, not an app
// screen: no tab bar and no app header, but the same colours, type and components. An iPhone gets one button that copies the
// code and opens the App Store; a computer gets both stores; Android has no page (it goes straight to Google Play).
// Copy: apps/backend/src/booking/acquisition/invite-link-page.ts.
const { C, SOMBRA, RADIO, h, tx } = require('../../kit/base.cjs');
const { screen, ground } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const B = require('./10-acceso-0-base.cjs');
const { formEnd } = require('./10-acceso-b-crea-tu-cuenta.cjs');

const SEC = 'Acceso · página de invitación';
const svg = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="${d}"/></svg>`;
const APPLE = svg('M12 7c1-2 3-3 4-3 0 2-1 3-2.5 3.500M8 8c2 0 3 1 4 1s2-1 4-1c1.500 0 3 1 3.500 2.500-2 1-2.500 4 0 5.500-.800 2-2.300 4-3.800 4-1.200 0-1.700-.700-3.200-.700s-2 .700-3.200.700C6.300 20 4 16.500 4 13c0-3 2-5 4-5z');
const PLAY = svg('M5 4l14 8-14 8z');
// A store button. The phone page has one action, so it is the solid one; the computer offers two equal stores, both in outline.
const store = (ic, label, solid) => h('a', { style: `flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 16px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;${solid ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r600}`}`, href: '#', 'data-c': solid ? 'boton-solido' : 'boton' }, ic, tx('boton', label));
const brand = h('span', `align-self:flex-start;display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${C.blanco};box-shadow:${SOMBRA.disco}`, tx('etiqueta', 'Emma Pilates Studio'));
const heading = (text) => tx('titulo-pagina', text, '', { tag: 'h1', attrs: { style: `${require('../../kit/base.cjs').T['titulo-pagina']}margin:0` } });
const code = (value) => h('div', { style: `${P.HERO}padding:20px;display:flex;flex-direction:column;gap:8px`, 'data-c': 'tarjeta-principal' }, tx('etiqueta', 'Su código'), tx('cifra-grande', value));
const block = (title, value, buttons) => [brand, heading(title), value && code(value), h('div', 'display:flex;gap:12px;flex-wrap:wrap', buttons)];

const phone = (title, value, label) => B.bare(screen({ deco: 'none', gap: 14, body: block(title, value, store(APPLE, label, true)) }));
const wide = (kids, style, bg) => h('div', { style: `width:1280px;height:760px;position:relative;overflow:hidden;${bg || ground(1280, 760)}font-family:'Work Sans',sans-serif;color:${C.r600};box-sizing:border-box;${style}`, 'data-c': 'pantalla', 'data-sin-encabezado': '1', 'data-superficie': 'web' }, kids);
const computer = (title, value) => wide(h('main', 'width:100%;max-width:520px;display:flex;flex-direction:column;gap:20px', block(title, value, [store(APPLE, 'App Store'), store(PLAY, 'Google Play')])), 'display:flex;align-items:center;justify-content:center;padding:40px 16px;');

// Android: the three steps of a link that opens no page. The chat and the store are illustrations of what is not the app.
const step = (text) => tx('titulo-lista', text, '', { tag: 'h2', attrs: { style: `${require('../../kit/base.cjs').T['titulo-lista']}margin:0` } });
const chat = P.card([tx('compacto-600', 'Lucía'), tx('cuerpo', 'Únete a Emma Pilates Studio con mi código LUCIA: tu primera clase es gratis.'), tx('enlace', 'links.emmapilatesstudio.com/client/invite/LUCIA', 'overflow-wrap:anywhere')], 'display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:20px 20px 20px 6px');
const listing = P.card([h('div', 'display:flex;align-items:center;gap:12px', h('span', `width:56px;height:56px;border-radius:14px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden`, h('img', { src: 'emma-logo.png', alt: '', style: 'width:50px' })),
  h('span', 'display:flex;flex-direction:column;gap:2px;min-width:0', tx('titulo-fila', 'Emma Pilates Studio'), tx('secundario', 'Emma Pilates Studio'))),
  h('span', { style: `display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;border-radius:999px;border:1px solid ${C.r400};background:${C.blanco}`, role: 'img', 'aria-label': 'Botón «Instalar» de Google Play' }, PLAY, tx('boton-chico', 'Instalar'))], 'display:flex;flex-direction:column;gap:14px;padding:16px');
const col = (title, kids) => h('div', 'display:flex;flex-direction:column;gap:14px;min-width:0', step(title), kids);
const android = wide(h('div', 'display:grid;grid-template-columns:minmax(0,1fr) 390px;gap:48px;align-items:start', [
  h('div', 'display:flex;flex-direction:column;gap:28px', heading('Android · sin página'),
    h('div', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px;align-items:start', [col('1 · Toca el enlace', chat), col('2 · Google Play, directo', listing)]),
    P.note('info', 'El enlace no abre ninguna página: va directo a la ficha de Google Play con el código en el «install referrer». Al abrir la app por primera vez, «Crea tu cuenta» ya trae «Código de Lucía». Las tiendas se ven como ilustración.')),
  col('3 · La app con el código puesto', h('div', 'display:flex;flex-direction:column;gap:12px', formEnd))]), 'padding:44px 48px;', `background-color:${C.r50};`);

const bd = (file, title, html, w, hh, covers) => ({ ...B.board(file, title, html, SEC, covers), w, h: hh });
module.exports = [
  bd('CW01-invitacion-web.dc.html', 'CW01 · Enlace · iPhone sin la app: copiar y abrir App Store', phone('Lucía te regala tu primera clase', 'LUCIA', 'Copiar código y abrir App Store'), 390, 844),
  bd('CW01d-invitacion-web-sin-clase-gratis.dc.html', 'CW01d · Enlace · iPhone: código que no da clase gratis', phone('Daniela te invita a Emma Pilates Studio', 'DANIELA', 'Copiar código y abrir App Store'), 390, 844, ['CP-A-46']),
  bd('CW01e-invitacion-web-codigo-desconocido.dc.html', 'CW01e · Enlace · iPhone: código desconocido', phone('Tu primera clase en Emma Pilates Studio', null, 'Abrir App Store'), 390, 844, ['CP-A-47']),
  bd('CW01b-invitacion-android.dc.html', 'CW01b · Enlace · Android sin página: directo a Google Play', android, 1280, 760),
  bd('CW01c-invitacion-computadora.dc.html', 'CW01c · Enlace · computadora u otro equipo: las dos tiendas', computer('Lucía te regala tu primera clase', 'LUCIA'), 1280, 760),
  bd('CW01f-invitacion-computadora-codigo-desconocido.dc.html', 'CW01f · Enlace · computadora: código desconocido', computer('Tu primera clase en Emma Pilates Studio', null), 1280, 760, ['CP-A-48']),
];
