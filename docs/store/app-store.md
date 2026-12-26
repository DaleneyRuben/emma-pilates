# App Store drafts (REL-014, REL-015, REL-016, REL-017)

Texts and answers for App Store Connect. No Apple account step is taken from
this repository.

**Submitted 2026-12-26:** Emma Pilates and Emma Pilates Staff 1.7.0 (build 8),
with these texts, the 1.7.0 graphics, and manual release. The English (U.S.)
page of Emma Pilates carries the Spanish texts and its own subtitle. Staff was
resubmitted with a review note about the pending unlisted distribution request.

## REL-014 · Enrollment, done by the owner

1. Enroll in the Apple Developer Program as an **individual**, with the Apple
   Account that has two-factor authentication on and the legal name exactly as
   it appears on the ID. The fee is $99 a year, paid by the owner.
2. As an individual, the seller name on the App Store is the owner's legal
   name, not the studio's. The same happens on Play.
3. After enrollment, register the bundle IDs `com.emmapilates.client` and
   `com.emmapilates.staff`, create the APNs key and load it into EAS, set the
   associated domains for `links.emmapilatesstudio.com`, and create both App
   Store Connect records.

Done when an iOS development build receives a real push through APNs and
`links.emmapilatesstudio.com` serves an `apple-app-site-association` file with
the team ID.

## REL-015 · Client listing, Spanish (Mexico)

