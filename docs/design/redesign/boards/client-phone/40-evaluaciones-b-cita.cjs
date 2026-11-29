// «Evaluación nutricional» with one appointment booked: the appointment as the main card with what it allows (next-evaluation-state.ts),
// its line, and «¿Otra evaluación?» with the next three slots. The boards that existed (C13c, C13d, C13e, C13f, C13h), redrawn, and
// inventory rows 1–3 and 13–15 (CP-D-1…3, CP-D-13…15).
// Audit 37: an unconfirmed transfer says «Pago en revisión», never «Pagada». Audit 38: a confirmed one only moves («Cambiar fecha»).
// C13h: a rejected one cannot move (the server lets only a pending or confirmed payment move), so it offers the receipt and «Cancelar».
const E = require('./40-evaluaciones-0-piezas.cjs');
const { pantalla, cita, linea, otraRapida, fallo, aviso } = E;
const board = E.board('Evaluación · tu cita');

const L_REPRO = 'Puedes reprogramarla hasta 3 horas antes. El pago sigue con ella.';
const S_ = {
  gratis: [{ cancel: true }, ['Puedes cancelarla hasta 3 horas antes.', 'clock']],
  sinComprobante: [{ pay: 'Bs 100 · Pago en revisión', receipt: true, move: true, cancel: true }, ['Sube tu comprobante de Bs 100 para que el estudio revise tu pago.']],
  revision: [{ pay: 'Bs 100 · Pago en revisión', move: true, cancel: true }, ['El estudio revisa tu comprobante de Bs 100 y te avisa por la app.']],
  pagada: [{ pay: 'Bs 100 · Pagada', move: true }, [L_REPRO, 'clock']],
  rechazado: [{ pay: 'Bs 100 · Pago rechazado', receipt: true, cancel: true }, ['El estudio no aprobó tu comprobante de Bs 100.', 'alert']],
};
// estado(key, { over, failure, cita, quick }) — the failure box sits above the appointment (evaluation-availability-screen.tsx).
const estado = (key, o = {}) => { const [c, l] = S_[key] || key;
  return pantalla([o.failure && fallo(o.failure), cita({ ...c, ...(o.cita || {}) }), linea(...l), otraRapida(o.quick)], { over: o.over, gap: o.gap }); };

// Row 13: a paid one today inside the last 3 hours: no actions, and the quick slots start on lun 30 (today's last slot is too close).
const HOY = { lead: 'Tu cita · hoy', hour: '11:15', day: 'Vie 27 nov' };
const LUN = { slots: [['lun 30', '09:45'], ['lun 30', '10:30'], ['lun 30', '11:15']] };
const cerrada = estado([{ ...HOY, pay: 'Bs 100 · Pagada' }, ['Ya no se puede reprogramar.', 'clock']], { quick: LUN });
// Row 14: a paid one she may cancel but not move. The current server never sends it for a confirmed transfer (it lets a confirmed
// one only move); it is what an older server, without `reschedulable`, gives.
const soloCancelar = estado([{ pay: 'Bs 100 · Pagada', cancel: true }, ['Puedes cancelarla hasta 3 horas antes.', 'clock']]);
// Row 3: after a move the appointment is the new one, mié 2 dic 10:30; her old lun 30 09:45 is open again.
const movida = (over) => estado([{ lead: 'Tu cita · en 5 días', hour: '10:30', day: 'Mié 2 dic', pay: 'Bs 100 · Pagada', move: true }, [L_REPRO, 'clock']], { quick: LUN, over });

module.exports = [
  board('C13d-evaluacion-gratis-reservada.dc.html', 'C13d · Evaluación · cita gratis y «¿Otra evaluación?»', estado('gratis')),
  board('C13c-evaluacion-pagada-sin-comprobante.dc.html', 'C13c · Evaluación · pago en revisión, falta el comprobante', estado('sinComprobante')),
  board('C13e-evaluacion-pago-en-revision.dc.html', 'C13e · Evaluación · pago en revisión', estado('revision')),
  board('C13f-evaluacion-pagada.dc.html', 'C13f · Evaluación · pagada', estado('pagada')),
  board('C13h-evaluacion-pago-rechazado.dc.html', 'C13h · Evaluación · pago rechazado', estado('rechazado')),
  board('C13f2-evaluacion-pagada-sin-botones.dc.html', 'C13f2 · Evaluación · pagada, dentro de las últimas 3 horas', cerrada, ['CP-D-13']),
  board('C13f3-evaluacion-pagada-solo-cancelar.dc.html', 'C13f3 · Evaluación · pagada, se puede cancelar pero no cambiar de fecha', soloCancelar, ['CP-D-14']),
  board('C13e2-evaluacion-no-se-pudo-cancelar.dc.html', 'C13e2 · Evaluación · falló la cancelación', estado('gratis', { failure: 'No pudimos cancelar la evaluación. Inténtalo de nuevo.' }), ['CP-D-15']),
  board('C13e3-evaluacion-no-se-adjunto-el-comprobante.dc.html', 'C13e3 · Evaluación · falló la subida del comprobante', estado('sinComprobante', { failure: 'No pudimos adjuntar el comprobante. Inténtalo de nuevo.' }), ['CP-D-15']),
  board('C13t-evaluacion-aviso-confirmada.dc.html', 'C13t · Evaluación · aviso «Evaluación confirmada»', estado('gratis', { over: aviso('Evaluación confirmada', 'Lunes 30 de noviembre, 09:45') }), ['CP-D-1']),
  board('C13t2-evaluacion-aviso-comprobante-enviado.dc.html', 'C13t2 · Evaluación · aviso «Comprobante enviado»', estado('revision', { gap: 6, over: aviso('Comprobante enviado', 'Lunes 30 de noviembre, 09:45') }), ['CP-D-2']),
  board('C13t3-evaluacion-aviso-reprogramada.dc.html', 'C13t3 · Evaluación · aviso «Evaluación reprogramada»', movida(aviso('Evaluación reprogramada', 'Miércoles 2 de diciembre, 10:30')), ['CP-D-3']),
];
Object.assign(module.exports, { S_, estado, HOY, LUN, L_REPRO });
