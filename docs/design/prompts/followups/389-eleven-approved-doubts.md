# Follow-up 389: the eleven doubts of the audit, drawn

Targets: new boards beside `E-F07`, `E-F07T`, `C19`, `19T`, `C19v12`, `19Tv4`, `C01b2g`, `01Tb`, `E-C08`, `E-C08T`, `RW-clientas-ficha`, `E-H03`, `E-H03T`, `E-H14`, `E-H14T`, `RW-ajustes-reglas-guardar-error`, `RW-ajustes-plan-editar`, `RW-horario-quitar`, `RW-pagos-al-dia`, `RW-clientas-contactar-marcada` and `RW-personal-instructora`; and `C01e2` changed.

Approved by the owner on 2026-12-31, as drawn on the sheets; for V03-30, option C. Each board is the approved board of its screen with only the change below. «Three sizes» means iPad upright, iPad on its side and Android tablet; every web board comes at laptop and phone width.

## 1 · A nutrition payment nobody reviewed (V07-04, both apps)

**To administration, four hours before the payment lapses.** When that falls between 21:00 and 08:00, the notice goes out at 20:00 the evening before, and says «mañana» when the payment lapses the next day.

- Lock screen, new `E-F07v` (iPhone), `E-F07vb` (Android), `E-F07vTH` and `E-F07vT2` (tablets): «Un pago vence hoy a las 16:00» / «Revísalo antes de esa hora.» No name, amount or subject, since anyone can read a lock screen. It carries the staff app's own icon.
- Inside the app, new `E-F07q`, and `E-F07qT` in three sizes: «Carla Mendoza · Evaluación nutricional · Bs 70» / «Comprobante por confirmar · vence hoy a las 16:00», at the top of the list. It opens that payment (`E-D04`).

**To the client, when it lapses and her evaluation is cancelled.**

- Lock screen, new `C19v13` (iPhone), `C19v13b` (Android) and `19Tv5` (tablets): «Tu cita se canceló» / «Abre la app para ver el detalle.»
- Inside the app, new `C19t`, and `19Tt` in three sizes: «Evaluación cancelada» / «No revisamos tu pago a tiempo. Si ya pagaste, escríbenos.» The link «Elegir otro horario» opens the evaluation screen.

A lapsed payment is still solved by hand. When the receipt had been rejected and she did not send another, «No revisamos tu pago a tiempo» is not true: that case needs its own text, which is not drawn here.

## 2 · Signing up twice within a minute (V03-24, client app)

New `C01b20`, and `01Tb4` in three sizes: «Espera un minuto y vuelve a intentar.» with the seconds left, and **Crear cuenta** waits. The wait is the same for every email, so it never tells which ones already have an account.

## 3 · Signing up with an account that already exists (V03-30, client app)

`C01e2` changes, and it gets its tablet, `01Te2`, in three sizes. The card «Todavía no confirmaste tu correo» becomes one line, «¿Cuenta nueva? Confirma tu correo.», with **Reenviar**; and under the password field, «¿Ya tenías cuenta? Usa tu contraseña de siempre.» Everyone in that state sees the same. No text says that an email went out, because an active account gets none.

## 4 · Allowing an email that bounced (V09-6, staff app and web, administration only)

- New `E-C08g`, and `E-C08gT` in three sizes: «El correo rebotó» / «Dejamos de enviarle a lucia@ejemplo.com. Si ya funciona, permítelo de nuevo.» and **Permitir este correo**.
- New `E-C08h`, and `E-C08hT` in three sizes, once it is allowed: «Lucía vuelve a recibir correos».
- New `RW-clientas-ficha-correo-permitir`: «El vie 20 nov rebotó un correo a mariana.quiroga@gmail.com y dejamos de enviarle. Si ya funciona, permítelo de nuevo.» New `RW-clientas-ficha-correo-permitido`: «Listo. Mariana vuelve a recibir correos.»

Only for an email that bounced, never for one marked as spam.

## 5 · The days that Horario does not reach (V13-9, staff app)

The last button of the strip is «Otra». It opens the sheet «Elige otra fecha» with the days that are missing, and the chosen day takes its place.

- Evaluations, up to today plus 30 days: new `E-H14b` (the button), `E-H14c` (the sheet) and `E-H14d` (15 December chosen), each with its tablet in three sizes.
- Classes: new `E-H03a`, and `E-H03aT` in three sizes. The days follow «Días adelante que una clienta puede reservar»; with 8 they are Thursday 3 and Friday 4.

Going from a far day of evaluations to Clases returns to today.

## 6 · Changing the opening date (V04-5, web)

- New `RW-ajustes-reglas-apertura`: the notice says the year, «12 planes pasarán al mar 18 ene 2028.»
- New `RW-ajustes-reglas-apertura-lejana`, when it is more than 90 days away: «¿Abrir el mar 18 ene 2028?» / «Faltan 417 días. 12 planes pasarán a esa fecha, y corregirla después no los devuelve a su día.»
- New `RW-ajustes-reglas-apertura-pasada`, when it is already past: «¿Abrir el dom 18 ene 2026?» / «Esa fecha ya pasó. Al guardar, las clientas pueden reservar desde hoy.»

Both ask with **Sí, guardar la fecha**, and only when the date changed.

## 7 · Showing a plan with unsaved changes (V09-17, web)

New `RW-ajustes-plan-oculto-sin-guardar`: **Mostrar en la app** does not publish it, and says «Tienes cambios sin guardar. Guárdalos antes de mostrar el plan.»

## 8 · Removing a booking shortly before the class (web)

New `RW-horario-quitar-tarde`: «Faltan menos de 2 h 30 para la clase.» and **Sí, quitar y descontar la clase**. It removes her, as the staff app does.

## 9 · A new receipt that only the app shows (web)

New `RW-pagos-comprobante-nuevo`: «Hay un comprobante nuevo de un pago que no había llegado. Revísalo en la app Emma Pilates Staff.» The empty list then reads «No hay otros pagos pendientes.», never «Todo al día».

## 10 · Undoing «Contactada» (web)

New `RW-clientas-contactar-deshacer`: «Marcaste a Brenda como contactada.» with **Deshacer**, in «Compras sin terminar».

## 11 · Deactivating a trainer with an attendance to save (V03-05, web)

New `RW-personal-falta-asistencia`. The account is not deactivated: «Falta guardar la asistencia de Mat Pilates, vie 20 nov, 18:00. La guarda Daniela, o tú en la app de Staff: Perfil, «Ver la app como…».» Changing her role has the same stop.

Saving it uses screens that already exist (`E-D24`, `E-D25`, `E-I14c` and `E-I06`), so the staff app gets no new board.

## Untouched

Every other board and text. The nutritionist's account is not part of this follow-up.
