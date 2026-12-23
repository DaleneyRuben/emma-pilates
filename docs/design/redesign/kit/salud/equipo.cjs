// Follow-up 347: the staff app boards of the health pause. Each screen is written once and drawn in its sizes; every date is computed.
const fs = require('fs');
const path = require('path');
const K = require('./piezas.cjs');
const { telefono, tableta, buscar } = require('./marco.cjs');
const { t, f, mas, dias, rango, fila, lista, pie, boton, ico, PL, RP, HILO, CARD } = K;

const HOY = '2026-11-27';
// Andrea Rocha: 12 classes from Nov 12 to Dec 11. She came on Nov 12, 14 and 16, missed Nov 18, nobody marked Nov 23, and has Nov 30 booked: 6 left.
const ANDREA = { ini: 'AR', name: 'Andrea Rocha', nombre: 'Andrea', tel: '🇧🇴 +591 70066006', mail: 'andrea@ejemplo.com', plan: 'Paquete de 12 clases', quedan: 6, vence: '2026-12-11', de: '2026-11-17', a: '2026-12-20' };
const CAROLINA = { ini: 'CV', name: 'Carolina Vega', nombre: 'Carolina', tel: '🇧🇴 +591 70044004', mail: 'carolina@ejemplo.com' };
// Natalia: 36 classes from Sep 1 to Nov 29, and she last came on Sep 10, more than 60 days ago.
const NATALIA = { ini: 'NP', name: 'Natalia Paz', nombre: 'Natalia', tel: '🇧🇴 +591 70055005', mail: 'natalia@ejemplo.com' }; const LIMITE = mas(HOY, -60);
const total = dias(ANDREA.de, ANDREA.a); const NUEVO = mas(ANDREA.vence, total);
const NOTA = 'Operación de rodilla. Reposo de cuatro semanas.';
const ANA = 'Ana Méndez'; const PATRICIA = 'Patricia Quispe';

// --- the client's file ---------------------------------------------------------------------------------------------------------------
const identidad = (tab) => { const who = `<div style="display:flex;align-items:center;gap:14px;padding-left:3px"><span style="width:56px;height:56px;border-radius:50%;background:${K.DISCO};color:${PL};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${t('seccion', ANDREA.ini)}</span><div style="min-width:0;display:flex;flex-direction:column;gap:4px">${t('titulo', ANDREA.name, 'margin:0', tab ? 'h2' : 'h1')}${t('sec', `${ANDREA.tel} · ${ANDREA.mail}`)}</div></div>`;
  return tab ? who : `<div style="display:flex;flex-direction:column;gap:10px" data-c="encabezado">${K.volver('Clientas', 'E-C02.dc.html')}${who}</div>`; };
const contacto = [`<div style="display:flex;gap:12px;align-items:center" data-c="acciones-de-contacto"><div style="flex:1">${boton('WhatsApp', { icon: 'whatsapp' })}</div><a style="width:52px;height:52px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:26px;box-sizing:border-box;border:1.5px solid ${PL};color:${PL};background:${CARD};text-decoration:none" href="#" data-c="boton-icono" aria-label="Llamar a ${ANDREA.name}">${ico('telefono', 22)}</a></div>`,
  `<div style="border-top:1px solid ${HILO};border-bottom:1px solid ${HILO};padding:16px 0;display:flex;flex-direction:column;gap:4px" data-c="ultimo-contacto"><div style="display:flex;align-items:center;justify-content:space-between;margin:-8px 0 -4px">${t('rotulo', 'Contactos')}<a href="E-K07.dc.html" data-c="enlace" style="text-decoration:none;display:inline-flex;align-items:center;min-height:44px;color:${RP}">${t('enlace', 'Anotar contacto')}</a></div><a href="E-C16.dc.html" style="display:flex;align-items:center;gap:8px;min-height:44px;text-decoration:none;color:${PL}" data-c="fila">${t('cuerpo', 'Respondió · jue 26 nov · Ana Méndez', 'flex:1;min-width:0')}${ico('abrir', 18, 'margin-right:-6px')}</a></div>`];
