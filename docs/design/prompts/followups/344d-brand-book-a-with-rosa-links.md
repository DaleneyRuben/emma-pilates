# Follow-up 344d: «Después» is variant A again, with Rosa profundo links

Targets: the 344 sample in `design/system/marca-344/`: the five phone screens below and `SYS-marca`.

Written 2026-12-18. The owner's firm decision: she likes variant A («Plomo cálido») exactly as it was exported after [344a](./344a-brand-book-sample-review-fixes.md). She says the polish in [344c](./344c-brand-book-c-polished.md) ruined it because it looks the same as today. From here on:

## «Después» = variant A of 344a, restored exactly

Everything is as 344 and 344a draw A:

- the Marfil ground with the larger blobs;
- Plomo cálido ink for titles, text and the solid button;
- the main card in Rosa empolvado to Arena cálida with Plomo text, the Rosa profundo illustration line, and the bookings bar in Plomo on white;
- selected day, chip and row in Rosa empolvado with Plomo text;
- initials and row icon discs in Rosa empolvado;
- the active tab's disc and the plan ring's arc in Palo de rosa.

- **One more change from the owner:** the solid button is Palo de rosa, as described below.

Nothing from [344b](./344b-brand-book-variant-c-mezcla.md) or 344c applies: no dark main card, no Rosa profundo buttons, icons, chips, tags, tab label, back control or selector.

## Change 1: text links

Every text link is Rosa profundo `#93615D`, SemiBold, with no underline. It keeps its 44 px touch area. This follows the approved «enlace» colour and the owner's dislike of underlined links ([337d](./337d-secondary-actions-as-outlined-buttons.md)):

- «¿Olvidaste tu contraseña?» on `C01h`, `01T`, `E-A14` and `E-A14T`;
- «Regístrate» on `C01h` and `01T`;
- «Política de privacidad» on `18T` and `E-F01T`;
- «Cerrar mi cuenta» on `18T`.

Of these, only `C01h` is in the five-screen sample below. The others follow the same rule when their boards come back.

Rosa profundo on Marfil or on the white sheet is at least 4.7:1.

## Change 2: the solid button in Palo de rosa

The owner finds the Plomo button too dark («no se ven muy bien»). The solid button («Iniciar sesión», «Reservar otra clase», «Reservar esta clase») now uses the Brand Book's own button colour:

- the fill and border are Palo de rosa `#B68382`;
- the label is white `#FFFFFF`, Fira Sans Bold at 19 px.

White on Palo de rosa is 3.20:1. Marfil would be 3.0:1 and `#FFFDFA` 3.15:1, which is why the label is white. At 16 px SemiBold, 3.20:1 fails the 4.5:1 minimum for normal text. At 19 px Bold the label counts as large text (14 pt Bold and up), and the 3:1 minimum for large text passes, so the Rosa profundo fallback (5.11:1) is not needed. The button keeps its 52 px height.

## Scope: five phone screens

The owner chose to show five key phone screens for now, because together they carry every change that will reach the whole app:

1. client Iniciar sesión, `C01h`;
2. client Inicio, `C02`;
3. client Reservar, `C03`;
4. client Detalle de clase, `C04`;
5. staff Mi agenda, `E-I01`.

The tablet and Android boards come later, with the full conversion. This is the owner's explicit choice over the gate's «every device» rule for this sample. Their `antes-…` and `despues-…` boards leave the canvas and the export.

## Canvas

- Five rows of «Antes | Después», one for each screen above. The switch pill reads «Después · A · Plomo cálido».
- Apart from the links, every «Después» screen is identical to its `a-…` board in the 344a export.

## Known and accepted

- **«1 lugar» inside the chosen row.** It is a Plomo tag with white text on `C03`, as in A. On the tablet boards that come later, `03T` draws it light; the approved boards already differ this way.
- **Links on the main card.** «Ver mi reserva ›» (`C02`) and «Ver la lista ›» (`E-I01`) stay Plomo, as in A. They sit on the light card.

## System board

- The intro says the owner chose the Plomo cálido ink (A), with the button in Palo de rosa and text links in Rosa profundo.
- Plomo cálido is for «Títulos y textos».
- Palo de rosa is for «El botón sólido, con texto blanco grande. Detalles y líneas».
- Rosa empolvado is for «La tarjeta principal, lo elegido, las iniciales y los bloques de color».
- Rosa profundo is for «Solo los enlaces de texto, como hoy».
- The type scale lists «Botón · Fira Sans Bold 19».
- The card shows the Palo de rosa solid button, A's outlined button, the Rosa profundo link, the Rosa empolvado initials and selected chip, and the light main card.
