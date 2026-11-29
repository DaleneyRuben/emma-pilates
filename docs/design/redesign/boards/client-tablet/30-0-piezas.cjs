// Shared pieces of the client tablet, part 2 (30-*): the states of the main tablet screens. It exports no boards.
// The access pages without a session go through AuthenticationScreen → auth-tablet-sheet.tsx (`TabletAuthScreen`, follow-up 289):
//   the 300 pt logo on the ground, the back disc top left when the page has a `topBar`, and a 560 pt white sheet anchored to the
//   bottom holding, in this order, the outcome disc (OutcomeDisc on `card`: the 72 pt rosa 50 disc with its 200 rule, centred), the
//   title, the page's text and fields, then its actions. Sign-in (login-screen.tsx) keeps its own 380 pt logo and the same sheet.
// The outcome pages that use StatusLayout (verify-email-screen.tsx) draw the icon on its white disc and the title on the ground,
//   then the line and the actions in a centred `TabletColumn` of 480 (as 11T).
// On the split screens (SplitPanels) nothing is chosen yet: the right panel holds the code's EmptyState `panel` — the white state card
//   with the glyph on its 50 disc, the short title and the sentence, centred in the panel (session-panel.tsx, invoice-panel.tsx).
const M = require('./10-muestra-0-piezas.cjs');
const { SOMBRA, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const { P, S, C, h, tx, W, H, tabs } = M;

const bare = (html) => html.replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

// The way back on the ground, as on 20T: the white disc and the previous screen's name.
const atras = (text, href) => h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;align-self:flex-start;color:${C.r600};text-decoration:none`, href },
  h('span', `width:36px;height:36px;border-radius:18px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:${SOMBRA.disco}`, icon('back', 18)), tx('compacto-600', text));

// OutcomeDisc on the sheet: 72 pt, rosa 50 with its 200 rule, the glyph in rosa profundo, centred over the title.
const disco = (ic) => h('span', { style: `width:72px;height:72px;border-radius:36px;background:${C.r50};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;align-self:center;flex-shrink:0`, 'aria-hidden': 'true' }, icon(ic, 32));

// hoja(kids, { back, backHref, logoW }) — TabletAuthScreen: the logo fills the ground over a 560 sheet anchored to the bottom.
// A sheet taller than the screen pushes the logo up to its minimum place and runs past the foot (the page scrolls as one).
const hoja = (kids, o = {}) => bare(screen({ w: W, h: H, gap: 0, deco: 'none', over: o.back && h('div', 'position:absolute;left:32px;top:44px', atras(o.back, o.backHref)), body: [
  h('div', `flex:1;display:flex;align-items:center;justify-content:center;min-height:${o.logoMin || 150}px`, h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: `width:${o.logoW || 300}px` })),
  h('div', { style: `align-self:center;width:560px;box-sizing:border-box;margin-bottom:-34px;padding:34px 40px 52px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px;flex-shrink:0`, 'data-c': 'hoja-de-acceso' }, kids)] }));
// The page's title inside the sheet: the kit's header, with no back control (the way back is on the ground).
const titulo = (text) => P.title(text).replace('margin:7px 0 0', 'margin:0');
// The actions under the text (`styles.actions`).
const acciones = (kids) => h('div', 'display:flex;flex-direction:column;gap:12px;margin-top:4px', kids);

// StatusLayout on a tablet (11T): the icon on its white disc and the title on the ground, the line and what follows in a 480 column;
// the actions end that column (the code pins them on its footer panel, rule 27).
const insignia = (ic) => h('span', { style: `width:64px;height:64px;border-radius:32px;background:${C.blanco};box-shadow:0 4px 14px -8px rgba(147,97,93,.35);display:inline-flex;align-items:center;justify-content:center;margin-top:8px`, 'aria-hidden': 'true' }, icon(ic, 28));
const estado = (o) => screen({ w: W, h: H, deco: 'none', bg: M.BG, gap: 14, body: [insignia(o.icon), P.title(o.title), M.columna(480, [
  P.card(S.para(o.note), 'padding:14px 16px', { 'data-c': 'resultado' }), o.children, h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:4px', o.actions)])] });

// EmptyState `panel` in a split screen's right panel: the white state card, centred both ways in the panel.
const elige = (ic, title, text) => h('div', 'flex:1;display:flex;flex-direction:column;justify-content:center;padding:8px',
  P.card([h('span', `width:64px;height:64px;border-radius:32px;background:${C.r50};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center`, icon(ic, 28)),
    tx('titulo-fila', title), tx('cuerpo', text)], 'display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;padding:28px 24px', { 'data-c': 'vacio' }));

// «Mis reservas» on a tablet (as 05T): the two tabs at the end of the title's row, 340 wide.
const RES = { reservas: '05T-mis-reservas.dc.html', historial: '07T-historial-de-clases.dc.html' };
const misReservas = (body, hist) => screen({ w: W, h: H, tabs, on: 2, deco: 'none', gap: 16, body: [h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:24px',
  P.title('Mis reservas'), h('div', 'width:340px;flex-shrink:0', P.seg(['Próximas', 'Historial'], hist ? 1 : 0, [RES.reservas, RES.historial]))), body] });

module.exports = [];
Object.assign(module.exports, { M, bare, atras, disco, hoja, titulo, acciones, insignia, estado, elige, misReservas, P, S, C, h, tx, icon, screen, W, H, tabs });
