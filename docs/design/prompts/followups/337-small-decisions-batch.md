# Follow-up — Small decisions batch (AFT-013, AFT-016, AFT-017, AFT-018)

Targets:

- `design/client/phone/`: the class detail boards (`C04*`), the plan detail boards (`C09*`) and `C05j`, updated in place.
- `design/client/tablet/`: `04T`, `04Tz`, `04Tz2`, `04Tz3`, `09T`, updated in place; 2 new boards.
- `design/staff/phone/`: `E-D02b`, `E-D02d`, `E-D06e`, updated in place; 2 new boards.
- `design/staff/tablet/`: `E-D02bT`, updated in place; 2 new boards.

Written on 2026-12-16. On 2026-12-16 the owner answered the last small questions before launch, each time with the recommended option. This follow-up draws the ones that change what a screen shows. The code is in the pull request on `feature/small-decisions-batch`.

## What the owner decided

- **Until when she may cancel (AFT-016).** A client with a paid plan reads «Cancela y vuelve a tu plan hasta …». A guest, or a client with no plan, has no plan to return a class to, so she reads «Puedes cancelar hasta …». No screen ever says «gratis».
- **Late cancel from Mis reservas (AFT-017a).** Past the 2 h 30 deadline, «Cancelar reserva» on the class card opens the class with the late-cancel sheet already up (C04z2, 04Tz2). This changes no board.
- **Welcome (AFT-017c).** Inicio's «¡Bienvenida! Reserva tu primera clase» is only for a client who never booked a class. A client who only cancelled reads the plan card's usual line. This changes no board.
- **Caja on phones (AFT-018).** While she types the count or «Nota», the keyboard never hides «Cerrar caja», «No hay efectivo» or the line under «Nota». The form scrolls them above the keyboard, and dragging the form puts the keyboard away.
- **Payment words (AFT-013, decision 5.3, extended to the whole staff by AFT-008d).** A confirmed payment reads «Confirmado por Paola · 10:15», never «Aprobado». A payment whose money did not arrive reads «El dinero no llegó · Andrea · 11:20» on its row, with the tag «Esperando nuevo comprobante» under it. Its ficha row reads «El dinero no llegó · Andrea Vaca Díez». The toast after marking it reads «Esperando nuevo comprobante». Freezes keep «Aprobar» and «Aprobado».

Everything else on these boards stays as it was.

## Board changes in place

### Class detail: the deadline row

Every `C04*` phone board and every `04T*` tablet board still reads «Cancela gratis hasta», which is older than the never-«gratis» rule. Set the row's label to what the code shows for that board's client:

- «Puedes cancelar hasta» on the boards with no paid plan or with a Guest Pass: `C04c`, `C04e`, `C04f`, `C04f2`, `C04f3`, `C04i`, `C04k5`, `C04k6`, `C04u`.
- «Cancela y vuelve a tu plan hasta» on every other `C04*` board and on `04T`, `04Tz`, `04Tz2`, `04Tz3`.

The value beside it (the day and time) does not change.

### Plan detail: «Qué incluye»

- «Puedes cancelar hasta 2 h 30 antes» on the boards of a client with no plan or a Guest Pass: `C09`, `C09s`, `C09e2`, `C09e3`, `C09g`, `C09g2`, `C09g3`, `C09p`, and the tablet `09T`.
- `C09e`, `C09e4` and `C09r` belong to a client with a plan and keep «Cancela y vuelve a tu plan hasta 2 h 30 antes».

### Mis reservas

- `C05j` (her guest class): the hero's line reads «Puedes cancelar hasta mañana · 10:30».
- `05T` and `05Tc` belong to a client with a plan and do not change.

### Staff payments

- `E-D02b` and `E-D02bT` (Revisados): every «Aprobado por …» becomes «Confirmado por …».
- `E-D02d`: «Aprobado por …» becomes «Confirmado por …». «Observado por Andrea · 11:20» becomes «El dinero no llegó · Andrea · 11:20». The pause icon and the «Esperando nuevo comprobante» tag stay.
- `E-D06e`: «Aprobado por Paola Mendoza» becomes «Confirmado por Paola Mendoza».

## New boards

### `design/client/tablet/`

- `04Tu-detalle-clase-de-invitada`: the tablet twin of `C04u`. The guest's class detail, with «Puedes cancelar hasta» in the facts.
- `05Tj-mis-reservas-clase-de-invitada`: the tablet twin of `C05j`. Mis reservas with her guest class as the hero and «Puedes cancelar hasta mañana · 10:30».

### `design/staff/phone/`

- `E-S05k`: Cerrar caja on an iPhone, keyboard up, «Nota» focused. The form has scrolled so that «Cerrar caja», «No hay efectivo» and the line under «Nota» sit just above the keyboard.
- `E-S05kA`: the same on an Android phone, with the Android keyboard.

### `design/staff/tablet/`

- `E-S05kT-cerrar-caja-teclado`: Cerrar caja on the tablet with the keyboard up. The centred 520 pt column is unchanged, and «Cerrar caja» stays above the keyboard.
- `E-D02dT-pagos-revisados-dinero-no-llego`: the tablet twin of `E-D02d`. Revisados with a confirmed row, a voided row, and the «El dinero no llegó · Andrea · 11:20» row with its tag.

## Decided with no change

The owner also confirmed these, so no board changes: «Después» rows in Mis reservas keep only «Reprogramar» (AFT-017b); a confirmed paid evaluation is only released, never cancelled (AFT-008a); only the Assistant counts cash blind (AFT-008b); the Coordinator's «Facturas por subir» stays the Inicio tile (AFT-008c).
