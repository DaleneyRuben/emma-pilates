// Staff tablet, batch 10 · the nutritionist's availability (ET-A-12, ET-A-13). Words and sample as the phone boards E-N05, E-N07
// and E-N08 (staff-phone/20-nutricionista-b-disponibilidad.cjs), read with `fone()`.
// The code has NO two-column «Mi disponibilidad»: nutritionist/availability-screen.tsx:60 and :198 stretch the phone list
// (`screen: { paddingHorizontal: spacing.lg }`, no tablet style), a block's row pushes «Editar horario» as its own screen (:156) and
// «Nuevo horario» does the same (:81); availability-block-form-screen.tsx:59 and :312 stretch the form too. The boards draw the
// owner's list and detail anyway (rules 31 and 32), as H01T and M01T do — an open redesign decision:
// N05T · the list on the left with Lunes chosen, its «Editar horario» form on the right (E-N08's words: 9:00 – 13:00, Sofía's booking).
// N07T · the list with nothing chosen and the empty «Nuevo horario» form on the right (E-N07).
// Beside the list the form needs no way back, so its title stands alone (as C02T's file); «Nuevo horario» under the list turns to the
// outline, the form's «Guardar» being the screen's one solid button.
const Z = require('./10-0-piezas.cjs');

const { Y, P, h, fone, dentro, titulo2, elegir } = Z;
const board = Y.board('Equipo en tablet · nutricionista');
const N = { disp: 'E-N05T-mi-disponibilidad.dc.html', nuevo: 'E-N07T-nuevo-horario.dc.html' };
const tabs = Y.TABS.nutritionist.map((t, i) => (i === 1 ? ['clock', 'Disponibilidad', N.disp] : t));

// The phone's list card, with its first block (Lun) chosen or not.
const [titulo, nota, tarjeta] = fone('E-N05').kids;
const lista = (sel) => { const kids = dentro(tarjeta); let n = 0;
  const marcadas = kids.map((k) => (k.startsWith('<a ') && (n += 1) === 1 && sel ? elegir(k) : k));
  return tarjeta.slice(0, tarjeta.indexOf('>') + 1) + marcadas.join('') + '</div>'; };
const nuevo = P.btn('Nuevo horario', { kind: 'outline', href: N.nuevo });
const pantalla = (sel, form, title) => Y.raiz({ tabs, on: 1, deco: 'none', body: Y.dividida([titulo, nota, lista(sel), Y.hueco(), nuevo], [titulo2(title), ...form]) });

module.exports = [
  board(N.disp, 'N05T · Mi disponibilidad · con horarios, el de Lunes elegido y su edición al lado', pantalla(true, fone('E-N08').kids.slice(1), 'Editar horario'), ['ET-A-12']),
  board(N.nuevo, 'N07T · Nuevo horario · formulario vacío al lado de la lista', pantalla(false, fone('E-N07').kids.slice(1), 'Nuevo horario'), ['ET-A-13']),
];
