// Shared pieces of the Inicio boards (apps/client-mobile/src/home). It exports no boards of its own: the 15-inicio-* modules
// compose their states from these functions, on the composition of the reference Inicio (00-referencia.cjs).
const { C, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const tabs = P.TABS.client;
const L = { inicio: 'C02-inicio-con-plan.dc.html', reservar: 'C03-reservar.dc.html', reservas: 'C05-mis-reservas.dc.html', perfil: 'C18-perfil.dc.html', avisos: 'C19-notificaciones.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// Header of Inicio: the date, the bell (with the unread count when there is one) and the avatar, then the greeting.
const top = (bell = '3') => [P.topHome({ date: 'Viernes 27 de noviembre', bell, initials: 'GT', bellHref: L.avisos, avatarHref: L.perfil }), P.greeting('Hola, Gilian')];
// The next class as the main card, exactly as the reference Inicio draws it.
const nextClass = (o = {}) => P.hero({ ey: 'Tu próxima clase · lun 30', title: '09:00 · Mat Pilates', lines: [['pin', 'Achumani · Daniela Ortiz']], fig: 'cobra_w.png', figO: { w: o.compact ? 170 : 200, bottom: o.compact ? 50 : 54, right: o.compact ? -30 : -46 }, compact: o.compact, pill: 'En 3 días', link: 'Ver mi reserva', linkHref: L.reservas });
// The next class as a quiet white row, when a notice is the screen's main card (next-class-card.tsx, `quiet`).
const quietClass = () => P.card([P.thumb('Mat Pilates'),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('etiqueta', 'Tu próxima clase · lun 30'), tx('titulo-lista', '09:00 · Mat Pilates'), tx('secundario', 'Achumani · Daniela Ortiz')),
  icon('chev', 18)], 'display:flex;align-items:center;gap:12px;padding:12px 14px;min-height:48px', { href: L.reservas, 'data-c': 'proxima-clase' });

// The plan with its ring; the detail is the code's one line (home-plan-row.tsx, planRowLines), which wraps.
// With `pill` («Por vencer») the kit's plan card has no slot for a label, so that one variant is composed here from the kit's ring and card.
const plan = (o = {}) => {
  const p = { n: 35, of: 36, name: 'Trimestral 36 clases', lines: ['Esta semana te quedan 4 · vence el mié 24 feb'], href: '#', ...o };
  if (!p.pill) return P.planCard(p);
  return P.card([P.ring(p.n, p.of),
    h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', p.name), p.lines.map((l) => tx('secundario', l)), h('span', 'margin-top:5px;align-self:flex-start', P.pill(p.pill, 'solid'))),
    icon('chev', 18)], 'display:flex;align-items:center;gap:14px;padding:14px;min-height:72px', { href: p.href, 'data-c': 'plan' });
};

// «Accesos rápidos» with a plan: two tiles. Without a plan: two rows, the first one locked while a payment is pending.
const tiles = [P.sec('Accesos rápidos'), P.tiles([{ icon: 'leaf', label: 'Evaluación nutricional' }, { icon: 'heart', label: 'Invita a una amiga' }])];
const shortcutRows = (o = {}) => [P.sec('Accesos rápidos'), P.rows([
  o.locked ? { icon: 'cal', title: 'Reservar una clase', sub: o.locked, after: icon('lock', 18), chev: false } : { icon: 'cal', title: 'Reservar una clase', sub: 'Mira los horarios', href: L.reservar },
  { icon: 'leaf', title: 'Evaluación nutricional', sub: o.evaluation || 'Agenda tu cita', href: '#' }])];

// The main card when it is not the next class is the kit's hero too: a notice (payment, freeze), the plans offer or the guest class.
const sentence = (text) => tx('compacto', text, 'position:relative');
// Without a plan (home-plan-card.tsx, PurchasePlanCard): the price as a label, the owner's title and the note.
const purchase = () => P.hero({ title: 'Elige tu plan y empieza a moverte', textW: 214, body: h('div', 'max-width:214px;display:flex', sentence('Mat y Reformer · paga por QR o en el estudio')), pill: 'Desde Bs 560', fig: 'side_w.png', figO: { w: 170, bottom: 50, right: -44 }, compact: true });
// The payment notices (home-payment-card.tsx): the amount is the card's label. `renewal` adds the sentence about the current plan.
const inReview = (o = {}) => P.hero({ ey: 'Tu pago está en revisión', title: o.plan, textW: 318, body: sentence(`Te avisamos apenas el estudio lo confirme.${o.renewal ? ' Mientras, sigues usando tu plan actual.' : ''}`), pill: o.amount, link: 'Ver estado del pago' });
const rejected = (o = {}) => P.hero({ ey: 'No pudimos confirmar tu pago', title: o.plan, textW: 318, body: [o.reason && sentence(o.reason), sentence(o.renewal ? 'Sube uno nuevo para activar tu renovación. Mientras, sigues usando tu plan actual.' : 'Sube uno nuevo para activar tu plan.')], pill: o.amount });

// The body of the reference Inicio, to stand behind sheets and brief notices.
const withPlan = (o = {}) => [...top(o.bell), nextClass(), P.btn('Reservar otra clase', { href: L.reservar }), plan(o.plan), ...tiles];
const home = (body, o = {}) => screen({ tabs, on: 0, gap: o.gap ?? 12, body, over: o.over });

// The phone field of the sheet (packages/mobile-core/src/ui/phone-field.tsx): the country prefix, then the digits. The flag is the emoji the code shows; it is content, like a photo, so the palette rule does not apply to it.
const phoneField = (o = {}) => h('label', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo' }, tx('compacto-600', 'Celular'),
  h('span', `display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:${o.error ? `2px solid ${C.destructivo}` : `1px solid ${C.r400}`}`,
    h('span', 'display:inline-flex;align-items:center;gap:6px;min-height:44px', tx('destacado', '🇧🇴'), tx('cuerpo', '+591'), icon('down', 16)), h('span', `width:1px;height:24px;background:${C.r200}`), tx('cuerpo', o.value || '8 dígitos', 'flex:1;min-width:0')),
  o.error && h('span', `display:flex;align-items:flex-start;gap:6px;color:${C.destructivo}`, icon('alert', 16, 'currentColor', 'margin-top:1px'), tx('secundario', o.error)));
const inlineError = (text) => h('div', { style: `display:flex;align-items:flex-start;gap:6px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 16, 'currentColor', 'margin-top:1px'), tx('secundario', text));

module.exports = [];
Object.assign(module.exports, { tabs, L, board, top, nextClass, quietClass, plan, tiles, shortcutRows, purchase, inReview, rejected, withPlan, home, phoneField, inlineError, P, S, h, tx, icon, C, screen });
