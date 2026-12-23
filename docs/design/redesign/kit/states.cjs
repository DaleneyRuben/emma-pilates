// States and overlays of the redesign: bottom sheet, dialog, toast, form field, empty, loading, error, promotions strip.
const { MARCA, C, SOMBRA, RADIO, h, tx, icon, esc } = require('./base.cjs');
const { CAJA, cerrar, CARD, card, btn, link } = require('./parts.cjs');

const DIM = 'position:absolute;inset:0;background:rgba(147,97,93,.5)';
// sheet({ title, text, body, actions:[markup], w }) — slides over the screen; the screen behind is dimmed in rosa profundo.
// In the Brand Book a sheet closes with the × at its top right (the owner's answer P5), never with a «Volver» button.
const equis = (href, extra = '') => h('a', { style: `position:absolute;top:6px;right:8px;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:rgba(74,74,74,.7);text-decoration:none;${extra}`, href: href || '#', 'aria-label': 'Cerrar', 'data-c': 'cerrar-hoja' }, icon('x', 22));
const sheet = (o) => [h('div', { style: DIM, 'data-c': 'velo' }),
  h('div', { style: `position:absolute;${o.w ? `left:50%;width:${o.w}px;margin-left:-${o.w / 2}px;bottom:${o.bottom ?? 40}px;border-radius:${RADIO.hoja}px` : `left:0;right:0;bottom:0;border-radius:${RADIO.hoja}px ${RADIO.hoja}px 0 0`};background:${C.blanco};padding:10px 20px 34px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;color:${C.r600};box-shadow:${SOMBRA.flotante}`, 'data-c': 'hoja', role: 'dialog', 'aria-label': o.title },
    MARCA && equis(o.closeHref),
    h('span', `width:40px;height:4px;border-radius:2px;background:${MARCA ? C.arena : C.r300};align-self:center;margin-bottom:6px`),
    o.icon && h('span', `width:56px;height:56px;border-radius:28px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;align-self:center`, icon(o.icon, 28)),
    o.title && tx('titulo-bloque', o.title, o.center ? 'text-align:center' : MARCA ? 'padding-right:40px' : ''), o.text && tx('cuerpo', o.text, o.center ? 'text-align:center' : ''), cerrar([o.body].flat(9).filter(Boolean).join('')),
    o.actions && h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:6px', o.actions))];
// dialog({ title, text, actions }) — centred, for confirmations that end something.
const dialog = (o) => [h('div', { style: DIM, 'data-c': 'velo' }),
  h('div', 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px',
    h('div', { style: `width:100%;max-width:${o.w || 342}px;background:${C.blanco};border-radius:${RADIO.principal}px;padding:22px 20px 16px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;color:${C.r600};box-shadow:${SOMBRA.flotante}`, 'data-c': 'dialogo', role: 'alertdialog', 'aria-label': o.title },
      tx('titulo-bloque', o.title), o.text && tx('cuerpo', o.text), o.body, h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:8px', o.actions)))];
// toast(text) — a brief notice above the tab bar (or above the home indicator when there is none). Its shadow stays under it, so the text of the row above keeps its contrast.
const toast = (text, o = {}) => h('div', { style: `position:absolute;left:16px;right:16px;bottom:${o.bottom ?? 96}px;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:${RADIO.boton}px;background:${C.r600};color:${C.blanco};box-shadow:0 6px 14px -10px rgba(147,97,93,.6)`, 'data-c': 'aviso-breve', role: 'status' }, icon(o.icon || 'check', 18), tx('compacto-600', text, 'flex:1;min-width:0'), o.action && tx('enlace', o.action));

// field({ label, value, placeholder, error, hint, icon, right, focus, off, area }) — the error goes under the field, with icon and words.
const field = (o) => h('label', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo' },
  o.label && tx('compacto-600', o.label),
  h('span', `display:flex;align-items:${o.area ? 'flex-start' : 'center'};gap:10px;min-height:${o.area ? 112 : 52}px;padding:${o.area ? '14px' : '0 14px'};box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:${o.error ? `2px solid ${C.destructivo}` : o.focus ? `2px solid ${C.r600}` : `1px solid ${MARCA ? C.plomo : C.r400}`}`,
    o.icon && icon(o.icon, 18), tx(MARCA && !o.value ? 'ejemplo' : 'cuerpo', o.value || o.placeholder || '', 'flex:1;min-width:0'), o.right && (o.right.length < 12 && !/ /.test(o.right) && icon(o.right, 20) || tx('enlace', o.right))),
  o.error && h('span', `display:flex;align-items:flex-start;gap:6px;color:${C.destructivo}`, icon('alert', 16, 'currentColor', 'margin-top:1px'), tx('secundario', o.error)),
  o.hint && tx('secundario', o.hint));
// A choice inside a form (radio or check). Selected = filled rosa profundo plus the tick, never colour alone.
const option = (text, on, o = {}) => h('label', { style: `display:flex;align-items:center;gap:12px;min-height:48px;padding:0 14px;border-radius:${RADIO.celda}px;background:${C.blanco};border:${on ? `2px solid ${C.r600}` : `1px solid ${MARCA ? C.plomo : C.r400}`};box-sizing:border-box`, 'data-c': 'opcion' },
  h('span', `width:22px;height:22px;border-radius:${o.check ? 6 : 11}px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${on ? `background:${C.r600};color:${C.blanco}` : `border:1.5px solid ${MARCA ? C.plomo : C.r500}`}`, on && icon('check', 14)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('cuerpo', text), o.sub && tx('secundario', o.sub)), o.lock && icon('lock', 16));

// empty({ fig, title, text, action }) — illustration, one sentence that explains, the next step.
const empty = (o) => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 8px;text-align:center', 'data-c': 'vacio' },
  h('span', `width:148px;height:148px;border-radius:50%;background:${C.blanco};box-shadow:${SOMBRA.tarjeta};position:relative;overflow:hidden`, h('img', { src: `ill/${o.fig || 'side.png'}`, alt: '', style: `position:absolute;left:50%;top:50%;width:${o.figW || 150}px;transform:translate(-50%,-50%)` })),
  tx('titulo-bloque', o.title, 'margin-top:6px'), o.text && tx('cuerpo', o.text), o.action && h('div', 'align-self:stretch;margin-top:8px', o.action), o.extra);
// error({ title, text, retry }) — what happened and how to go on, with the retry control where the code has it.
const error = (o) => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 8px;text-align:center', 'data-c': 'error', role: 'alert' },
  h('span', `width:64px;height:64px;border-radius:32px;background:${C.blanco};box-shadow:${SOMBRA.tarjeta};display:inline-flex;align-items:center;justify-content:center`, icon(o.icon || 'wifi', 30)),
  o.title && tx('titulo-bloque', o.title), tx('cuerpo', o.text), o.retry && h('div', 'align-self:stretch;margin-top:8px', btn(o.retry, { kind: o.retryKind || 'outline' })), o.extra);
// Loading draws the shape of the screen in rosa tones (never a lone spinner). bone(w, h) is one placeholder block.
const bone = (w, hh, r = 8, extra = '') => h('span', { style: `display:block;width:${typeof w === 'number' ? `${w}px` : w};height:${hh}px;border-radius:${r}px;background:${MARCA ? C.r100 : C.r200};flex-shrink:0;${extra}`, 'aria-hidden': 'true' });
const boneRow = () => h('div', `display:flex;align-items:center;gap:10px;padding:12px ${MARCA ? 16 : 12}px`, bone(48, 48, 24), h('span', 'flex:1;display:flex;flex-direction:column;gap:7px', bone('38%', 14), bone('62%', 12)), bone(56, 22, 11));
const boneList = (n = 4) => card(Array.from({ length: n }, (_, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 ${MARCA ? 16 : 12}px`), boneRow()]), 'overflow:hidden', { 'data-c': 'cargando', role: 'status', 'aria-label': 'Cargando' });
const boneHero = (hh = 170) => h('div', { style: `height:${hh}px;border-radius:${RADIO.principal}px;background:${C.r200};padding:20px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px`, 'data-c': 'cargando', role: 'status', 'aria-label': 'Cargando' }, bone(120, 12, 6, `background:${C.r100}`), bone(190, 22, 8, `background:${C.r100}`), bone(150, 14, 7, `background:${C.r100}`));

// The only horizontal strip of the app (follow-up 319): promotions, one card across the column at a time, the 72 px
// thumbnail, «Promoción · 1 de 3», a pulsing expand disc in the corner (a tap opens the image), dots under it.
const expandMark = (size, color) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`;
const pstrip = (list) => [h('div', { style: 'display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:-8px -16px;padding:8px 16px;scroll-padding:0 16px', 'data-c': 'promociones' }, list.map((p) => h('a', { style: `${CARD}flex:none;width:100%;scroll-snap-align:start;position:relative;display:flex;align-items:center;gap:12px;padding:10px 44px 10px 10px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: p.href || '#', 'aria-label': `${p.ey}: ${p.title}. Ver la imagen` },
  h('span', `flex:none;width:72px;height:72px;border-radius:14px;background:linear-gradient(140deg,${C.r200},${C.r400});position:relative;overflow:hidden`, h('img', { src: `ill/${p.fig}`, alt: '', style: `position:absolute;left:${p.figL ?? -6}px;bottom:${p.figB ?? 4}px;width:${p.figW || 100}px;opacity:.9` })),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('etiqueta', p.ey), tx('titulo-lista', p.title), p.text && tx('secundario', p.text)),
  h('span', { style: `position:absolute;right:10px;top:10px;width:30px;height:30px;border-radius:50%;background:${C.r100};display:flex;align-items:center;justify-content:center;animation:latido 1.4s ease-in-out .6s 2`, 'aria-hidden': 'true', 'data-c': 'ampliar' }, expandMark(15, C.r600))))),
  list.length > 1 && h('div', { style: 'display:flex;justify-content:center;gap:6px;margin-top:-2px', 'aria-hidden': 'true', 'data-c': 'puntos' }, list.map((_, i) => h('span', `width:${i === 0 ? 16 : 6}px;height:6px;border-radius:3px;background:${i === 0 ? C.r600 : C.r200}`)))];
// Key–value facts inside a white card; a third value is a whole row drawn in place of the pair.
const facts = (list) => (MARCA ? (kids) => h('div', { style: CAJA, 'data-c': 'datos' }, kids) : (kids) => card(kids, '', { 'data-c': 'datos' }))(list.map(([k, v, fila], i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 ${MARCA ? 'var(--lado)' : '14px'}`), fila || h('div', `display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px ${MARCA ? 'var(--lado)' : '14px'}`, tx('compacto', k), tx('compacto-600', v, 'text-align:right'))]));
const progress = (label, value, pct) => card([h('div', 'display:flex;justify-content:space-between;gap:8px', tx('titulo-fila', label), tx('compacto-600', value)), h('div', `height:8px;border-radius:4px;background:${C.r100};margin-top:10px`, h('span', `display:block;height:100%;width:${pct}%;border-radius:4px;background:${C.r600}`))], 'padding:14px', { 'data-c': 'avance' });
const para = (text, style = 'cuerpo', extra = '') => tx(style, text, extra, { tag: 'p', attrs: { style: `${require('./base.cjs').T[style]}margin:0;${extra}` } });

module.exports = { equis, sheet, dialog, toast, field, option, empty, error, bone, boneRow, boneList, boneHero, pstrip, facts, progress, para, esc, link };
