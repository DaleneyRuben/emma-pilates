// Batch 13 · Follow-up 347: the health pause in the client's file. The Administrator and the Coordinator grant, change and end it; the reason
// and the note stay with them. The rules and their examples are in docs/design/prompts/followups/347.
const W = require('./00-piezas.cjs');
const K = require('../../kit/salud/piezas.cjs');
const CL = require('./30-clientas.cjs');
const { MARCA, P, S, act, acts, h2, dialog, toast, h } = W;
const { f, mas, dias } = K;

// Mariana: 8 classes, Nov 5 to Dec 4. She last came on Tue Nov 24.
const DE = '2026-11-25'; const A = '2026-12-20'; const N = dias(DE, A);
const FIN = '2026-12-04'; const VENCE = mas(FIN, N); const ANA = 'Ana Méndez · vie 27 nov';
const NOTA = 'Operación de rodilla. Reposo de cuatro semanas.';
const num = (d) => d.split('-').reverse().join('/');
const danger = (t) => P.note('alert', t, { danger: true });
const M = 'Mariana Quiroga';
const board = (id, title, f_, o = {}) => CL.board(`RW-pausa-salud${id}`, `pausa por salud · ${title}`, { section: 'Clientas · pausa por salud', f: f_, coord: f_.coord, ...o });
const nota = (value) => S.field({ label: 'Nota (opcional)', area: true, value, hint: 'Solo la ven administración y coordinación.' });

// Granting it: the two dates, then what will happen.
const fechas = (o = {}) => dialog({ title: o.title || 'Pausa por salud', body: [
  S.field({ label: 'Primer día en pausa', value: o.de && num(o.de), placeholder: 'dd/mm/aaaa', icon: 'cal', error: o.errDe, hint: o.errDe ? null : 'Vino por última vez el mar 24 nov.' }),
  S.field({ label: 'Último día en pausa', value: o.a && num(o.a), placeholder: 'dd/mm/aaaa', icon: 'cal', hint: o.a ? `Puede reservar desde el ${f(mas(o.a, 1))}.` : null }),
  nota(o.nota), o.fallo && danger(o.fallo)], actions: [act('Continuar', { kind: o.de && o.a && !o.errDe ? undefined : 'off' })] });
const pasa = (rows) => [h2('Qué va a pasar'), P.rows(rows.map(([icon, title, sub, sub2]) => ({ icon, title, sub, sub2, chev: false })))];
const revisar = (o) => dialog({ w: 520, title: o.title || 'Revisa la pausa', text: `Del ${f(o.de)} al ${f(o.a)} · ${dias(o.de, o.a)} días. Puede reservar desde el ${f(mas(o.a, 1))}.`, body: [pasa(o.filas), o.fallo && danger(o.fallo)], actions: [act(o.boton || 'Dar la pausa')] });
const vence = (d, antes) => ['cal', `El plan vence el ${f(d)}`, antes];
const avisa = (n) => ['bell', `Le avisamos a ${n}`, 'Sin decir el motivo'];
const VUELVE1 = ['check', 'Vuelve 1 clase a su plan', 'jue 26 nov · 18:00 · Sin asistencia marcada'];
const CANCELA = ['x', 'Se cancela 1 reserva', 'sáb 28 nov · 09:00 · vuelve a su plan'];
const ESPERA = ['clock', 'Sale de 1 lista de espera', 'lun 30 nov · 19:00'];
const FILAS = [vence(VENCE, `Antes, el ${f(FIN)}`), VUELVE1, CANCELA, ESPERA, avisa('Mariana')];
const bloqueo = (texto, accion) => dialog({ title: 'Pausa por salud', body: [P.note('info', texto)], actions: accion ? [accion] : [] });

// How far back: 60 days for the Coordinator, no limit for the Administrator. Natalia: 36 classes from Sep 1 to Nov 29; she last came on Sep 10.
const NATALIA = { ini: 'NP', name: 'Natalia Paz', since: 'Clienta desde mar 1 sep', mail: 'natalia@example.com', phone: '🇧🇴 +591 70055005', code: 'NATALIA', sinClase: true, daPausa: true, planHtml: [P.planCard({ n: 33, of: 36, ey: 'Plan actual', name: 'Trimestral 36 clases', lines: ['Vigencia mar 1 sep – dom 29 nov'], chev: false })] };
const conNatalia = { rows: [['NP', 'Natalia Paz', 'Trimestral 36 clases · le quedan 33 de 36', 'Vence dom 29 nov', 'Activa'], ...CL.filas('Carla Mendoza', 'Elena Paredes', 'Fabiola Torrez', 'Isabel Arce', 'Lucía Fernández', M, 'Rocío Vargas')] };
const VIEJA = '2026-09-11'; const VIEJA_A = '2026-12-13'; const VIEJA_V = mas('2026-11-29', dias(VIEJA, VIEJA_A));

