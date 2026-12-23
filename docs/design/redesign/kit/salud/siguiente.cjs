// The next plan moves with the 15-day pause too (follow-up 348). Each board starts from an approved 1.7.0 board and adds one row;
// everything else stays as approved. Every date is computed.
const fs = require('fs');
const path = require('path');
const K = require('./piezas.cjs');
const { f, mas, dias, HILO } = K;

const SIG = 'Trimestral 36 clases · ya está pagado.';
// The client's own row (the notice of C12n). `raya` is the line above it.
const filaClienta = (title, sub, raya = '') => `<div style="${raya}display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 0;box-sizing:border-box;color:#4A4A4A" data-c="fila"><span style="width:36px;height:36px;border-radius:18px;background:#EFE1DD;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${K.ico('calendario')}</span><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px">${K.t('fila', title)}${K.t('sec', sub)}</span></div>`;
const RAYA = `border-top:1px solid ${HILO};`;
// Gilian: the pause of C12i, Dec 7 to 13, on a plan that ends on Feb 24. Her next plan starts the day after.
const N = dias('2026-12-07', '2026-12-13'); const FIN = '2027-02-24'; const ANTES = mas(FIN, 1); const AHORA = mas(ANTES, N);
// Sofía: the pause of Nov 30 to Dec 5 on a plan that ends on Dec 14, and a class booked on Dec 16 with the next plan, which now starts on Dec 21.
const SDE = '2026-11-30'; const SA = '2026-12-05'; const SN = dias(SDE, SA); const SFIN = '2026-12-14'; const S_ANTES = mas(SFIN, 1); const RESERVA = '2026-12-16';
// Valeria: E-D09's request, Dec 14 to 20, on a plan that ends on Dec 26.
const VN = dias('2026-12-14', '2026-12-20'); const V_ANTES = mas('2026-12-26', 1); const V_AHORA = mas(V_ANTES, VN);

