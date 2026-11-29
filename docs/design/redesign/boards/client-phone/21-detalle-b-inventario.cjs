// Detalle de clase: the inventory states that had no board (docs/design/missing-boards-2026-11.md, rows 12–31 → CP-B-12…31):
// variants of the facts, of the line under «Reservar esta clase», the busy buttons and the notices a refused request leaves in the foot.
const K = require('./21-detalle-0-piezas.cjs');
const { detalle, reservar, espera, aviso } = K;
const board = K.board('Detalle de clase · estados del inventario');
const rechazo = (text, o = {}) => detalle({ ...o, foot: [aviso(text), ...(o.full ? espera() : reservar(o.line))] });

module.exports = [
  // --- datos ---
  board('C04l-detalle-ultimo-lugar.dc.html', 'C04l · Detalle · un lugar libre', detalle({ places: 'Último lugar', foot: reservar() }), ['CP-B-12']),
  board('C04m-detalle-instructor.dc.html', 'C04m · Detalle · instructor hombre', detalle({ role: 'Instructor', trainer: 'Diego Vargas', foot: reservar() }), ['CP-B-13']),
  board('C04o-detalle-sin-descripcion.dc.html', 'C04o · Detalle · tipo de clase sin descripción', detalle({ about: null, foot: reservar() }), ['CP-B-14']),
  board('C04s-detalle-cancelacion-gratis-vencida.dc.html', 'C04s · Detalle · cancelación gratis ya vencida', detalle({ day: 'Viernes 27 de noviembre', cancel: null, foot: reservar() }), ['CP-B-15']),
  // --- la línea bajo el botón ---
  board('C04t-detalle-ultima-clase-del-plan.dc.html', 'C04t · Detalle · última clase del plan', detalle({ week: 'Te queda 1 clase esta semana', foot: reservar('Usarás tu última clase.') }), ['CP-B-16']),
  board('C04u-detalle-clase-de-invitada.dc.html', 'C04u · Detalle · clase gratis de invitada', detalle({ week: null, foot: reservar('Es tu clase gratis de invitada') }), ['CP-B-17']),
  board('C04v-detalle-solo-clases-extra.dc.html', 'C04v · Detalle · cubierta solo por clases extra', detalle({ week: null, foot: reservar('Se descuenta 1 clase de tu plan') }), ['CP-B-18']),
  board('C04w-detalle-semana-agotada-con-clase-extra.dc.html', 'C04w · Detalle · semana agotada con una clase extra', detalle({ week: null, foot: reservar('Usarás 1 de tus 13 clases.') }), ['CP-B-19']),
  board('C04x-detalle-queda-una-clase-esta-semana.dc.html', 'C04x · Detalle · queda una clase esta semana', detalle({ week: 'Te queda 1 clase esta semana', foot: reservar() }), ['CP-B-20']),
  // --- solicitud en curso ---
  board('C04y-detalle-reservando.dc.html', 'C04y · Detalle · reservando', detalle({ foot: reservar(undefined, { busy: true }) }), ['CP-B-21']),
  board('C04b2-detalle-uniendose-a-la-lista.dc.html', 'C04b2 · Detalle · uniéndose a la lista de espera', detalle({ full: true, foot: espera({ busy: true }) }), ['CP-B-22']),
  // --- avisos en el pie tras un rechazo ---
  board('C04k2-detalle-plan-aun-no-empieza.dc.html', 'C04k2 · Detalle · el plan aún no empieza (con fecha)', rechazo('Podrás reservar a partir del lun 7 dic.'), ['CP-B-23']),
  board('C04k3-detalle-plan-aun-no-empieza-sin-fecha.dc.html', 'C04k3 · Detalle · el plan aún no empieza (sin fecha)', rechazo('Tu plan todavía no empieza: podrás reservar desde su fecha de inicio.'), ['CP-B-24']),
  board('C04k4-detalle-rechazo-plan-congelado.dc.html', 'C04k4 · Detalle · rechazo por plan congelado (con fecha)', rechazo('Tu plan está congelado hasta el jue 3 dic.'), ['CP-B-25']),
  board('C04k4b-detalle-rechazo-plan-congelado-sin-fecha.dc.html', 'C04k4b · Detalle · rechazo por plan congelado (sin fecha)', rechazo('Tu plan está congelado en esa fecha.'), ['CP-B-25']),
  board('C04k5-detalle-invitada-ultimo-lugar.dc.html', 'C04k5 · Detalle · una invitada no toma el último lugar', rechazo('Un pase de invitada no puede tomar el último lugar.', { places: 'Último lugar', week: null, line: 'Es tu clase gratis de invitada' }), ['CP-B-26']),
  board('C04k6-detalle-pase-de-invitada-usado.dc.html', 'C04k6 · Detalle · el pase de invitada ya se usó', rechazo('Tu pase de invitada ya se usó.', { week: null, line: 'Es tu clase gratis de invitada' }), ['CP-B-27']),
  board('C04k7-detalle-ya-tienes-reserva-en-esta-clase.dc.html', 'C04k7 · Detalle · ya tenía una reserva en esta clase', rechazo('Ya tienes una reserva en esta clase.'), ['CP-B-28']),
  board('C04k8-detalle-ya-no-quedan-clases.dc.html', 'C04k8 · Detalle · ya no quedan clases en el plan', rechazo('No te quedan clases en tu plan.', { line: 'Usarás tu última clase.', week: 'Te queda 1 clase esta semana' }), ['CP-B-29']),
  board('C04b3-detalle-llena-se-libero-un-lugar.dc.html', 'C04b3 · Detalle · clase llena, se liberó un lugar antes de unirse', rechazo('La clase tiene lugares libres: puedes reservar directamente.', { full: true }), ['CP-B-30']),
  board('C04b4-detalle-llena-error-al-unirse.dc.html', 'C04b4 · Detalle · clase llena, falló al unirse a la lista', rechazo('No pudimos anotarte en la lista de espera. Inténtalo de nuevo.', { full: true }), ['CP-B-31']),
];
