# Follow-up 377: Face ID and the fingerprint are offered on a screen of their own, before the app

After [376](./376-guest-arch-on-short-phones-and-the-ground.md). The owner approved it on 2026-12-25, after seeing iOS's «Save Password?» over the «¿Entrar con Face ID?» sheet on their own iPhone. It replaces what [340](./340-saved-passwords-phase-1.md) and [340a](./340a-centred-tablet-face-id-offer.md) said about that sheet.

Targets: `C01q` and `C02k` in `design/client/phone`, `02Tf` (three) in `design/client/tablet`, `E-A11a` and `E-A11b` in `design/staff/phone`, `E-A11aT` (three) in `design/staff/tablet`. New: `C01q2`, `C01q3`, `E-A11a2` and `E-A11a3`. The files keep their names, so the links between boards still work.

## Why

iOS asks «Save Password?» by itself, about a second after a password sign-in. It tells the app nothing, neither before nor while it is up, so no wait can keep a sheet out of its way. With a plain screen in its place, the system's question stands alone, over something that loses nothing.

## The screen

After a password sign-in, or a new password from a reset link, and before anything of the app is shown:

- the glyph in Rosa profundo on a 200-point circle that fades from Rosa empolvado to Marfil;
- the title in `momento`, on two lines: «Entra con / Face ID», on Android «Entra con / tu huella»;
- the note the sheet had, in `cuerpo`: «Sirve cualquier cara guardada en el Face ID de este iPhone.» (iPad on an iPad), on Android «Sirve cualquier huella guardada en este celular.»;
- at the foot, the 56-point solid button with the glyph, «Usar Face ID» or «Usar mi huella», and under it «Ahora no» in Plomo, `boton-contorno`.

The ground is the usual one with no branch, and there is no X. The next screen is the welcome for a new Client, Inicio for the others, and the role's home in the Staff app, where the notification sheet opens alone.

- **320 points:** a 132-point circle and the title in `titulo-pagina` (`C01q2`, `E-A11a2`).
- **Large type:** the text grows up to 1.3 times; the drawing does not (`C01q3`, `E-A11a3`). If it does not fit, the screen scrolls.
- **Tablets:** a 280-point circle, 200 on its side, the title in `momento-tableta`, and buttons at most 460 points wide.

## The fingerprint

The old one ran its top lines together at this size. The new one is Lucide's `fingerprint` (ISC licence), and it is the only one in both apps: this screen, «Hola de nuevo» (`C01w2`, `E-A15b`) and Perfil (`C18h3`, `C18h4`, `C18h7`, `E-F01f`, `E-F01g`, `E-F01i`).

## Not touched

The confirming toast (`C02l`, `E-A11c`), «Hola de nuevo», and the Perfil switch and its sentences.

## How it was applied

By script: `docs/design/redesign/kit/entra-con-biometria.cjs`.
