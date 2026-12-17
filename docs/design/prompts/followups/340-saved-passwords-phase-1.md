# Follow-up 340: passwords saved by the phone (phase 1)

Written 2026-12-17 for the new canvas «Follow-up 340 · Contraseñas guardadas por el teléfono (fase 1)». It changes one rule of the access flow in both apps. Nothing is exported to `design/` until the owner approves.

## The owner's decisions (2026-12-17)

The owner's reason: people forget their password, so the phone should keep it for them.

1. **The phone may always save and fill the password.** Both apps let the operating system offer to save and autofill the password (Llavero de iCloud on iPhone and iPad, Administrador de contraseñas de Google on Android) on:
   - Iniciar sesión;
   - Crea tu cuenta (client) and Activar cuenta (staff);
   - Crea una contraseña nueva (password reset).

   This holds on phones with Face ID or a fingerprint too. It **reverses item #5 of [291](./291-walkthrough-improvements.md)** (no autofill where biometrics exist, with `C01r` as the only exception).
2. **The app's own offer stays, but it moves.** «¿Entrar con Face ID?» («¿Entrar con tu huella?» on Android) appears the first time she lands on her first screen after signing in: Inicio for a Client, Mi agenda for a Trainer. It never appears over Iniciar sesión, so it never stacks on the system's «¿Guardar contraseña?». The sheet keeps its approved look and words.
3. **Phase 2 is out of scope:** sign-in by e-mail code or passkeys.

## How the boards show it

- The system's save and fill windows are **not drawn**. Each board is the approved board with a light note on it:
  - a dashed outline in the Rosa Emma border colour;
  - a small tag: «Lo hace el teléfono» or «Cuándo sale»;
  - one bold line and one short line.
- The note is a design note, not app UI. Implementation does not build it.
- The note never covers a control or the greeting:
  - over the top of a sign-in page;
  - beside the logo on a tablet in landscape;
  - just above the offer's sheet, or under the staff tablet's dialog.
- Nothing else on the boards changes. The client tablet keeps the bottom sheet of `08Tm3`, and the staff tablet keeps the dialog of `A11T`, each its own app's approved pattern.
- **Notifications:** none are added. The owner's rule for short notification copy (2026-12-17, see [339b](./339b-short-notifications.md)) applies to anything added later.

## Boards

Every moment has a phone board and three tablet twins: iPad vertical, iPad horizontal and tablet Android. The client Android tablet is 800 × 1280; the staff Android tablet is 834 × 1194.

| Moment | Phone | Tablet (from) | Note |
| --- | --- | --- | --- |
| Client · Iniciar sesión | `C01r-iniciar-sesion-contrasena-del-telefono` (from `C01`) | `01Tr-…` (from `01T`) | «Completa con la cuenta guardada o guarda una nueva»: on tapping the e-mail field and on «Iniciar sesión»; iCloud or Google; with Face ID or a fingerprint too. |
| Client · Crea tu cuenta | `C01b11-registrate-guardar-contrasena` (from `C01b`, drawn 390 × 1180 so the whole form and «Crear cuenta» show) | `01Tb2-…` (from `01Tb`) | «Ofrece guardar la contraseña» on «Crear cuenta». |
| Client · password reset | `C21s-crear-contrasena-nueva-guardar` (from `C21r`) | `21Ts-…` (from `21T`, with the reset words: «Restablecer contraseña», «Crea una contraseña nueva», «Guardar contraseña») | «Ofrece cambiar la contraseña guardada por la nueva». |
| Client · the offer | `C01q` (Face ID), `C02k` (huella) | `02Tf-inicio-oferta-de-face-id` (from `02T`): the phone's sheet over the tablet's Inicio, as `08Tm3` lays a sheet; huella on the Android tablet | «La primera vez que llega a Inicio»: after signing in and after the phone's save window; never over Iniciar sesión; not shown without Face ID or a fingerprint. |
| Staff · Iniciar sesión | `E-A01g-…` (from `E-A01`) | `E-A14gT-…` (from `E-A14T`) | As the client's. |
| Staff · Activar cuenta | `E-A06g-crear-contrasena-guardar` (from `E-A06`) | `E-A06gT-…` (from `E-A06T`) | «Ofrece guardar la contraseña» on «Activar cuenta». |
| Staff · password reset | `E-A06bg-contrasena-nueva-guardar` (from `E-A06b`) | `E-A06bgT-…` (from `E-A06T`, with the reset words) | As the client's. |
| Staff · the offer | `E-A11a` (Face ID), `E-A11b` (huella) | `E-A11aT-oferta-de-face-id`: `A11T`'s centred dialog over Mi agenda, with the phone sheet's icon, title and button and no line under the title; huella on the Android tablet | «La primera vez que llega a Mi agenda». |

