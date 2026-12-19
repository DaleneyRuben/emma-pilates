# Follow-up 344g: «Alternativa competitiva»

Targets: the 344 sample in `design/system/marca-344/`, five new `alternativa-…` boards (`C01h`, `C02`, `C03`, `C04`, `E-I01`). The `despues-…` boards and `SYS-marca` stay as [344f](./344f-brand-book-readable-text-plain-tabs.md) draws them. Only their switch changes: it now has a third pill, and «Después» is now titled «Tu diseño».

Written 2026-12-18. The owner approved a second, competitive alternative, benchmarked against studio-booking apps (the Mindbody branded app, ClassPass, Glo's schedule). It deliberately avoids the complaint reviewers make about some studio apps: too many taps to book. Her answers to the open questions (2026-12-18) are folded in below.

## Canvas

Each screen now has three columns: **Antes | Tu diseño (344f) | Alternativa**. Each board has three pills, so any column can be reached from any other.

## The alternative starts from «Tu diseño» and changes only this

1. **No photos.** The line illustrations stay.
2. **One accent only: Rosa profundo `#93615D`.** It is used for:
   - the solid button: white Fira Sans Bold 19 px label, 5.11:1;
   - what is selected, tags and counts;
   - text links and the active tab;
   - the plan ring's arc.

   Palo de rosa is not used. Everything else is neutral from the Brand Book: Plomo cálido text, the Marfil ground, and Rosa empolvado only as a very soft fill (the tint `#EFE1DD`).
3. **Flatter lists:**
   - no shadows, except the floating tab bar;
   - the white cards (class list, detail rows, «Sobre la clase», the plan, the week strip, quick links) become plain sections on Marfil, separated by thin `#EFE1DD` dividers, with no card inside a card;
   - rows have a little more vertical space (12 px).
4. **The main card** on `C02` and `E-I01`, and the hour card on `C04`, become a flat, very soft Rosa empolvado fill (`#EFE1DD`) with no shadow. The illustration stays and the text stays Plomo.
5. **Initials and row icon discs** are the very soft Rosa empolvado. Inputs on `C01h` have a thin 1 px Plomo cálido outline, about 8.7:1. The owner chose it (2026-12-18) over Arena cálida, which was only 1.6:1, under the 3:1 a field's edge needs. It is a neutral, not an accent. Initials and the quick-link discs on `C02` use the same soft tint as the row discs.
6. **One-tap booking in the class list (`C03`):**
   - Each bookable row has, on its right, a small outlined «Reservar» button: Rosa profundo outline and label, Fira Sans SemiBold 14 px (4.7:1 on Marfil), 36 px tall inside a 44 px touch area.
   - The places move into the meta line: «Daniela Ortiz · 50 min · 7 lugares».
   - «1 lugar» becomes «Queda 1 lugar» in Rosa profundo SemiBold. It sits on its own line under the meta line, because at 14 px it does not fit beside it. That row is one line taller.
   - Full classes show the «Llena» tag instead of the button.
   - There is no chevron. Tapping the rest of the row still opens Detalle de clase.
7. **Staff (`E-I01`)** has no booking: only items 2 to 5 apply.
8. **Type and content are those of 344f:** Crimson and Fira, the larger reading text and the simple tab bar. Every screen keeps its content and information.

## One tap: an implementation note only, not drawn

- Tapping «Reservar» books the class at once.
- The row then shows «Reservada ✓» in Rosa profundo text, and a toast offers «Deshacer» for 5 seconds.
- It uses the soft «¡Listo!» confirmation and light haptic from 344f.
- The existing confirmations for credit and plan rules, and the failures (for example, no credits left), keep today's flow.
