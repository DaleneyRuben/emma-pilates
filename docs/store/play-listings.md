# Google Play store listings (REL-003)

Text to paste into Play Console → each app → Grow users → Store presence →
Main store listing, language **Spanish (Latin America) – es-419** (the apps'
default language). Neutral Spanish with «tú», as in the apps
([design system](../design/design-system.md#language)). Lengths are checked
against Play's limits: name 30, short description 80, full description 4,000.

The Staff listing is required for its closed testing track, but the Staff app
is never published to production.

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

**Full description**

```text
Emma Pilates es la app de Emma Pilates Studio. Tus clases, tu plan y tus reservas, ahora en tu celular.

Reserva tus clases
• Mira el horario de la semana y cuántos lugares quedan en cada clase.
• Reserva tu lugar en segundos y cancélalo si cambias de planes.
• Si la clase está llena, únete a la lista de espera: cuando se libere un lugar, te reservamos automáticamente y te avisamos.
• Dentro de las 2 horas y 30 minutos antes de la clase, puedes reprogramarla a otro horario del mismo día.

Tu plan, siempre a la vista
• Revisa cuántas clases te quedan y hasta qué fecha está vigente tu plan.
• Compra o renueva tu plan pagando con transferencia por QR: sube la foto de tu comprobante y te avisamos cuando el estudio lo confirme.
• Consulta tu historial de clases y de pagos.

Invita a una amiga
• Comparte tu código: tu amiga se registra y toma su primera clase gratis en una clase con cupo. Si después compra un plan, tú ganas una clase más.

Notificaciones útiles
• El estado de tus pagos, tu lugar confirmado desde la lista de espera, cambios del estudio en tus clases y el aviso antes de que venza tu plan.

Para usar la app necesitas una cuenta de Emma Pilates Studio. Puedes crearla desde la app con tu correo o pedirla en recepción.

¿Dudas? Escríbenos a soporte@emmapilatesstudio.com.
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

**Full description**

```text
Emma Pilates Staff es la app interna del equipo de Emma Pilates Studio. Solo pueden ingresar las personas que trabajan en el estudio, con la cuenta que les envía la administración.

Cada persona ve lo que corresponde a su rol:
• Instructoras e instructores: su agenda de clases y la asistencia de cada clase.
• Recepción: buscar clientes, crear sus cuentas, reservar clases por ellos y registrar pagos en efectivo.
• Coordinación: buscar clientes, reservar por ellos y cancelar clases. No registra pagos ni ve montos.
• Nutricionista: su disponibilidad y sus evaluaciones.
• Administración: confirmar pagos por transferencia y cancelar clases.

Si eres cliente del estudio, descarga la app Emma Pilates.

¿Dudas? Escríbenos a soporte@emmapilatesstudio.com.
```

## Graphics

Remade 2026-11-21 in «Rosa Emma», approved by the owner from a sample: a
rosa 100 ground, the label on a white pill, a Lora title in rosa 600, and the
real Rosa Emma screen in a rosa 600 frame under the title (on the phone and
the iPad 13 it runs off the bottom).
Screenshots carry no subtitle line, because small text may not sit on rosa
100; the feature graphics put theirs on a white card. **No image shows a
price or the launch discount**, because the offer is temporary (owner,
2026-11-03). The layout keeps the editorial idea the owner chose on
2026-11-03.

| Play field | Emma Pilates | Emma Pilates Staff |
| --- | --- | --- |
| Feature graphic (1024 × 500) | `graphics/play/client/feature-graphic.png` | `graphics/play/staff/feature-graphic.png` |
| Phone screenshots (1080 × 1920) | `graphics/play/phone/client/1-reservar.png` … `5-invita.png` | `graphics/play/phone/staff/1-agenda.png` … `5-codigo.png` |
| 7- and 10-inch tablet screenshots (1440 × 2560, the same set for both) | `graphics/play/tablet/client/` | `graphics/play/tablet/staff/` |

The App Store sizes come from the same captures: `graphics/apple/iphone-6.3/`
(1206 × 2622, the required iPhone size), `graphics/apple/iphone-6.9/`
(1320 × 2868) and `graphics/apple/ipad-13/` (2064 × 2752), one folder per app
([app-store.md](./app-store.md)); App Store Connect takes the Emma Pilates
iPhone and iPad sets (the client supports tablets since follow-up 289, 2026-11-24),
while Staff goes out ad hoc.

The screenshots were last captured on 2026-12-11 from the redesigned 1.5.0
screens (AFT-032): the same five screens and titles per app, with tablet
captures in the real tablet layouts.

**To make them again** after a screen changes:

1. Load the fixtures into a fresh database and run
   `scripts/store-graphics/seed.mjs` against its API and worker. It turns
   «Centro» into the studio's branch, Achumani, archives the other branches
   and Pilates Prenatal, books Lucía's classes, registers two friends with her
   code, fills the first Tuesday or Thursday two to six days ahead with six classes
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
   to `graphics/raw/<app>/<phone|tablet>/`, with the file names
   `scripts/store-graphics/copy.mjs` lists.
3. Run `node scripts/store-graphics/render.mjs` (or `… client`, `… staff`).
   It writes every Play and App Store size. The copy for each image is in
   `copy.mjs`; the layout is in `templates.mjs`.
