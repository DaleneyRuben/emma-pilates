# Follow-up 344c: variant C wins, polished, shown as «Antes | Después»

Targets: the 344 sample in `design/system/marca-344/`, with every board and `SYS-marca`.

Written 2026-12-18. The owner chose variant C from [344b](./344b-brand-book-variant-c-mezcla.md) and discarded A and B. This follow-up polishes C. From here on, read 344, 344a and 344b with these changes.

## Canvas

- Each row shows two columns, «Antes» and «Después», in matching device frames. «Después» is C as polished below.
- The switch has two pills: «Antes · la app hoy» and «Después · C pulida».
- The `a-…`, `b-…` and `c-…` boards are removed. The new boards are `despues-…`.
- Boards are back to at least 624 px wide.

## The rule for «Después»

- **Plomo cálido `#4A4A4A`** is for content text only: titles, body text, labels, figures, plus the icons of the tab bar and of plain controls.
- **Rosa profundo `#93615D`** stays wherever the apps use it today to carry colour or to say «tap here», as on the approved boards.
- Shadows keep today's warm Rosa profundo tint. A Plomo shadow read grey.

## Owner's polish items

1. **Links.** Every text link uses the approved «enlace» pattern: «¿Olvidaste tu contraseña?» (`C01h`, `01T`, `E-A14`, `E-A14T`), «Regístrate» (`C01h`, `01T`) and «Política de privacidad» (`18T`, `E-F01T`). That means Rosa profundo text, SemiBold, with its 44 px touch area. It has no underline, because the owner dislikes underlined links ([337d](./337d-secondary-actions-as-outlined-buttons.md)). Outlined buttons, such as «Editar», «Cambiar foto», «Agregar una clienta», «Llegó» and «Hoy», are again the approved outlined button: Rosa profundo text and 1.5 px border on white.
2. **Main card.** «Tu próxima clase» (`C02`, `02T`), «Próxima» (`E-I01`, `E-I01T`), the class block on `03T`/`04T` and the class card on `E-H12*` are again the solid Rosa profundo block with white text, as in «Antes». That includes the white illustration, the white «En 3 días» tag, and the bookings bar in white on a Palo de rosa track.
   - **The solid button stays solid.** On `C02`, `02T`, `03T`, `04T` and `E-H12T2`, the main card and the solid button now make two dark blocks on one screen. The approved «Antes» boards draw both, the main card is not a button, and the approved rule is «at most one solid button per screen». So «Reservar otra clase», «Reservar esta clase» and «Reservar para una clienta» stay solid Rosa profundo.
3. **Initials and small tags.** These use the approved colours, with nothing grey or washed out:
   - Initials circles («GT», «MP», «DO») are solid Rosa profundo with white letters, as today.
   - Counts and status tags: «3 sin leer», «2» and the bell count are solid Rosa profundo with white text. «Llena» and «4» are white with Rosa profundo text and a Palo de rosa outline. «1 lugar» is solid Rosa profundo.

## Critical pass: what else read cold or inconsistent, and the fix

4. **Row icons.** The icon discs in lists and «Accesos rápidos» show their icon in Rosa profundo on the pale disc, as today, instead of Plomo.
5. **Chevrons** on rows are Rosa profundo, as today, because they say «tap here». Inside the main card and a chosen row they stay white.
6. **Filter chips and days.** Unselected filter chips («Cadillac», «Mat Pilates»…) keep Rosa profundo text on a Palo de rosa outline. Unselected days in the day strip keep Plomo figures, with today's Rosa profundo dot.
7. **Active tab.** The active tab's label is Rosa profundo under its Rosa profundo disc. Before, the label was Plomo, so the tab read half-selected. Inactive tabs stay Plomo.
8. **«1 lugar» inside the chosen row** (`03T Horizontal`, `04T`). It was Rosa profundo on the Rosa profundo row, so its outline disappeared, both in «Antes» and in C. It is now white with Rosa profundo text, as `03T` already draws it, so all three tablet boards match.
9. **The plan ring's arc** (`C02`, `02T`, `C18`, `18T`) is Rosa profundo, as today. It was Palo de rosa.
10. **Back control and branch selector.** «‹ Reservar» (`C04`), «‹ Horario» (`E-H12`) and «Sucursal: Achumani» (`C03`, `03T`, `03T Horizontal`, `04T`) are tappable, so they keep Rosa profundo, as today.
11. **The ground** keeps 344a's larger blobs, Rosa empolvado top right and Arena cálida bottom left, so screens without a main card (Iniciar sesión, Clientas, Perfil) still show brand colour.

## System board

- The intro says the owner chose the mix.
- Plomo cálido is for «Títulos y textos».
- Rosa profundo is for «Botones, enlaces, lo elegido, etiquetas, iniciales y la tarjeta principal, como hoy».
- Rosa empolvado is for the top band and the soft blocks.
- One «Después · C pulida» card shows the solid button, the outlined button, the link, the initials, the tags, the chips and the dark main card.
- The board is 1300 px tall.

Nothing else in 344, 344a or 344b changes. The type (Oranienbaum, Crimson Pro, Fira Sans) and the Brand Book tints stay as they are.