The old `C01r-guardar-contrasena-sin-biometria`, a drawn Android window for phones without a fingerprint, is retired at export. The new `C01r` replaces it.

## For Implementación

- **Fields.**
  - E-mail field: `textContentType="username"` / `autoComplete="email"` (Android `autofill` hint `emailAddress`, `importantForAutofill="yes"`).
  - Password on Iniciar sesión: `textContentType="password"` / `autoComplete="current-password"`.
  - Password on Crea tu cuenta, Activar cuenta and Crea una contraseña nueva: `textContentType="newPassword"` / `autoComplete="new-password"`, on both fields.
  - Remove the `none` / `off` / `importantForAutofill="no"` settings added for 291 #5, and the check that turned them on only without biometrics.
- **Linking the apps to the studio's domain.** iOS saves and fills reliably only with the `webcredentials:` associated domain and an `apple-app-site-association` file on the domain. Android needs Digital Asset Links (`assetlinks.json`). The same login then works in the app and on the web.
- **The offer.**
  - Show «¿Entrar con Face ID / huella?» on the first render of the first screen after a successful sign-in, once per install, only when the device has biometrics enrolled and the person has not answered it yet.
  - Do not show it on the sign-in screen, and do not show it while the system's save window is up.
  - On iOS, wait until the app is active again after the save prompt.
- **What stays the same:**
  - the welcome with Face ID when the app is opened again (`C01w`, `C01f`, `E-A15`);
  - the «Entrar con Face ID / huella» switch in Perfil;
  - sign-out.

## Checks

- **`rediseno.cjs`.** The first run flagged only the note's 11 px tag. The tag is now 12 px, and the second run has no findings on any of the 34 boards.
- **Independent audit.** Coverage is complete, and no board draws the system window.
  - Fixed: the note covered:
    - four «¿Cómo nos conociste?» options;
    - the header and greeting of the offer boards (`C01q`, `C02k`, `E-A11a`, `E-A11b`, `02Tf`, `E-A11aT`);
    - the logo on `01Tb2` and on the landscape sign-in boards.
  - Fixed: two lines are reworded. One is «Completa con la cuenta guardada o guarda una nueva». The other is «Después de iniciar sesión, cuando el teléfono ya ofreció guardar la contraseña».
  - Pre-existing in the approved boards:
    - the client tablet boards link Inicio as `02T-inicio.dc.html` and sign-in as `01T-iniciar-sesion.dc.html`, while the files are named «02T Inicio (Tablet)» and «01T Iniciar Sesión (Tablet)»;
    - `21T` has no reset version (`21Ts` adds one);
    - the reset pages have no way back to Iniciar sesión.

## Open for the owner

1. **On the first landing, which comes first?** The staff app also shows the notifications offer (`A11`). Proposal: the Face ID offer first, and the notifications offer the next time she opens the app, so two prompts never stack.
2. **After a password reset**, she lands on Inicio already signed in. Proposal: the offer may appear there too, because it is her first landing after signing in.
3. **If she closes the offer with ✕**, it does not come back by itself. She can still turn it on in Perfil. Should it come back once more later?
