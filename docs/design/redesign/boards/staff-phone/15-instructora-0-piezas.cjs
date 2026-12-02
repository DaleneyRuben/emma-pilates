// Shared pieces of the trainer's boards on a phone (15-instructora-*.cjs) and of the access boards that sit over her agenda
// (10-acceso-*.cjs). It exports no boards. Conventions are those of the approved references: «Mi agenda» (E-I01) and «Tomar
// asistencia» (E-I06) in 00-referencia.cjs, the role header, tab lists and next-class card of 05-referencia-0-piezas.cjs.
// Copy follows apps/staff-mobile/src/trainer (trainer-agenda-screen.tsx, agenda-day.tsx, agenda-cancellations.ts,
// trainer-roster-screen.tsx, roster-block.tsx, roster-rows.tsx) and ui/class-day-cards.tsx, ui/today-hero.tsx.
// Sample: Friday 27 November 2026, 09:41, Daniela Ortiz at Achumani: 08:00 Mat Pilates 4 de 8, 09:00 Reformer Pilates 8 de 8,
// 11:00 Cadillac 3 de 8 (the next one at 09:41) and 18:00 Mat Pilates 5 de 8.
const X = require('./05-referencia-0-piezas.cjs');
const { toast } = require('../client-phone/25-mis-reservas-0-piezas.cjs');

const { TABS, P, S, C, SOMBRA, RADIO, h, tx, icon, screen } = X;
const I = { agenda: 'E-I01.dc.html', asistencia: 'E-I06.dc.html', quien: 'E-I05.dc.html', falla: 'E-I10.dc.html', otroDia: 'E-I03.dc.html' };
const tabs = TABS.trainer;

// --- Mi agenda ----------------------------------------------------------------------------------------------------------------------
// RootHeader: «Instructora · <today>» on the capsule, «Hola, <name>» («Hola» until her profile arrives) and the bell.
const head = (hola = 'Hola, Daniela') => X.head('Instructora · Viernes 27 de noviembre', hola, '2');
// The week card of E-I01: today first, each day with how many standing classes it holds («—» for none, blank while loading).
const SEMANA = [{ l: 'Hoy', n: 27, c: 4 }, { l: 'sáb', n: 28, c: 2 }, { l: 'dom', n: 29, c: '—' }, { l: 'lun', n: 30, c: 3 }, { l: 'mar', n: 1, c: 4 }, { l: 'mié', n: 2, c: 1 }, { l: 'jue', n: 3, c: 3 }];
// semana(on, { counts: {index: value}, blank }) — `blank` leaves every count empty, as while the days load.
const semana = (on = 0, o = {}) => P.card([h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', tx('etiqueta', 'Esta semana · clases por día', 'padding-left:4px'), P.smallBtn('Hoy', null, I.agenda)),
  P.days(SEMANA.map((d, i) => ({ ...d, c: o.blank ? undefined : (o.counts && i in o.counts ? o.counts[i] : d.c), on: i === on })), 4)], 'padding:10px 8px 10px;display:flex;flex-direction:column;gap:8px');
// The next class as E-I01 draws it (owner's decisions 8 and 6, 2026-12-01: one card, the reference's): the eyebrow, the hour and
// class, the branch and length, the places as «3 de 8» with the people icon, and «Ver la lista». No pill and no initials on the card;
// who is coming is the list it opens. The code's TodayHero (pill with the places, initials) changes to this.
const proxima = (o) => P.hero({ ey: o.ey, title: o.title, lines: [['pin', o.detail], ['users', o.places]], fig: o.fig, figO: o.cardFig || { w: 118, bottom: 50, right: 0 }, compact: true, link: 'Ver la lista', linkHref: o.href || I.quien });
const HERO = {
  mat08: { ey: 'Próxima · en 40 min', title: '08:00 · Mat Pilates', detail: 'Achumani · 50 min', places: '4 de 8', ini: ['LF', 'VQ', 'IA', 'SG'], names: 'Lucía Fernández, Valeria Quiroga, Isabel Arce y Sofía Guzmán', fig: 'cobra_w.png', figO: { top: 40, w: 150, right: -30 }, cardFig: { w: 160, bottom: 46, right: -36 } },
  cad11: { ey: 'Próxima', title: '11:00 · Cadillac', detail: 'Achumani · 50 min', places: '3 de 8', ini: ['MP', 'PM', 'SG'], names: 'Mariana Peña, Paola Méndez y Sofía Guzmán', fig: 'plank_w.png', figO: { top: 46, w: 112, right: 4 } },
};
// A class of the day (SessionRow): hour first, the class, the branch, «N de M» at the end; it opens the list.
const clase = (hour, type, places, href = I.quien) => ({ type, top: hour, title: type, sub: 'Achumani', right: places, href });
const DIA = { m08: clase('08:00', 'Mat Pilates', '4 de 8'), r09: clase('09:00', 'Reformer Pilates', '8 de 8'), c11: clase('11:00', 'Cadillac', '3 de 8'), m18: clase('18:00', 'Mat Pilates', '5 de 8') };
// A cancelled class (ClassRow): hour, class and the cause; it opens nothing, so no places and no arrow.
const cancelada = (hour, type, cause) => ({ type, top: hour, title: type, sub: cause, chev: false });
// The folded line of the cancelled classes (ClassDayCards): «1 cancelada por mínimo» and «Ver», or «Ocultar» while open.
const pliegue = (summary, open) => P.card(h('a', { style: `display:flex;align-items:center;gap:12px;min-height:64px;padding:0 16px;text-decoration:none;color:${C.r600}`, href: '#', 'aria-expanded': open ? 'true' : 'false' },
  tx('titulo-fila', summary, 'flex:1;min-width:0'), tx('enlace', open ? 'Ocultar' : 'Ver')), 'overflow:hidden', { 'data-c': 'pliegue' });