// Noelia only has her guest pass: one class, Nov 24 to Dec 23.
const NOELIA = { ini: 'NC', name: 'Noelia Campos', since: 'Clienta desde mar 24 nov', mail: 'noelia@example.com', phone: '🇧🇴 +591 70022002', code: 'NOELIA', sinClase: true, daPausa: true, planHtml: [P.planCard({ n: 1, of: 1, ey: 'Plan actual', name: 'Pase de invitada', lines: ['Vigencia mar 24 nov – mié 23 dic'], chev: false })] };

// The file while the plan is paused: the plan with its new date, then the pause.
const planPausa = (o) => [P.planCard({ n: o.n, of: 8, ey: o.antes ? 'Plan actual' : 'Plan actual · En pausa', name: '8 clases', lines: [`Vigencia jue 5 nov – ${f(o.vence)}`, 'Más 1 clase extra · Campaña de noviembre'], chev: false })];
const bloque = (o) => [h2('Pausa por salud'), S.facts([[o.antes ? 'Empieza' : 'Desde', f(o.de)], ['Hasta', f(o.a)], ['Puede reservar desde', f(mas(o.a, 1))], ['Vence', `${f(o.vence)} (antes ${f(o.fin || FIN)})`], ['La dio', o.dio || ANA], ['Nota', NOTA]]),
  W.cell('La nota solo la ven administración y coordinación.', 'secundario'),
  acts(act('Cambiar pausa', { kind: 'outline', href: 'RW-pausa-salud-cambiar.dc.html' }), o.antes ? act('Quitar pausa', { kind: 'danger', href: 'RW-pausa-salud-quitar.dc.html' }) : act('Terminar pausa', { kind: 'outline', href: 'RW-pausa-salud-terminar.dc.html' }))];
const enPausa = (o = {}) => { const x = { n: 7, de: DE, a: A, vence: VENCE, ...o }; return { ...o, planHtml: planPausa(x), salud: bloque(x), sinClase: !o.antes, pill: o.antes ? ['Activa'] : ['En pausa'] }; };
const F = { de: '2026-12-01', a: A, antes: true, n: 5, vence: mas(FIN, dias('2026-12-01', A)) };
const QUINCE = mas(FIN, dias('2026-11-30', '2026-12-05')); // with her approved 15-day pause, which comes back if this one is removed
const filaLista = (estado = 'En pausa', v = VENCE, n = 7, sinExtra) => CL.filas('Carla Mendoza', 'Elena Paredes', 'Fabiola Torrez', 'Isabel Arce', 'Lucía Fernández', M, 'Rocío Vargas', 'Sofía Guzmán').map((c) => (c[1] === M ? [...c.slice(0, 2), c[2].replace('5 de 8', `${n} de 8`).replace(sinExtra ? ' + 1' : '\0', ''), `Vence ${f(v)}`, estado, 'outline'] : c));
const PAUSADA = { rows: filaLista() };
const CORTA = mas(FIN, dias(DE, '2026-11-26')); const LARGA = '2027-01-03'; const VENCE2 = mas(FIN, dias(DE, LARGA));
const NO_LLEGA = ['x', 'Se cancela 1 reserva', 'lun 28 dic · 09:00 · vuelve a su plan', 'Su plan ya no llega a ese día'];
const filaDe = ([icon, title, sub, sub2]) => ({ icon, title, sub, sub2, chev: false });
const terminar = (fallo, extra) => dialog({ title: '¿Terminar la pausa hoy?', text: 'Mariana puede reservar desde hoy.', body: [P.rows([{ icon: 'cal', title: `El plan vence el ${f(CORTA)}`, sub: `Con la pausa completa, el ${f(VENCE)}`, chev: false }, ...(extra ? [filaDe(extra)] : []), { icon: 'x', title: 'La reserva cancelada no se repone', sub: 'La clase sigue en su plan', chev: false }, filaDe(avisa('Mariana'))]), fallo && danger(fallo)], actions: [act('Terminar pausa')] });
const POR_SALUD = [['MQ', M, `8 clases · ${f(DE)} al ${f(A)} · ${N} días`, `La dio ${ANA}`, ['Por salud'], `Vence ${f(VENCE)} (antes ${f(FIN)})`], ...CL.DECIDED];

