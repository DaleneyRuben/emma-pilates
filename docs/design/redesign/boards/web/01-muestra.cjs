// The sample every web board shares, so a figure reads the same on every page. It exports no boards.
// The moment drawn: viernes 27 de noviembre de 2026, 09:41, Sucursal Achumani (sala única), Ana Méndez (Administradora).
// Counts that must agree: 3 pagos por revisar (Valeria, Fabiola, Isabel), cobrado hoy Bs 1.199 (Elena en efectivo Bs 697 +
// Valentina por QR Bs 502), 5 clientas para contactar, 48 clientas (41 con plan activo, 32 fundadoras), 4 clases hoy con 22 reservas.
// «Por vencer» marks a plan that ends within 3 days, as client-directory-filter.ts counts them (owner, 2026-12-22).
const CLIENTS = [
  // [initials, name, plan line, expiry line, state label, state kind]
  ['CM', 'Carla Mendoza', 'Trimestral 24 clases · le quedan 18 de 24', 'Vence lun 8 feb', 'Activa'],
  ['EP', 'Elena Paredes', '12 clases · le quedan 9 de 12', 'Vence mié 16 dic', 'Activa'],
  ['FT', 'Fabiola Torrez', 'Sin plan · evaluación nutricional', 'Clienta desde vie 27 nov', 'Sin plan'],
  ['IA', 'Isabel Arce', '12 clases · le quedan 11 de 12', 'Vence mar 22 dic', 'Activa'],
  ['LF', 'Lucía Fernández', '12 clases · le quedan 2 de 12', 'Vence lun 30 nov', 'Por vencer', 'solid'],
  ['MQ', 'Mariana Quiroga', '8 clases · le quedan 5 de 8 + 1', 'Vence vie 4 dic', 'Activa'],
  ['RV', 'Rocío Vargas', '4 clases · no le quedan clases', 'Venció vie 20 nov', 'Plan vencido'],
  ['SG', 'Sofía Guzmán', '8 clases · le quedan 6 de 8', 'Vence lun 14 dic', 'Activa'],
];
const LLENA = process.env.MARCA_WEB === '1' ? ['Llena'] : ['Llena', 'solid'];
const TODAY = [
  { hour: '07:00', type: 'Mat Pilates', who: 'Lorena Choque', st: LLENA },
  { hour: '10:00', type: 'Reformer Pilates', who: 'Daniela Ortiz', st: ['2 lugares'] },
  { hour: '18:00', type: 'Reformer Pilates', who: 'Daniela Ortiz', st: LLENA },
  { hour: '19:00', type: 'Mat Pilates', who: 'Lorena Choque', st: ['8 lugares'] },
];
const PAYMENTS = [
  // [initials, name, what · kind · method, date, amount, state, state kind]
  ['VQ', 'Valeria Quiroga', '8 clases · Plan · QR', 'vie 27 nov · 09:12', 'Bs 502', 'Por revisar', 'solid'],
  ['FT', 'Fabiola Torrez', 'Evaluación nutricional · QR', 'vie 27 nov · 08:40', 'Bs 70', 'Por revisar', 'solid'],
  ['EP', 'Elena Paredes', '12 clases · Plan · Efectivo', 'vie 27 nov · 08:05', 'Bs 697', 'Confirmado'],
  ['VA', 'Valentina Arce', '8 clases · Plan · QR', 'vie 27 nov · 07:50', 'Bs 502', 'Confirmado'],
  ['IA', 'Isabel Arce', '12 clases · Plan · QR', 'jue 26 nov · 18:05', 'Bs 697', 'Por revisar', 'solid'],
  ['CM', 'Carla Mendoza', 'Trimestral 24 clases · Plan · Efectivo', 'jue 26 nov · 10:14', 'Bs 1.352', 'Confirmado'],
  ['SG', 'Sofía Guzmán', '4 clases · Plan · QR', 'mié 25 nov · 14:28', 'Bs 247', 'Rechazado', 'danger'],
  ['LF', 'Lucía Fernández', '12 clases · Plan · QR', 'lun 23 nov · 08:31', 'Bs 697', 'Confirmado'],
];
const ROSTER = [['CM', 'Carla Mendoza', 'Trimestral 24 clases'], ['EP', 'Elena Paredes', '12 clases'], ['IA', 'Isabel Arce', '12 clases'], ['LF', 'Lucía Fernández', '12 clases'], ['MQ', 'Mariana Quiroga', '8 clases'], ['SG', 'Sofía Guzmán', '8 clases'], ['VA', 'Valentina Arce', '8 clases'], ['VQ', 'Valeria Quiroga', '8 clases']];
const STAFF = [['DO', 'Daniela Ortiz', 'Instructora'], ['LC', 'Lorena Choque', 'Instructora'], ['GR', 'Gabriela Rojas', 'Nutricionista'], ['CR', 'Camila Rojas', 'Asistente'], ['PR', 'Paula Rivas', 'Coordinadora'], ['AM', 'Ana Méndez', 'Administradora']];

module.exports = [];
Object.assign(module.exports, { CLIENTS, TODAY, PAYMENTS, ROSTER, STAFF });
