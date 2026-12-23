# Follow-up 349: Mis reservas without a connection, opening without a server, and the disabled main button

Targets: six new boards in `design/client/` and `design/staff/`. No approved board changes.

Written 2026-12-22. **The owner approved the three recommendations on 2026-12-22**, from the images `1-mis-reservas-sin-conexion`, `2-abrir-sin-servidor` and `3-boton-apagado`. Not built yet. The boards copy those images; `docs/design/redesign/kit/conexion.cjs` draws them from approved 1.7.0 boards.

## 1. Mis reservas under the «Sin conexión» strip

Boards: `C05q` (phone) and `05Tq` (tablet).

- With the strip on, she sees her saved bookings. «No pudimos cargar tus reservas.» does not show: it contradicts the strip.
- The strip is the one in the app: full width, Rosa profundo #93615D, over the clock's area, with «Sin conexión. Mostrando lo último guardado.» in white. The screen starts under it.
- Everything below is the usual Mis reservas: the card with «Reprogramar» and «Cancelar reserva», then «Reservar otra clase». On the tablet the saved Historial stays in its column.

## 2. Opening the app without a server

Boards: `C02z2` (client, phone), `02Tz2` (client, tablet), `E-A13c` (staff, phone) and `E-A13cT` (staff, tablet). The same screen in both apps.

- It is the approved state of «Algo salió mal» (`C02z`), centred in the whole screen, with no branch and no tab bar.
- Title: «No pudimos conectarnos». Text: «Revisa tu conexión e inténtalo de nuevo.» Button: «Reintentar».
- On the tablet the block is 400 wide, so the button no longer runs from side to side. On the phone it keeps the screen's 16 px margins.
- The ground is each device's usual one. The tablet image was a sketch with the phone's smaller glow.

## 3. The disabled main button

This closes open question 10 of [344j](./344j-brand-book-1-7-0-table-of-changes.md).

- A main button that cannot be tapped yet is the main button at 40 % opacity: Rosa profundo #93615D with its white Fira Sans Bold 19 label. It is the same when the label says what is missing («Falta el comprobante»).
- **It replaces the dashed outline of [285](./285-rosa-emma-type-scale.md), rule 5, for the main button only.** Rule 5 stays for every other disabled element.
- No board changes: the app boards already draw it this way (`C06n`, «Confirmar cambio»; `E-P05`, «Falta el comprobante»), and so does the web. The apps still draw the dashed outline, so this is a change of code.
