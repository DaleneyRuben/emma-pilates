# Google Play app content (REL-005)

Answers for Play Console → each app → Policy and programs → App content. The
answers are the same for both apps unless a row says otherwise. Data safety
has its own page: [play-data-safety.md](./play-data-safety.md).

Re-checked against `main` on 2026-11-22: every declaration below still holds.
The Staff app's new camera, photo, and PDF uploads (receipts, invoices, profile
photo, payout QR) go only to the studio, so «users interact» stays **No**; no
ad, analytics, or advertising-ID SDK was added; Plans are still paid outside
the app.

## Declarations

| Section | Answer | Why |
| --- | --- | --- |
| Privacy policy | `https://app.emmapilatesstudio.com/privacidad` | WEB-021 |
| Ads | **No**, the app contains no ads | No ad SDK in either app |
| App access | **All or some functionality is restricted** → add the reviewer login below | Both apps open on a login screen |
| Content rating | IARC questionnaire below | |
| Target audience and content | **18 and over** only; not appealing to children: **No** | Adult studio customers and staff |
| News app | **No** | |
| COVID-19 contact tracing and status | **My app is not** a publicly available COVID-19 app | |
| Government app | **No** | |
| Financial features | **My app doesn't provide any financial features** | Clients pay by bank transfer in their own bank app; ours only shows a QR and stores the receipt photo |
| Health apps | see below | The Client app shows nutritionist Evaluations |
| Advertising ID | **No**, the app doesn't use an advertising ID | No ads or analytics SDK |

## App access: reviewer logins

Choose «All or some functionality in my app is restricted», then «Add
instructions» once per app:

| Field | Client app | Staff app |
| --- | --- | --- |
| Name | `Revisión tienda` | `Revisión tienda` |
| Username | `revision-play@emmapilatesstudio.com` until the production reset, then `revision-tiendas@emmapilatesstudio.com` (the App Store's) | `revision-staff@emmapilatesstudio.com` (Trainer); after the reset add a second set of instructions for `revision-nutricion@emmapilatesstudio.com` (Nutritionist) |
| Password | from the Run Script job log, typed only into this form, never stored in the repository | same |
| Other information | «Inicia sesión con este correo y contraseña. La cuenta tiene un plan de cortesía de 16 clases presenciales, otorgado por la administración, y ve solo la sede «Sede Revisión», con clases de lunes a sábado las próximas dos semanas y evaluaciones nutricionales cada mañana. Puedes reservar una clase o una evaluación, ver Mi plan, Mis reservas y Perfil (con Soporte, Política de privacidad y Cerrar mi cuenta). Las reservas no afectan a clientas reales, así que no hace falta cancelarlas.» | «Inicia sesión con este correo y contraseña. Es una app interna del equipo del estudio; las cuentas las crea la administración. La instructora de revisión tiene 3 clases al día, de lunes a sábado, en la sede «Sede Revisión», con clientas ficticias: puedes ver Agenda, tomar asistencia, Mis pagos, Notificaciones y Perfil (foto, código de referidos, Soporte y Política de privacidad). La cuenta de nutricionista ve sus evaluaciones de 10:00 a 12:00 en la misma sede.» |
| Login needed every time | No (the session stays signed in) | No |

The reviewer Accounts are made for the stores, never a real person's, by the
Run Script workflow's `20261031-store-review-accounts` on production
([runbook](../runbooks/run-script.md#store-review-accounts-20261031-store-review-accounts)):
all are verified and active without an email, marked `store_review`, and
their passwords appear once in the job run's log. Since AFT-039
([ADR-0114](../adr/0114-wall-off-the-store-review-branch-in-every-prisma-client.md))
they live only in the hidden «Sede Revisión» Branch, with fictitious Clients
on `@revision.invalid` emails, and the API keeps them and real Clients apart:
a reviewer never sees a real class and a real Client never sees a review
one. The Client Account holds a «Plan de cortesía» of 16 classes, a Bs 0
courtesy Payment in the Administrator's name that counts toward no report;
the hourly worker job tops it up and keeps the Branch's next two weeks full.
After the production reset (REL-019) the script runs again with Force rerun
and the new passwords go into this form. The Staff Accounts are a Trainer
and a Nutritionist rather than an Administrator, which keeps the reviewer
away from payments and Account management.

## Content rating (IARC questionnaire)

- Email address: `soporte@emmapilatesstudio.com`
- Category: **All other app types** (not a game, not social or communication,
  not a reference or news app).
- Violence, fear, sexuality, nudity, language, controlled substances,
  gambling, crude humour: **No** to all.
- **Online content** («content that isn't part of the initial app download»,
  with product listings as an example): **Yes**, since the schedule and the
  Plans come from the server; its follow-up questions (violence, sexuality,
  language, controlled substances) are all **No** (owner, 2026-10-31).
- **Does the app allow users to interact or exchange content?** The Client app
  sends a receipt photo and a profile photo that only studio staff see, and
  there is no chat, public profile, or content one Client can see from
  another. Answer **No**: Google's question is about users communicating with
  each other, and here a Client only talks to the business. If Play's wording
  on the day mentions sharing images with other users in any form, answer
  **Yes** instead; it lowers no rating, it only adds «Users interact».
- **Does the app share the user's current location?** **No.**
- **Does the app allow purchases of digital goods?** **No.** A Plan is paid by
  a bank transfer outside the app, with no Google Play billing.
- **Unrestricted internet browser or search engine?** **No.**

Expected result: everyone or 3+ (IARC), «Users interact» only if the
alternative answer above was given.

## Health apps declaration

Play asks this of apps in Health & Fitness. Tick only what the apps really do:

- Client app: **Activity and fitness** only (booking Pilates classes). The
  nutritionist Evaluations are appointments: the app never shows or stores
  nutrition data, so «Nutrition and weight management» stays unticked.
- Staff app: **Activity and fitness** only, as a studio staff tool.
- Never tick medical, clinical, or disease-management categories: the apps
  make no medical claims.

The listing text makes no health claims either (no weight-loss promises).