module.exports = (design) => { const files = [];
  const lee = (name) => fs.readFileSync(path.join(design, name), 'utf8');
  const put = (from, to, title, pares) => { const html = [[/<title>[^<]*<\/title>/, `<title>${title}</title>`], ...pares].reduce((s, [a, b]) => { if (typeof a === 'string' ? s.split(a).length !== 2 : !a.test(s)) throw new Error(`348: ${from} no longer has ${a} once`); return s.replace(a, () => b); }, lee(from));
    fs.writeFileSync(path.join(design, to), html); files.push(to); };

  // Before she sends the request: the row closes the summary.
  const resumen = [/(?<=antes, el mié 24 feb<\/span>)(?=<\/div>)/, filaClienta(`Tu próximo plan empieza el ${f(AHORA)}`, `Antes, el ${f(ANTES)}`, `${RAYA}margin-bottom:-14px;`)];
  const reservas = ['Tus reservas de esos días se cancelan y vuelven a tu plan.', 'Tus reservas de esos días se cancelan y vuelven a tu plan. También las de tu próximo plan, si caen antes de su nueva fecha.'];
  put('client/phone/C12i-congelar-plan.dc.html', 'client/phone/C12i10-pausar-plan-con-proximo-plan.dc.html', 'C12i10 · Pausar plan · fechas elegidas, con el próximo plan ya pagado', [resumen, reservas]);
  put('client/tablet/12Ti-congelar-plan.dc.html', 'client/tablet/12Ti2-pausar-plan-con-proximo-plan.dc.html', '12Ti2 · Pausar plan · fechas elegidas, con el próximo plan ya pagado', [resumen, reservas]);

  // Mi plan: with a paid next plan the notice takes the place of «Renovar mi plan», and the pause says the date it had.
  const renovar = /<div style="[^"]*" data-c="renovar">.*?<\/a><\/div>/;
  const aviso = (d) => [renovar, K.lista([filaClienta(`Tu plan siguiente empieza el ${f(d)}.`, SIG)], '', 'avisos')];
  const enLaPausa = (verbo) => [/(?<=mié 3 mar<\/span><\/div>)/, filaClienta(`Tu próximo plan ${verbo} el ${f(AHORA)}`, `Antes, el ${f(ANTES)}`, RAYA)];
  put('client/phone/C12c-mi-plan-congelamiento-en-revision.dc.html', 'client/phone/C12c4-mi-plan-pausa-en-revision-con-proximo-plan.dc.html', 'C12c4 · Mi plan · pausa en revisión, con el próximo plan ya pagado', [aviso(ANTES), enLaPausa('empezaría')]);
  put('client/phone/C12d-mi-plan-congelamiento-aprobado.dc.html', 'client/phone/C12d3-mi-plan-pausa-aprobada-con-proximo-plan.dc.html', 'C12d3 · Mi plan · pausa aprobada, con el próximo plan ya pagado', [aviso(AHORA), enLaPausa('empieza')]);
  const bloque = lee('client/phone/C12d3-mi-plan-pausa-aprobada-con-proximo-plan.dc.html').match(/<div style="[^"]*" data-c="congelamiento">.*?volvieron a tu plan\.<\/span><\/div>/)[0];
  put('client/tablet/12Tw-mi-plan-en-pausa.dc.html', 'client/tablet/12Tx-mi-plan-pausa-aprobada-con-proximo-plan.dc.html', '12Tx · Mi plan · pausa aprobada, con el próximo plan ya pagado', [aviso(AHORA), ['>En pausa<', '>Activo<'], ['Vence el sáb 13 mar', 'Vence el mié 3 mar'], ['vie 20 nov', 'vie 27 nov'], [/<div style="[^"]*" data-c="congelamiento">.*?(?=<div style="[^"]*"><h2[^>]*>Detalles)/, bloque]]);
  // The next plan starts the day after this one ends: she can pause (C12h said «Ya no se puede pausar»).
  const fila = lee('client/phone/C12n-mi-plan-siguiente-pagado.dc.html').match(/<a [^>]*data-c="fila"[^>]*>(?:(?!<\/a>).)*>Pausar plan<.*?<\/a>/)[0].replace(/^.*(?=<a )/, '');
  put('client/phone/C12h-mi-plan-no-se-puede-congelar.dc.html', 'client/phone/C12h3-mi-plan-se-puede-pausar-con-proximo-plan.dc.html', 'C12h3 · Mi plan · el próximo plan empieza al día siguiente y se puede pausar', [[/<div style="[^"]*" data-c="fila" aria-label="Pausar plan\..*?Ya no se puede pausar<\/span><\/span><\/div>/, fila]]);

  // Where the administrator or the coordinator decides: the row of E-C19a, right under the date the plan would end.
  const suya = K.linea + K.fila({ icon: 'calendario', title: `Su próximo plan empieza el ${f(V_AHORA)}`, sub: `Antes, el ${f(V_ANTES)}` });
  const vence = [/(?<=sáb 2 ene \(antes sáb 26 dic\)<\/span><\/div>)/, suya];
  const T = 'staff/tablet/';
  // The request also lists what approving it cancels (E-C19). Here, a booking made with the next plan before its new start. No row when there is none (E-D10c).
  const filasSofia = K.linea + K.fila({ icon: 'calendario', title: `Su próximo plan empieza el ${f(mas(S_ANTES, SN))}`, sub: `Antes, el ${f(S_ANTES)}` }) + K.linea + K.fila({ icon: 'x', title: 'Se cancela 1 reserva', sub: `${f(RESERVA)} · 18:00 · vuelve a su plan` });
  const pedidoSofia = [['>VQ<', '>SG<'], ['Valeria Quiroga', 'Sofía Guzmán'], ['del lun 14 al dom 20 dic (7 días)', `${K.rango(SDE, SA)} (${SN} días)`], ['Paquete de 12 clases', 'Paquete de 8 clases'], ['Viaje familiar', 'Viaje de trabajo a Santa Cruz.'],
    [/sáb 2 ene \(antes sáb 26 dic\)<\/span><\/div>/, `${f(mas(SFIN, SN))} (antes ${f(SFIN)})</span></div>${filasSofia}`]];
  put('staff/phone/E-D09.dc.html', 'staff/phone/E-D09d.dc.html', 'D09d · Revisar pausa · pedido, con el próximo plan ya pagado y una reserva que se cancela', pedidoSofia);
  // It counts every booking the approval cancels: also those inside the pause, with or without a next plan.
  put('staff/phone/E-D09.dc.html', 'staff/phone/E-D09e.dc.html', 'D09e · Revisar pausa · pedido, sin próximo plan y con dos reservas en los días de la pausa', [[/(?<=sáb 2 ene \(antes sáb 26 dic\)<\/span><\/div>)/, K.linea + K.fila({ icon: 'x', title: 'Se cancelan 2 reservas', sub: ['2026-12-16', '2026-12-18'].map((d) => `${f(d)} · 18:00 · vuelve a su plan`) })]]);
  put('staff/phone/E-D10.dc.html', 'staff/phone/E-D10c.dc.html', 'D10c · Revisar pausa · aprobada, con el próximo plan ya pagado', [vence]);
  put(`${T}E-D09T-revisar-congelamiento.dc.html`, `${T}E-D09dT-revisar-pausa-con-proximo-plan.dc.html`, 'D09dT · Revisar pausa · pedido, con el próximo plan ya pagado y una reserva que se cancela', pedidoSofia);
  put(`${T}E-D09bT-congelamiento-decidido.dc.html`, `${T}E-D10cT-pausa-aprobada-con-proximo-plan.dc.html`, 'D10cT · Revisar pausa · aprobada, con el próximo plan ya pagado', [vence]);

  // The notice she gets when the pause is approved and a booking was cancelled.
  const corto = (d) => f(d).slice(4); const mensaje = ['Del 7 al 13 dic: tu plan ahora vence el 3 mar.', `Del ${corto(SDE)} al ${corto(SA)}: tu plan ahora vence el ${corto(mas(SFIN, SN))}. Se canceló 1 reserva y la clase volvió a tu plan.`];
  put('client/phone/C19-notificaciones.dc.html', 'client/phone/C19s-notificaciones-pausa-aprobada-con-reserva-cancelada.dc.html', 'C19s · Notificaciones · pausa aprobada, se canceló una reserva', [mensaje]);
  put('client/tablet/19T Notificaciones (Tablet).dc.html', 'client/tablet/19Ts-notificaciones-pausa-aprobada-con-reserva-cancelada.dc.html', '19Ts · Notificaciones · pausa aprobada, se canceló una reserva', [mensaje]);
  return files; };