// agenda({ day, counts, blank, hola, hero, body, over }) — the tab root. As E-I01 orders it, today's next class leads, then the
// week card, then `body` (the day's classes or its state).
const agenda = (o = {}) => screen({ tabs, on: 0, gap: o.gap || 10, top: o.top, over: o.over, body: [head(o.hola), o.note, o.hero, semana(o.day || 0, o), ...(o.body || [])] });
// E-I01's day at 09:41, recomposed from the same pieces, for the sheets and notices that open over it: the 08:00 and 09:00
// classes have started, so 11:00 Cadillac (79 min away: «Próxima») leads and the other three follow as rows.
const hoy = (o = {}) => agenda({ ...o, hero: proxima(HERO.cad11), body: [P.sec('Hoy · 4 clases'), P.rows([DIA.m08, DIA.r09, DIA.m18])] });

// --- Lista de la clase y asistencia ---------------------------------------------------------------------------------------------------
// The class's block (RosterBlock) as E-I06 draws it: the moment on the eyebrow, the hour and class, then the marks while taking
// attendance («Marcadas 2 de 4», after the tick) or, before it, the day, branch, places and new clients as plain text.
const FIG = { Mat: { fig: 'side_w.png', figO: { w: 150, top: 8, right: -20 } }, Cadillac: { fig: 'plank_w.png', figO: { w: 118, top: 40, right: 0 } } };
const bloque = (o) => P.hero({ ey: o.ey, title: o.title, lines: o.marked ? [['check', o.marked]] : [], body: o.detail && h('div', 'max-width:220px;position:relative;margin-top:2px', tx('compacto', o.detail)), ...FIG[o.kind || 'Mat'], textW: 220 })
  .replace(/<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:\d+px;position:relative;min-height:44px"><span><\/span><\/div>/, '<div style="height:10px"></div>');
// One client: before the class her class number or the first-class note with «Nueva»; while taking attendance «Vino» / «No vino».
const viene = (initials, name, sub, nueva) => ({ initials, title: name, sub, chev: false, after: nueva && P.pill('Nueva', 'solid') });
const marca = (initials, name, sub, on) => ({ initials, title: name, sub, chev: false, after: P.pair(['Vino', 'No vino'], on) });
const MAT = [['LF', 'Lucía Fernández', '12.ª clase'], ['VQ', 'Valeria Quiroga', 'Primera clase'], ['IA', 'Isabel Arce', '3.ª clase'], ['SG', 'Sofía Guzmán', '7.ª clase']];
const CAD = [['MP', 'Mariana Peña', '9.ª clase'], ['PM', 'Paola Méndez', 'Primera clase'], ['SG', 'Sofía Guzmán', '7.ª clase']];
const marcas = (list, ons) => P.rows(list.map(([i, n, s], k) => marca(i, n, s, ons[k])));
// The way back to Mi agenda, as E-I06 names it.
const cabeza = (title) => P.title(title, { back: 'Agenda', href: I.agenda });
const reportar = () => P.link('Reportar una falla de equipo', { href: I.falla });
// lista({ title, block, list, end }) — the roster keeps the tab bar (it is not a task route); its actions end the content.
const lista = (o) => screen({ tabs, on: 0, gap: 10, deco: o.deco, body: [o.title && cabeza(o.title), o.block, o.list, ...(o.end || [])], over: o.over });
// NoticeRow: the alert glyph in Destructivo before the sentence, on a white strip (no button shape).
const aviso = (text) => h('div', { style: `display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r200}`, 'data-c': 'aviso', role: 'alert' },
  icon('alert', 20, C.destructivo), tx('cuerpo', text, 'flex:1;min-width:0'));

// desplazada({ head, headH, content, scroll, tabs, over, gap }) — a board drawn scrolled: the content moves up by `scroll` and passes
// under the header, which stays fixed on a strip of the plain ground (the blobs stay out, as on the client's scrolled forms).
const desplazada = (o) => screen({ tabs: o.tabs, on: 0, gap: 0, deco: 'none', bg: `background-color:${C.r50};`, over: [h('div', `position:absolute;left:0;right:0;top:0;padding:62px 16px 30px;background:linear-gradient(${C.r50} calc(100% - 30px),rgba(254,246,242,0))`, o.head), o.over],
  body: [h('div', `height:${o.headH}px;flex-shrink:0`), h('div', `display:flex;flex-direction:column;gap:${o.gap ?? 10}px;margin-top:${10 - (o.scroll || 0)}px`, o.content)] });

// --- states shared by several screens ---------------------------------------------------------------------------------------------------
// QueryFailure: a white card at the top of the space under the header, the alert on a disc, the sentence and «Reintentar».
const falla = (text) => P.card(S.error({ icon: 'alert', text, retry: 'Reintentar', retryKind: 'solid' }), 'padding:4px 18px 10px');

module.exports = [];
Object.assign(module.exports, { X, I, tabs, head, SEMANA, semana, proxima, HERO, clase, DIA, cancelada, pliegue, agenda, hoy, bloque, viene, marca, MAT, CAD, marcas, cabeza, reportar, lista, desplazada, aviso, falla, toast, P, S, C, SOMBRA, RADIO, h, tx, icon, screen });