const enPausa = (rol, o = {}) => { const recepcion = rol === 'asist'; const title = o.futura ? `En pausa ${rango('2026-12-07', '2026-12-20')}` : `En pausa hasta el ${f(ANDREA.a)}`;
  return lista([fila({ icon: 'pausa', title, sub: recepcion ? `Puede reservar desde el ${f(mas(ANDREA.a, 1))}` : 'Por salud', href: recepcion ? undefined : 'E-C21.dc.html' })], '', 'pausa'); };
const ficha = (rol, o = {}) => (tab) => { const paused = !!o.pausa; const futura = o.pausa === 'futura';
  const card = K.plan({ name: ANDREA.plan, state: paused && !futura ? 'En pausa' : 'Activa', n: futura ? 7 : paused ? 9 : ANDREA.quedan, ends: `Vence el ${f(futura ? mas(ANDREA.vence, 14) : paused ? NUEVO : ANDREA.vence)}` });
  const corta = (x) => fila({ ...x, pad: 6 });
  const pausar = rol !== 'asist' && !paused && corta({ icon: 'pausa', title: 'Pausa por salud', href: 'E-C18.dc.html' });
  const proxima = (!paused || futura) && 'Próxima: lun 30 nov · 18:00';
  const registros = [corta({ icon: 'calendario', title: 'Reservas', sub: proxima, href: 'E-R07.dc.html' }), corta({ icon: 'reloj', title: 'Historial de clases', href: 'E-R10.dc.html' }), pausar];
  const vender = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${boton('Reservar clase')}${boton('Registrar pago', { kind: 'linea' })}</div>`;
  return [identidad(tab), card, paused && enPausa(rol, { futura }), rol === 'coord' ? [contacto, lista([corta({ icon: 'calendario', title: 'Reservar clase', href: 'E-R01.dc.html' }), corta({ icon: 'dinero', title: 'Registrar pago', href: 'E-P01.dc.html' }), registros], 'border-top:0;margin-top:-12px')] : [vender, lista(registros)]]; };

// --- granting and changing ------------------------------------------------------------------------------------------------------------
const cab = (title, back = ANDREA.name) => K.cabeza(back, title, 'E-C17.dc.html');
const formulario = ({ title = 'Pausa por salud', back, de, a, nota: texto, next = 'Continuar', fijo, error }) => () => [cab(title, back), lista([K.fecha('Primer día en pausa', de && f(de), fijo ? { fija: true, sub: 'Lo cambia la administradora' } : { href: 'E-C18a.dc.html' }), K.fecha('Último día en pausa', a && f(a), { href: 'E-C18b.dc.html', sub: a && `Puede reservar desde el ${f(mas(a, 1))}` })]),
  K.campo('Nota (opcional)', texto, 'Solo la ven administración y coordinación.', `${(texto || '').length}/500`), error && K.aviso(error, true), pie(boton(de && a ? next : 'Elige las fechas', { off: !(de && a), href: 'E-C19.dc.html' }))];
const quienPausa = (c, de, a) => K.quien(c.ini, c.name, [`${rango(de, a).replace(/^d/, 'D')} · ${dias(de, a)} días`, `Puede reservar desde el ${f(mas(a, 1))}`]);
const vence = (nueva, antes) => fila({ icon: 'calendario', title: `El plan vence el ${f(nueva)}`, sub: antes });
const clase = (d, x) => `${f(d)} · 18:00${x ? ` · ${x}` : ''}`;
const DEVUELTAS = fila({ icon: 'check', title: 'Vuelven 2 clases a su plan', sub: [clase('2026-11-18', 'Faltó'), clase('2026-11-23', 'Sin asistencia marcada')] });
const cancela = (d) => fila({ icon: 'x', title: 'Se cancela 1 reserva', sub: `${clase(d)} · vuelve a su plan` });
const avisa = (n) => fila({ icon: 'campana', title: `Le avisamos a ${n}`, sub: 'Sin decir el motivo' });
const revisar = ({ c = ANDREA, title = 'Revisa la pausa', de = ANDREA.de, a = ANDREA.a, filas, error, otro, ok = 'Dar la pausa' }) => () => [K.cabeza('Pausa por salud', title, 'E-C18c.dc.html'), quienPausa(c, de, a), K.h2('Qué va a pasar'), lista(filas), error && K.aviso(error, true), pie(otro ? boton(otro, { href: 'E-C18c.dc.html' }) : boton(ok, { href: 'E-C20.dc.html' }))];
const BASE = [vence(NUEVO, `Antes, el ${f(ANDREA.vence)}`), DEVUELTAS, cancela('2026-11-30'), avisa('Andrea')];

// Carolina: her plan ended on Dec 8 and the approved 15-day pause (Nov 30 to Dec 5) took it to Dec 14; the next one is paid from Dec 15 (E-C09).
const cv = { de: '2026-11-28', a: '2026-12-27' }; const cvFin = mas('2026-12-08', dias(cv.de, cv.a)); const cvAntes = mas('2026-12-08', dias(cv.de, '2026-12-13'));
// The 15-day pause is running (Nov 23 to 29): it keeps the 4 days it used until the 26th, and the health pause starts on the 27th.
const co = { de: HOY, a: '2026-12-20' }; const coFin = mas(mas('2026-12-08', 4), dias(co.de, co.a));
// Valentina's plan expired on Nov 14; she stopped coming on Nov 9 and never used the plan that started on Nov 15.
const VALENTINA = { ini: 'VR', name: 'Valentina Rojas', nombre: 'Valentina' }; const va = { de: '2026-11-09', a: '2026-12-06' }; const vaN = dias(va.de, va.a);
const LUCIA = { ini: 'LF', name: 'Lucía Fernández', nombre: 'Lucía' }; const lu = { de: '2026-12-07', a: '2026-12-31' };

// --- the pause itself ------------------------------------------------------------------------------------------------------------------
const detalle = ({ c = ANDREA, de = ANDREA.de, a = ANDREA.a, fin = NUEVO, antes = ANDREA.vence, futura, terminada, cambio }) => () => [cab('Pausa por salud', c.name), quienPausa(c, de, a),
  K.datos([['Vence', `${f(fin)} (antes ${f(antes)})`], ['La dio', `${ANA} · ${f(HOY)}`], cambio && ['La cambió', `${PATRICIA} · lun 30 nov`], terminada && ['Terminó', f(a)]]),
  K.h2('Nota'), lista([`<div style="padding:12px 0;display:flex;flex-direction:column;gap:4px">${t('cuerpo', NOTA)}${t('sec', 'Solo la ven administración y coordinación.')}</div>`], '', 'nota'),
  !terminada && pie(boton('Cambiar pausa', { href: 'E-C22.dc.html' }), boton(futura ? 'Quitar pausa' : 'Terminar pausa', { kind: futura ? 'rojo' : 'linea', href: futura ? 'E-C23a.dc.html' : 'E-C23.dc.html' }))];
const corta = dias(ANDREA.de, mas(HOY, -1)); const finCorto = mas(ANDREA.vence, corta);
const NO_LLEGA = fila({ icon: 'x', title: 'Se cancela 1 reserva', sub: [`${clase('2027-01-08')} · vuelve a su plan`, 'Su plan ya no llega a ese día'] });
const terminar = (error, extra) => ['¿Terminar la pausa hoy?', [t('cuerpo', 'Andrea puede reservar desde hoy.'), lista([vence(finCorto, `Con la pausa completa, el ${f(NUEVO)}`), extra, fila({ icon: 'x', title: 'La reserva cancelada no se repone', sub: 'La clase sigue en su plan' }), avisa('Andrea')]), error && K.aviso(error, true), pie(boton('Terminar pausa', { href: 'E-C17.dc.html' }))]];
const quitar = ['¿Quitar la pausa?', [t('cuerpo', 'Todavía no empezó. Su plan queda como antes.'), lista([vence(ANDREA.vence, `Con la pausa, el ${f(mas(ANDREA.vence, 14))}`), fila({ icon: 'x', title: 'La reserva cancelada no se repone', sub: 'La clase sigue en su plan' }), avisa('Andrea')]), pie(boton('Quitar pausa', { kind: 'rojo', href: 'E-C17.dc.html' }))]];
// Removing it gives the approved 15-day pause back, as long as that pause has not started (Carolina of E-C19a).
const quitarVuelve = ['¿Quitar la pausa?', [t('cuerpo', 'Todavía no empezó. Su plan queda como antes.'), lista([vence('2026-12-14', `Con la pausa, el ${f(cvFin)}`), fila({ icon: 'calendario', title: 'Su próximo plan empieza el mar 15 dic', sub: `Con la pausa, el ${f(mas(cvFin, 1))}` }), fila({ icon: 'pausa', title: 'Vuelve su pausa de 15 días', sub: 'lun 30 nov al sáb 5 dic' }), fila({ icon: 'x', title: 'La reserva cancelada no se repone', sub: 'La clase sigue en su plan' }), avisa('Carolina')]), pie(boton('Quitar pausa', { kind: 'rojo', href: 'E-C17.dc.html' }))]];
const calen = (cual) => (cual === 'de' ? ['Primer día en pausa', [K.calendario('2026-11', { from: ANDREA.de, to: ANDREA.de, no: (d) => d <= '2026-11-16', hoy: HOY }), t('cuerpo', 'Vino por última vez el lun 16 nov.'), boton('Usar esta fecha', { href: 'E-C18.dc.html' })]]
  : ['Último día en pausa', [K.calendario('2026-12', { from: ANDREA.de, to: ANDREA.a, hoy: HOY }), t('cuerpo', `Puede reservar desde el ${f(mas(ANDREA.a, 1))}.`), boton('Usar esta fecha', { href: 'E-C18c.dc.html' })]]);
// How far back: 60 days for the coordinator, no limit for the administrator.
const antigua = (rol) => { const coord = rol === 'coord'; const elegido = '2026-09-11';
  return ['Primer día en pausa', [K.calendario('2026-09', { from: coord ? undefined : elegido, to: coord ? undefined : elegido, no: (d) => d <= '2026-09-10' || (coord && d < LIMITE), hoy: HOY }), coord ? K.nota(`Antes del ${f(LIMITE)}, solo la administradora puede empezarla.`) : t('cuerpo', 'Vino por última vez el jue 10 sep.'), coord ? boton('Usar esta fecha', { off: true }) : boton('Usar esta fecha', { href: 'E-C18.dc.html' })]]; };
const bloqueo = (x, b) => () => [cab('Pausa por salud'), K.nota(x), b && pie(boton(b, { kind: 'linea' }))];
const cargando = () => [cab('Pausa por salud'), `<div role="status" aria-label="Cargando" style="display:flex;flex-direction:column;gap:14px">${lista([0, 1].map(() => `<div style="display:flex;flex-direction:column;gap:8px;padding:14px 0">${K.hueso('38%', 12)}${K.hueso('52%', 16)}</div>`))}${K.hueso('30%', 14)}${K.hueso('100%', 88, 14)}${K.hueso('100%', 52, 18)}</div>`];

// --- the list «Pausas» of the administrator (E-D07) ---------------------------------------------------------------------------------------
const pausas = (sel) => [K.cabeza('Inicio', 'Pausas', 'E-D01.dc.html'), K.h2('Por revisar · 1'), lista([fila({ ini: 'VQ', title: 'Valeria Quiroga', sub: ['lun 14 al dom 20 dic · 7 días', 'Viaje familiar'], href: 'E-D09.dc.html' })]), K.h2('Decididas'),
  lista([fila({ ini: 'AR', title: 'Andrea Rocha', sub: [`${rango(ANDREA.de, ANDREA.a).slice(4)} · ${total} días`, `Por salud · la dio ${ANA}`], href: 'E-C21.dc.html', sel }), fila({ ini: 'LF', title: 'Lucía Fernández', sub: ['mar 1 al jue 3 dic · 3 días', 'Retirada'], href: 'E-D10b.dc.html' }), fila({ ini: 'CV', title: 'Carolina Vega', sub: ['lun 30 nov al sáb 5 dic · 6 días', 'Aprobada · vence el lun 14 dic'], href: 'E-D10.dc.html' }), fila({ ini: 'RV', title: 'Rocío Vargas', sub: ['lun 23 al dom 29 nov · 7 días', 'Rechazada'], href: 'E-D10a.dc.html' })])];
const resultados = (rol, paused, tab, c) => (c && c !== ANDREA ? buscar(rol, c.name, [fila({ ini: c.ini, title: c.name, sub: [c.tel, c.mail].filter(Boolean), sel: tab })]) : buscar(rol, 'And', [fila({ ini: 'AR', title: 'Andrea Rocha', sub: [ANDREA.tel, ANDREA.mail], right: paused ? K.pill('En pausa') : '', href: 'E-C17.dc.html', sel: tab }), fila({ ini: 'AS', title: 'Andrea Suárez', sub: ['🇧🇴 +591 70088008', 'andrea.suarez@ejemplo.com'], href: '#' })]));

// id, title, screen, options: rol draws the tab bar; T/H/A are the tablet boards (upright, on its side, Android).
const G = (id, title, screen, o = {}) => ({ id, title, screen, ...o });
const TABLEROS = [
  G('E-C17', 'Ficha · coordinadora, con «Pausa por salud»', ficha('coord'), { rol: 'coord', h: 940, tabs: 'T' }),
  G('E-C17a', 'Ficha · administradora, con «Pausa por salud»', ficha('admin'), { rol: 'admin', tabs: 'T' }),
  G('E-C17b', 'Pausa por salud · no le quedan clases', bloqueo('No le quedan clases en este plan.')),
  G('E-C17g', 'Pausa por salud · solo tiene un plan de cortesía o un pase de invitada', () => [cab('Pausa por salud', 'Noelia Campos'), K.nota('No tiene un plan pagado.')]),
  G('E-C17c', 'Pausa por salud · pago por regularizar, coordinadora', bloqueo('Hay un pago por regularizar. Lo resuelve la administradora.')),
  G('E-C17d', 'Pausa por salud · pago por regularizar, administradora', bloqueo('Hay un pago por regularizar. Resuélvelo primero.', 'Ver el pago')),
  G('E-C17e', 'Pausa por salud · cargando', cargando),
  G('E-C17f', 'Pausa por salud · no se pudo cargar', () => [cab('Pausa por salud'), K.fallo('No pudimos cargar sus clases.')]),
  G('E-C18', 'Pausa por salud · sin fechas todavía', formulario({}), { tabs: 'T' }),
  G('E-C18a', 'Pausa por salud · elige el primer día', formulario({}), { hoja: calen('de') }),
  G('E-C18d', 'Pausa por salud · coordinadora, más de 60 días atrás', formulario({ back: NATALIA.name }), { hoja: antigua('coord'), tabs: 'T', c: NATALIA }),
  G('E-C18e', 'Pausa por salud · administradora, más de 60 días atrás', formulario({ back: NATALIA.name }), { hoja: antigua('admin'), c: NATALIA }),
  G('E-C18b', 'Pausa por salud · elige el último día', formulario({ de: ANDREA.de }), { hoja: calen('a'), tabs: 'T' }),
  G('E-C18c', 'Pausa por salud · fechas y nota', formulario({ de: ANDREA.de, a: ANDREA.a, nota: NOTA }), { tabs: 'T' }),
  G('E-C19', 'Revisa la pausa · qué va a pasar', revisar({ filas: BASE }), { tabs: 'THA' }),
  G('E-C19a', 'Revisa la pausa · se cruza con la pausa de 15 días aprobada y hay plan siguiente', revisar({ c: CAROLINA, ...cv, filas: [vence(cvFin, 'Antes, el lun 14 dic'), fila({ icon: 'calendario', title: `Su próximo plan empieza el ${f(mas(cvFin, 1))}`, sub: 'Antes, el mar 15 dic' }), fila({ icon: 'pausa', title: 'Se quita su pausa de 15 días', sub: ['lun 30 nov al sáb 5 dic', 'Puede volver a pedirla'] }), cancela('2026-12-07'), avisa('Carolina')] }), { tabs: 'T', c: CAROLINA }),
  G('E-C19b', 'Revisa la pausa · la pausa de 15 días está corriendo', revisar({ c: CAROLINA, ...co, filas: [vence(coFin, 'Antes, el mar 15 dic'), fila({ icon: 'pausa', title: `Su pausa de 15 días termina el ${f(mas(co.de, -1))}`, sub: 'Cuenta como usada: 4 días' }), avisa('Carolina')] })),
  G('E-C19c', 'Revisa la pausa · tenía una pausa por revisar', revisar({ c: LUCIA, ...lu, filas: [vence(mas('2027-02-01', dias(lu.de, lu.a)), 'Antes, el lun 1 feb'), fila({ icon: 'pausa', title: 'Se retira la pausa que pidió', sub: ['jue 10 al sáb 12 dic', 'Puede volver a pedirla'] }), avisa('Lucía')] })),
  G('E-C19d', 'Revisa la pausa · plan vencido y el nuevo sin usar', revisar({ c: VALENTINA, ...va, filas: [vence(mas('2026-11-14', vaN), 'Había vencido el sáb 14 nov'), fila({ icon: 'calendario', title: `Su plan nuevo empieza el ${f(mas('2026-11-15', vaN))}`, sub: 'Antes, el dom 15 nov' }), fila({ icon: 'check', title: 'Vuelve 1 clase a su plan', sub: clase('2026-11-11', 'Canceló tarde') }), avisa('Valentina')] })),
  G('E-C19e', 'Revisa la pausa · no se pudo guardar', revisar({ filas: BASE, error: 'No pudimos guardar la pausa.' })),
  G('E-C19f', 'Revisa la pausa · vino a clase después', revisar({ filas: BASE, error: 'Vino a clase el lun 23 nov. Elige otro primer día.', otro: 'Cambiar las fechas' })),
  G('E-C20', 'Ficha en pausa · coordinadora, al darla', ficha('coord', { pausa: true }), { rol: 'coord', h: 1020, paused: true, breve: 'Le avisamos a Andrea.', tabs: 'THA' }),
  G('E-C20a', 'Ficha en pausa · administradora', ficha('admin', { pausa: true }), { rol: 'admin', paused: true }),
  G('E-C20b', 'Ficha en pausa · recepción, sin «salud» ni nota', ficha('asist', { pausa: true }), { rol: 'asist', paused: true, tabs: 'T' }),
  G('E-C20c', 'Buscar clienta · con «En pausa»', () => resultados('coord', true), { rol: 'coord' }),
  G('E-C20d', 'Ficha · pausa que todavía no empieza', ficha('admin', { pausa: 'futura' }), { rol: 'admin', paused: true }),
  G('E-C21', 'Pausa por salud · en curso', detalle({}), { tabs: 'T', paused: true }),
  G('E-C21a', 'Pausa por salud · todavía no empieza', detalle({ de: '2026-12-07', a: '2026-12-20', fin: mas(ANDREA.vence, 14), futura: true })),
  G('E-C21b', 'Pausa por salud · terminada, solo lectura', detalle({ cambio: true, terminada: true })),
  G('E-C22', 'Cambiar pausa', formulario({ title: 'Cambiar pausa', back: 'Pausa por salud', de: ANDREA.de, a: '2027-01-01', nota: NOTA }), { tabs: 'T', paused: true }),
  G('E-C22a', 'Revisa los cambios · vuelve después', revisar({ title: 'Revisa los cambios', a: '2027-01-01', ok: 'Guardar cambios', filas: [vence(mas(ANDREA.vence, dias(ANDREA.de, '2027-01-01')), `Antes, el ${f(NUEVO)}`), avisa('Andrea')] })),
  G('E-C22b', 'Revisa los cambios · vuelve antes', revisar({ title: 'Revisa los cambios', a: '2026-12-06', ok: 'Guardar cambios', filas: [vence(mas(ANDREA.vence, dias(ANDREA.de, '2026-12-06')), `Antes, el ${f(NUEVO)}`), NO_LLEGA, avisa('Andrea')] }), { tabs: 'T', paused: true }),
  G('E-C22c', 'Revisa los cambios · se corrige el primer día', revisar({ title: 'Revisa los cambios', de: '2026-11-19', ok: 'Guardar cambios', filas: [vence(mas(ANDREA.vence, dias('2026-11-19', ANDREA.a)), `Antes, el ${f(NUEVO)}`), fila({ icon: 'x', title: '1 clase vuelve a contar como usada', sub: clase('2026-11-18', 'Faltó') }), avisa('Andrea')] })),
  G('E-C22d', 'Revisa los cambios · vuelve antes y tiene plan siguiente', revisar({ c: CAROLINA, title: 'Revisa los cambios', de: cv.de, a: '2026-12-13', ok: 'Guardar cambios', filas: [vence(cvAntes, `Antes, el ${f(cvFin)}`), fila({ icon: 'calendario', title: `Su próximo plan empieza el ${f(mas(cvAntes, 1))}`, sub: `Antes, el ${f(mas(cvFin, 1))}` }), avisa('Carolina')] })),
  G('E-C22e', 'Cambiar pausa · coordinadora, empezó hace más de 60 días', formulario({ title: 'Cambiar pausa', back: 'Pausa por salud', de: '2026-09-11', a: '2026-12-13', fijo: true })),
  G('E-C22f', 'Cambiar pausa · la clase que vuelve a contar ya la usó', formulario({ title: 'Cambiar pausa', back: 'Pausa por salud', de: '2026-11-19', a: ANDREA.a, nota: NOTA, error: 'Ya usó esa clase: cancela antes una reserva.' })),
  G('E-C22g', 'Cambiar pausa · pago por regularizar', formulario({ title: 'Cambiar pausa', back: 'Pausa por salud', de: ANDREA.de, a: '2027-01-01', nota: NOTA, error: 'Hay un pago por regularizar. Puedes acortar la pausa, no alargarla.' })),
  G('E-C23', '¿Terminar la pausa hoy?', detalle({}), { hoja: terminar(), tabs: 'T', paused: true }),
  G('E-C23a', '¿Quitar la pausa?', detalle({ de: '2026-12-07', a: '2026-12-20', fin: mas(ANDREA.vence, 14), futura: true }), { hoja: quitar }),
  G('E-C23e', '¿Quitar la pausa? · vuelve su pausa de 15 días', detalle({ c: CAROLINA, ...cv, fin: cvFin, antes: '2026-12-14', futura: true }), { hoja: quitarVuelve, tabs: 'T', c: CAROLINA }),
  G('E-C23b', '¿Terminar la pausa hoy? · no se pudo guardar', detalle({}), { hoja: terminar('No pudimos terminar la pausa.') }),
  G('E-C23c', '¿Terminar la pausa hoy? · una reserva que su plan ya no cubre', detalle({}), { hoja: terminar(null, NO_LLEGA) }),
  G('E-C23d', '¿Terminar la pausa hoy? · con plan siguiente', detalle({}), { hoja: terminar(null, fila({ icon: 'calendario', title: `Su próximo plan empieza el ${f(mas(finCorto, 1))}`, sub: `Con la pausa completa, el ${f(mas(NUEVO, 1))}` })) }),
  G('E-D45', 'Pausas · con una «Por salud»', () => pausas(), { rol: 'admin', on: 'Inicio', h: 900, tabs: 'T' }),
];

// The administrator's notice: a row on top of «Por revisar» in E-F07 and E-F07T, with the row the board already draws.
const conAviso = (html) => { const at = html.indexOf('Mat Pilates · jue 26 nov · 18:00'); const from = html.lastIndexOf('<a ', at); const end = html.indexOf('</a>', at) + 4; const row = html.slice(from, end);
  const nueva = row.replace('Mat Pilates · jue 26 nov · 18:00', 'Plan en pausa').replace('Asistencia · Daniela 2, recepción 0', `Ana puso en pausa el plan de Andrea hasta el ${f(ANDREA.a).slice(4)}.`).replace('Hace 12 minutos', 'Hace 5 minutos').replace(/<svg width="20" height="20"[^>]*>.*?<\/svg>/, ico('pausa')).replace(/href="[^"]*"/, 'href="E-C21.dc.html"');
  if (nueva === row || at < 0) throw new Error('347: E-F07 no longer has the row the notice copies');
  return html.slice(0, from) + nueva + K.linea + html.slice(from); };

module.exports = (design) => { const files = [];
  const put = (dir, name, html) => { fs.writeFileSync(path.join(design, 'staff', dir, name), html); files.push(`staff/${dir}/${name}`); };
  for (const b of TABLEROS) { const id = b.id.replace('E-', '');
    put('phone', `${b.id}.dc.html`, telefono(`${id} · ${b.title}`, { ...b, body: b.screen(false) }));
    for (const s of b.tabs || '') { const kind = { T: 'tab', H: 'hor', A: 'and' }[s]; const suf = { T: 'T', H: 'TH', A: 'T2' }[s]; const slug = b.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 7).join('-');
      const rol = b.rol || 'coord'; const izq = b.id === 'E-D45' ? pausas(true) : resultados(rol, b.paused, true, b.c); const der = b.id === 'E-D45' ? detalle({})() : b.screen(true);
      put('tablet', `${b.id}${suf}-${slug}${{ T: '', H: '-horizontal', A: '-android' }[s]}.dc.html`, tableta(`${id}${suf} · ${b.title}${{ T: '', H: ' (iPad horizontal)', A: ' (tablet Android)' }[s]}`, { ...b, rol, kind, lista: izq, body: der })); } }
  for (const [dir, src, dst, id] of [['phone', 'E-F07.dc.html', 'E-F33.dc.html', 'F33'], ['tablet', 'E-F07T-notificaciones-administradora.dc.html', 'E-F33T-notificaciones-pausa-por-salud.dc.html', 'F33T']]) {
    const html = conAviso(fs.readFileSync(path.join(design, 'staff', dir, src), 'utf8')).replace(/<title>[^<]*<\/title>/, `<title>${id} · Notificaciones (administradora) · la coordinadora dio una pausa por salud</title>`); put(dir, dst, html); }
  // 346: with the reason «Ya usó su pausa» the reject screen does not promise another one.
  const e = (n) => fs.readFileSync(path.join(design, 'staff/phone', n), 'utf8'); const d11 = e('E-D11.dc.html'); const campo = /<label style="[^"]*" data-c="campo">.*?<\/label>/; const libre = 'background:#FFFDFA;color:#4A4A4A;border:1px solid #C8A09D" href="#"'; const elegida = 'background:#93615D;color:#FFFDFA;border:1px solid #93615D" href="#" data-sel="1"';
  const usada = d11.split('<a ').map((x) => (x.includes('>Ya usó su pausa<') ? x.replace(libre, elegida) : x.includes('>Otro motivo<') ? x.replace(elegida, libre) : x)).join('<a ').replace(campo, () => e('E-D11a.dc.html').match(campo)[0]).replace(/<span[^>]*>Valeria podrá pedir otra pausa\.<\/span>/, '').replace(/<title>[^<]*<\/title>/, '<title>D11c · Rechazar pausa · ya usó su pausa</title>');
  if (usada.includes('podrá pedir') || usada.split(elegida).length !== 2) throw new Error('346: E-D11 changed'); put('phone', 'E-D11c.dc.html', usada);
  return files; };
