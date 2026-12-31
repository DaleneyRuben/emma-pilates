# Follow-up 388: the other thirteen confirmed errors, drawn

Targets: new boards beside `C14c`, `14T`, `E-S08a`, `E-S05`, `E-S05T`, `E-D33`, `E-D32T`, `RW-sueldos-aprobar`, `E-R04`, `E-H12d`, `E-H12dT`, `E-R05T`, `RW-horario-clase-llena`, `E-I06b`, `E-I06T`, `E-H15a`, `E-H15aT`, `E-S07`, `E-S07T`, `C04d`, `04Tk8`, `E-R06b`, `RW-horario-reservar-confirmar`, `E-D09b3`, `E-D09T`, `RW-clientas-revisar-congelamiento-error`, `RW-personal-nuevo`, `15T`, `RW-clientas-ficha-evaluaciones-con` and `RW-personal-invitacion`; and one sentence changed in `RW-clientas-avisame`, `RW-clientas-avisame-celular-incompleto` and `RW-ajustes-tipo-editar`.

Approved by the owner on 2026-12-30, as drawn on the sheets. With follow-up 387 this completes the twenty. Each board is the approved board of its screen with only the change below. «Three sizes» means iPad upright, iPad on its side and Android tablet; every web board comes at laptop and phone width.

From here on, read the end of follow-up 387's section 16 as: asking for the pay per evaluation in the invitation **is** approved.

## 03 · An invoice for the paid evaluation (V09-22, client app)

New `C14d`, and `14Td` in three sizes: the row «Factura» of a plan's payment (`C10b`), under the receipt, with the same switch and the same NIT. The switch is 44 px high to the touch and reads «Pide factura». The evaluation costs Bs 70 here.

## 04 · A payment arrives while the till is being closed (V01-7, staff app)

The till does not close. The notice shows, the amount is empty again and **Cerrar caja** waits for the new count. The note, if there was one, stays.

- New `E-S08c`, and `E-S08cT` in three sizes, for who closes from Pagos: «Entró otro pago: ahora se esperan Bs 476 en efectivo. Cuenta otra vez.»
- New `E-S05f`, and `E-S05fT` in three sizes, for reception, who counts blind: «Entró otro pago. Cuenta otra vez.» It never shows the amount, neither the expected one nor the new payment's.

## 05 · The salary changed before it was saved (V03-04, staff app and web)

It does not save. The screen shows the new amount and says which one it was.

- New `E-D33a`, and `E-D33aT` in three sizes: «El monto cambió: antes era Bs 1.059. Si ya lo transferiste, ponlo en «Cambiar monto».»
- New `RW-sueldos-aprobar-monto-cambio`: «El monto cambió: antes era Bs 1.534,90. Revísalo antes de aprobar.» The new amount is Bs 1.430,00, with 22 lines, in the dialog and behind it. The line under the receipt reads «Lo ve en su app, en Mis pagos.»

## 06 · The waitlist is already closed (V02-06, staff app and web)

The button goes and «La lista de espera ya está cerrada.» takes its place.

- New `E-R04b`, and `E-R04bT` in three sizes: booking for a client.
- New `E-H12g`, and `E-H12gT` in three sizes: the class list.
- New `RW-horario-clase-llena-lista-cerrada`.

## 07 · The list changed while taking attendance (V06-4, staff app)

New `E-I06c`, and `E-I06cT` in three sizes: Lucía cancelled, so she is no longer there; the other marks stay, and «La lista cambió. Revísala y guarda otra vez.» shows over **Guardar asistencia**.

## 08 · Cancelling an evaluation whose payment is not approved (V07-09, staff app)

New `E-H15d`, and `E-H15dT` in three sizes: **Cancelar evaluación** in the place of **Liberar horario**, and the sheet «¿Cancelar esta evaluación?» with «Le avisamos y el horario queda libre» and «Su pago aún no está aprobado: queda rechazado». The tag «Pagada» does not show while the payment is not approved. Once it is approved, `E-H15` and `E-H15a` stay as they are.

## 10 · Voided sales in the closed till (V13-6, staff app)

New `E-S07o`, and `E-S07oT` in three sizes: the line «Ventas anuladas (efectivo en caja)» between «Esperado» and «Contaste». It only shows when there is one.

## 11 · The plan ends before the class (V02-05, client app, staff app and web)

- New `C04k9`, and `04Tk9` in three sizes: «Tu plan termina el vie 27 nov.» and **Comprar un plan**.
- New `E-R05b`, and `E-R05bT` in three sizes: «Su plan termina el vie 27 nov.» and **Registrar pago**.
- New `RW-horario-reservar-plan-termina-antes`: «El plan de Carla Mendoza termina el vie 27 nov.»

«No te quedan clases en tu plan.» stays for who really has none.

## 12 · A pause with a payment to settle (V05-02, staff app and web)

**Aprobar** goes until the payment is settled; **Rechazar** stays.

- Administration, new `E-D09f`, `E-D09fT` in three sizes and `RW-clientas-revisar-congelamiento-pago-por-regularizar`: «Hay un pago por regularizar. Resuélvelo antes de aprobar la pausa.»
- Coordination, new `E-D09g`, `E-D09gT` in three sizes and `RW-clientas-revisar-congelamiento-pago-por-regularizar-coordinadora`: «Hay un pago por regularizar. Lo resuelve Administración.»

## 13 · When the presale notice goes out (V04-7, web)

- `RW-clientas-avisame` and `RW-clientas-avisame-celular-incompleto` change their second sentence to «Les llega una notificación cuando haya planes visibles y fecha de apertura.»
- New `RW-clientas-avisame-ya-avisadas`, for when it already went out: «Ya les avisamos.»

## 14 · What changes when a class type is edited (V06-13, web)

`RW-ajustes-tipo-editar` changes its notice to «El nombre y la descripción cambian en todas las clases. La capacidad vale para clases y series nuevas; las que ya existen se cambian en Horario.»

## 16 · Asking for the pay per evaluation in the invitation (V12-5, web)

New `RW-personal-nuevo-nutricionista`: with **Nutricionista** chosen, the field «Pago por evaluación», already filled with 50,00. No other role has it.

## 18 · She missed her evaluation (V07-12, client app and web)

- The phone already has its board, `C13n2`, and it does not change.
- New `15Tn` in three sizes: «No asistió» in «Anteriores».
- New `RW-clientas-ficha-evaluaciones-no-asistio`: «No asistió» on her evaluation.

## 19 · An invitation with classes assigned (V07-14, web)

New `RW-personal-invitacion-con-clases`. While she has classes the first notice reads «El enlace vence el jue 3 dic. Tiene clases asignadas: su invitación no se elimina hasta que las cambies de instructora en Horario.» The red one, «Todavía tiene clases asignadas. Cámbiales la instructora en Horario y vuelve a intentarlo.», shows only after confirming **Cancelar invitación**. The person of these boards is Mariana Soto, as on the owner's sheet; the other invitation boards keep Lucía Mamani.

## A correction to follow-up 387

`E-C12hT2`, the bounced email on the Android tablet, used the iPad's tab bar. It now has the Android one, with the gesture line, as `E-S05T2` does. So do `E-H12gT2`, `E-D33aT2` and `E-I06cT2` here.

## Untouched

Every other board and text. The web has no closing of the till, so 04 and 10 have no web board.
