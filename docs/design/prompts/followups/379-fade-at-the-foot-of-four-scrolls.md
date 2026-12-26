# Follow-up 379: a fade at the foot of four scrolls

After [378](./378-no-scroll-bar.md), from the owner's review (approved 2026-12-26 on a sketch over the apps' own screens). Without the scroll bar, four screens could end on a whole line or row and look finished while more waited below.

Targets: `C24`, `C24p`, `C01b9` and `C22k` in `design/client/phone`, `E-D04`, `E-D04a` to `E-D04f` and `E-D39` in `design/staff/phone`, and `E-C05T2` in `design/staff/tablet`. None is new.

## The fade

It is the one at the sides of the day strips, at the foot: the last 34 points of what shows fade into the ground.

- **Only while there is more below.** It goes at the end of the scroll, and never shows when everything fits.
- It ends in the colour it stands on: Marfil on a page, the sheet's white in a sheet.
- It stands over the content, right above the fixed buttons or the sheet's own margin. It takes no room and no touch.
- With larger type or the keyboard open the rule is the same: it looks at the room left. In Cerrar mi cuenta the form moves to its end when the keyboard opens for the password, so the fade never covers that field.

## Where

- **Cerrar mi cuenta**, on phones. On a tablet the buttons are inside the content and nothing is fixed at the foot, so it has none.
- **Confirmar pago de …**, wherever its buttons are fixed at the foot: on phones, and on a tablet when a notification opens the payment on its own. Beside the list on a tablet the buttons end the content, so it has none.
- **Elige el país**, on phones and tablets.
- **Agregar una clienta**, on phones and tablets, once the results do not fit. `E-H12b` and `E-H12bT` draw two results, which fit: they do not change.

No other form, sheet or list gets it.

## Untouched

Every text, size, colour and distance. `C24c`, `C24d`, `C24e` and `C24n` are drawn at the end of their scroll, or fit whole. `C24a`, `C24a2`, `C24b` and `E-D04g` have nothing to scroll.

## How it was applied

By script: one added layer on each target and nothing else in those files.
