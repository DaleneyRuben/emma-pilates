# Follow-up — App redesign, batch 7: staff access, trainer, nutritionist, «Hoy» and the cash box on the phone

Targets: Staff phone `design/staff/phone/`: every board whose name starts with `E-A`, `E-I`, `E-N` or `E-S` (39 existing boards redrawn, 65 new ones added), plus the reference boards `E-I01` and `E-I06` of follow-up [296](./296-app-redesign-system-and-reference-boards.md) re-exported with times that hold at 09:41. The exact list with titles is in `docs/design/redesign-coverage/staff-phone.md`, batch 7.

Written on 2026-11-30. Batch 7 of the redesign the owner approved as «option 3», the first after she approved the staff reference boards of follow-up [304](./304-app-redesign-staff-reference.md). It draws every state of `docs/design/missing-boards-2026-11.md`, section «Acceso, instructora, nutricionista, Hoy y caja» (EP-A-1 to EP-A-66).

## What changes

1. **Access.** Every staff page reached without a session uses the layout of `E-A14`: the logo on the ground and a white sheet at the bottom. Sign-in with its field errors, wrong password and too many tries; Face ID and fingerprint welcome and failure; the biometric offer and the notifications permission over the trainer's agenda; password recovery, the create/reset password links with every outcome, and the email-change link with every outcome; the shared loading, load-error, «Algo salió mal» and offline band.
2. **Trainer.** The agenda's states (all cancelled, another day, no classes, «Asistencia guardada»); who is coming; attendance before, during and after the class, with the save error; no bookings; reporting a fault by unit and by quantity with every refusal, and the thank-you pages.
3. **Nutritionist.** The agenda with an appointment under way, without a phone, cancelling and its failure; «Mi disponibilidad» with its states, the block form, the hour wheel with the rows it cannot take, and the apply/remove sheets.
4. **Assistant «Hoy» and the cash box.** The branch card, loading and errors, search; the cash count from empty to counted with every difference, with and without cash sales, the confirmation sheet, closed, and the administrator's version opened from Pagos.
5. **Times that hold at 09:41.** The trainer's next class is the 11:00 Cadillac; the 08:00 class has ended; the cash box was closed at 09:32 in the closed states. `E-I01` and `E-I06` are re-exported with these times.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 7».

## Unchanged

Every other staff board; the client app; the system.