App Store Connect uses Spanish (Mexico) for Latin-American Spanish. Lengths
are Apple's: name 30, subtitle 30, promotional text 170, description 4,000,
keywords 100,
release notes («What's New») 4,000.

**Name** (12/30)

```text
Emma Pilates
```

**Subtitle** (29/30)

```text
Reserva tus clases de Pilates
```

**Promotional text** (68/170)

```text
Mira el horario, reserva tu lugar y revisa tu plan desde el celular.
```

**Description** (1,407/4,000)

```text
Emma Pilates es la app de Emma Pilates Studio. Tus clases, tu plan y tus reservas, ahora en tu celular.

Reserva tus clases
• Mira el horario de la semana.
• Reserva en segundos. Si cancelas hasta 2 h 30 antes, la clase vuelve a tu plan.
• Si la clase está llena, únete a la lista de espera. Si hay lugar, te reservamos y te avisamos.
• Dentro de las 2 horas y 30 minutos antes de la clase, puedes reprogramarla a otro horario del mismo día.

Tu plan, siempre a la vista
• Revisa cuántas clases te quedan y hasta qué fecha está vigente tu plan.
• Compra o renueva tu plan de clases presenciales pagando al estudio con transferencia por QR: sube la foto de tu comprobante y te avisamos cuando el estudio lo confirme.
• Consulta tu historial de clases y de pagos.

Evaluación nutricional
• Agenda una evaluación con nuestra nutricionista. Los planes de 90 días incluyen una; las demás se pagan.

Invita a tus amigas
• Con un plan, invita a una amiga al mes a una clase gratis. Si después compra un plan, tú ganas una clase más.

Notificaciones útiles
• El estado de tus pagos, tu lugar confirmado desde la lista de espera, cambios del estudio en tus clases, recordatorios de tu evaluación y el aviso antes de que venza tu plan.

Para usar la app necesitas una cuenta de Emma Pilates Studio. Puedes crearla desde la app con tu correo o pedirla en recepción.

¿Dudas? Escríbenos a soporte@emmapilatesstudio.com.
```

**Release notes, 1.7.0** (166/4,000)

```text
¡Estrenamos diseño! Colores, dibujos y pantallas nuevas.
• Elige y compra tu plan más fácil.
• Te acompañamos en tu primera clase.
• Invita a una amiga con tu código.
```

**Keywords** (78/100, comma separated, no spaces)

```text
pilates,clases,reservas,horario,estudio,bienestar,reformer,entrenamiento,salud
```

**URLs**

| Field | Value |
| --- | --- |
| Support | `https://app.emmapilatesstudio.com/soporte` |
| Privacy | `https://app.emmapilatesstudio.com/privacidad` |
| Marketing | `https://app.emmapilatesstudio.com` |

**English (US)**, only the subtitle (25/30)

```text
Book your Pilates classes
```

**Screenshots:** Emma Pilates is the only app uploaded; Staff goes out ad hoc. Emma Pilates is in the Brand Book look since 2026-12-18 (Marfil ground, Oranienbaum headlines, the architect's renders; design follow-ups 342i and 342p; see [play-listings.md](./play-listings.md#graphics)). Each set has five frames, `1-espacio.png` … `5-invita.png`:

| Folder | Size | Note |
| --- | --- | --- |
| `graphics/apple/iphone-6.3/client/` | 1206 × 2622 | The iPhone size App Store Connect requires: «iPhone with Dynamic Island (medium display)». |
| `graphics/apple/iphone-6.9/client/` | 1320 × 2868 | Optional large display. |
| `graphics/apple/ipad-13/client/` | 2064 × 2752 | Uploaded with the iPhone set, because Emma Pilates supports tablets (`supportsTablet: true` since follow-up 289, 2026-11-24, in the 1.2.x builds; it was iPhone-only from 2026-11-22 until then). Drawn in the tablet layout. |

**Product page header:** `graphics/apple/header/client/header.png` (3840 × 1646, 342p). The photo is a render by the architect (Núcleo Diseño Interior), who granted permission on 2026-12-18. It comes from the presentation PDF, and no higher-resolution originals exist ([play-listings.md](./play-listings.md#graphics)).

Emma Staff keeps iPad support, since it goes out ad hoc (REL-017).

**Emma Pilates Staff graphics**, ready for when Staff gets a listing: the same Brand Book look since 2026-12-18 (design follow-ups 343, 343a and 343c; see [play-listings.md](./play-listings.md#emma-pilates-staff-the-brand-book-look)). The five frames, `1-agenda.png` … `5-codigo.png`, are in `graphics/apple/iphone-6.3/staff/` (1206 × 2622), `graphics/apple/iphone-6.9/staff/` (1320 × 2868) and `graphics/apple/ipad-13/staff/` (2064 × 2752). The product page header is `graphics/apple/header/staff/header.png` (3840 × 1646, 343c option S-C): the reformer room's lit arches from the front, with «EQUIPO» under the logo. Its photo is a render by the architect (Núcleo Diseño Interior), who granted permission on 2026-12-18, and it comes from the presentation PDF, where no higher-resolution originals exist.

### Review notes, to paste

```text
Demo account: revision-tiendas@emmapilatesstudio.com (password sent separately, never in the repository). It holds a complimentary 16-class plan («Plan de cortesía») and sees only a review location, «Sede Revisión», with classes Monday to Saturday for the next two weeks and nutrition evaluations every weekday morning. Bookings there never affect real clients, so there is no need to cancel them; every class keeps free places.

Plans are in-person classes at the studio («clases presenciales»), paid outside the app, by bank transfer or in cash at the studio. The app shows a QR and stores the receipt photo. No digital content is sold, so Guideline 3.1.3(e) applies and there is no in-app purchase.

Account deletion is in the app: Perfil → Cerrar mi cuenta (Guideline 5.1.1(v)). It erases the name, email, phone, and photo.

The app offers no third-party login, so Sign in with Apple is not required (Guideline 4.8).

ITSAppUsesNonExemptEncryption is false: the app uses only standard HTTPS.
```

### App Privacy labels

Declare what `docs/store/play-data-safety.md` lists, in Apple's categories.
Tracking: **No** (no advertising, no analytics, no IDFA, so no App Tracking
Transparency prompt).

| Apple category | Data type | Linked to the user | Purposes |
| --- | --- | --- | --- |
| Contact Info | Name, Email Address, Phone Number | Yes | App Functionality; Developer's Advertising or Marketing (the studio's promotions by WhatsApp and email, see `/privacidad`) |
| Financial Info | Other Financial Info (NIT or CI and business name, optional, for an invoice) | Yes | App Functionality |
| Purchases | Purchase History (Plans and Payments) | Yes | App Functionality |
| User Content | Photos (profile, transfer receipts); Customer Support (the feedback text) | Yes | App Functionality |
| Identifiers | User ID; Device ID (the random installation identifier for push) | Yes | App Functionality |
| Diagnostics | Crash Data | No | App Functionality |
| Health & Fitness (**Emma Pilates Staff only**, from 1.7.0) | Health (the optional note of a health pause that Administrators and the Coordinator write) | Yes | App Functionality |

No location, contacts, browsing history, or usage analytics in either app, and
no health data in the Client app.

### Before each submission

1. Production has been reset (REL-019) and holds the real schedule and
   instructors: no «(prueba)» staff names from the Android closed test. The
   reset also matters for the reviewer Account: a courtesy grant made before
   2026-11-22 keeps the name «Acceso de prueba» until it ends.
2. Run `store-review-accounts` (no params needed; [runbook](../runbooks/run-script.md#store-review-accounts-20261031-store-review-accounts))
   with Force rerun, and type the new passwords into App Store Connect and
   Play Console. The hourly worker job keeps the review Branch's next two
   weeks full, so there is nothing to check by hand.

## REL-016 · Reviewer Accounts, created after the reset

Three Accounts on the studio's domain, never a real person's, all marked
`store_review` and assigned only to the hidden «Sede Revisión» Branch
(AFT-039, [ADR-0114](../adr/0114-wall-off-the-store-review-branch-in-every-prisma-client.md)):

| Account | What it is |
| --- | --- |
| `revision-tiendas@emmapilatesstudio.com` | A Client with an active «Plan de cortesía» of 16 classes, topped up when it runs low and renewed when it ends |
| `revision-staff@emmapilatesstudio.com` | A Trainer with 3 classes a day, Monday to Saturday, at the review Branch |
| `revision-nutricion@emmapilatesstudio.com` | A Nutritionist with evaluations from 10:00 to 12:00, Monday to Saturday, at the review Branch |

Fictitious Clients («Ana Prueba», «Lucía Demo»…, on `@revision.invalid`
emails that cannot receive mail or sign in) fill 2 to 4 places of each class
and one evaluation a day, always leaving free places. Real Clients, the admin
web, reports, finance and pay never see any of it, and the reviewers see only
it, so a reviewer's booking needs no cleanup. REL-005's Play reviewer login
moves to these same Accounts.

## REL-017 · Staff app on iPhone

Recommended: ad hoc distribution through EAS internal distribution.

- No App Review, install from a link, and EAS Updates work.
- Each iPhone's UDID is registered with `eas device:create`, and the app is
  rebuilt before a new phone can install. Apple allows 100 iPhones a year and
  the profile is renewed yearly.
- The device list is written in the release runbook when the first phone is
  registered, not before, because it holds identifiers.

Unlisted on the App Store, TestFlight, and a Custom App were compared and set
aside: the team is small, the account is individual, and a Custom App needs an
organization with a D-U-N-S number. Move to Unlisted only if the team grows or
registering devices becomes a burden.

Android Staff stays on Play Internal testing, up to 100 testers, no review.

Until the first phone is registered for ad hoc, both iOS apps go out through
TestFlight internal testing (2026-11-23): up to 100 testers who are users of
the App Store Connect account, no Beta App Review, nothing published. The
steps are in the [mobile release runbook](../runbooks/mobile-release.md#ios-first-testflight-build).
