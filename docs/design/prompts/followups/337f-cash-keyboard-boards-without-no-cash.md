# Follow-up 337f: the keyboard boards for Caja show only what the app shows

Written on 2026-12-17 for the same canvas as 337–337e.

The app shows «No hay efectivo» only on a day without cash. That button belongs to `onNoCash` in `cash-close-form.tsx`. The keyboard boards show Achumani, a day with cash, so the button must not appear there.

- On `E-S05k`, `E-S05kA`, `E-S05kT` and `E-S05kTH-cerrar-caja-teclado-horizontal`, remove the outlined «No hay efectivo» under «Cerrar caja». Leave everything else as it is. Keep the 12px gap between the last control and the keyboard: on boards anchored to the keyboard, the form moves down by the removed button's height and gap. On boards aligned to the top, nothing else moves.
- `C04k5` and `04Tk5` keep «Es tu clase gratis de invitada». On those boards her guest pass is still unused, so the line is true.
