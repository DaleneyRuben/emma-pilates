# Follow-up 385: one design for the access screens

Approved by the owner on 2026-12-26, on two sheets with today and the combination. The password and link screens looked different in the two apps. Now they are one design.

Targets, all in place, none new:

- `design/client/phone`: `C20b`, `C21b` to `C21e`, `C26` to `C26e`, `C01k`, `C01k0`, `C01k2`, `C01k3`, `C01k4`, `C01v`.
- `design/client/tablet`: `21Tb`, `26T`, `01Tk`.
- `design/staff/phone`: `E-A04c`, `E-A06` to `E-A06g` (`E-A06bg` too), `E-A07`, `E-A08`, `E-A08a`, `E-A09`, `E-A10` to `E-A10d`.
- `design/staff/tablet`: `E-A04T`, `E-A06T`, `E-A06gT` and `E-A06bgT` in their three sizes, `E-A10T`.

## Forms follow the Client

- **Phone:** the small logo at the start, the eyebrow, the title in Oranienbaum 34 and the fields on the ground. No sheet and no branch (`C21` and its states; now `E-A06` and its states too).
- **Tablet:** the logo at 300 and the 560 white sheet with the same title (`20T`, `21T`; now `E-A04T` and `E-A06T` too). The two Android boards of the team are 800 × 1280, as the Client's.
- **«Acceso del equipo»** stays on «Recuperar contraseña» of the team: under the title on a phone; under the logo on a tablet, as on its sign-in (`E-A14T`).
- `E-A04c` says its failure in the red box of `C20c`.
- «Comprobando enlace» (`C21a`, `E-A06a`) keeps its skeleton in the form's frame, with the branch.

## Results are centred

- **With a way back** (`C20b`, `E-A05`): the page's title stays at the start; the 56 disc, the title and the words are centred under it. On a tablet, the same inside the sheet.
- **Without one:** the logo at 180, centred; then the disc, the title in Oranienbaum 34 and the words, centred; then the buttons at full width. All on the ground, with the branch where it was.
- **On a tablet:** the sheet, with its 72 disc, the title and the words centred.
- `C21e`, `C26d` and `C01k3` had no disc. They take the one of their twin: the clock, the crossed circle and the envelope.
- On a phone narrower than 364 points the logo narrows (136 at 320), so it never touches the branch.

## Untouched

Every text and every action; the sign-in, «Hola de nuevo», Face ID and the registration form; «Revisa tu correo» (`C01c` and its states), which is already centred under its own drawing; `C01c2`, which is the sign-in; the results outside the access screens.

## How it was applied

By script: the results' markup rebuilt from each board's own icon, texts and buttons, and the team's forms from their Client twin with the team's own links.
