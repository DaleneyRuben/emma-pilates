// The client's file as the coordinator sees it (client-overview-screen.tsx with `sells` false, coordinator/client-contact-panel.tsx):
// she books but never sells, so the contact takes the place of «Registrar pago»: «Escribir por WhatsApp» (solid) and «Llamar», her
// last contact with «Anotar contacto» while she is on «Para contactar», then «Reservar clase» outlined. Buttons carry no icon (audit
// row 74). Carla Mendoza and Rocío Vargas are two of the four clients of K01; the coordinator's bar keeps the count 4.
const Z = require('./30-clientas-0-piezas.cjs');

const { X, P, S, h, tx, ficha, plan, filas, sinPlan, problema } = Z;
const board = X.board('Clientas · ficha de la coordinadora');

// ClientContactPanel: the pair when her phone can open WhatsApp, else the note on a white card.
const contacto = () => h('div', { style: 'display:flex;gap:12px', 'data-c': 'acciones' }, h('div', 'flex:1;min-width:0', P.btn('Escribir por WhatsApp', { href: '#' })), h('div', 'flex:none', P.btn('Llamar', { kind: 'outline', href: '#' })));
const sinContacto = (text) => P.card(tx('cuerpo', text), 'padding:16px', { 'data-c': 'nota' });
// «Último contacto»: the line, the failure of a mark, and «Anotar contacto» (a text button) while she is on the list.
const ultimo = (line, o = {}) => P.card([tx('etiqueta', 'Último contacto'), tx('cuerpo', line), o.failure && h('div', { role: 'alert' }, problema(o.failure)), o.mark && P.link('Anotar contacto', { center: false })], 'padding:16px;display:flex;flex-direction:column;gap:8px', { 'data-c': 'ultimo-contacto' });
const reservar = () => P.btn('Reservar clase', { kind: 'outline', href: X.F.reservar });
const coord = (who, body) => ficha({ role: 'coord', who, body });

const CARLA = ['CM', 'Carla Mendoza', '🇧🇴 +591 70077007 · carla.mendoza@ejemplo.com'];
const planCarla = () => plan({ name: 'Paquete de 8 clases', n: 7, line: '7 de 8 del plan · vence el mié 9 dic' });
const EN_LISTA = 'La contactaste el jue 19 nov. Está en Para contactar.';
// E-C14: Carla is on «Para contactar» (7 days without booking): the pair, her last contact with «Anotar contacto», «Reservar clase».
const base = coord(CARLA, [planCarla(), contacto(), ultimo(EN_LISTA, { mark: true }), reservar(), filas()]);
// The mark failed: NoticeRow inside the card, above «Anotar contacto».
const fallo = coord(CARLA, [planCarla(), contacto(), ultimo(EN_LISTA, { mark: true, failure: 'No pudimos anotar el contacto. Inténtalo de nuevo.' }), reservar(), filas()]);
// Rocío Vargas has no phone (K01 «Sin teléfono»): the note replaces the pair. The header line is the code's for a missing phone.
const rocio = coord(['RV', 'Rocío Vargas', 'Celular incompleto · rocio.vargas@ejemplo.com'], [plan({ name: 'Paquete de 4 clases', n: 3, line: '3 de 4 del plan · vence el vie 11 dic' }),
  sinContacto('No tiene teléfono registrado, así que no se puede escribirle ni llamarla. Háblale en el estudio.'), ultimo('Todavía no hay contactos anotados. Está en Para contactar.', { mark: true }), reservar(), filas()]);
// Lucía Fernández is not on the list: «Último contacto» says when, with no «Anotar contacto».
const lucia = coord(['LF', 'Lucía Fernández', '🇧🇴 +591 70011001 · lucia@ejemplo.com'], [plan({ name: 'Trimestral 36 clases', n: 24, line: '24 de 36 del plan · vence el lun 1 feb' }),
  contacto(), ultimo('Contactada el jue 12 nov.'), reservar(), filas('lun 30 nov · 09:00')]);
// Natalia Cruz has no plan: «Sin plan activo» with the coordinator's note and no sale; nothing to book.
const natalia = coord(['NC', 'Natalia Cruz', '🇧🇴 +591 70044004 · natalia.cruz@ejemplo.com'], [sinPlan('coord'), contacto(), ultimo('Todavía no hay contactos anotados.'), filas()]);

module.exports = [
  board('E-C14.dc.html', 'C14 · Ficha · coordinadora (contacto en lugar de venta)', base),
  board('E-C14a.dc.html', 'C14a · Ficha · coordinadora, no se la puede contactar', rocio, ['EP-B-26']),
  board('E-C14b.dc.html', 'C14b · Ficha · coordinadora, último contacto fuera de Para contactar', lucia, ['EP-B-27']),
  board('E-C14c.dc.html', 'C14c · Ficha · coordinadora, no se pudo anotar el contacto', fallo, ['EP-B-28']),
  board('E-C10b.dc.html', 'C10b · Ficha · coordinadora, sin plan activo', natalia, ['EP-B-15']),
];
