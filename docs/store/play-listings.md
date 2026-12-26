# Google Play store listings (REL-003)

Text to paste into Play Console → each app → Grow users → Store presence →
Main store listing, language **Spanish (Latin America) – es-419** (the apps'
default language). Neutral Spanish with «tú», as in the apps
([design system](../design/design-system.md#language)). Lengths are checked
against Play's limits: name 30, short description 80, full description 4,000,
release notes 500.

Both apps are in production on Play.

**Submitted 2026-12-26:** Emma Pilates 1.7.0 (14) and Emma Pilates Staff 1.7.0
(13), with these texts and the 1.7.0 graphics, managed publishing on.

## Shared settings

| Field | Value |
| --- | --- |
| App category | Health & Fitness (Salud y bienestar) |
| Tags | Pilates, Fitness, Yoga y pilates (pick the closest Play offers) |
| Email | `soporte@emmapilatesstudio.com` |
| Website | `https://app.emmapilatesstudio.com` |
| Phone | leave empty |
| Privacy policy | `https://app.emmapilatesstudio.com/privacidad` (Policy → App content → Privacy policy) |
| App icon (512 × 512) | `apps/client-mobile/assets/store-icon-512.png`, `apps/staff-mobile/assets/store-icon-512.png` |
| Feature graphic (1024 × 500) | `graphics/play/client/feature-graphic.png`, `graphics/play/staff/feature-graphic.png` (see [Graphics](#graphics)) |

## Emma Pilates (`com.emmapilates.client`)

**App name** (12/30)

```text
Emma Pilates
```

**Short description** (70/80)

```text
Reserva tus clases de Pilates, revisa tu plan y paga desde tu celular.
```

**Full description** (1,248/4,000)

```text
Emma Pilates es la app de Emma Pilates Studio. Tus clases, tu plan y tus reservas, ahora en tu celular.

Reserva tus clases
• Mira el horario de la semana y cuántos lugares quedan en cada clase.
• Reserva en segundos. Si cancelas hasta 2 h 30 antes, la clase vuelve a tu plan.
• Si la clase está llena, únete a la lista de espera. Si hay lugar, te reservamos y te avisamos.
• Dentro de las 2 horas y 30 minutos antes de la clase, puedes reprogramarla a otro horario del mismo día.

Tu plan, siempre a la vista
• Revisa cuántas clases te quedan y hasta qué fecha está vigente tu plan.
• Compra o renueva tu plan pagando con transferencia por QR: sube la foto de tu comprobante y te avisamos cuando el estudio lo confirme.
• Consulta tu historial de clases y de pagos.

Invita a una amiga
• Con un plan, invita a una amiga al mes a una clase gratis. Si después compra un plan, tú ganas una clase más.

Notificaciones útiles
• El estado de tus pagos, tu lugar confirmado desde la lista de espera, cambios del estudio en tus clases y el aviso antes de que venza tu plan.

Para usar la app necesitas una cuenta de Emma Pilates Studio. Puedes crearla desde la app con tu correo o pedirla en recepción.

¿Dudas? Escríbenos a soporte@emmapilatesstudio.com.
```

**Release notes, 1.7.0** (166/500)

```text
¡Estrenamos diseño! Colores, dibujos y pantallas nuevas.
• Elige y compra tu plan más fácil.
• Te acompañamos en tu primera clase.
• Invita a una amiga con tu código.
```

## Emma Pilates Staff (`com.emmapilates.staff`)

**App name** (18/30)

```text
Emma Pilates Staff
```

**Short description** (67/80)

```text
La app del equipo de Emma Pilates Studio: agenda, clientes y pagos.
```

**Full description** (741/4,000)

```text
Emma Pilates Staff es la app interna del equipo de Emma Pilates Studio. Solo pueden ingresar las personas que trabajan en el estudio, con la cuenta que les envía la administración.

Cada persona ve lo que corresponde a su rol:
• Instructoras e instructores: su agenda de clases y la asistencia de cada clase.
• Recepción: buscar clientes, crear sus cuentas, reservar clases por ellos y registrar pagos en efectivo.
• Coordinación: buscar clientes, reservar por ellos, registrar pagos y cancelar clases.
• Nutricionista: su disponibilidad y sus evaluaciones.
• Administración: confirmar pagos por transferencia y cancelar clases.

Si eres cliente del estudio, descarga la app Emma Pilates.

¿Dudas? Escríbenos a soporte@emmapilatesstudio.com.
```

**Release notes, 1.7.0** (97/500)

```text
¡Nuevo diseño en toda la app!
• Pausas por salud para las clientas.
• Cobros y avisos más claros.
```

## Graphics

Both apps use the studio's Brand Book look, each with its own frames and header.

### Emma Pilates: the Brand Book look

Remade on 2026-12-18 in the studio's Brand Book look and approved by the owner (design follow-ups [342i](../design/prompts/followups/342i-store-screenshots-polish.md) for the screenshots and [342p](../design/prompts/followups/342p-client-graphics-descriptor-clear.md) for the feature graphic and App Store header).

**Screenshots**
- A Marfil ground with Oranienbaum headlines in Plomo cálido over a Palo de rosa rule.
- The colour logo on the first frame.
- The architect's renders of the studio in large circles, with soft Arena and Rosa empolvado circles crossing the frame edges.
- A plain black iPhone or iPad showing the real 1.7.0 screen, with one piece of it lifted out as a callout.

**Feature graphic and header**
- The reformer room render under a warm shade.
- The line-only Marfil logo, with «PILATES STUDIO» re-set above «Emma» in Fira Sans Medium.

**No image shows a price or the launch discount**, because the offer is temporary (owner, 2026-11-03).

The five screenshots, in store order:

| File | Headline | Screen |
| --- | --- | --- |
| `1-espacio.png` | Tu espacio de calma en La Paz | the logo, «Reserva, paga y sigue tu plan desde tu celular» and the arches room |
| `2-reservar.png` | Reserva tu clase en segundos | Reservar, with the days and the class filters lifted out |
| `3-clase.png` | Mat, Barre, Prenatal y 60+ | the class detail, with its date, time and type lifted out |
| `4-inicio.png` | Tu próxima clase, a la vista | Inicio, with «Tu próxima clase» lifted out |
| `5-invita.png` | Muévete junto a tus amigas | Invita a una amiga, with the code lifted out |

| Play field | File |
| --- | --- |
| Feature graphic (1024 × 500) | `graphics/play/client/feature-graphic.png` |
| Phone screenshots (1080 × 1920) | `graphics/play/phone/client/1-espacio.png` … `5-invita.png` |
| 7- and 10-inch tablet screenshots (1440 × 2560, the same set for both) | `graphics/play/tablet/client/` |

The App Store set is the same five frames:

| Folder | Size |
| --- | --- |
| `graphics/apple/iphone-6.3/client/` | 1206 × 2622 |
| `graphics/apple/iphone-6.9/client/` | 1320 × 2868 |
| `graphics/apple/ipad-13/client/` | 2064 × 2752 |

The product page header is `graphics/apple/header/client/header.png` (3840 × 1646). See [app-store.md](./app-store.md).

Each size is laid out at its own aspect ratio, not scaled from another, so nothing is cropped: on the taller sizes everything under the headlines moves down. Every file is an opaque PNG with no alpha channel. The Play files are under 2 MB, and the feature graphic is 0.6 MB.

**About the renders.**
- **Permission:** the studio photos are renders by the architect (Núcleo Diseño Interior), who granted permission on 2026-12-18 to use them in the stores and on the web.
- **Source:** the renders come from the presentation PDF (`PRESENTACION A-035.pdf`, pages 13–16). No higher-resolution originals exist: the embedded images, about 1700 × 900, are the only source.
- **Processing:** the files in `scripts/store-graphics/brand-book/img/` are those embedded images upscaled with Lanczos and a light unsharp mask (radius 1.2, 45 %, threshold 2):
  - `arcos-hd.jpg` is 4800 px wide, for the App Store header, so the browser does not scale it up again.
  - The others are 2 × the embedded size.
- **Result:** at 100 % the header's photo is soft but clean, with no halos. The logo and «PILATES STUDIO» are drawn by the browser, so they stay sharp.

**To make them again**, run:

```sh
node scripts/store-graphics/brand-book.mjs [shots|brand]
```

- With no argument it writes everything. `shots` writes only the screenshots; `brand` writes only the feature graphic and the header.
- The script reads its sources from `scripts/store-graphics/brand-book/`: the app screens in `cap/phone/` and `cap/tablet/`, the renders and logo files in `img/`. The copy and the layout are in the script.
- The fonts load from Google Fonts, so it needs network access. Playwright comes from the admin web, so run `yarn install` first.
- After a screen changes, replace its capture in `cap/`:
  - phone: 1206 × 2622, an iPhone 16 Pro with its status bar at 9:41
  - tablet: 1668 × 2420, an iPad Pro 11 in the tablet layout

  If the screen's layout moved, check the callout rectangles (`CALL` in the script).

### Emma Pilates Staff: the Brand Book look

Remade on 2026-12-18 in the same Brand Book look as Emma Pilates and approved by the owner (design follow-ups [343](../design/prompts/followups/343-staff-store-graphics-brand-book.md) and [343a](../design/prompts/followups/343a-staff-store-frame-1-render.md) for the screenshots, [343c](../design/prompts/followups/343c-staff-store-header-centred.md) option S-C for the feature graphic and App Store header).

**Screenshots**
- The same system as Emma Pilates: a Marfil ground, Oranienbaum headlines over a Palo de rosa rule, an architect's render in a large circle, a plain black iPhone or iPad with the real 1.7.0 staff screen and one piece of it lifted out as a callout.
- The first frame carries the colour logo and «Para instructoras y recepción de Emma Pilates Studio».
- The renders are reception (page 9), the lockers and shop (page 11), the lockers (page 12) and the reformer room (page 13, shown from a different side than on Emma Pilates). No frame shows a restroom sign or door, the studio's wall logo or a cut-off sign (343a).

**Feature graphic and header (S-C)**
- The reformer room's lit arches seen from the front, under a warm shade, with the centre arch behind the logo, so the iPhone band and the Play graphic are symmetric.
- The line-only Marfil logo with «PILATES STUDIO» above «Emma» as on Emma Pilates, and «EQUIPO» under the logo in the same Fira Sans Medium, wider tracked.

**No image shows a price or the launch discount**, because the offer is temporary (owner, 2026-11-03).

The five screenshots, in store order:

| File | Headline | Screen |
| --- | --- | --- |
| `1-agenda.png` | Tu agenda del día, clara | the logo, the team sub-line and Daniela's agenda, with her next class lifted out |
| `2-asistentes.png` | Marca asistencia en un toque | Asistencia, with the roster and its Asistió and Faltó buttons lifted out |
| `3-buscar.png` | Encuentra a cualquier clienta | reception's client search, with the search field lifted out |
| `4-clienta.png` | Su plan y sus clases, a la vista | a client's profile, with her plan lifted out |
| `5-codigo.png` | Suma clientas con tu código | Tu código de referido, with the code lifted out |

| Play field | File |
| --- | --- |
| Feature graphic (1024 × 500) | `graphics/play/staff/feature-graphic.png` |
| Phone screenshots (1080 × 1920) | `graphics/play/phone/staff/1-agenda.png` … `5-codigo.png` |
| 7- and 10-inch tablet screenshots (1440 × 2560, the same set for both) | `graphics/play/tablet/staff/` |

The App Store set is the same five frames:

| Folder | Size |
| --- | --- |
| `graphics/apple/iphone-6.3/staff/` | 1206 × 2622 |
| `graphics/apple/iphone-6.9/staff/` | 1320 × 2868 |
| `graphics/apple/ipad-13/staff/` | 2064 × 2752 |

The product page header is `graphics/apple/header/staff/header.png` (3840 × 1646).

As for Emma Pilates, each size is laid out at its own aspect ratio, and every file is an opaque PNG with no alpha channel. The Play files are under 1 MB, and the feature graphic is 0.6 MB.

**About the renders.** The permission, source and processing are the same as for Emma Pilates (see above): renders by the architect (Núcleo Diseño Interior), used with permission granted on 2026-12-18, taken from the presentation PDF (pages 9 and 11–14), where the embedded images are the only source. The files in `scripts/store-graphics/brand-book/staff/img/` are those images upscaled with Lanczos and a light unsharp mask; `arcos-frente.jpg` is page 14 cropped to the header's ratio around its centre arch and upscaled to 3840 px wide. None is retouched.

Staff goes out ad hoc. The screens were captured on 2026-12-26 from the 1.7.0 screens, with tablet captures in the real tablet layouts. The client's 2026-12-11 raw captures are still in `graphics/raw/client/`, but nothing uses them now.

**To make them again**, run:

```sh
node scripts/store-graphics/brand-book-staff.mjs [shots|brand]
```

- With no argument it writes everything. `shots` writes only the screenshots; `brand` writes only the feature graphic and the header.
- The script reads its sources from `scripts/store-graphics/brand-book/`: the staff screens in `staff/cap/phone/` and `staff/cap/tablet/`, the renders in `staff/img/`, and the logo files in `img/`. The copy and the layout are in the script.
- The fonts load from Google Fonts, so it needs network access. Playwright comes from the admin web, so run `yarn install` first.

After a screen changes:

1. Load the fixtures into a fresh database and run
   `scripts/store-graphics/seed.mjs` against its API and worker. It turns
   «Centro» into the studio's branch, Achumani, archives the other branches
   and Pilates Prenatal, books Lucía's classes, registers two more
   Clients without her code, so «Invita a una amiga» shows her free class of
   the month still to give, fills the first Tuesday or Thursday two to six days ahead with six classes
   for «Reservar» (it prints the date), and
   starts a class of Daniela's a few minutes later so its roster can be
   photographed while attendance is open. If the seed runs at night, that
   class and Daniela's agenda land at odd hours: move the class to a daytime
   slot in the database and cancel her other classes that day (state
   `cancelled`, never deleted), then photograph the Trainer screens with the
   Staff app's clock shifted into the class (a temporary `Date` patch that is
   never committed).
2. Capture the raw screens of both apps on the iPhone 16 Pro and the iPad Pro
   11 Simulators, with the status bar at 9:41 and a full battery
   (`xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100`;
   the iPad keeps its own clock, so the render crops its status bar). On a
   development build, switch the dev menu's «Tools button» off (tap the
   switch, not its label) so the gear is not in the shot, and open the app
   from the home screen so the status bar shows no «◀ app» link. Lucía
   (Client), Daniela (Trainer) and Camila (Assistant) take the shots. They go
   to `graphics/raw/staff/<phone|tablet>/`, named as in the table above.
3. Save each raw capture as a JPEG (quality 90) with the same name in
   `scripts/store-graphics/brand-book/staff/cap/<phone|tablet>/` and run
   `node scripts/store-graphics/brand-book-staff.mjs shots`. If the screen's
   layout moved, check the callout rectangles (`CALL` in the script).