module.exports = MARCA ? [
  ...board('', 'ficha de la administradora', { daPausa: true }),
  ...board('-coordinadora', 'ficha de la coordinadora', { coord: true, daPausa: true }),
  ...board('-fechas', 'elegir las fechas', { daPausa: true }, { over: fechas() }),
  ...board('-fechas-completas', 'fechas y nota', { daPausa: true }, { over: fechas({ de: DE, a: A, nota: NOTA }) }),
  ...board('-fechas-error', 'vino a clase después del primer día', { daPausa: true }, { over: fechas({ de: '2026-11-23', a: A, errDe: 'Vino a clase el mar 24 nov. Elige otro primer día.' }) }),
  ...board('-fechas-antigua-coordinadora', 'más de 60 días atrás · coordinadora', { ...NATALIA, coord: true }, { ...conNatalia, over: fechas({ de: '2026-09-15', a: A, errDe: 'Antes del lun 28 sep, solo la administradora puede empezarla.' }) }),
  ...board('-cargando', 'cargando', { daPausa: true }, { over: dialog({ title: 'Pausa por salud', body: [h('div', { style: 'display:flex;flex-direction:column;gap:12px', role: 'status', 'aria-label': 'Cargando' }, S.bone('40%', 14), S.bone('100%', 52, 14), S.bone('40%', 14), S.bone('100%', 52, 14))], actions: [] }) }),
  ...board('-error', 'error de carga', { daPausa: true }, { over: dialog({ title: 'Pausa por salud', body: [danger('No pudimos cargar sus clases.')], actions: [act('Reintentar')] }) }),
  ...board('-sin-clases', 'no le quedan clases', { daPausa: true, sinClase: true, planHtml: [P.planCard({ n: 0, of: 8, ey: 'Plan actual', name: '8 clases', lines: ['Vigencia jue 5 nov – vie 4 dic'], chev: false })] }, { rows: filaLista('Activa', FIN, 0, true), over: bloqueo('No le quedan clases en este plan.') }),
  ...board('-sin-plan-pagado', 'solo tiene un plan de cortesía o un pase de invitada', NOELIA, { rows: [['NC', 'Noelia Campos', 'Pase de invitada · le queda 1 de 1', 'Vence mié 23 dic', 'Activa'], ...CL.filas('Carla Mendoza', 'Elena Paredes', 'Fabiola Torrez', 'Isabel Arce', 'Lucía Fernández', M, 'Rocío Vargas')], over: bloqueo('No tiene un plan pagado.') }),
  ...board('-pago', 'pago por regularizar · administradora', { daPausa: true }, { over: bloqueo('Hay un pago por regularizar. Resuélvelo primero.', act('Ver el pago', { kind: 'outline', href: 'RW-pagos-revisar.dc.html' })) }),
  ...board('-pago-coordinadora', 'pago por regularizar · coordinadora', { coord: true, daPausa: true }, { over: bloqueo('Hay un pago por regularizar. Lo resuelve la administradora.') }),
  ...board('-revisar', 'qué va a pasar', { daPausa: true }, { over: revisar({ de: DE, a: A, filas: FILAS }) }),
  ...board('-revisar-plan-siguiente', 'qué va a pasar · con plan siguiente', { daPausa: true, planHtml: [P.planCard({ n: 5, of: 8, ey: 'Plan actual', name: '8 clases', lines: ['Vigencia jue 5 nov – vie 4 dic', 'Más 1 clase extra · Campaña de noviembre'], chev: false }), S.facts([['Plan siguiente', '12 clases · empieza el sáb 5 dic']])] }, { over: revisar({ de: DE, a: A, filas: [FILAS[0], ['cal', `Su próximo plan empieza el ${f(mas(VENCE, 1))}`, 'Antes, el sáb 5 dic'], ...FILAS.slice(1)] }) }),
  ...board('-revisar-error', 'no se pudo guardar', { daPausa: true }, { over: revisar({ de: DE, a: A, filas: FILAS, fallo: 'No pudimos guardar la pausa.' }) }),
  ...board('-dada', 'al darla', enPausa(), { ...PAUSADA, over: toast('Le avisamos a Mariana.') }),
  ...board('-en-curso', 'en pausa · administradora', enPausa(), PAUSADA),
  ...board('-en-curso-coordinadora', 'en pausa · coordinadora', enPausa({ coord: true, dio: 'Paula Rivas · vie 27 nov' }), PAUSADA),
  ...board('-futura', 'todavía no empieza', enPausa(F), { rows: filaLista('Activa', F.vence, F.n) }),
  ...board('-cambiar', 'cambiar las fechas', enPausa(), { ...PAUSADA, over: fechas({ title: 'Cambiar pausa', de: DE, a: LARGA, nota: NOTA }) }),
  ...board('-cambiar-revisar', 'vuelve después', enPausa(), { ...PAUSADA, over: revisar({ title: 'Revisa los cambios', de: DE, a: LARGA, boton: 'Guardar cambios', filas: [vence(VENCE2, `Antes, el ${f(VENCE)}`), avisa('Mariana')] }) }),
  ...board('-cambiar-revisar-antes', 'vuelve antes · reserva que su plan ya no cubre', enPausa(), { ...PAUSADA, over: revisar({ title: 'Revisa los cambios', de: DE, a: '2026-12-13', boton: 'Guardar cambios', filas: [vence(mas(FIN, dias(DE, '2026-12-13')), `Antes, el ${f(VENCE)}`), NO_LLEGA, avisa('Mariana')] }) }),
  ...board('-cambiar-error', 'la clase que vuelve a contar ya la usó', enPausa(), { ...PAUSADA, over: fechas({ title: 'Cambiar pausa', de: '2026-11-27', a: A, nota: NOTA, fallo: 'Ya usó esa clase: cancela antes una reserva.' }) }),
  ...board('-cambiar-antigua-coordinadora', 'cambiar la vuelta · empezó hace más de 60 días', { ...NATALIA, coord: true, daPausa: false, pill: ['En pausa'], planHtml: [P.planCard({ n: 33, of: 36, ey: 'Plan actual · En pausa', name: 'Trimestral 36 clases', lines: [`Vigencia mar 1 sep – ${f(VIEJA_V)}`], chev: false })] }, { rows: conNatalia.rows.map((c, k) => (k ? c : [...c.slice(0, 3), `Vence ${f(VIEJA_V)}`, 'En pausa', 'outline'])), over: dialog({ title: 'Cambiar pausa', body: [S.facts([['Primer día en pausa', f(VIEJA)]]), W.cell('Lo cambia la administradora.', 'secundario'), S.field({ label: 'Último día en pausa', value: num(VIEJA_A), icon: 'cal', hint: `Puede reservar desde el ${f(mas(VIEJA_A, 1))}.` }), nota()], actions: [act('Continuar')] }) }),
  ...board('-terminar-plan-siguiente', 'terminar hoy · con plan siguiente', { ...enPausa(), planHtml: [planPausa({ n: 7, vence: VENCE }), S.facts([['Plan siguiente', `12 clases · empieza el ${f(mas(VENCE, 1))}`]])] }, { ...PAUSADA, over: terminar(null, ['cal', `Su próximo plan empieza el ${f(mas(CORTA, 1))}`, `Con la pausa completa, el ${f(mas(VENCE, 1))}`]) }),
  ...board('-terminar', 'terminar hoy', enPausa(), { ...PAUSADA, over: terminar() }),
  ...board('-terminar-error', 'terminar · error', enPausa(), { ...PAUSADA, over: terminar('No pudimos terminar la pausa.') }),
  ...board('-quitar', 'quitar antes de que empiece', enPausa(F), { rows: filaLista('Activa', F.vence, F.n), over: dialog({ title: '¿Quitar la pausa?', text: 'Todavía no empezó. Su plan queda como antes.', body: [P.rows([{ icon: 'cal', title: `El plan vence el ${f(FIN)}`, sub: `Con la pausa, el ${f(F.vence)}`, chev: false }, filaDe(avisa('Mariana'))])], actions: [act('Quitar pausa', { kind: 'danger' })] }) }),
  ...board('-quitar-vuelve-pausa', 'quitar antes de que empiece · vuelve su pausa de 15 días', enPausa({ ...F, fin: QUINCE }), { rows: filaLista('Activa', F.vence, F.n), over: dialog({ title: '¿Quitar la pausa?', text: 'Todavía no empezó. Su plan queda como antes.', body: [P.rows([{ icon: 'cal', title: `El plan vence el ${f(QUINCE)}`, sub: `Con la pausa, el ${f(F.vence)}`, chev: false }, { icon: 'pausa', title: 'Vuelve su pausa de 15 días', sub: 'lun 30 nov al sáb 5 dic', chev: false }, filaDe(avisa('Mariana'))])], actions: [act('Quitar pausa', { kind: 'danger' })] }) }),
  ...CL.listBoard('RW-pausa-salud-lista', 'lista con una clienta en pausa', { section: 'Clientas · pausa por salud', rows: [['AR', 'Andrea Rocha', '12 clases · le quedan 9 de 12', 'Vence jue 14 ene', 'En pausa', 'outline'], ...CL.filas('Carla Mendoza', 'Elena Paredes', 'Fabiola Torrez', 'Isabel Arce', 'Lucía Fernández', 'Mariana Quiroga', 'Rocío Vargas')] }),
  ...CL.freezeBoard('RW-pausa-salud-decididas', 'decididas, con una por salud', { decided: true, main: [(ctx) => P.rows(POR_SALUD.map(([i, n, s, d, pl, v]) => ({ initials: i, title: n, sub: s, sub2: [d, v].filter(Boolean).join(' · '), [ctx.wide ? 'pill' : 'pillBelow']: pl, href: i === 'MQ' ? 'RW-pausa-salud-en-curso.dc.html' : undefined })))] }),
] : [];
