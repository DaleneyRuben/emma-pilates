# Follow-up 337e: align the 337–337d boards with the approved patterns

Written 2026-12-17 for the same canvas as 337–337d.

The owner asked for every new board in this batch to match the approved boards («que se alineen con lo que ya tenemos»). An independent audit compared the HTML of all 78 boards touched in 337–337d with the approved boards of the same kind. This prompt fixes every mismatch except where the owner gave the exact copy herself. Change only what each item names. Copy every style from the reference board named; add no new styles.

## Secondary actions and disabled states (rule: off button + outlined «boton» from C04d)

1. **`C04k8`, `04Tk8`:** add the outlined «Comprar un plan» under «Sin clases en tu plan». Use the same markup and `href` as `C04d`.
2. **`C04k6`, `04Tk6`:** add the outlined «Comprar un plan» under «Ya usaste tu pase de invitada», as on `C04d`.
3. **`C04k7`, `04Tk7`:** add the outlined «Ver mi reserva» (`href="C05-mis-reservas.dc.html"`) under «Ya reservaste esta clase», as `C04q` does.
4. **`C04j`:** the underlined «Elegir otro día» link becomes the outlined button, as in 337d.
5. **`C04f2`:** the outlined button reads «Subir otro comprobante». Add the 16px loading spinner before the label, as on `C04p5`/`C04b2`, with `border-top-color:#93615D`.
6. **`C04k4`:** the off button reads «Congelado hasta el jue 3», as on `C04j`. `C04k4b` keeps «Tu plan está congelado».
7. **Keep as they are:** the red notices above the off buttons (`C04k2`–`C04k8` and their tablet twins). The owner asked for them in 337b.

## Guest boards

8. **`C04z4`, `04Tz4`:** the sheet's danger button reads «Cancelar y perder mi clase».
9. **`04Tu`, `04Tk6`:** the selected 11:00 Mat Pilates shows «5 lugares», as on phone `C04u`, in the list row and in «Lugares». A guest pass can never take the last spot.
10. **`C28b`, `28Tb` (the owner's decision):**
    - «Si faltas, la clase se descuenta» becomes «Si faltas, pierdes tu clase de invitada».
    - Hide the whole «Tu plan» section (Sin límite, Congela tu plan…). In its place, put one line: «Cuando compres tu plan, verás aquí sus reglas». Draw it with an existing pattern: the secondary body text `C28` uses under its rules, in the same card or section frame. No new style.
    - Rule 1's subtitle reads «Así podrás reservar otra clase con tu pase.»
    - The late rule's title reads «Si cancelas después, la pierdes» so it stays on one line like the other titles.
11. **`C27b`, `27Tb`:** the cancel tip's subtitle reads «Así podrás reservar otra clase con tu pase.», with the same shape as `C27`'s «Así la clase vuelve a tu plan.»
12. **Links:**
    - On `C27b`/`27Tb`, «Ver cómo funciona el estudio» goes to `C28b`/`28Tb`.
    - On `05Tj`, «Cancelar reserva» goes to `05Tc3`.
13. **`04Tk5`:** new tablet twin of `C04k5`, built on the `04Tk7` layout.

## Staff

14. **Keyboards (`E-S05k`, `E-S05kA`, `E-S05kT`):** replace the drawn iOS/Android keyboard with the approved brand placeholder. That is the `teclado` block in `#F9E7DF`, 291px tall with a rounded top, as on `C25d`/`C01b3`. Leave 12px between the last control and the keyboard, as `C25d` does, and use a 22px cursor as on `C01b3`. If «No hay efectivo» no longer fits above the keyboard on `E-S05k`, the form scrolls: show the count field, «Cerrar caja» and «No hay efectivo», and let the top of the form go off screen.
15. **«No hay efectivo»:** the app shows it whenever the cash-close screen offers the no-cash path. Add the outlined «No hay efectivo» under «Cerrar caja» on the same-role boards without the keyboard (`E-S05`/`E-S05a`/`E-S05b`/`E-S05T`). Add it only where that board shows the role that has the action; check the boards' notes.
16. **New `E-S05kTH-cerrar-caja-teclado-horizontal`:** a landscape tablet board (1194×834) next to `E-S05kT`. It shows the assistant counting blind with the keyboard open (the brand placeholder from item 14). The count field being typed in **and** «Cerrar caja» must both be visible above the keyboard. If they don't all fit, the Nota box may go below the fold and the header may scroll off. Build it on `E-S05kT` and the staff tablet landscape boards.
17. **`E-D02d`, `E-D02dT`, `E-D02e`:** keep «Esperando nuevo comprobante» under the decision line in the text column. Under the amount it squeezed the name. Use the staff wrapper `align-self:flex-start;margin-top:2px`. Do the same on `E-D02e` so the three boards match.
18. **`E-D02b`, `E-D02d`, `E-D02bT`, `E-D02dT`:**
    - The first row reads «Confirmado por Alejandra · 10:15» on all four boards.
    - Every decision line uses `align-items:flex-start` with the icon `margin-top:2px`, not just one row.

## Not changed (owner's own copy or accepted)

- `C04k`/`04Tk`: «No pudimos reservar. Revisa tu conexión e inténtalo otra vez.» is the owner's exact copy.
- «Cancela y vuelve a tu plan hasta» may wrap to two lines in the data rows. The value stays on one line. This is the AFT-016 wording the owner chose.

Update `canvas.json` (positions next to siblings) and the counts in `design/README.md`.
