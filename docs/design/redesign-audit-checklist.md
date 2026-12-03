# Redesign audit checklist («opción 3», both mobile apps)

The checklist for the final audit of the «opción 3» redesign after its seven PRs (#421, #422, #423, #425, #426 and PRs 6 and 7) are merged, before the native release 1.3.1. It covers `apps/client-mobile`, `apps/staff-mobile` and `packages/mobile-core`, on phone and tablet, iOS and Android, for every role. Findings go to [`redesign-audit-report.md`](./redesign-audit-report.md). Nothing here is fixed during the audit: the owner chooses the fixes.

Sources of truth:

- The boards in `design/client/{phone,tablet}`, `design/staff/{phone,tablet}` and `design/system/` (`SYS-rediseno-1` to `4`, `tokens.json`).
- [`redesign-coverage.md`](./redesign-coverage.md) and its four tables in [`redesign-coverage/`](./redesign-coverage/): every board, every inventory state, the decisions of each batch and the «parece un error del código» rows.
- [`redesign-implementation-plan.md`](./redesign-implementation-plan.md): the seven PRs and the E1–E47 error rows.
- The owner's ten decisions of 2026-12-01 (section B below) and the 36 rules with the nine-question check of the option-3 proposal (section D).
- [`docs/testing-guide.md`](../testing-guide.md) Tests 214–218 and the tests that PRs 6 and 7 add.

## A. How the audit is walked

### Size

| Surface | Boards | Inventory states | Tier 1 | Tier 2 | Tier 3 |
|---|---|---|---|---|---|
| Client app · phone | 479 | 263 (+2 with no board) | 77 | 300 | 102 |
| Client app · tablet | 56 | 32 | 51 | 0 | 5 |
| Staff app · phone | 470 | 297 | 174 | 226 | 70 |
| Staff app · tablet | 73 | 69 | 71 | 0 | 2 |
| **Total** | **1,078** | **661** | **373** | **526** | **179** |

Plus the cross-cutting checks of sections B to E: 10 owner decisions, 47 error rows, 21 option-3 wording rows, 36 rules, the system pieces and the regression journeys.

### Tiers

- **Tier 1, every device.** The first board of each screen, and every tablet board. A screenshot pair (board beside app) on the iPhone 16 Pro and the Android phone for phone boards, and on the iPad Pro 11 (M4) and the Android tablet (`Pilates_Tablet` AVD) for tablet boards. Android tablet boards (`E-S01T2`, `E-C05T2`, the client's Android tablet board) are walked only on the Android tablet.
- **Tier 2, iPhone with an Android sample.** The other states that seeded data reaches (method W). Walked on the iPhone 16 Pro; Android repeats one state in five, plus every state whose layout depends on the platform (keyboard, sheets, the tab bar, long text).
- **Tier 3, forced states.** Loading (L), failure, server refusal and offline (X), system UI such as the keyboard, Face ID, permission prompts or the share sheet (N). Each pattern is walked once per app and device class (stop the API, throttle it, or answer with the refusal code through the seed scripts). The other boards of the pattern are checked in the code against the board by an independent subagent, and the report says which were seen on a device and which were read in the code.

### Method column

| Code | Meaning |
|---|---|
| W | Walk with seeded data and take a screenshot |
| L | Loading skeleton: slow API (or a breakpointed request) to catch it |
| X | Failure or refusal: API stopped, refusal code from a seed, or code check |
| N | Native or system UI: keyboard, Face ID, notification permission, share sheet, Android-only frame |

### Environment (phase 1 only, after «los 7 PR están fusionados»)

- `main` pulled after the seventh merge. Jest, `tsc` and lint for `apps/client-mobile`, `apps/staff-mobile` and `packages/mobile-core` under `/private/tmp/pilates-heavy.lock`, `--maxWorkers=2`.
- Databases on 5433: a copy of `emma_vacia` named `pilates_audit_dev` (password «Password»; roles: `ana@` administrator, `camila@` assistant, `paula@` coordinator, `daniela@` and `sara@` trainers, `gabriela@` nutritionist; clients `lucia@`, `valeria@`, `sofia@`, `carla@`, `mariana@`, `rocio@`, `elena@`, all `@example.com`), and, for states that the Maestro seed scripts build, a copy of the day's `pilates_golden` named `pilates_audit_fx_dev` (Test 5A fixtures, password `emma-local-2026`). Both are dropped at the end.
- Own ports: API 3140, worker, client Metro 8196, staff Metro 8197. PIDs recorded in the session scratchpad. `/private/tmp/pilates-sim.lock` taken for the whole batch.
- Devices: iPhone 16 Pro `49C1E5FE-BDBD-4404-AF4F-F0AF0BB078B0` (never a 17 Pro or 17 Pro Max), iPad Pro 11 (M4) `57B2FBC4-2D73-4063-B00D-5D882C233AA2`, Android phone `Medium_Phone_API_36.1`, Android tablet `Pilates_Tablet`. Development builds, text size at the default, a new `content_size` pass at the largest size for rule 30 (section D).
- Scratch Maestro flows outside the repo, one per walk batch below, with `takeScreenshot: <board>-<device>`. Boards rendered to PNG at their frame size with Playwright; each pair saved as `<board>__<device>.png` side by side. Evidence goes on a branch `evidence/redesign-audit` and the report links it.

### Walk batches (one sign-in each, in this order)

1. **Client, signed out:** C01*, CW*, 01T*, 20T, 21T, 26T, access errors; then sign up a new client (refusal states seeded).
2. **Client `mariana@` (no plan):** Inicio without plan, guest pass, Elige tu plan, plan detail, payment, payment status, evaluations without a plan, Invita inactive.
3. **Client `lucia@` (active plan):** Inicio, Reservar (all seat tags, the day dot), class detail, booking, Mis reservas, cancel, Reprogramar, waitlist, history, Mi plan, invoices, Perfil and account pages, notifications, comments.
4. **Client `carla@` (quarterly plan):** freeze flow, Mi plan with a freeze in review, rejected and approved.
5. **Client `sofia@` / `valeria@`:** expired and expiring plan, renew.
6. **Staff `daniela@` (trainer):** shell, Mi agenda, class list, attendance, faults, Horario, Perfil, notifications, Mis pagos, statement, payout QR, referral code.
7. **Staff `gabriela@` (nutritionist):** agenda, availability (list and form, tablet two columns), Perfil, Mis pagos.
8. **Staff `camila@` (assistant):** Hoy, Caja (with and without cash, E34), Buscar clienta, file, new client, bookings for a client, register payment, Horario, Perfil.
9. **Staff `paula@` (coordinator):** Inicio, Clientas, Para contactar, bookings, payments, Horario, Perfil.
10. **Staff `ana@` (administrator):** Hoy, Pagos pendientes, Revisar pago, freezes, cancel class, invoices, archive, view-as, salaries and pay, faults, comments, Perfil.
11. **Forced states:** loading, server failure and offline in each app, then the keyboard, Face ID and permission prompts.
12. **Text at the largest size:** one tier-1 screen per area in each app on the iPhone and Android.

Each batch runs first on the iPhone, findings noted, then unchanged on Android, then the tablet boards of the same area on the iPad and the Android tablet.

### Cross-checks by independent subagents

At most two at a time, after the device walk of an area, each given the board files, the source paths and the screenshot pairs, without my findings: (1) client booking and plans, (2) client access, Inicio, Perfil and account, (3) staff day and shell, (4) staff front desk, (5) administrator and pay. Their findings are merged into the report only after I confirm each one on a screenshot or in the code. Usage is checked before and after each.

### Finding format (for the report)

Severity (bug, design difference, wording, accessibility, minor) · app, screen and state · device · board id · screenshot pair · expected vs what happens · suggested fix (code change, or a Claude Design follow-up when the board is the one that is wrong).

## B. Owner decisions of 2026-12-01

| ✓ | # | Decision | Where to check | Expected in the app |
|---|---|---|---|---|
| ☐ | 1 | No other clients' initials in the client app | C02, C05, 02T, 05T, C04 detail, any client card with attendees | No initials or attendee faces anywhere in the client app; staff still see who comes (E-I05, E-S01, E-R03) |
| ☐ | 2 | «Tus invitadas» shows her own invitees | C16s, C16h2, 16Ts, 16Th2 | Each row: the friend's initial on a dark disc, her name, the invitation's status and next step |
| ☐ | 3 | «N lugares», «1 lugar», «Llena» in Reservar | C03*, 03T*, C04*, C06*, 06T | Places in words as a tag on the right; staff keep «8 de 8» |
| ☐ | 4 | Dot under days with a booking | C03, 03T day strip | A dot under every day with one of her bookings, only those |
| ☐ | 5 | Promotions strip without «Ver más» | C02p, 02T | «Promoción · 1 de 3», next card peeking, nothing tappable, no detail screen |
| ☐ | 6 | Option-3 wording wins | Section C below | Every row of section C as drawn |
| ☐ | 7 | Staff tablet in two columns | E-I01T, E-N05T, E-N07T, E-H01T, E-H01T2, E-H02T, E-H03T, E-D16T, E-H06T, E-D02T, E-D04T, E-D07T, E-D14T, E-D31T–E-D36T, E-F18T, E-M01T, E-M06T, E-M07T, E-C02T, E-R07T | List left, detail right, chosen row marked, first item chosen by default, header over the page edge; single-column boards (E-D12aT, E-M01dT) stay single |
| ☐ | 8 | Mi agenda: next class on top | E-I01, E-I01T, E-D25, E-D25T | Next-class main card first («Ver la lista», no pill, no initials), «Esta semana» under it, both in every agenda (also the administrator's view-as) |
| ☐ | 9 | Skeletons while loading | Every L board; app launch | Shape of the screen in rosa tones; the breathing logo only at app launch |
| ☐ | 10 | Destructive outline | Cerrar sesión, Cerrar mi cuenta, Retirar solicitud, Rechazar, Confirmar rechazo, Rechazar y avisar, Cancelar reserva, Cancelar clase/evaluación, Sí, cancelar clase, Sí, cancelar registro, Borrar | White fill, `#A04640` border and label; never solid |

## C. Option-3 wording that replaces the code (decision 6)

| ✓ | Board | Expected (option 3) | Old code text that must be gone |
|---|---|---|---|
| ☐ | C03, 03T Reservar | «7 lugares», «1 lugar», «Llena» | «4 de 12», «Quedan 2 lugares», «Lleno» |
| ☐ | C02, 02T Inicio | Ring «35 de 36» | «35» with «restantes» and no total |
| ☐ | C02, 02T Inicio | «En 3 días» tag and «Ver mi reserva» link on the card | Whole card to Mis reservas, «5 de 8 libres» |
| ☐ | C02, C05 and tablet | No other clients' initials | Up to five initials |
| ☐ | C02p Inicio | «Promoción · 1 de 3», no «Ver más» | Carousel with dots |
| ☐ | C05, 05T Mis reservas | «Cancelas gratis hasta…» on the next booking | Only in the class detail |
| ☐ | C05, 05T Mis reservas | «Reservar otra clase» ends the list | Only in the empty state as «Reservar una clase» |
| ☐ | C05, 05T Mis reservas | Later bookings open their detail with a chevron | «Cancelar reserva» / «Reprogramar» links on each row |
| ☐ | C18, 18T Perfil | Plan card with ring under the identity | «Plan actual» row with «Activo» in «Tu plan» |
| ☐ | C18 Perfil | «3 sin leer» as a tag | Bold text |
| ☐ | 02T Inicio tablet | «Tus próximas clases» list | Button, promotions and shortcuts |
| ☐ | 05T Mis reservas tablet | Próximas and Historial side by side, no selector | «Próximas / Historial» selector |
| ☐ | C05, 05T Mis reservas | «Después» label over later bookings | No label |
| ☐ | 05T tablet Historial column | «Asististe», «Cancelada», «Ver todo el historial» (opens 07T) | History as the selector's other option |
| ☐ | 03T Reservar tablet | «1 lugar» in the list and in the detail | «1 de 8 libres» in the detail |
| ☐ | E-D02a, E-D02aT | «Por revisar» with «3 pagos» over the list | No label |
| ☐ | E-I01, E-I01T | Places «8 de 8», «3 de 8» (kept for staff) | — |
| ☐ | E-I01 | «Ver la lista» link on the card | Whole card opens the list |
| ☐ | E-I06 | Title «Asistencia», back «Agenda» | No title |
| ☐ | E-D01 Hoy | «Revisar» link on the total card | Whole card is the button |
| ☐ | Staff tablet | List and detail side by side | Stretched phone view or centred 560 |

## D. Cross-cutting checks (system, 36 rules, nine questions)

Each is checked on every tier-1 screenshot; a failure is one finding per screen, not per rule.

| ✓ | Check | Rules | How |
|---|---|---|---|
| ☐ | Ground rosa 50 `#FEF6F2` with the two blobs and the branch top right; no Rubor header band | system | Screenshot vs `SYS-rediseno-1` |
| ☐ | Header: serif title top left; back as a 36 pt white disc with the previous screen's name; bell (and avatar in the client app) only on Inicio | 1 | Every pushed screen |
| ☐ | At most one solid button per screen; the rest outline or link | 2 | Count on every screenshot |
| ☐ | Essential content above the fold; safe areas (island, status bar, home indicator, Android gesture area) | 3, 4, 9 | iPhone and Android |
| ☐ | Tab bar: floating capsule, label on every tab, active tab in a filled disc, fade under it, hidden on detail screens opened over it; 460 pt centred on tablets; Android 56 pt capsule; five tabs for assistant and coordinator with «Para contactar» whole | 5 | Every role |
| ☐ | Only the brand palette plus Destructivo; text AA; icons 3:1; small text only on white/near-white or white on rosa profundo | 6, 7, 8 | Sample colours from screenshots; contrast spec in mobile-core |
| ☐ | One «selected» colour (rosa profundo fill, white text) | 10 | Day strip, options, tabs, list rows on tablet |
| ☐ | State never by colour alone | 11 | Tags and labels |
| ☐ | At most one main card, gradient `#9C6864 → #93615D`, illustration right and faded, never across text | 12, 13 | Every main card |
| ☐ | Lists vertical; the only horizontal strip is promotions | 15 | Inicio, plans |
| ☐ | Row anatomy: thumb or initials disc, main line, detail, state right, chevron when it opens something | 16, 17 | Every list |
| ☐ | Informative notices are a line with an icon, never button-like | 18 | Notices |
| ☐ | Each figure once; plan progress as a ring «N de M» | 19, 20 | Inicio, Mi plan, Perfil |
| ☐ | Time first on anything that is a class or booking | 21 | Rows, cards |
| ☐ | Destructive actions confirm and use the outline (decision 10) | 22 | Every destructive action |
| ☐ | Empty: illustration, sentence, next-step button; error: what happened and how to go on, with retry; loading: skeleton | 23–26 | Tier 3 |
| ☐ | Forms: button at the end of the content, not fixed; field error under the field with icon, no leading «!» | 27 | Every form |
| ☐ | Touch targets ≥ 44 × 44 pt; text ≥ 11 pt; no thin weights | 28, 29 | Inspector / a11y tree; type-scale lint |
| ☐ | Largest text size: rows grow, text wraps, nothing clipped or overlapping (the apps cap at 1.3×: report what the cap hides) | 30 | Batch 12 |
| ☐ | Tablet: two columns where drawn, selection marked, phone notices reused | 31–33 | Tablet boards |
| ☐ | Client never sees another client's initials or data; staff do | 34 | Decision 1 |
| ☐ | «Emma Pilates Studio» in full | 35 | QR notice (E10), invite pages, about |
| ☐ | VoiceOver / TalkBack: every tappable has a role and label; composed values (prices, places) readable | 8, 28 | Maestro hierarchy and an a11y spot check per area |
| ☐ | Fonts: Lora, Work Sans 400/500/600 load on both platforms (no system fallback on Android) | system | Screenshot |
| ☐ | Illustrations sharp at 1× and 3×, from `assets/ill/` | 13 | Main cards, empty states, thumbs |

## E. Error rows E1–E47 (from `redesign-coverage.md`, assigned in the plan)

«Board only» rows need no code change; check that the app matches the board and, where the board is the one that is wrong, propose a follow-up.

| ✓ | # | Row | PR | Expected after the fix |
|---|---|---|---|---|
| ☐ | E1 | «Revisa tu celular» (CP-A-37/38) | 2 | No field error until she types or saves |
| ☐ | E2 | «Crea tu cuenta» server and wait notices | 2 | The form scrolls to the top to show the notice |
| ☐ | E3 | Initials on the next class | 2 | None in the client app (decision 1) |
| ☐ | E4 | `C04h` waitlist closed | 3 | No «Te avisamos si se libera un lugar» once closed; facts say the waitlist state |
| ☐ | E5 | Weekly notice for another week | 3 | Detail says the same line as Reservar («Esa semana…») |
| ☐ | E6 | CP-B-30 notice over the waitlist button | 3 | On `session_has_capacity` the detail reloads and offers «Reservar» |
| ☐ | E7 | CP-B-64 «Otras clases de hoy» | 3 | Title follows the booking's day |
| ☐ | E8 | CP-B-55 «1 clase desde noviembre» | 3 (note) | Code text kept; note only |
| ☐ | E9 | «1 clases presenciales» | 4 | «1 clase presencial» |
| ☐ | E10 | «Emma Pilates» in the QR notice | 4 | «Emma Pilates Studio» |
| ☐ | E11 | Invalid NIT field not marked | 4 | Field marked «Revisa el NIT o CI.» |
| ☐ | E12 | `C05c2` cancel without busy | 3 | Button spins, «Volver» blocked while in flight |
| ☐ | E13 | CP-C-47/59 «Tu plan vence el…» | 4 (check) | Reachable only via `whyOff`; no stale reason |
| ☐ | E14 | CP-C-45 error vanishes | 4 | Error stays as a toast after the reload |
| ☐ | E15 | `C11c3` no spinner | 4 | Busy indicator on «Preparando…» |
| ☐ | E16 | Old `C01b2` board | board only | `C01b2c` separate; app never shows both |
| ☐ | E17 | CP-D-4 «Cuesta Bs 100 con tu plan» without a plan | 4 | No «con tu plan» without a plan |
| ☐ | E18 | CP-D-14 old server | none | — |
| ☐ | E19 | Old `C13h`, `C13f` boards | board only | App offers neither |
| ☐ | E20 | Empty «Cambiar contraseña» | 2 | «Escribe tu contraseña actual.» and «Repite la contraseña nueva.», no English zod text (client and staff) |
| ☐ | E21 | Email change failure looks like success | 2 | Error style with icon |
| ☐ | E22 | CT-A-4 feedback on tablet | 2 (board) | Centred 560 column as the board |
| ☐ | E23 | «Cancelas gratis hasta…» on the hero | 3 | On `NextBookingHero`, class time minus 2 h 30 |
| ☐ | E24 | 3 vs 4 classes this week | 2 | One source; Inicio, Reservar and Detalle agree |
| ☐ | E25 | `C19` sample text | board only | — |
| ☐ | E26 | CT-A-17 home without next class | 2 | As 02T |
| ☐ | E27 | CT-A-24 evaluation without offer | none | Error state as drawn |
| ☐ | E28 | Face ID says «iPhone» on an iPad | 1 | «iPad» on the iPad (client and staff profile) |
| ☐ | E29 | `E-I01` «Ver la lista» | board only → added | Link present |
| ☐ | E30 | `E-I05a` no header | 5 | «‹ Agenda» on the failed list |
| ☐ | E31 | `E-A04c` error without icon | 2 | Error with the alert icon |
| ☐ | E32 | Empty states without next step | 5/6 (board) | As the board |
| ☐ | E33 | Bs 0 vs Bs 0,00 | 5 | One format in the cash close |
| ☐ | E34 | «Sí hay efectivo» one way | 5 (owner: A) | «No hay efectivo» link returns to closing at zero |
| ☐ | E35 | «Celular incompleto» with no phone | 6 | Says there is no phone |
| ☐ | E36 | «0 clases disponibles» | 6 | No zero-count notice for a client without a plan |
| ☐ | E37 | «Se descuenta…» after a refusal | 6 | Gone under the refusal |
| ☐ | E38 | Duplicate email as missing data | 6 | Field error, not «Falta 1 dato» |
| ☐ | E39 | Invoice after the payment changed | 7 | Error stays visible after reload |
| ☐ | E40 | Payout QR row without chevron | 7 | Chevron; «sin subir» reachable |
| ☐ | E41 | «¿Cuánto le pagas?» hidden | 7 | Visible label |
| ☐ | E42 | QR back says «Perfil» | 7 | «Mis pagos» when opened from there |
| ☐ | E43 | «En curso · puede cambiar» | 7 | Dead text removed or reachable as the board |
| ☐ | E44 | Missing period after the quote | 7 | «…». Sube…» |
| ☐ | E45 | «amigas» vs «clientas» | 7 | «clientas» in the staff referral sheet |
| ☐ | E46 | ET-A-39 inventory text | 7 (board) | Tiles in two rows of two |
| ☐ | E47 | `E-D01` «Revisar» link | 7 | Link on the total card |

## F. Regression journeys (nothing broken)

Run the committed Maestro suites of both apps (`apps/client-mobile/.maestro/config.yaml`, `apps/staff-mobile/.maestro/config.yaml`) on the iPhone and Android, and the tablet-relevant ones on the iPad. Each must pass as on `main` before the redesign; a failure caused by a changed label is a test finding, a failure caused by behaviour is a bug.

| ✓ | Journey | Client | Staff |
|---|---|---|---|
| ☐ | Sign-in, errors, recovery, Face ID switch, sign-out | login-errors-and-recovery | every role's login |
| ☐ | Book, cancel, waitlist, reschedule | book-and-cancel-class, waitlist-join-and-leave, reschedule-booking | assistant-cash-payment-and-booking |
| ☐ | Buy a plan, transfer, rejected and expired QR | purchase-plan-transfer, fix227-expired-qr, campaign-extra-class | administrator-review-payments, fix003-*, fix227-* |
| ☐ | Evaluations | evaluation-book-and-cancel, evaluation-no-plan, evaluation-paid-qr | nutritionist-availability |
| ☐ | Profile, photo, phone, email change, close account, feedback, referral | profile-*, email-change, close-account, send-feedback, referral-code-edit | staff-profile-photo, send-feedback, trainer-referral-code |
| ☐ | Inicio, plan and notifications | home-plan-and-notifications, launch-banner | trainer-agenda-and-inbox, assistant-today |
| ☐ | Staff work | — | trainer-attendance, assistant-cash-close, assistant-client-search, *-create-client, coordinator-client-search, administrator-*, fix006-late-freeze, staff-payout-qr, trainer-my-pay |
| ☐ | Role routing: each role lands on its own tabs and cannot reach another role's screens | — | all six roles |
| ☐ | Deep links and push taps open the right screen (notification → invoice 17Tc, freeze, payment) | ☐ | ☐ |
| ☐ | Rotation on the iPad (portrait ↔ landscape keeps the selection; 03T horizontal) | ☐ | ☐ |
| ☐ | Offline banner and recovery | ☐ | ☐ |

## G. Board by board

Generated from the four coverage tables; one row per board, in walk order per area. Tick «Apple» (iPhone for phone boards, iPad for tablet boards) and «Android» (phone or tablet) when the pair is captured, and put the finding id from the report in the last column.

## Client app · phone (479 boards)

Boards in `design/client/phone/`. Devices: iPhone 16 Pro · Android phone.


### C01 Access: sign-in, sign-up, verify, recover · PR 2 · 50 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C01-iniciar-sesion` | Iniciar sesión · datos escritos | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01a-iniciar-sesion-campos-por-revisar` | Iniciar sesión · campos por revisar | CP-A-5 | W | ☐ | ☐ | |
| ☐ | 2 | `C01c2-correo-ya-confirmado` | Iniciar sesión · el correo ya estaba confirmado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01e-iniciar-sesion-error` | Iniciar sesión · correo o contraseña incorrectos | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01e2-iniciar-sesion-correo-sin-confirmar` | Iniciar sesión · correo sin confirmar | — | W | ☐ | ☐ | |
| ☐ | 3 | `C01f-iniciar-sesion-face-id` | Iniciar sesión · apertura con Face ID (solo el logo y el aviso del sistema) | CP-A-1 | N | ☐ | ☐ | |
| ☐ | 2 | `C01h-iniciar-sesion-hoja-con-logo` | Iniciar sesión | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01n-iniciar-sesion-cuenta-cerrada` | Iniciar sesión · aviso de cuenta cerrada | — | W | ☐ | ☐ | |
| ☐ | 3 | `C01t-iniciar-sesion-demasiados-intentos` | Iniciar sesión · demasiados intentos | — | X | ☐ | ☐ | |
| ☐ | 1 | `C01b-registrate` | Crea tu cuenta | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01b2-registrate-errores` | Crea tu cuenta · datos por revisar | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01b2a-registrate-todos-los-errores` | Crea tu cuenta · todos los datos por revisar (inicio del formulario) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01b2b-registrate-todos-los-errores-final` | Crea tu cuenta · todos los datos por revisar (final del formulario) | CP-A-8 | W | ☐ | ☐ | |
| ☐ | 3 | `C01b2c-registrate-codigo-rechazado` | Crea tu cuenta · el servidor rechaza el código | — | X | ☐ | ☐ | |
| ☐ | 2 | `C01b2d-registrate-contrasenas-no-coinciden` | Crea tu cuenta · las contraseñas no coinciden | CP-A-9 | W | ☐ | ☐ | |
| ☐ | 2 | `C01b2e-registrate-celular-no-valido` | Crea tu cuenta · el celular no es de Bolivia | CP-A-10 | W | ☐ | ☐ | |
| ☐ | 3 | `C01b2f-registrate-error-del-servidor` | Crea tu cuenta · no pudimos crear la cuenta | CP-A-11 | X | ☐ | ☐ | |
| ☐ | 3 | `C01b2g-registrate-demasiadas-solicitudes` | Crea tu cuenta · demasiadas solicitudes (aviso de espera) | — | X | ☐ | ☐ | |
| ☐ | 3 | `C01b2h-registrate-demasiadas-solicitudes-final` | Crea tu cuenta · demasiadas solicitudes («Crear cuenta» desactivado) | CP-A-12 | X | ☐ | ☐ | |
| ☐ | 3 | `C01b3-registrate-teclado` | Crea tu cuenta · teclado abierto en el código | — | N | ☐ | ☐ | |
| ☐ | 3 | `C01b4-registrate-teclado-final` | Crea tu cuenta · teclado abierto, al final | — | N | ☐ | ☐ | |
| ☐ | 2 | `C01b5-registrate-codigo-de-una-amiga` | Crea tu cuenta · código válido de una amiga | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01b5b-registrate-codigo-de-una-instructora` | Crea tu cuenta · código válido de una instructora | CP-A-13 | W | ☐ | ☐ | |
| ☐ | 2 | `C01b6-registrate-codigo-no-existe` | Crea tu cuenta · código que no existe | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01b8-codigo-copiado-de-una-amiga` | Crea tu cuenta · «¿Te invitó Lucía?» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01b8b-codigo-copiado-de-una-instructora` | Crea tu cuenta · «¿Te invitó Daniela?» (código de una instructora) | CP-A-14 | W | ☐ | ☐ | |
| ☐ | 2 | `C01b9-registrate-elige-el-pais` | Crea tu cuenta · hoja «Elige el país» | CP-A-15 | W | ☐ | ☐ | |
| ☐ | 1 | `C01c-revisa-tu-correo` | Revisa tu correo (registro) · en reposo | CP-A-16 | W | ☐ | ☐ | |
| ☐ | 1 | `C01c3-revisa-tu-correo-rebotado` | Revisa tu correo · el correo rebotó | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01c4-revisa-tu-correo-reenviado` | Revisa tu correo · después de reenviar | CP-A-17 | W | ☐ | ☐ | |
| ☐ | 2 | `C01c5-revisa-tu-correo-espera` | Revisa tu correo · espera para reenviar | CP-A-18 | W | ☐ | ☐ | |
| ☐ | 3 | `C01c6-revisa-tu-correo-error-al-reenviar` | Revisa tu correo · no pudimos reenviar | — | X | ☐ | ☐ | |
| ☐ | 3 | `C01c7-revisa-tu-correo-error-al-cancelar` | Revisa tu correo · no pudimos cancelar el registro | CP-A-19 | X | ☐ | ☐ | |
| ☐ | 1 | `C01k-correo-verificado` | Correo verificado (enlace) | — | W | ☐ | ☐ | |
| ☐ | 1 | `C01k0-verificando-correo` | Verificar enlace · cargando | CP-A-23 | L | ☐ | ☐ | |
| ☐ | 2 | `C01k2-no-pudimos-verificar-enlace` | Verificar enlace · falló la conexión | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01k3-enlace-ya-utilizado` | Verificar enlace · enlace ya utilizado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C01k4-enlace-no-valido` | Verificar enlace · enlace vencido en el primer uso | CP-A-24 | W | ☐ | ☐ | |
| ☐ | 1 | `C01m-cambiar-correo` | Cambiar correo (registro) | — | W | ☐ | ☐ | |
| ☐ | 1 | `C01m2-cambiar-correo-no-valido` | Cambiar correo · correo no válido | CP-A-20 | W | ☐ | ☐ | |
| ☐ | 3 | `C01m3-cambiar-correo-error-del-servidor` | Cambiar correo · no pudimos cambiarlo | CP-A-21 | X | ☐ | ☐ | |
| ☐ | 3 | `C01m4-cambiar-correo-demasiadas-solicitudes` | Cambiar correo · demasiadas solicitudes | CP-A-22 | X | ☐ | ☐ | |
| ☐ | 1 | `C01o-revisa-tu-correo-opciones` | Hoja «Opciones» | — | W | ☐ | ☐ | |
| ☐ | 1 | `C01q-face-id-primer-inicio` | Primer inicio · solo la oferta de Face ID | — | N | ☐ | ☐ | |
| ☐ | 1 | `C01r-guardar-contrasena-sin-biometria` | Excepción · Android sin huella: guardar contraseña | — | N | ☐ | ☐ | |
| ☐ | 1 | `C01v-registro-vencio` | El registro venció | — | W | ☐ | ☐ | |
| ☐ | 1 | `C01w-bienvenida-biometrica` | Bienvenida con Face ID | CP-A-2 | N | ☐ | ☐ | |
| ☐ | 3 | `C01w3-bienvenida-biometrica-error` | Bienvenida con Face ID · no pudimos entrar | CP-A-4 | X | ☐ | ☐ | |
| ☐ | 1 | `C01w2-bienvenida-biometrica-android` | Bienvenida con huella (Android) | CP-A-3 | N | ☐ | ☐ | |
| ☐ | 1 | `C01x-cancelar-registro` | Hoja «¿Cancelar tu registro?» | — | W | ☐ | ☐ | |

### C02 Inicio · PR 2 · 28 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C02-inicio-con-plan` | Inicio con plan y próxima clase | — | W | ☐ | ☐ | |
| ☐ | 1 | `C02b-inicio-sin-plan` | Inicio sin plan · accesos sin candado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02b2-inicio-sin-plan-evaluacion-reservada` | Inicio sin plan · evaluación ya reservada | CP-A-33 | W | ☐ | ☐ | |
| ☐ | 1 | `C02c-inicio-pago-en-revision` | Inicio · pago en revisión (sin plan) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02c2-inicio-renovacion-en-revision` | Inicio · renovación en revisión (con plan) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02d-inicio-pago-rechazado` | Inicio · pago rechazado (sin plan) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02d2-inicio-renovacion-rechazada` | Inicio · renovación rechazada (con plan) | — | W | ☐ | ☐ | |
| ☐ | 3 | `C02d3-inicio-pago-rechazado-error` | Inicio · pago rechazado · no se pudo iniciar el nuevo pago | CP-A-34 | X | ☐ | ☐ | |
| ☐ | 2 | `C02e-inicio-plan-por-vencer` | Inicio · plan por vencer | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02f-inicio-clase-de-invitada` | Inicio · clase gratis de invitada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02f2-inicio-clase-de-invitada-usada` | Inicio · clase de invitada usada, sin plan | CP-A-30 | W | ☐ | ☐ | |
| ☐ | 2 | `C02f3-inicio-invitada-con-plan-por-empezar` | Inicio · clase de invitada usada y plan por empezar | CP-A-31 | W | ☐ | ☐ | |
| ☐ | 2 | `C02g-inicio-plan-congelado` | Inicio · plan congelado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02h-inicio-agrega-tu-celular` | Inicio · hoja «Agrega tu celular» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C02h2-inicio-revisa-tu-celular` | Inicio · hoja «Revisa tu celular» · el número guardado no es un celular | CP-A-37 | W | ☐ | ☐ | |
| ☐ | 3 | `C02h3-inicio-celular-error-al-guardar` | Inicio · hoja «Agrega tu celular» · no se pudo guardar | CP-A-38 | X | ☐ | ☐ | |
| ☐ | 2 | `C02h4-inicio-celular-guardado` | Inicio · aviso «Celular guardado» | CP-A-39 | W | ☐ | ☐ | |
| ☐ | 3 | `C02i-inicio-cargando-error` | Inicio · cargando | — | L | ☐ | ☐ | |
| ☐ | 3 | `C02i2-inicio-error` | Inicio · error al cargar | — | X | ☐ | ☐ | |
| ☐ | 3 | `C02i3-inicio-sin-conexion` | Inicio · sin conexión, con lo último guardado | — | X | ☐ | ☐ | |
| ☐ | 2 | `C02j-inicio-codigo-no-activo` | Inicio · el código de la amiga no está activo | — | W | ☐ | ☐ | |
| ☐ | 3 | `C02k-inicio-oferta-de-huella` | Inicio · hoja que ofrece la huella (Android) | CP-A-6 | N | ☐ | ☐ | |
| ☐ | 3 | `C02l-inicio-biometria-activada` | Inicio · aviso «entras con Face ID» (en Android dice «con tu huella») | CP-A-7 | N | ☐ | ☐ | |
| ☐ | 2 | `C02m-inicio-semana-usada` | Inicio · clases de la semana ya usadas | CP-A-32 | W | ☐ | ☐ | |
| ☐ | 3 | `C02p2-inicio-promociones-cargando` | Inicio · promociones cargando | CP-A-35 | L | ☐ | ☐ | |
| ☐ | 1 | `C02p-inicio-con-promociones` | Inicio con promociones | — | W | ☐ | ☐ | |
| ☐ | 1 | `C02s-inicio-con-plan-abajo` | Inicio con plan, sin promoción · hasta abajo | CP-A-36 | W | ☐ | ☐ | |
| ☐ | 1 | `C02z-recuperacion-algo-salio-mal` | Cualquier pestaña · «Algo salió mal» | CP-A-45 | W | ☐ | ☐ | |

### C03–C07 Booking: Reservar, class detail, Mis reservas, Reprogramar, history · PR 3 · 111 boards

Sign in as: lucia@ (active plan, bookings); valeria@; a full class seeded.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C03-reservar` | Reservar | — | W | ☐ | ☐ | |
| ☐ | 3 | `C03a-reservar-cargando-error` | Reservar · cargando | — | L | ☐ | ☐ | |
| ☐ | 3 | `C03a2-reservar-error` | Reservar · error al cargar | — | X | ☐ | ☐ | |
| ☐ | 2 | `C03b-reservar-filtro-vacio` | Reservar · filtro sin clases | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03c-reservar-dia-vacio` | Reservar · día sin clases | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03d-reservar-otra-fecha` | Reservar · hoja «Elige otra fecha» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03e-reservar-sucursal` | Reservar · elegir sucursal | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03f-reservar-aviso-semanal` | Reservar · aviso semanal: queda una clase esta semana | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03f2-reservar-aviso-semana-usada` | Reservar · aviso semanal: ya usó las clases de esta semana | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03f3-reservar-aviso-esa-semana-una-clase` | Reservar · aviso semanal: queda una clase esa semana | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03f4-reservar-aviso-esa-semana-usada` | Reservar · aviso semanal: ya usó las clases de esa semana | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03g-reservar-dia-congelado` | Reservar · día con plan congelado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C03h-reservar-pocos-lugares` | Reservar · siete días sin «Otra» y filas con pocos lugares | CP-B-4, CP-B-11 | W | ☐ | ☐ | |
| ☐ | 2 | `C03i-reservar-una-sola-sucursal` | Reservar · estudio con una sola sucursal | CP-B-1 | W | ☐ | ☐ | |
| ☐ | 2 | `C03j-reservar-leyenda-de-congelamiento` | Reservar · días congelados en la tira, con su leyenda | CP-B-2 | W | ☐ | ☐ | |
| ☐ | 2 | `C03k-reservar-otra-fecha-elegida` | Reservar · día elegido en «Elige otra fecha» | CP-B-3 | W | ☐ | ☐ | |
| ☐ | 2 | `C03l-reservar-filtro-vacio-hoy` | Reservar · filtro sin clases hoy | CP-B-5 | W | ☐ | ☐ | |
| ☐ | 2 | `C03m-reservar-filtro-vacio-sin-otro-dia` | Reservar · filtro sin clases y ningún otro día lo tiene | CP-B-6 | W | ☐ | ☐ | |
| ☐ | 2 | `C03n-reservar-hoy-sin-clases` | Reservar · hoy sin clases | CP-B-7 | W | ☐ | ☐ | |
| ☐ | 2 | `C03o-reservar-ultimo-dia-sin-clases` | Reservar · último día del plazo sin clases | CP-B-8 | W | ☐ | ☐ | |
| ☐ | 2 | `C03p-reservar-congelado-sin-dia-de-vuelta` | Reservar · día congelado sin día de vuelta en el plazo | CP-B-9 | W | ☐ | ☐ | |
| ☐ | 2 | `C03q-reservar-sin-aviso-semanal` | Reservar · sin aviso de la semana | CP-B-10 | W | ☐ | ☐ | |
| ☐ | 1 | `C04-detalle-clase` | Detalle de clase · puede reservar | — | W | ☐ | ☐ | |
| ☐ | 1 | `C04a-detalle-cargando-error` | Detalle · cargando | — | L | ☐ | ☐ | |
| ☐ | 3 | `C04a2-detalle-error` | Detalle · error al cargar | — | X | ☐ | ☐ | |
| ☐ | 2 | `C04b-detalle-clase-llena` | Detalle · clase llena, lista de espera | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04b2-detalle-uniendose-a-la-lista` | Detalle · uniéndose a la lista de espera | CP-B-22 | W | ☐ | ☐ | |
| ☐ | 2 | `C04b3-detalle-llena-se-libero-un-lugar` | Detalle · clase llena, se liberó un lugar antes de unirse | CP-B-30 | W | ☐ | ☐ | |
| ☐ | 2 | `C04b4-detalle-llena-error-al-unirse` | Detalle · clase llena, falló al unirse a la lista | CP-B-31 | W | ☐ | ☐ | |
| ☐ | 2 | `C04c-detalle-sin-plan` | Detalle · sin plan | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04d-detalle-sin-clases` | Detalle · sin clases en el plan | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04e-detalle-pago-en-revision` | Detalle · pago en revisión | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04f-detalle-pago-rechazado` | Detalle · pago rechazado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04f2-detalle-pago-rechazado-preparando` | Detalle · pago rechazado, preparando un nuevo pago | CP-B-38 | W | ☐ | ☐ | |
| ☐ | 3 | `C04f3-detalle-pago-rechazado-error` | Detalle · pago rechazado, no se pudo iniciar el nuevo pago | CP-B-39 | X | ☐ | ☐ | |
| ☐ | 2 | `C04g-detalle-en-lista-de-espera` | Detalle · ya en la lista de espera | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04h-detalle-lista-cerrada` | Detalle · lista de espera cerrada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04i-detalle-comprobando-pago` | Detalle · comprobando el pago | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04j-detalle-dia-congelado` | Detalle · plan congelado ese día | — | W | ☐ | ☐ | |
| ☐ | 3 | `C04k-detalle-error-al-reservar` | Detalle · error al reservar | — | X | ☐ | ☐ | |
| ☐ | 2 | `C04k2-detalle-plan-aun-no-empieza` | Detalle · el plan aún no empieza (con fecha) | CP-B-23 | W | ☐ | ☐ | |
| ☐ | 2 | `C04k3-detalle-plan-aun-no-empieza-sin-fecha` | Detalle · el plan aún no empieza (sin fecha) | CP-B-24 | W | ☐ | ☐ | |
| ☐ | 2 | `C04k4-detalle-rechazo-plan-congelado` | Detalle · rechazo por plan congelado (con fecha) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04k4b-detalle-rechazo-plan-congelado-sin-fecha` | Detalle · rechazo por plan congelado (sin fecha) | CP-B-25 | W | ☐ | ☐ | |
| ☐ | 2 | `C04k5-detalle-invitada-ultimo-lugar` | Detalle · una invitada no toma el último lugar | CP-B-26 | W | ☐ | ☐ | |
| ☐ | 2 | `C04k6-detalle-pase-de-invitada-usado` | Detalle · el pase de invitada ya se usó | CP-B-27 | W | ☐ | ☐ | |
| ☐ | 2 | `C04k7-detalle-ya-tienes-reserva-en-esta-clase` | Detalle · ya tenía una reserva en esta clase | CP-B-28 | W | ☐ | ☐ | |
| ☐ | 2 | `C04k8-detalle-ya-no-quedan-clases` | Detalle · ya no quedan clases en el plan | CP-B-29 | W | ☐ | ☐ | |
| ☐ | 2 | `C04l-detalle-ultimo-lugar` | Detalle · un lugar libre | CP-B-12 | W | ☐ | ☐ | |
| ☐ | 2 | `C04m-detalle-instructor` | Detalle · instructor hombre | CP-B-13 | W | ☐ | ☐ | |
| ☐ | 2 | `C04n-detalle-permiso-notificaciones` | Detalle · hoja de notificaciones tras unirse a la lista de espera | CP-B-32 | W | ☐ | ☐ | |
| ☐ | 2 | `C04o-detalle-sin-descripcion` | Detalle · tipo de clase sin descripción | CP-B-14 | W | ☐ | ☐ | |
| ☐ | 2 | `C04p-detalle-ya-reservada` | Detalle · ya reservaste esta clase | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04p2-detalle-reservada-plazo-manana` | Detalle · ya reservada, el plazo vence mañana | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04p2b-detalle-reservada-plazo-hoy` | Detalle · ya reservada, el plazo vence hoy | CP-B-33 | W | ☐ | ☐ | |
| ☐ | 2 | `C04p3-detalle-reservada-sin-cancelacion-gratis` | Detalle · ya reservada, dentro del plazo de cancelación | CP-B-34 | W | ☐ | ☐ | |
| ☐ | 2 | `C04p4-detalle-reservada-hoja-de-cancelacion` | Detalle · ya reservada, hoja «¿Cancelar esta reserva?» | CP-B-35 | W | ☐ | ☐ | |
| ☐ | 2 | `C04p5-detalle-reservada-cancelando` | Detalle · ya reservada, cancelando | CP-B-36 | W | ☐ | ☐ | |
| ☐ | 2 | `C04p6-detalle-reservada-ya-no-se-puede-cancelar` | Detalle · ya reservada, la cancelación fue rechazada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04p7-detalle-reservada-error-al-cancelar` | Detalle · ya reservada, falló la cancelación | CP-B-37 | W | ☐ | ☐ | |
| ☐ | 2 | `C04q-detalle-otra-reserva-a-esa-hora` | Detalle · otra reserva a esa hora | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04r-detalle-clases-de-la-semana-usadas` | Detalle · ya usaste tus clases de la semana | — | W | ☐ | ☐ | |
| ☐ | 2 | `C04s-detalle-cancelacion-gratis-vencida` | Detalle · cancelación gratis ya vencida | CP-B-15 | W | ☐ | ☐ | |
| ☐ | 2 | `C04t-detalle-ultima-clase-del-plan` | Detalle · última clase del plan | CP-B-16 | W | ☐ | ☐ | |
| ☐ | 2 | `C04u-detalle-clase-de-invitada` | Detalle · clase gratis de invitada | CP-B-17 | W | ☐ | ☐ | |
| ☐ | 2 | `C04v-detalle-solo-clases-extra` | Detalle · cubierta solo por clases extra | CP-B-18 | W | ☐ | ☐ | |
| ☐ | 2 | `C04w-detalle-semana-agotada-con-clase-extra` | Detalle · semana agotada con una clase extra | CP-B-19 | W | ☐ | ☐ | |
| ☐ | 2 | `C04x-detalle-queda-una-clase-esta-semana` | Detalle · queda una clase esta semana | CP-B-20 | W | ☐ | ☐ | |
| ☐ | 2 | `C04y-detalle-reservando` | Detalle · reservando | CP-B-21 | W | ☐ | ☐ | |
| ☐ | 1 | `C05-mis-reservas` | Mis reservas | — | W | ☐ | ☐ | |
| ☐ | 3 | `C05a-mis-reservas-cargando-error` | Mis reservas · cargando | — | L | ☐ | ☐ | |
| ☐ | 3 | `C05a2-mis-reservas-error` | Mis reservas · error al cargar | — | X | ☐ | ☐ | |
| ☐ | 2 | `C05b-mis-reservas-vacio` | Mis reservas · vacío | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05g-mis-reservas-avisos` | Mis reservas · aviso «Reserva confirmada», con las clases que quedan | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05g2-mis-reservas-aviso-clase-cambiada` | Mis reservas · aviso «Clase cambiada» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05g3-mis-reservas-aviso-reserva-cancelada` | Mis reservas · aviso «Reserva cancelada», con las clases que quedan | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05g4-mis-reservas-aviso-saliste-de-la-lista` | Mis reservas · aviso «Saliste de la lista de espera» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05g5-mis-reservas-aviso-confirmada-sin-plan-conocido` | Mis reservas · aviso «Reserva confirmada», suscripción desconocida | CP-B-48 | W | ☐ | ☐ | |
| ☐ | 2 | `C05g6-mis-reservas-aviso-cancelada-de-invitada` | Mis reservas · aviso «Reserva cancelada» de una clase de invitada | CP-B-49 | W | ☐ | ☐ | |
| ☐ | 2 | `C05g7-mis-reservas-aviso-cancelada-sin-cantidad` | Mis reservas · aviso «Reserva cancelada», cantidad desconocida | CP-B-50 | W | ☐ | ☐ | |
| ☐ | 2 | `C05g8-mis-reservas-aviso-cancelada-queda-una` | Mis reservas · aviso «Reserva cancelada», queda una clase | CP-B-51 | W | ☐ | ☐ | |
| ☐ | 3 | `C05i-mis-reservas-dentro-de-la-ventana` | Mis reservas · dentro de la ventana de cancelación y error · «Próxima · hoy» | — | X | ☐ | ☐ | |
| ☐ | 2 | `C05j-mis-reservas-clase-gratis-usada` | Mis reservas · clase gratis reservada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05k-mis-reservas-plazo-desconocido` | Mis reservas · plazo de cancelación aún desconocido, sin acción · «Próxima · mañana» | CP-B-40 | W | ☐ | ☐ | |
| ☐ | 2 | `C05l-mis-reservas-solo-lista-de-espera` | Mis reservas · solo un lugar en lista de espera | CP-B-41 | W | ☐ | ☐ | |
| ☐ | 2 | `C05l2-mis-reservas-con-lista-de-espera` | Mis reservas · una reserva y un lugar en lista de espera | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05m-mis-reservas-ultimo-lugar` | Mis reservas · próxima clase con «1 lugar» · «Próxima · mar 1» | CP-B-43 | W | ☐ | ☐ | |
| ☐ | 2 | `C05m2-mis-reservas-clase-llena` | Mis reservas · próxima clase llena («Llena») | CP-B-42 | W | ☐ | ☐ | |
| ☐ | 3 | `C05o-mis-reservas-error-al-cancelar` | Mis reservas · no se pudo cancelar | CP-B-45 | X | ☐ | ☐ | |
| ☐ | 3 | `C05o2-mis-reservas-error-al-salir-de-la-lista` | Mis reservas · no se pudo salir de la lista de espera | CP-B-46 | X | ☐ | ☐ | |
| ☐ | 1 | `C05c-cancelar-reserva` | Hoja «¿Cancelar esta reserva?» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C05c2-cancelar-reserva-en-curso` | Hoja «¿Cancelar esta reserva?» · cancelando: se ve igual que C05c mientras la solicitud está en curso | CP-B-47 | W | ☐ | ☐ | |
| ☐ | 1 | `C05d-historial` | Historial | — | W | ☐ | ☐ | |
| ☐ | 3 | `C05d2-historial-cargando` | Historial · cargando | CP-B-52 | L | ☐ | ☐ | |
| ☐ | 3 | `C05d3-historial-error` | Historial · error al cargar | CP-B-53 | X | ☐ | ☐ | |
| ☐ | 2 | `C05d5-historial-una-clase` | Historial · una sola clase | CP-B-55 | W | ☐ | ☐ | |
| ☐ | 1 | `C05d4-historial-dos-anos` | Historial que abarca dos años | CP-B-54 | W | ☐ | ☐ | |
| ☐ | 1 | `C05e-historial-vacio` | Historial vacío | — | W | ☐ | ☐ | |
| ☐ | 1 | `C05f-salir-de-la-lista` | Hoja «¿Salir de la lista de espera?» | — | W | ☐ | ☐ | |
| ☐ | 1 | `C06-reprogramar` | Reprogramar · clase elegida | — | W | ☐ | ☐ | |
| ☐ | 2 | `C06b-reprogramar-sin-opciones` | Reprogramar · sin otras clases | — | W | ☐ | ☐ | |
| ☐ | 3 | `C06c-reprogramar-cargando` | Reprogramar · cargando las otras clases | CP-B-56 | L | ☐ | ☐ | |
| ☐ | 3 | `C06d-reprogramar-error` | Reprogramar · error al cargar | CP-B-57 | X | ☐ | ☐ | |
| ☐ | 2 | `C06e-reprogramar-confirmando` | Reprogramar · confirmando el cambio | CP-B-58 | W | ☐ | ☐ | |
| ☐ | 2 | `C06f-reprogramar-fuera-del-plazo` | Reprogramar · rechazo: fuera de la ventana de cancelación | CP-B-59 | W | ☐ | ☐ | |
| ☐ | 2 | `C06g-reprogramar-clase-no-disponible` | Reprogramar · rechazo: la clase no está disponible | CP-B-60 | W | ☐ | ☐ | |
| ☐ | 2 | `C06h-reprogramar-clase-llena` | Reprogramar · rechazo: la clase se llenó | CP-B-61 | W | ☐ | ☐ | |
| ☐ | 2 | `C06i-reprogramar-otra-reserva-a-esa-hora` | Reprogramar · rechazo: otra reserva a esa hora | CP-B-62 | W | ☐ | ☐ | |
| ☐ | 3 | `C06j-reprogramar-error-generico` | Reprogramar · no se pudo reprogramar | CP-B-63 | X | ☐ | ☐ | |
| ☐ | 2 | `C06k-reprogramar-otro-dia` | Reprogramar · la reserva no es de hoy | CP-B-64 | W | ☐ | ☐ | |
| ☐ | 2 | `C06n-reprogramar-sin-elegir` | Reprogramar · sin elegir todavía | — | W | ☐ | ☐ | |

### C08–C12 Plans, payment, Mi plan, freeze · PR 4 · 103 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C08-elige-tu-plan` | Elige tu plan | — | W | ☐ | ☐ | |
| ☐ | 2 | `C08b-elige-tu-plan-pocos-lugares` | Elige tu plan · pocos lugares con descuento | — | W | ☐ | ☐ | |
| ☐ | 2 | `C08b2-elige-tu-plan-queda-un-lugar` | Elige tu plan · queda un solo lugar con descuento | CP-C-1 | W | ☐ | ☐ | |
| ☐ | 2 | `C08r-elige-tu-plan-renovar` | Elige tu plan · renovar | — | W | ☐ | ☐ | |
| ☐ | 2 | `C08r2-elige-tu-plan-renovar-sin-descuento` | Elige tu plan · renovar sin descuento | CP-C-2 | W | ☐ | ☐ | |
| ☐ | 3 | `C08x-elige-tu-plan-cargando-vacio-error` | Elige tu plan · cargando | — | L | ☐ | ☐ | |
| ☐ | 2 | `C08x2-elige-tu-plan-sin-planes` | Elige tu plan · sin planes | — | W | ☐ | ☐ | |
| ☐ | 3 | `C08x3-elige-tu-plan-error` | Elige tu plan · error al cargar | — | X | ☐ | ☐ | |
| ☐ | 1 | `C09-detalle-del-plan` | Detalle del plan | — | W | ☐ | ☐ | |
| ☐ | 3 | `C09a-detalle-del-plan-cargando` | Detalle del plan · cargando | CP-C-3 | L | ☐ | ☐ | |
| ☐ | 3 | `C09a2-detalle-del-plan-error` | Detalle del plan · error al cargar | CP-C-4 | X | ☐ | ☐ | |
| ☐ | 2 | `C09e-detalle-del-plan-plan-actual-activo` | Detalle del plan · compra rechazada: el plan actual sigue activo | CP-C-8 | W | ☐ | ☐ | |
| ☐ | 2 | `C09e2-detalle-del-plan-no-disponible` | Detalle del plan · compra rechazada: el plan ya no se vende | CP-C-9 | W | ☐ | ☐ | |
| ☐ | 2 | `C09e3-detalle-del-plan-fecha-no-disponible` | Detalle del plan · compra rechazada: fecha de inicio fuera de rango | CP-C-10 | W | ☐ | ☐ | |
| ☐ | 2 | `C09e4-detalle-del-plan-ya-hay-plan-siguiente` | Detalle del plan · compra rechazada: ya hay un plan siguiente | CP-C-11 | W | ☐ | ☐ | |
| ☐ | 2 | `C09g-detalle-del-plan-clase-reservada` | Detalle del plan · inicio antes de una clase reservada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C09g2-detalle-del-plan-clase-reservada-inicio-valido` | Detalle del plan · clase de invitada reservada, inicio válido | CP-C-7 | W | ☐ | ☐ | |
| ☐ | 3 | `C09g3-detalle-del-plan-error-al-iniciar-el-pago` | Detalle del plan · no se pudo iniciar el pago | — | X | ☐ | ☐ | |
| ☐ | 2 | `C09p-detalle-del-plan-preventa` | Detalle del plan · preventa, con el día de apertura al final de las fechas | CP-C-6 | W | ☐ | ☐ | |
| ☐ | 2 | `C09r-detalle-del-plan-renovacion` | Detalle del plan · renovación | — | W | ☐ | ☐ | |
| ☐ | 2 | `C09s-detalle-del-plan-sin-descuento` | Detalle del plan · plan sin descuento | CP-C-5 | W | ☐ | ☐ | |
| ☐ | 1 | `C10-pago` | Pago por transferencia | — | W | ☐ | ☐ | |
| ☐ | 1 | `C10a-pago-qr-ampliado` | Pago · QR ampliado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10a2-pago-qr-ampliado-guardado` | Pago · QR ampliado y guardado | — | W | ☐ | ☐ | |
| ☐ | 3 | `C10a3-pago-qr-ampliado-no-se-guardo` | Pago · QR ampliado, no se pudo guardar | CP-C-18 | X | ☐ | ☐ | |
| ☐ | 2 | `C10b-pago-con-factura` | Pago · comprobante listo y con factura | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10c-pago-factura-sin-completar` | Pago · hoja «Datos de facturación», falta el nombre | CP-C-27 | W | ☐ | ☐ | |
| ☐ | 2 | `C10d-pago-empieza-otro-dia` | Pago · el plan empieza otro día | CP-C-14 | W | ☐ | ☐ | |
| ☐ | 2 | `C10e-pago-errores` | Pago · no se guardó el QR | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10e2-pago-fallo-la-subida` | Pago · falló la subida del comprobante | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10e3-pago-tipo-de-archivo` | Pago · subida rechazada: tipo de archivo | CP-C-20 | W | ☐ | ☐ | |
| ☐ | 2 | `C10e4-pago-imagen-ilegible` | Pago · subida rechazada: imagen ilegible | CP-C-21 | W | ☐ | ☐ | |
| ☐ | 2 | `C10e5-pago-fallo-el-envio` | Pago · falló el envío del comprobante | CP-C-22 | W | ☐ | ☐ | |
| ☐ | 3 | `C10e6-pago-no-se-guardaron-los-datos` | Pago · «Guardar para próximos pagos» no se pudo guardar | CP-C-23 | X | ☐ | ☐ | |
| ☐ | 3 | `C10l-pago-cargando` | Pago · cargando | CP-C-12 | L | ☐ | ☐ | |
| ☐ | 3 | `C10l2-pago-sin-pago-pendiente` | Pago · sin pago abierto o error al cargar | CP-C-13 | X | ☐ | ☐ | |
| ☐ | 2 | `C10q-pago-qr-cargando` | Pago · el QR todavía carga | CP-C-15 | W | ☐ | ☐ | |
| ☐ | 3 | `C10q2-pago-qr-error` | Pago · no se pudo cargar el QR | CP-C-16 | X | ☐ | ☐ | |
| ☐ | 2 | `C10q3-pago-qr-guardado` | Pago · QR guardado desde la tarjeta | CP-C-17 | W | ☐ | ☐ | |
| ☐ | 2 | `C10u-pago-subiendo-comprobante` | Pago · subiendo el comprobante | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10u2-pago-preparando-foto` | Pago · preparando la foto del comprobante | CP-C-19 | W | ☐ | ☐ | |
| ☐ | 2 | `C10v-pago-comprobante-ampliado` | Pago · comprobante en grande | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10w-pago-sin-factura-esta-vez` | Pago · sin factura esta vez | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10w2-pago-factura-apagada-con-datos` | Pago · factura apagada con los datos a la vista | CP-C-24 | W | ☐ | ☐ | |
| ☐ | 2 | `C10x-pago-sin-datos-de-factura` | Pago · sin datos de facturación | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10y-pago-cambiar-datos-de-factura` | Pago · hoja «Datos de facturación», cambiar los datos | — | W | ☐ | ☐ | |
| ☐ | 2 | `C10z-pago-agregar-datos-de-factura` | Pago · hoja «Datos de facturación» vacía: falta el NIT o CI | CP-C-25 | W | ☐ | ☐ | |
| ☐ | 2 | `C10z2-pago-datos-de-factura-nit-no-valido` | Pago · hoja «Datos de facturación», NIT o CI no válido | CP-C-26 | W | ☐ | ☐ | |
| ☐ | 1 | `C11-pago-en-revision` | Estado del pago · en revisión | — | W | ☐ | ☐ | |
| ☐ | 3 | `C11a-estado-del-pago-cargando` | Estado del pago · cargando | CP-C-28 | L | ☐ | ☐ | |
| ☐ | 3 | `C11a2-estado-del-pago-no-encontrado` | Estado del pago · pago no encontrado o error al cargar | CP-C-29 | X | ☐ | ☐ | |
| ☐ | 2 | `C11b-pago-confirmado` | Estado del pago · confirmado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C11b2-pago-confirmado-sin-vencimiento` | Estado del pago · confirmado, sin la fila «Vence» | CP-C-30 | W | ☐ | ☐ | |
| ☐ | 2 | `C11c-pago-rechazado` | Estado del pago · rechazado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C11c2-pago-rechazado-sin-motivo` | Estado del pago · rechazado sin motivo | CP-C-31 | W | ☐ | ☐ | |
| ☐ | 2 | `C11c3-pago-rechazado-preparando` | Estado del pago · rechazado, preparando el nuevo pago | CP-C-32 | W | ☐ | ☐ | |
| ☐ | 3 | `C11c4-pago-rechazado-error` | Estado del pago · rechazado, no se pudo iniciar el nuevo pago | CP-C-33 | X | ☐ | ☐ | |
| ☐ | 1 | `C11n-pago-en-revision-permiso` | Pago en revisión · permiso de notificaciones | — | N | ☐ | ☐ | |
| ☐ | 1 | `C12-mi-plan` | Mi plan · activo | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12a-mi-plan-sin-plan` | Mi plan · sin plan | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12b-mi-plan-vencido` | Mi plan · vencido | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12b2-mi-plan-vencido-sin-precio` | Mi plan · vencido o invitada, sin el precio más bajo del estudio | CP-C-38 | W | ☐ | ☐ | |
| ☐ | 2 | `C12c-mi-plan-congelamiento-en-revision` | Mi plan · congelamiento en revisión, abierto | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12c2-retirar-solicitud` | Mi plan · hoja «¿Retirar tu solicitud?» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12c3-mi-plan-congelamiento-en-revision-cerrado` | Mi plan · congelamiento en revisión, tarjeta cerrada | CP-C-41 | W | ☐ | ☐ | |
| ☐ | 2 | `C12d-mi-plan-congelamiento-aprobado` | Mi plan · congelamiento aprobado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12d2-mi-plan-congelado-un-dia` | Mi plan · congelamiento aprobado de un solo día | CP-C-42 | W | ☐ | ☐ | |
| ☐ | 2 | `C12e-mi-plan-congelado-ahora` | Mi plan · congelado ahora | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12f-mi-plan-congelamiento-no-aprobado` | Mi plan · congelamiento no aprobado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12g-mi-plan-solicitud-retirada` | Mi plan · aviso «Retiramos tu solicitud» | CP-C-43 | W | ☐ | ☐ | |
| ☐ | 3 | `C12g2-mi-plan-retiro-ya-decidido` | Mi plan · no se pudo retirar: la administración ya decidió | CP-C-44 | X | ☐ | ☐ | |
| ☐ | 3 | `C12g3-mi-plan-retiro-ya-no-en-revision` | Mi plan · no se pudo retirar: ya no está en revisión | CP-C-45 | X | ☐ | ☐ | |
| ☐ | 3 | `C12g4-mi-plan-retiro-fallido` | Mi plan · no se pudo retirar la solicitud | CP-C-46 | X | ☐ | ☐ | |
| ☐ | 2 | `C12h-mi-plan-no-se-puede-congelar` | Mi plan · congelar no disponible: el siguiente empieza al día siguiente | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12h2-mi-plan-congelar-no-disponible-fin-del-plan` | Mi plan · «Congelar plan» apagado por el fin del plan | CP-C-47 | W | ☐ | ☐ | |
| ☐ | 2 | `C12k-mi-plan-clase-de-invitada` | Mi plan · clase gratis de invitada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12k2-mi-plan-invitada-usada` | Mi plan · clase de invitada usada, sin plan | CP-C-39 | W | ☐ | ☐ | |
| ☐ | 2 | `C12k3-mi-plan-invitada-usada-con-plan` | Mi plan · clase de invitada usada y un plan ya pagado | CP-C-40 | W | ☐ | ☐ | |
| ☐ | 3 | `C12l-mi-plan-cargando` | Mi plan · cargando | CP-C-34 | L | ☐ | ☐ | |
| ☐ | 3 | `C12l2-mi-plan-error` | Mi plan · error al cargar | CP-C-35 | X | ☐ | ☐ | |
| ☐ | 2 | `C12m-mi-plan-plan-de-menos-de-90-dias` | Mi plan · plan de menos de 90 días, sin «Tu plan» | CP-C-37 | W | ☐ | ☐ | |
| ☐ | 2 | `C12n-mi-plan-siguiente-pagado` | Mi plan · por vencer con el siguiente ya pagado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12r-mi-plan-renovacion-con-descuento` | Mi plan · renovar manteniendo el descuento | CP-C-36 | W | ☐ | ☐ | |
| ☐ | 1 | `C12i-congelar-plan` | Congelar plan · fechas elegidas (hasta el final) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12i1-congelar-plan-toca-el-primer-dia` | Congelar plan · calendario abierto, nada elegido | CP-C-50 | W | ☐ | ☐ | |
| ☐ | 2 | `C12i2-congelar-plan-errores` | Congelar plan · faltan 2 datos | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12i3-congelar-plan-dia-que-ya-paso` | Congelar plan · día que ya pasó | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12i4-congelar-plan-plan-siguiente-en-cola` | Congelar plan · último día más allá de lo que permite el plan siguiente | CP-C-56 | W | ☐ | ☐ | |
| ☐ | 2 | `C12i5-congelar-plan-toca-el-ultimo-dia` | Congelar plan · primer día elegido, falta el último | CP-C-51 | W | ☐ | ☐ | |
| ☐ | 2 | `C12i6-congelar-plan-un-solo-dia` | Congelar plan · un solo día elegido (hasta el final) | CP-C-52 | W | ☐ | ☐ | |
| ☐ | 2 | `C12i7-congelar-plan-falta-un-dato` | Congelar plan · falta 1 dato (Fechas; con «Motivo» es igual) | CP-C-53 | W | ☐ | ☐ | |
| ☐ | 2 | `C12i8-congelar-plan-dia-despues-del-fin-del-plan` | Congelar plan · día después del fin del plan | CP-C-54 | W | ☐ | ☐ | |
| ☐ | 2 | `C12i9-congelar-plan-mas-de-15-dias` | Congelar plan · último día más allá de 15 días | CP-C-55 | W | ☐ | ☐ | |
| ☐ | 2 | `C12j-congelar-plan-bloqueado` | Congelar plan · bloqueado: ya pidió un congelamiento | — | W | ☐ | ☐ | |
| ☐ | 2 | `C12j2-congelar-plan-plan-de-menos-de-90-dias` | Congelar plan · bloqueado: plan de menos de 90 días | CP-C-57 | W | ☐ | ☐ | |
| ☐ | 2 | `C12j3-congelar-plan-siguiente-al-dia-siguiente` | Congelar plan · bloqueado: el plan siguiente empieza al día siguiente | CP-C-58 | W | ☐ | ☐ | |
| ☐ | 2 | `C12j4-congelar-plan-plazo-terminado` | Congelar plan · bloqueado: el plazo para congelar terminó | CP-C-59 | W | ☐ | ☐ | |
| ☐ | 3 | `C12o-congelar-plan-cargando` | Congelar plan · cargando | CP-C-48 | L | ☐ | ☐ | |
| ☐ | 3 | `C12o2-congelar-plan-error` | Congelar plan · error al cargar | CP-C-49 | X | ☐ | ☐ | |
| ☐ | 2 | `C12q-congelar-plan-rechazo-sin-explicacion` | Congelar plan · solicitud rechazada sin explicación | CP-C-60 | W | ☐ | ☐ | |
| ☐ | 2 | `C12q2-congelar-plan-no-se-puede-congelar` | Congelar plan · solicitud rechazada: el plan no se puede congelar | CP-C-61 | W | ☐ | ☐ | |
| ☐ | 2 | `C12q3-congelar-plan-fechas-no-validas` | Congelar plan · solicitud rechazada: fechas no válidas | CP-C-62 | W | ☐ | ☐ | |
| ☐ | 3 | `C12q4-congelar-plan-no-se-pudo-enviar` | Congelar plan · no se pudo enviar la solicitud | CP-C-63 | X | ☐ | ☐ | |

### C13–C15 Evaluations · PR 4 · 56 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C13-evaluacion-reserva` | Evaluación · reserva tu evaluación | — | W | ☐ | ☐ | |
| ☐ | 3 | `C13a-evaluacion-cargando-error` | Evaluación · cargando | — | L | ☐ | ☐ | |
| ☐ | 3 | `C13a2-evaluacion-error-al-cargar` | Evaluación · no se pudieron cargar tus evaluaciones | — | X | ☐ | ☐ | |
| ☐ | 3 | `C13a3-evaluacion-error-en-horarios` | Evaluación · no se pudieron cargar los horarios | — | X | ☐ | ☐ | |
| ☐ | 2 | `C13b-evaluacion-sin-plan` | Evaluación · sin plan · con horarios | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13b2-evaluacion-sin-plan-hoja` | Evaluación · sin plan · tocó un horario | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13c-evaluacion-pagada-sin-comprobante` | Evaluación · pago en revisión, falta el comprobante | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13d-evaluacion-gratis-reservada` | Evaluación · cita gratis y «¿Otra evaluación?» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13e-evaluacion-pago-en-revision` | Evaluación · pago en revisión | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13e2-evaluacion-no-se-pudo-cancelar` | Evaluación · falló la cancelación | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13e3-evaluacion-no-se-adjunto-el-comprobante` | Evaluación · falló la subida del comprobante | CP-D-15 | W | ☐ | ☐ | |
| ☐ | 2 | `C13f-evaluacion-pagada` | Evaluación · pagada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13f2-evaluacion-pagada-sin-botones` | Evaluación · pagada, dentro de las últimas 3 horas | CP-D-13 | W | ☐ | ☐ | |
| ☐ | 2 | `C13f3-evaluacion-pagada-solo-cancelar` | Evaluación · pagada, se puede cancelar pero no cambiar de fecha | CP-D-14 | W | ☐ | ☐ | |
| ☐ | 2 | `C13g-evaluacion-turno-liberado` | Evaluación · el estudio liberó tu turno | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13g2-evaluacion-turno-liberado-elige` | Evaluación · turno liberado, elige el nuevo horario | CP-D-17 | W | ☐ | ☐ | |
| ☐ | 2 | `C13h-evaluacion-pago-rechazado` | Evaluación · pago rechazado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13k-evaluacion-otra-sin-plan` | Evaluación · «¿Otra evaluación?» sin plan que la cubra | CP-D-4 | W | ☐ | ☐ | |
| ☐ | 2 | `C13k2-evaluacion-otra-ver-mas-dias` | Evaluación · «¿Otra evaluación?» con «Ver más días» abierto | CP-D-5 | W | ☐ | ☐ | |
| ☐ | 2 | `C13k3-evaluacion-otra-error-en-horarios` | Evaluación · «¿Otra evaluación?» no pudo cargar los horarios | CP-D-6 | W | ☐ | ☐ | |
| ☐ | 2 | `C13k4-evaluacion-otra-mes-usado` | Evaluación · «¿Otra evaluación?» con el mes usado y sin horarios | CP-D-8 | W | ☐ | ☐ | |
| ☐ | 2 | `C13k5-evaluacion-otra-horarios-distintos` | Evaluación · «¿Otra evaluación?» con tres horarios distintos | CP-D-12 | W | ☐ | ☐ | |
| ☐ | 2 | `C13m-evaluacion-horarios-mezclados` | Evaluación · sucursales, nutricionistas y precios mezclados | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13m2-evaluacion-un-horario` | Evaluación · horarios mezclados, un horario ese día | CP-D-11 | W | ☐ | ☐ | |
| ☐ | 2 | `C13n-evaluacion-sin-horarios` | Evaluación · sin horarios | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13n2-evaluacion-anteriores-etiquetas` | Evaluación · «Anteriores» con No asistió, Pago en revisión y Pago rechazado | CP-D-18 | W | ☐ | ☐ | |
| ☐ | 2 | `C13o-evaluacion-cuesta-con-tu-plan` | Evaluación · el plan no incluye la evaluación | CP-D-9 | W | ☐ | ☐ | |
| ☐ | 2 | `C13o2-evaluacion-gratis-desde-otra-fecha` | Evaluación · gratis desde el próximo plan, precio bajo cada hora | CP-D-10 | W | ☐ | ☐ | |
| ☐ | 2 | `C13t-evaluacion-aviso-confirmada` | Evaluación · aviso «Evaluación confirmada» | CP-D-1 | W | ☐ | ☐ | |
| ☐ | 2 | `C13t2-evaluacion-aviso-comprobante-enviado` | Evaluación · aviso «Comprobante enviado» | CP-D-2 | W | ☐ | ☐ | |
| ☐ | 2 | `C13t3-evaluacion-aviso-reprogramada` | Evaluación · aviso «Evaluación reprogramada» | CP-D-3 | W | ☐ | ☐ | |
| ☐ | 2 | `C13u-evaluacion-mes-usado` | Evaluación · ya usaste la de este mes | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13v-evaluacion-mover` | Evaluación · elegir el nuevo horario | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13v2-evaluacion-mover-horario-ocupado` | Evaluación · mover: horario ocupado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13v3-evaluacion-mover-horario-cerrado` | Evaluación · mover: horario cerrado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13v4-evaluacion-mover-ya-pagada` | Evaluación · mover: ya pagada | — | W | ☐ | ☐ | |
| ☐ | 2 | `C13v5-evaluacion-mover-error` | Evaluación · mover: falló | CP-D-16 | W | ☐ | ☐ | |
| ☐ | 1 | `C13w-evaluacion-hoja-mover` | Hoja «¿Mover tu evaluación?» | — | W | ☐ | ☐ | |
| ☐ | 1 | `C13x-evaluacion-hoja-cancelar` | Hoja «¿Cancelar esta evaluación?» | — | W | ☐ | ☐ | |
| ☐ | 1 | `C14-confirma-tu-cita-gratis` | Confirma tu cita · gratis | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14b-confirma-tu-cita-pagada` | Confirma tu cita · pagada, falta comprobante | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14c-confirma-tu-cita-comprobante-listo` | Confirma tu cita · comprobante listo | CP-D-21 | W | ☐ | ☐ | |
| ☐ | 2 | `C14c2-confirma-tu-cita-horario-ocupado` | Confirma tu cita · pagada, ese horario ya no está disponible · al final de la página | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14e1-confirma-tu-cita-mes-reservado` | Confirma tu cita · gratis: ya tiene una ese mes | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14e2-confirma-tu-cita-horario-cerrado` | Confirma tu cita · gratis: el horario cerró | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14e3-confirma-tu-cita-sin-plan` | Confirma tu cita · gratis: sin plan activo | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14e4-confirma-tu-cita-error` | Confirma tu cita · gratis: falló la reserva | CP-D-23 | W | ☐ | ☐ | |
| ☐ | 2 | `C14f1-confirma-tu-cita-pago-pendiente` | Confirma tu cita · pagada: ya tiene un pago pendiente · al final de la página | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14f2-confirma-tu-cita-fallo-la-subida` | Confirma tu cita · pagada: falló la subida · al final de la página | — | W | ☐ | ☐ | |
| ☐ | 2 | `C14f3-confirma-tu-cita-reservada-sin-comprobante` | Confirma tu cita · pagada: reservada, sin comprobante · al final de la página | CP-D-24 | W | ☐ | ☐ | |
| ☐ | 3 | `C14q-confirma-tu-cita-qr-error` | Confirma tu cita · no se pudo cargar el QR · al final de la página | CP-D-22 | X | ☐ | ☐ | |
| ☐ | 2 | `C14u-confirma-tu-cita-subiendo` | Confirma tu cita · subiendo el comprobante | CP-D-20 | W | ☐ | ☐ | |
| ☐ | 1 | `C15-evaluaciones-varias-y-anteriores` | Evaluación · varias citas | — | W | ☐ | ☐ | |
| ☐ | 2 | `C15s-evaluaciones-varias-abajo` | Evaluación · varias citas, «¿Otra evaluación?» y «Anteriores» | — | W | ☐ | ☐ | |
| ☐ | 1 | `C15c-evaluacion-hoja-comprobante` | Hoja «Sube tu comprobante» | — | W | ☐ | ☐ | |
| ☐ | 2 | `C15c2-evaluacion-hoja-comprobante-subiendo` | Hoja «Sube tu comprobante» · subiendo | CP-D-19 | W | ☐ | ☐ | |

### C16 Invita a una amiga · PR 4 · 19 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C16-invita-a-una-amiga` | Invita a una amiga · código activo (sin la lista de invitadas) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C16b-invita-sin-invitadas` | Invita a una amiga · sin invitadas | — | W | ☐ | ☐ | |
| ☐ | 2 | `C16f-codigo-actualizado` | Invita a una amiga · código actualizado | — | W | ☐ | ☐ | |
| ☐ | 2 | `C16f2-codigo-cambiado-hace-poco` | Invita a una amiga · código cambiado hace menos de 30 días | CP-D-28 | W | ☐ | ☐ | |
| ☐ | 2 | `C16g-compartir-enlace` | Invita a una amiga · hoja del sistema para compartir (ilustrativa) | — | W | ☐ | ☐ | |
| ☐ | 2 | `C16h-invita-sin-plan-activo` | Invita a una amiga · sin plan pagado activo | — | W | ☐ | ☐ | |
| ☐ | 2 | `C16h2-invita-inactivo-con-invitadas` | Invita a una amiga · sin plan pagado, con amigas ya invitadas | CP-D-30 | W | ☐ | ☐ | |
| ☐ | 2 | `C16k-codigo-copiado` | Invita a una amiga · aviso «Código copiado» | CP-D-27 | W | ☐ | ☐ | |
| ☐ | 3 | `C16l-invita-cargando` | Invita a una amiga · cargando | CP-D-25 | L | ☐ | ☐ | |
| ☐ | 3 | `C16l2-invita-error-al-cargar` | Invita a una amiga · no se pudieron cargar tus invitaciones | CP-D-26 | X | ☐ | ☐ | |
| ☐ | 2 | `C16s-invita-a-una-amiga-abajo` | Invita a una amiga · Tus invitadas, desplazada hasta abajo | CP-D-29 | W | ☐ | ☐ | |
| ☐ | 1 | `C16c-editar-codigo` | Hoja «Editar tu código» · disponible | — | W | ☐ | ☐ | |
| ☐ | 2 | `C16c2-codigo-no-permitido` | Hoja «Editar tu código» · no permitido | CP-D-31 | W | ☐ | ☐ | |
| ☐ | 2 | `C16c3-codigo-actual` | Hoja «Editar tu código» · es tu código actual (al abrirla) | CP-D-32 | W | ☐ | ☐ | |
| ☐ | 3 | `C16c4-codigo-formato` | Hoja «Editar tu código» · demasiado corto | CP-D-33 | X | ☐ | ☐ | |
| ☐ | 3 | `C16c5-codigo-muy-pronto` | Hoja «Editar tu código» · el servidor lo rechazó: cambiado hace poco | CP-D-34 | X | ☐ | ☐ | |
| ☐ | 3 | `C16c6-codigo-error-al-guardar` | Hoja «Editar tu código» · error al guardar | CP-D-35 | X | ☐ | ☐ | |
| ☐ | 2 | `C16d-codigo-en-uso` | Hoja «Editar tu código» · ya está en uso | — | W | ☐ | ☐ | |
| ☐ | 1 | `C16e-confirmar-codigo` | Hoja «¿Cambiar tu código?» | — | W | ☐ | ☐ | |

### C17 Invoices · PR 4 · 22 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C17-mis-facturas` | Mis facturas · datos de facturación y lista | — | W | ☐ | ☐ | |
| ☐ | 3 | `C17a-mis-facturas-cargando` | Mis facturas · cargando | CP-C-64 | L | ☐ | ☐ | |
| ☐ | 3 | `C17a2-mis-facturas-error` | Mis facturas · error al cargar | CP-C-65 | X | ☐ | ☐ | |
| ☐ | 2 | `C17b-mis-facturas-vacio` | Mis facturas · vacío, con la tarjeta de datos encima | CP-C-66 | W | ☐ | ☐ | |
| ☐ | 2 | `C17e-mis-facturas-editar-datos` | Mis facturas · hoja «Datos de facturación», editar | — | W | ☐ | ☐ | |
| ☐ | 2 | `C17e2-mis-facturas-hoja-vacia` | Mis facturas · hoja «Datos de facturación» vacía | CP-C-69 | W | ☐ | ☐ | |
| ☐ | 2 | `C17e3-mis-facturas-hoja-falta-el-nit` | Mis facturas · hoja con factura en cada pago y sin NIT o CI (igual con «Revisa el NIT o CI.» y «Completa el nombre o razón social.») | CP-C-70 | W | ☐ | ☐ | |
| ☐ | 2 | `C17f-mis-facturas-sin-datos-guardados` | Mis facturas · tarjeta de datos sin nada guardado | CP-C-67 | W | ☐ | ☐ | |
| ☐ | 2 | `C17g-mis-facturas-datos-sin-factura-en-cada-pago` | Mis facturas · datos guardados, sin factura en cada pago | CP-C-68 | W | ☐ | ☐ | |
| ☐ | 3 | `C17h-mis-facturas-no-se-guardaron-los-datos` | Mis facturas · no se pudieron guardar los datos | CP-C-71 | X | ☐ | ☐ | |
| ☐ | 1 | `C17c-factura` | Factura lista (PDF de 2 páginas) | — | W | ☐ | ☐ | |
| ☐ | 1 | `C17c2-factura-cargando` | Factura · cargando | CP-C-72 | L | ☐ | ☐ | |
| ☐ | 3 | `C17c3-factura-error` | Factura · error al cargar o no encontrada | CP-C-73 | X | ☐ | ☐ | |
| ☐ | 2 | `C17c5-factura-pdf-de-una-pagina` | Factura · PDF de una página | CP-C-75 | W | ☐ | ☐ | |
| ☐ | 3 | `C17c6-factura-vista-previa-no-cargo` | Factura · no se pudo cargar la vista previa del PDF | CP-C-76 | X | ☐ | ☐ | |
| ☐ | 3 | `C17c8-factura-guardada-en-descargas` | Factura · aviso «Guardada en Descargas» (Android) | CP-C-79 | N | ☐ | ☐ | |
| ☐ | 2 | `C17c9-factura-guardada` | Factura · aviso «Factura guardada» | CP-C-80 | W | ☐ | ☐ | |
| ☐ | 3 | `C17j-factura-descarga-fallida` | Factura · no se pudo descargar | CP-C-81 | X | ☐ | ☐ | |
| ☐ | 2 | `C17v-factura-visor-del-pdf` | Factura · visor del PDF a pantalla completa | CP-C-77 | W | ☐ | ☐ | |
| ☐ | 1 | `C17c4-factura-foto` | Factura subida como foto | CP-C-74 | W | ☐ | ☐ | |
| ☐ | 1 | `C17c7-factura-pago-anulado` | Factura de un pago anulado | CP-C-78 | W | ☐ | ☐ | |
| ☐ | 1 | `C17d-factura-en-preparacion` | Factura en preparación | — | W | ☐ | ☐ | |

### C18 Perfil · PR 2 · 16 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C18-perfil` | Perfil | — | W | ☐ | ☐ | |
| ☐ | 3 | `C18a-perfil-cargando-error` | Perfil · cargando | — | L | ☐ | ☐ | |
| ☐ | 3 | `C18a2-perfil-error` | Perfil · no pudimos cargar tu perfil | — | X | ☐ | ☐ | |
| ☐ | 3 | `C18h1-perfil-face-id-apagado` | Perfil · «Entrar con Face ID» apagado | CP-D-39 | N | ☐ | ☐ | |
| ☐ | 3 | `C18h2-perfil-face-id-encendido` | Perfil · «Entrar con Face ID» encendido | CP-D-40 | N | ☐ | ☐ | |
| ☐ | 3 | `C18h3-perfil-huella-apagada` | Perfil · «Entrar con huella» apagado (Android) | — | N | ☐ | ☐ | |
| ☐ | 3 | `C18h4-perfil-huella-encendida` | Perfil · «Entrar con huella» encendido (Android) | CP-D-41 | N | ☐ | ☐ | |
| ☐ | 3 | `C18h5-perfil-face-id-desactivado` | Perfil · aviso «Face ID está desactivado» | CP-D-42 | N | ☐ | ☐ | |
| ☐ | 3 | `C18h6-perfil-face-id-no-disponible` | Perfil · aviso «Face ID no está disponible» | CP-D-43 | N | ☐ | ☐ | |
| ☐ | 3 | `C18h7-perfil-huella-no-disponible` | Perfil · aviso «Tu huella no está disponible» (Android) | CP-D-44 | N | ☐ | ☐ | |
| ☐ | 2 | `C18p1-perfil-plan-por-vencer` | Perfil · «Plan actual» por vencer | CP-D-36 | W | ☐ | ☐ | |
| ☐ | 2 | `C18p2-perfil-plan-vencido` | Perfil · «Plan actual» vencido | CP-D-37 | W | ☐ | ☐ | |
| ☐ | 2 | `C18p3-perfil-sin-plan-sin-telefono` | Perfil · sin plan, nada sin leer, sin teléfono y sin biometría | CP-D-38 | W | ☐ | ☐ | |
| ☐ | 2 | `C18s-perfil-abajo` | Perfil · desplazado hasta abajo | — | W | ☐ | ☐ | |
| ☐ | 2 | `C18t-perfil-contrasena-actualizada` | Perfil · contraseña actualizada | — | W | ☐ | ☐ | |
| ☐ | 1 | `C18l-perfil-cerrar-sesion` | Hoja «¿Cerrar sesión?» | — | W | ☐ | ☐ | |

### C19 Notifications · PR 2 · 9 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C19-notificaciones` | Notificaciones | — | W | ☐ | ☐ | |
| ☐ | 2 | `C19c-notificaciones-deslizar` | Notificaciones · deslizar para borrar | — | W | ☐ | ☐ | |
| ☐ | 2 | `C19d-notificaciones-deshacer` | Notificaciones · borrada, con Deshacer | — | W | ☐ | ☐ | |
| ☐ | 3 | `C19e-notificaciones-cargando` | Notificaciones · cargando | CP-A-40 | L | ☐ | ☐ | |
| ☐ | 3 | `C19f-notificaciones-error` | Notificaciones · error al cargar | CP-A-41 | X | ☐ | ☐ | |
| ☐ | 3 | `C19h-notificaciones-lista-permiso-apagado` | Notificaciones · lista con el permiso desactivado | CP-A-43 | N | ☐ | ☐ | |
| ☐ | 2 | `C19i-notificaciones-solo-leidas` | Notificaciones · solo leídas, una sin acción | CP-A-44 | W | ☐ | ☐ | |
| ☐ | 1 | `C19b-notificaciones-vacio` | Notificaciones vacío (permiso apagado) | — | N | ☐ | ☐ | |
| ☐ | 1 | `C19g-notificaciones-vacio-con-permiso` | Notificaciones vacío (permiso activado) | CP-A-42 | N | ☐ | ☐ | |

### C20–C26 Account pages · PR 2 · 58 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `C20-recuperar-contrasena` | Recuperar contraseña | — | W | ☐ | ☐ | |
| ☐ | 2 | `C20a-recuperar-correo-no-valido` | Recuperar contraseña · correo no válido | CP-A-25 | W | ☐ | ☐ | |
| ☐ | 2 | `C20b-recuperar-enviado` | Recuperar contraseña · enviado | — | W | ☐ | ☐ | |
| ☐ | 3 | `C20c-recuperar-error-del-servidor` | Recuperar contraseña · no pudimos enviar el enlace | CP-A-26 | X | ☐ | ☐ | |
| ☐ | 3 | `C20l-recuperar-limite` | Recuperar contraseña · demasiadas solicitudes | — | X | ☐ | ☐ | |
| ☐ | 1 | `C21-crear-contrasena` | Crea tu contraseña (activar cuenta) | — | W | ☐ | ☐ | |
| ☐ | 1 | `C21a-comprobando-enlace` | Enlace de contraseña · comprobando el enlace | CP-A-27 | W | ☐ | ☐ | |
| ☐ | 1 | `C21b-cuenta-activada` | Tu cuenta está activa | — | W | ☐ | ☐ | |
| ☐ | 1 | `C21c-enlace-vencido` | Este enlace ya no es válido | — | W | ☐ | ☐ | |
| ☐ | 1 | `C21d-invitacion-eliminada` | Esta invitación ya no está activa | — | W | ☐ | ☐ | |
| ☐ | 1 | `C21e-enlace-vencido-restablecer` | Este enlace ya no es válido (restablecer) | — | W | ☐ | ☐ | |
| ☐ | 1 | `C21f-crear-contrasena-campos-por-revisar` | Crea tu contraseña · campos por revisar | — | W | ☐ | ☐ | |
| ☐ | 3 | `C21h-crear-contrasena-error-del-servidor` | Crea tu contraseña · no pudimos guardarla | CP-A-29 | X | ☐ | ☐ | |
| ☐ | 1 | `C21g-crear-contrasena-nueva-no-coinciden` | Crea una contraseña nueva · las contraseñas no coinciden | CP-A-28 | W | ☐ | ☐ | |
| ☐ | 1 | `C21r-crear-contrasena-nueva` | Crea una contraseña nueva (restablecer) | — | W | ☐ | ☐ | |
| ☐ | 1 | `C22-editar-perfil` | Editar perfil | — | W | ☐ | ☐ | |
| ☐ | 3 | `C22a-editar-perfil-cargando` | Editar perfil · cargando | CP-D-45 | L | ☐ | ☐ | |
| ☐ | 3 | `C22a2-editar-perfil-error` | Editar perfil · no pudimos cargar tu perfil | CP-D-46 | X | ☐ | ☐ | |
| ☐ | 2 | `C22b-editar-perfil-errores-y-correo` | Editar perfil · faltan el nombre y el celular | — | W | ☐ | ☐ | |
| ☐ | 2 | `C22b2-editar-perfil-correo-no-valido` | Editar perfil · correo no válido | — | W | ☐ | ☐ | |
| ☐ | 2 | `C22b3-editar-perfil-celular-no-valido` | Editar perfil · el celular no es de Bolivia | CP-D-47 | W | ☐ | ☐ | |
| ☐ | 2 | `C22c-editar-perfil-foto-nueva` | Editar perfil · foto nueva al instante, subiendo | — | W | ☐ | ☐ | |
| ☐ | 2 | `C22d-editar-perfil-foto-no-subio` | Editar perfil · la foto no se subió | — | W | ☐ | ☐ | |
| ☐ | 3 | `C22f-editar-perfil-no-pudimos-quitar-la-foto` | Editar perfil · no pudimos quitar la foto | CP-D-51 | X | ☐ | ☐ | |
| ☐ | 3 | `C22g-editar-perfil-no-pudimos-guardar` | Editar perfil · no pudimos guardar los cambios | CP-D-48 | X | ☐ | ☐ | |
| ☐ | 2 | `C22k-editar-perfil-elige-el-pais` | Editar perfil · hoja «Elige el país» | CP-D-52 | W | ☐ | ☐ | |
| ☐ | 2 | `C22p-editar-perfil-correo-pendiente` | Editar perfil · cambio de correo pendiente | — | W | ☐ | ☐ | |
| ☐ | 2 | `C22p2-editar-perfil-correo-reenviado` | Editar perfil · correo pendiente, enlace reenviado | CP-D-49 | W | ☐ | ☐ | |
| ☐ | 3 | `C22p3-editar-perfil-no-pudimos-reenviar` | Editar perfil · correo pendiente, no pudimos reenviar | — | X | ☐ | ☐ | |
| ☐ | 3 | `C22p4-editar-perfil-no-pudimos-cancelar-el-cambio` | Editar perfil · correo pendiente, no pudimos cancelar el cambio | CP-D-50 | X | ☐ | ☐ | |
| ☐ | 1 | `C23-cambiar-contrasena` | Cambiar contraseña · al llegar, «Guardar contraseña» siempre activo | CP-D-56 | N | ☐ | ☐ | |
| ☐ | 2 | `C23a-cambiar-contrasena-actual-incorrecta` | Cambiar contraseña · la contraseña actual no es correcta | CP-D-53 | W | ☐ | ☐ | |
| ☐ | 2 | `C23b-cambiar-contrasena-no-coinciden` | Cambiar contraseña · las contraseñas no coinciden | CP-D-54 | W | ☐ | ☐ | |
| ☐ | 3 | `C23c-cambiar-contrasena-no-pudimos-guardar` | Cambiar contraseña · no pudimos cambiar la contraseña | CP-D-55 | X | ☐ | ☐ | |
| ☐ | 2 | `C23d-cambiar-contrasena-nueva-corta` | Cambiar contraseña · la nueva tiene menos de 8 caracteres | — | W | ☐ | ☐ | |
| ☐ | 1 | `C24-cerrar-mi-cuenta` | Cerrar mi cuenta | — | W | ☐ | ☐ | |
| ☐ | 3 | `C24a-cerrar-cuenta-cargando` | Cerrar mi cuenta · cargando | CP-D-57 | L | ☐ | ☐ | |
| ☐ | 3 | `C24a2-cerrar-cuenta-error` | Cerrar mi cuenta · no pudimos cargar tu cuenta | CP-D-58 | X | ☐ | ☐ | |
| ☐ | 2 | `C24b-cerrar-cuenta-pago-en-revision` | Cerrar mi cuenta · pago en revisión | — | W | ☐ | ☐ | |
| ☐ | 2 | `C24c-cerrar-cuenta-lista-para-cerrar` | Cerrar mi cuenta · promociones marcadas y contraseña escrita | CP-D-61 | W | ☐ | ☐ | |
| ☐ | 2 | `C24d-cerrar-cuenta-contrasena-incorrecta` | Cerrar mi cuenta · la contraseña no es correcta | CP-D-62 | W | ☐ | ☐ | |
| ☐ | 3 | `C24e-cerrar-cuenta-no-pudimos-cerrar` | Cerrar mi cuenta · no pudimos cerrar tu cuenta | CP-D-63 | X | ☐ | ☐ | |
| ☐ | 2 | `C24n-cerrar-cuenta-nada-que-perder` | Cerrar mi cuenta · sin plan, reservas ni evaluaciones | CP-D-59 | W | ☐ | ☐ | |
| ☐ | 2 | `C24p-cerrar-cuenta-plan-siguiente-pagado` | Cerrar mi cuenta · con el plan siguiente ya pagado | CP-D-60 | W | ☐ | ☐ | |
| ☐ | 1 | `C25-enviar-comentarios` | Envíanos tu opinión | — | W | ☐ | ☐ | |
| ☐ | 2 | `C25a-enviar-comentarios-vacio` | Envíanos tu opinión · al llegar, sin tipo ni comentario | CP-D-64 | W | ☐ | ☐ | |
| ☐ | 2 | `C25c-enviar-comentarios-falta-tipo` | Envíanos tu opinión · falta el tipo | — | W | ☐ | ☐ | |
| ☐ | 3 | `C25d-enviar-comentarios-teclado` | Envíanos tu opinión · teclado abierto | — | N | ☐ | ☐ | |
| ☐ | 2 | `C25e-enviar-comentarios-limite` | Envíanos tu opinión · límite del día | — | W | ☐ | ☐ | |
| ☐ | 3 | `C25f-enviar-comentarios-muy-corto` | Envíanos tu opinión · comentario demasiado corto | CP-D-65 | X | ☐ | ☐ | |
| ☐ | 3 | `C25g-enviar-comentarios-no-pudimos-enviar` | Envíanos tu opinión · no pudimos enviar tu comentario | CP-D-66 | X | ☐ | ☐ | |
| ☐ | 2 | `C25h-enviar-comentarios-viendo-como-otra-persona` | Envíanos tu opinión · viendo la app como otra persona | CP-D-67 | W | ☐ | ☐ | |
| ☐ | 1 | `C25b-comentario-enviado` | Comentario enviado | CP-D-68 | W | ☐ | ☐ | |
| ☐ | 1 | `C26-cambio-de-correo-enlace` | Enlace de cambio de correo | — | W | ☐ | ☐ | |
| ☐ | 2 | `C26b-cambio-de-correo-confirmando` | Enlace de cambio de correo · confirmando | CP-B-65 | W | ☐ | ☐ | |
| ☐ | 2 | `C26c-cambio-de-correo-enlace-vencido` | Enlace de cambio de correo · vencido | CP-B-66 | W | ☐ | ☐ | |
| ☐ | 2 | `C26d-cambio-de-correo-enlace-no-valido` | Enlace de cambio de correo · no válido | CP-B-67 | W | ☐ | ☐ | |
| ☐ | 2 | `C26e-cambio-de-correo-no-disponible` | Enlace de cambio de correo · correo no disponible | CP-B-68 | W | ☐ | ☐ | |

### CW/CP Invitation web pages and permission sheet · PR 2 · 7 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `CP-permiso-notificaciones` | Hoja «No te pierdas ninguna clase» | — | W | ☐ | ☐ | |
| ☐ | 1 | `CW01-invitacion-web` | Enlace · iPhone sin la app: copiar y abrir App Store | — | W | ☐ | ☐ | |
| ☐ | 3 | `CW01b-invitacion-android` | Enlace · Android sin página: directo a Google Play | — | N | ☐ | ☐ | |
| ☐ | 2 | `CW01c-invitacion-computadora` | Enlace · computadora u otro equipo: las dos tiendas | — | W | ☐ | ☐ | |
| ☐ | 2 | `CW01d-invitacion-web-sin-clase-gratis` | Enlace · iPhone: código que no da clase gratis | CP-A-46 | W | ☐ | ☐ | |
| ☐ | 2 | `CW01e-invitacion-web-codigo-desconocido` | Enlace · iPhone: código desconocido | CP-A-47 | W | ☐ | ☐ | |
| ☐ | 2 | `CW01f-invitacion-computadora-codigo-desconocido` | Enlace · computadora: código desconocido | CP-A-48 | W | ☐ | ☐ | |

Inventory rows with no board (check the code does what the coverage doc says):

- ☐ CP-B-44 · Mis reservas · Tarjeta principal con más de cinco asistentes (Pendiente)
- ☐ CP-D-7 · Evaluación nutricional (C13) · Cita reservada, sin horarios abiertos: mensaje vacío dentro de «¿Otra evaluación?» (Pendiente)

## Client app · tablet (56 boards)

Boards in `design/client/tablet/`. Devices: iPad Pro 11 · Android tablet.


### C01 Access: sign-in, sign-up, verify, recover · PR 2 · 7 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `01T Iniciar Sesión (Tablet)` | Iniciar sesión | — | W | ☐ | ☐ | |
| ☐ | 1 | `01Tb-crea-tu-cuenta` | Crea tu cuenta | CT-A-8 | W | ☐ | ☐ | |
| ☐ | 1 | `01Tc-revisa-tu-correo` | Revisa tu correo (registro) | CT-A-9 | W | ☐ | ☐ | |
| ☐ | 3 | `01Tf-iniciar-sesion-face-id` | Iniciar sesión · aviso automático de Face ID (solo el logo y el aviso del sistema) | CT-A-15 | N | ☐ | ☐ | |
| ☐ | 1 | `01Tk-correo-verificado` | Correo verificado (enlace) | CT-A-11 | W | ☐ | ☐ | |
| ☐ | 1 | `01Tm-cambiar-correo` | Cambiar correo (registro) | CT-A-10 | W | ☐ | ☐ | |
| ☐ | 3 | `01Tw-hola-de-nuevo` | Iniciar sesión · «Hola de nuevo» con Face ID | CT-A-14 | N | ☐ | ☐ | |

### C02 Inicio · PR 2 · 4 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `02T Inicio (Tablet Android)` | Inicio · tablet Android | — | N | ☐ | ☐ | |
| ☐ | 1 | `02T Inicio (Tablet)` | Inicio | — | W | ☐ | ☐ | |
| ☐ | 1 | `02Tb-inicio-sin-plan` | Inicio sin plan | CT-A-16 | W | ☐ | ☐ | |
| ☐ | 1 | `02Tn-inicio-sin-proxima-clase` | Inicio con plan, sin próxima clase | CT-A-17 | W | ☐ | ☐ | |

### C03–C07 Booking: Reservar, class detail, Mis reservas, Reprogramar, history · PR 3 · 12 boards

Sign in as: lucia@ (active plan, bookings); valeria@; a full class seeded.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `03T Reservar (Tablet)` | Reservar con el detalle al lado | — | W | ☐ | ☐ | |
| ☐ | 1 | `03T Reservar Horizontal (Tablet)` | Reservar · horizontal, la clase elegida al lado de la lista | — | W | ☐ | ☐ | |
| ☐ | 1 | `03Tc-reservar-dia-vacio` | Reservar · día sin clases, ninguna clase elegida | CT-A-18 | W | ☐ | ☐ | |
| ☐ | 1 | `04T Detalle de Sesión (Tablet)` | Detalle de clase en el panel de Reservar | — | W | ☐ | ☐ | |
| ☐ | 1 | `05T Mis Reservas (Tablet)` | Mis reservas | CT-A-6 | W | ☐ | ☐ | |
| ☐ | 1 | `05Tb-mis-reservas-vacio` | Mis reservas · vacío | CT-A-19 | W | ☐ | ☐ | |
| ☐ | 1 | `05Tc-cancelar-reserva` | Mis reservas · hoja «¿Cancelar esta reserva?» a todo el ancho | CT-A-32 | W | ☐ | ☐ | |
| ☐ | 1 | `06T Reprogramar (Tablet)` | Reprogramar clase · clase elegida | — | W | ☐ | ☐ | |
| ☐ | 1 | `06Tb-reprogramar-sin-otras-clases` | Reprogramar · sin otras clases hoy | CT-A-21 | W | ☐ | ☐ | |
| ☐ | 3 | `06Td-reprogramar-error` | Reprogramar · no se pudieron cargar las clases del día | — | X | ☐ | ☐ | |
| ☐ | 1 | `07T Historial de Clases (Tablet)` | Historial · «Ver todo el historial» | — | W | ☐ | ☐ | |
| ☐ | 1 | `07Te-historial-vacio` | Mis reservas · Historial vacío | CT-A-20 | W | ☐ | ☐ | |

### C08–C12 Plans, payment, Mi plan, freeze · PR 4 · 8 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `08T Elegir Plan (Tablet)` | Elige tu plan | — | W | ☐ | ☐ | |
| ☐ | 1 | `08Tr-elige-tu-plan-renovar` | Elige tu plan · renovar | CT-A-22 | W | ☐ | ☐ | |
| ☐ | 1 | `09T Detalle del Plan (Tablet)` | Detalle del plan | — | W | ☐ | ☐ | |
| ☐ | 1 | `10T Pago (Tablet)` | Pago por transferencia | CT-A-2 | W | ☐ | ☐ | |
| ☐ | 1 | `11T Estado del Pago (Tablet)` | Estado del pago · en revisión | — | W | ☐ | ☐ | |
| ☐ | 1 | `12T Mi Plan (Tablet)` | Mi plan | — | W | ☐ | ☐ | |
| ☐ | 1 | `12Ta-mi-plan-sin-plan` | Mi plan · sin plan | CT-A-23 | W | ☐ | ☐ | |
| ☐ | 1 | `12Ti-congelar-plan` | Congelar plan · fechas elegidas | CT-A-7 | W | ☐ | ☐ | |

### C13–C15 Evaluations · PR 4 · 4 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `13T Evaluación Nutricional (Tablet)` | Evaluación nutricional · reserva tu evaluación | — | W | ☐ | ☐ | |
| ☐ | 3 | `13Ta-evaluacion-error-en-horarios` | Evaluación nutricional · sin citas y sin la tarjeta de oferta (no se pudieron cargar los horarios) | CT-A-24 | X | ☐ | ☐ | |
| ☐ | 1 | `14T Confirmar Evaluación (Tablet)` | Confirma tu cita · gratis | — | W | ☐ | ☐ | |
| ☐ | 1 | `15T Mis Evaluaciones (Tablet)` | Evaluación nutricional · varias citas y «Anteriores» | — | W | ☐ | ☐ | |

### C16 Invita a una amiga · PR 4 · 4 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `16T Mis Referidos (Tablet)` | Invita a una amiga | CT-A-5 | W | ☐ | ☐ | |
| ☐ | 1 | `16Th-invita-sin-plan-activo` | Invita a una amiga · sin plan pagado activo | CT-A-28 | W | ☐ | ☐ | |
| ☐ | 1 | `16Th2-invita-inactivo-con-invitadas` | Invita a una amiga · sin plan pagado, con amigas ya invitadas | — | W | ☐ | ☐ | |
| ☐ | 1 | `16Ts-invita-con-invitadas` | Invita a una amiga · con amigas invitadas | — | W | ☐ | ☐ | |

### C17 Invoices · PR 4 · 4 boards

Sign in as: lucia@; carla@ (quarterly plan, freeze); mariana@ (no plan, guest).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `17T Mis Facturas (Tablet)` | Mis facturas · factura elegida al lado de la lista | CT-A-3 | W | ☐ | ☐ | |
| ☐ | 1 | `17Tb-mis-facturas-vacio` | Mis facturas · vacío, con la tarjeta de datos encima | CT-A-25 | W | ☐ | ☐ | |
| ☐ | 1 | `17Tc-factura` | Factura a pantalla completa, abierta desde una notificación | CT-A-13 | W | ☐ | ☐ | |
| ☐ | 1 | `17Tn-mis-facturas-nada-elegido` | Mis facturas · ninguna factura elegida | CT-A-26 | W | ☐ | ☐ | |

### C18 Perfil · PR 2 · 1 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `18T Perfil (Tablet)` | Perfil | CT-A-1 | W | ☐ | ☐ | |

### C19 Notifications · PR 2 · 2 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `19T Notificaciones (Tablet)` | Notificaciones | — | W | ☐ | ☐ | |
| ☐ | 3 | `19Tb-notificaciones-vacio` | Notificaciones vacío (permiso apagado) | CT-A-27 | N | ☐ | ☐ | |

### C20–C26 Account pages · PR 2 · 10 boards

Sign in as: lucia@ (active plan); mariana@ (no plan); sofia@ (expired); a new sign-up.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `20T Recuperar Contraseña (Tablet)` | Recuperar contraseña | — | W | ☐ | ☐ | |
| ☐ | 1 | `21T Crear Contraseña (Tablet)` | Crea tu contraseña (activar cuenta) | — | W | ☐ | ☐ | |
| ☐ | 1 | `21Tb-cuenta-activada` | Tu cuenta está activa | CT-A-31 | W | ☐ | ☐ | |
| ☐ | 1 | `22T Editar Perfil (Tablet)` | Editar perfil | — | W | ☐ | ☐ | |
| ☐ | 1 | `23T Cambiar Contraseña (Tablet)` | Cambiar contraseña | — | W | ☐ | ☐ | |
| ☐ | 1 | `24T Cerrar Mi Cuenta (Tablet)` | Cerrar mi cuenta | — | W | ☐ | ☐ | |
| ☐ | 1 | `24Tb-cerrar-cuenta-pago-en-revision` | Cerrar mi cuenta · pago en revisión | CT-A-29 | W | ☐ | ☐ | |
| ☐ | 1 | `25T Enviar Comentarios (Tablet)` | Envíanos tu opinión | CT-A-4 | W | ☐ | ☐ | |
| ☐ | 1 | `25Tb-comentario-enviado` | Envíanos tu opinión · comentario enviado | CT-A-30 | W | ☐ | ☐ | |
| ☐ | 1 | `26T-cambio-de-correo-enlace` | Enlace de cambio de correo | CT-A-12 | W | ☐ | ☐ | |

## Staff app · phone (470 boards)

Boards in `design/staff/phone/`. Devices: iPhone 16 Pro · Android phone.


### E-A Access and common states · PR 2 (access) / 5 (common) · 37 boards

Sign in as: every role (one pass each role for the shell).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-A01` | Iniciar sesión · datos escritos | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-A01a` | Iniciar sesión · campos por revisar | EP-A-1 | W | ☐ | ☐ | |
| ☐ | 1 | `E-A02` | Iniciar sesión · credenciales incorrectas | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-A03` | Iniciar sesión · demasiados intentos | — | X | ☐ | ☐ | |
| ☐ | 1 | `E-A04` | Recuperar contraseña | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-A04a` | Recuperar contraseña · correo no válido | EP-A-9 | W | ☐ | ☐ | |
| ☐ | 3 | `E-A04b` | Recuperar contraseña · demasiadas solicitudes | EP-A-10 | X | ☐ | ☐ | |
| ☐ | 3 | `E-A04c` | Recuperar contraseña · no pudimos enviar el enlace | EP-A-11 | X | ☐ | ☐ | |
| ☐ | 1 | `E-A05` | Recuperar contraseña · revisa tu correo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-A06` | Crear contraseña · activar cuenta | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-A06a` | Enlace de contraseña · comprobando el enlace | EP-A-12 | W | ☐ | ☐ | |
| ☐ | 2 | `E-A06b` | Restablecer contraseña · crea una contraseña nueva | EP-A-14 | W | ☐ | ☐ | |
| ☐ | 2 | `E-A06c` | Crear contraseña · campos por revisar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-A06d` | Restablecer contraseña · las contraseñas no coinciden | EP-A-15 | W | ☐ | ☐ | |
| ☐ | 3 | `E-A06e` | Crear contraseña · no pudimos guardarla | EP-A-16 | X | ☐ | ☐ | |
| ☐ | 1 | `E-A07` | Crear contraseña · cuenta activa | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-A08` | Crear contraseña · invitación vencida | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-A08a` | Crear contraseña · invitación eliminada tras 30 días | EP-A-13 | W | ☐ | ☐ | |
| ☐ | 1 | `E-A09` | Restablecer contraseña · enlace vencido | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-A10` | Cambio de correo · confirmado | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-A10a` | Cambio de correo · confirmando el enlace | EP-A-17 | W | ☐ | ☐ | |
| ☐ | 2 | `E-A10b` | Cambio de correo · el enlace ya no sirve | EP-A-18 | W | ☐ | ☐ | |
| ☐ | 2 | `E-A10c` | Cambio de correo · enlace no válido | EP-A-19 | W | ☐ | ☐ | |
| ☐ | 2 | `E-A10d` | Cambio de correo · el correo ya lo usa otra cuenta | EP-A-20 | W | ☐ | ☐ | |
| ☐ | 1 | `E-A11` | Permiso de notificaciones · primer inicio | — | N | ☐ | ☐ | |
| ☐ | 3 | `E-A11a` | Mi agenda · hoja «¿Entrar con Face ID?» tras iniciar sesión | EP-A-6 | N | ☐ | ☐ | |
| ☐ | 3 | `E-A11b` | Mi agenda · hoja «¿Entrar con tu huella?» (Android) | EP-A-7 | N | ☐ | ☐ | |
| ☐ | 3 | `E-A11c` | Mi agenda · aviso «entras con Face ID» (en Android «con tu huella») | EP-A-8 | N | ☐ | ☐ | |
| ☐ | 1 | `E-A12` | Cargando · igual en toda la app (Mi agenda) | — | L | ☐ | ☐ | |
| ☐ | 1 | `E-A13` | Error de carga · igual en toda la app (Mi agenda) | — | X | ☐ | ☐ | |
| ☐ | 2 | `E-A13a` | Cualquier pantalla · «Algo salió mal» | EP-A-21 | W | ☐ | ☐ | |
| ☐ | 3 | `E-A13b` | Cualquier pantalla · sin conexión, con lo último guardado | EP-A-22 | X | ☐ | ☐ | |
| ☐ | 1 | `E-A14` | Iniciar sesión del equipo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-A15` | Bienvenida con Face ID | EP-A-3 | N | ☐ | ☐ | |
| ☐ | 3 | `E-A15a` | Apertura con Face ID · solo el logo y el aviso del sistema | EP-A-2 | N | ☐ | ☐ | |
| ☐ | 3 | `E-A15b` | Bienvenida con huella (Android) | EP-A-4 | N | ☐ | ☐ | |
| ☐ | 3 | `E-A15c` | Bienvenida · no pudimos entrar | EP-A-5 | X | ☐ | ☐ | |

### E-I Trainer · PR 5 · 27 boards

Sign in as: daniela@ (trainer).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-I01` | Mi agenda · hoy con próxima clase | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-I02` | Mi agenda · hoy todo cancelado (pliegue abierto, motivos distintos) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-I02a` | Mi agenda · una cancelada plegada («1 cancelada por el estudio»; igual «1 cancelada en pausa») | EP-A-25 | W | ☐ | ☐ | |
| ☐ | 1 | `E-I03` | Mi agenda · otro día de la semana | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-I04` | Mi agenda · día sin clases | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-I04a` | Mi agenda · hoy sin clases | EP-A-23 | W | ☐ | ☐ | |
| ☐ | 1 | `E-I05` | Lista de la clase · quién viene | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-I05a` | Lista de la clase · no se pudo cargar | EP-A-26 | X | ☐ | ☐ | |
| ☐ | 1 | `E-I06` | Tomar asistencia · falta marcar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-I06a` | Tomar asistencia · reabierta después de guardar | EP-A-27 | W | ☐ | ☐ | |
| ☐ | 3 | `E-I06b` | Tomar asistencia · no se pudo guardar | EP-A-29 | X | ☐ | ☐ | |
| ☐ | 1 | `E-I07` | Tomar asistencia · antes de empezar | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-I08` | Mi agenda · aviso «Asistencia guardada» | EP-A-24 | W | ☐ | ☐ | |
| ☐ | 1 | `E-I09` | Lista de la clase · sin reservas | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-I09a` | Tomar asistencia · clase sin reservas, ya terminada | EP-A-28 | W | ☐ | ☐ | |
| ☐ | 1 | `E-I10` | Reportar una falla · por unidad, falta contar qué pasó | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-I10a` | Reportar una falla · por unidad, nada elegido | EP-A-30 | W | ☐ | ☐ | |
| ☐ | 2 | `E-I10b` | Reportar una falla · descrita, sin número | EP-A-31 | W | ☐ | ☐ | |
| ☐ | 2 | `E-I10c` | Reportar una falla · el único equipo de su tipo, ya elegido | EP-A-32 | W | ☐ | ☐ | |
| ☐ | 3 | `E-I10d` | Reportar una falla · no se pudo enviar (igual por unidad) | EP-A-34 | X | ☐ | ☐ | |
| ☐ | 1 | `E-I11` | Reportar una falla · por cantidad | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-I11a` | Reportar una falla · por cantidad, ninguno utilizable | EP-A-33 | W | ☐ | ☐ | |
| ☐ | 2 | `E-I11b` | Reportar una falla · por cantidad, más dañados que utilizables | EP-A-35 | W | ☐ | ☐ | |
| ☐ | 1 | `E-I12` | Reportar una falla · sucursal sin equipos | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-I12a` | Reportar una falla · no se pudieron cargar los equipos | EP-A-37 | X | ☐ | ☐ | |
| ☐ | 1 | `E-I13` | Reportar una falla · enviado (por unidad) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-I13a` | Reportar una falla · enviado (por cantidad) | EP-A-36 | W | ☐ | ☐ | |

### E-S Assistant's day and cash · PR 5 · 26 boards

Sign in as: camila@ (assistant).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-S01` | Hoy · próxima clase, pendientes y más tarde | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-S01a` | Hoy · dos sucursales, tarjeta de sucursal cerrada | EP-A-49 | W | ☐ | ☐ | |
| ☐ | 2 | `E-S01b` | Hoy · tarjeta de sucursal abierta | EP-A-50 | W | ☐ | ☐ | |
| ☐ | 3 | `E-S01c` | Hoy · cargando las clases | EP-A-54 | L | ☐ | ☐ | |
| ☐ | 3 | `E-S01d` | Hoy · no se pudieron cargar las clases | EP-A-55 | X | ☐ | ☐ | |
| ☐ | 3 | `E-S01e` | Hoy · no se pudieron cargar las sucursales | EP-A-53 | X | ☐ | ☐ | |
| ☐ | 1 | `E-S02` | Hoy · ya no quedan clases (Norte, con dos sucursales) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-S03` | Hoy · buscando una clienta | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-S03a` | Hoy · buscando… (cargan los resultados) | EP-A-51 | W | ☐ | ☐ | |
| ☐ | 3 | `E-S03b` | Hoy · no se pudo buscar | EP-A-52 | X | ☐ | ☐ | |
| ☐ | 1 | `E-S04` | Caja · sin pagos en efectivo (Norte) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-S05` | Caja · conteo con diferencia | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-S05a` | Caja · conteo antes de escribir | EP-A-56 | W | ☐ | ☐ | |
| ☐ | 2 | `E-S05b` | Caja · el conteo cuadra | EP-A-57 | W | ☐ | ☐ | |
| ☐ | 2 | `E-S05c` | Caja · sobra efectivo | EP-A-58 | W | ☐ | ☐ | |
| ☐ | 2 | `E-S05d` | Caja · con una venta en efectivo anulada | EP-A-59 | W | ☐ | ☐ | |
| ☐ | 2 | `E-S05e` | Caja · conteo en un día sin ventas en efectivo (Norte) | EP-A-60 | W | ☐ | ☐ | |
| ☐ | 3 | `E-S05f` | Caja · no se pudo cerrar (igual «Solo puedes cerrar la caja de tus sucursales.») | EP-A-62 | X | ☐ | ☐ | |
| ☐ | 1 | `E-S06` | Caja · ¿cerrar la caja de hoy? | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-S06a` | Caja · ¿cerrar la caja de hoy? en cero (Norte) | EP-A-61 | W | ☐ | ☐ | |
| ☐ | 1 | `E-S07` | Caja · cerrada | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-S07a` | Caja · otra persona la cerró mientras tanto | EP-A-63 | W | ☐ | ☐ | |
| ☐ | 3 | `E-S07b` | Caja · no se pudo cargar | EP-A-64 | X | ☐ | ☐ | |
| ☐ | 1 | `E-S08` | Cerrar caja · desde Pagos (administración), sin efectivo (Norte) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-S08a` | Cerrar caja · desde Pagos (administración), conteo | EP-A-65 | W | ☐ | ☐ | |
| ☐ | 2 | `E-S08b` | Caja · cerrada, desde Pagos (administración) | EP-A-66 | W | ☐ | ☐ | |

### E-N Nutritionist · PR 5 · 21 boards

Sign in as: gabriela@ (nutritionist).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-N01` | Mi agenda · próxima cita y después | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-N01a` | Mi agenda · cita en curso, sin «Cancelar evaluación» | EP-A-38 | W | ☐ | ☐ | |
| ☐ | 2 | `E-N01b` | Mi agenda · sin teléfono para WhatsApp (igual «Celular incompleto para WhatsApp») | EP-A-39 | W | ☐ | ☐ | |
| ☐ | 1 | `E-N02` | Mi agenda · ¿cancelar esta evaluación? | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-N02a` | Mi agenda · ¿cancelar? una evaluación sin pagar | EP-A-40 | W | ☐ | ☐ | |
| ☐ | 1 | `E-N03` | Mi agenda · evaluación cancelada | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-N03a` | Mi agenda · no se pudo cancelar | EP-A-41 | X | ☐ | ☐ | |
| ☐ | 1 | `E-N04` | Mi agenda · sin evaluaciones | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-N05` | Mi disponibilidad · con horarios | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-N05a` | Mi disponibilidad · cargando (la nota se queda) | EP-A-42 | L | ☐ | ☐ | |
| ☐ | 3 | `E-N05b` | Mi disponibilidad · no se pudo cargar | EP-A-43 | X | ☐ | ☐ | |
| ☐ | 1 | `E-N06` | Mi disponibilidad · sin horarios | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-N07` | Nuevo horario · vacío | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-N07a` | Nuevo horario · una sola sucursal (igual al editar) | EP-A-44 | W | ☐ | ☐ | |
| ☐ | 2 | `E-N07b` | Nuevo horario · guardado rechazado («Se superpone…»; igual los demás motivos) | EP-A-48 | W | ☐ | ☐ | |
| ☐ | 1 | `E-N08` | Editar horario · con reservas | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-N09` | Rueda de hora · hora de fin | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-N09a` | Rueda de hora · hora de inicio | EP-A-45 | W | ☐ | ☐ | |
| ☐ | 2 | `E-N09b` | Rueda de hora · hora de fin con filas tachadas | EP-A-46 | W | ☐ | ☐ | |
| ☐ | 1 | `E-N10` | Editar horario · ¿aplicar el cambio? | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-N10a` | Editar horario · ¿quitar este horario? | EP-A-47 | W | ☐ | ☐ | |

### E-C Clients (search, file, new client) · PR 6 · 44 boards

Sign in as: camila@ (assistant), paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-C01` | Buscar clienta · inicio | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C01a` | Buscar clienta · buscando… | EP-B-1 | W | ☐ | ☐ | |
| ☐ | 3 | `E-C01b` | Buscar clienta · no se pudo buscar | EP-B-2 | X | ☐ | ☐ | |
| ☐ | 2 | `E-C01c` | Buscar clienta · administradora, antes de buscar | EP-B-3 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C02` | Buscar clienta · resultados | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-C03` | Buscar clienta · sin resultados | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-C04` | Buscar clienta · coordinadora, antes de buscar | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-C05` | Nueva clienta · completando | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C05b` | Nueva clienta · recomendación con código | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C05c` | Nueva clienta · código de una instructora | EP-B-4 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C06` | Nueva clienta · faltan datos | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C06a` | Nueva clienta · faltan datos, mitad inferior | EP-B-5 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C06b` | Nueva clienta · el correo ya pertenece a otra cuenta | EP-B-6 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C06c` | Nueva clienta · código de referido desconocido | EP-B-7 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C06d` | Nueva clienta · límite de correos de tu cuenta | EP-B-8 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C06e` | Nueva clienta · límite de correos de la destinataria | EP-B-9 | W | ☐ | ☐ | |
| ☐ | 3 | `E-C06f` | Nueva clienta · no se pudo crear la cuenta | EP-B-10 | X | ☐ | ☐ | |
| ☐ | 1 | `E-C07` | Nueva clienta · se registró sola desde la app | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C07a` | Se registró sola · enlace de verificación enviado | EP-B-11 | W | ☐ | ☐ | |
| ☐ | 3 | `E-C07b` | Se registró sola · no se pudo enviar el enlace | EP-B-12 | X | ☐ | ☐ | |
| ☐ | 2 | `E-C07c` | Se registró sola · reenvío limitado | EP-B-13 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C08` | Ficha · plan activo (asistente) | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-C08a` | Ficha · no se pudo cargar a la clienta | EP-C-169 | X | ☐ | ☐ | |
| ☐ | 1 | `E-C09` | Ficha · congelada y con el próximo plan pagado | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C09a` | Ficha · congelamiento pedido, por revisar | EP-B-16 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C10` | Ficha · sin plan activo (asistente) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C10a` | Ficha · pago por QR en revisión | EP-B-14 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C10b` | Ficha · coordinadora, sin plan activo | EP-B-15 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C11` | Ficha · plan vencido | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-C12` | Ficha · cuenta pendiente de activación | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C12a` | Ficha · se registró sola, espera verificación | EP-B-17 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C12b` | Ficha · cuenta pendiente, el enlace venció | EP-B-18 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C12c` | Ficha · cuenta pendiente reabierta desde Nueva clienta | EP-B-19 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C12d` | Ficha · cuenta pendiente, cambiando el correo | EP-B-20 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C12e` | Ficha · cuenta pendiente, correo cambiado | EP-B-21 | W | ☐ | ☐ | |
| ☐ | 3 | `E-C12f` | Ficha · cuenta pendiente, aviso de error en la tarjeta | EP-B-22 | X | ☐ | ☐ | |
| ☐ | 2 | `E-C12g` | Ficha · cuenta pendiente, reenvío limitado | EP-B-23 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C13` | Ficha · menú de la invitación | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C13a` | Menú de la invitación · no se puede cancelar | EP-B-24 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C13b` | Ficha · ¿cancelar la invitación? | EP-B-25 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C14` | Ficha · coordinadora (contacto en lugar de venta) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-C14a` | Ficha · coordinadora, no se la puede contactar | EP-B-26 | W | ☐ | ☐ | |
| ☐ | 2 | `E-C14b` | Ficha · coordinadora, último contacto fuera de Para contactar | EP-B-27 | W | ☐ | ☐ | |
| ☐ | 3 | `E-C14c` | Ficha · coordinadora, no se pudo anotar el contacto | EP-B-28 | X | ☐ | ☐ | |

### E-K Coordinator's contacts (Para contactar) · PR 6 · 8 boards

Sign in as: paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-K01` | Para contactar · lista | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-K01a` | Para contactar · lista con el tercer motivo (5 clientas) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-K02` | Para contactar · hoja de la clienta | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-K02a` | Para contactar · hoja, no se pudo marcar | EP-B-55 | X | ☐ | ☐ | |
| ☐ | 1 | `E-K03` | Para contactar · hoja sin teléfono | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-K03a` | Para contactar · hoja con celular incompleto y el tercer motivo | EP-B-53, EP-B-54 | W | ☐ | ☐ | |
| ☐ | 1 | `E-K04` | Para contactar · contactada | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-K05` | Para contactar · vacío | — | W | ☐ | ☐ | |

### E-R Bookings for a client · PR 6 · 27 boards

Sign in as: camila@ (assistant), paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-R01` | Reservar una clase · hoy | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R01a` | Reservar una clase · quedan pocos lugares en la tarjeta principal | EP-B-29 | W | ☐ | ☐ | |
| ☐ | 2 | `E-R01b` | Reservar una clase · plazo de más de 7 días, «Otra» | EP-B-30 | W | ☐ | ☐ | |
| ☐ | 2 | `E-R01c` | Reservar una clase · elige otra fecha | EP-B-31 | W | ☐ | ☐ | |
| ☐ | 2 | `E-R01d` | Reservar una clase · otro día elegido | EP-B-32 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R02` | Reservar una clase · sin clases de ese tipo | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R02a` | Reservar una clase · día sin clases | EP-B-33 | W | ☐ | ☐ | |
| ☐ | 2 | `E-R02b` | Reservar una clase · todas las clases del día canceladas | EP-B-34 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R03` | Detalle de clase · puede reservar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R03a` | Detalle de clase · ya tiene esta clase reservada | EP-B-35 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R04` | Detalle de clase · llena, lista de espera | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R04a` | Detalle de clase · ya está en la lista de espera | EP-B-36 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R05` | Detalle de clase · sin clases disponibles | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-R06` | Detalle de clase · la API no deja reservar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R06a` | Detalle de clase · otro rechazo (plan congelado) | EP-B-37 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R07` | Reservas · próximas (tras reservar) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R07a` | Reservas · reserva en una sucursal que no es tuya | EP-B-39 | W | ☐ | ☐ | |
| ☐ | 3 | `E-R07b` | Reservas · no se pudo cancelar | EP-B-40 | X | ☐ | ☐ | |
| ☐ | 1 | `E-R08` | Reservas · ¿cancelar esta reserva? | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R08a` | Reservas · reserva cancelada | EP-B-38 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R09` | Reservas · sin reservas próximas | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-R10` | Historial de clases | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-R10a` | Historial de clases · no se pudo cargar | EP-C-168 | X | ☐ | ☐ | |
| ☐ | 1 | `E-R11` | Historial · vacío | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-R12` | Reprogramar clase | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-R12b` | Reprogramar clase · cambio rechazado | EP-B-42 | W | ☐ | ☐ | |
| ☐ | 2 | `E-R12c` | Reprogramar clase · no hay otra clase ese día, con la clase de las 18:00 llena | EP-B-41 | W | ☐ | ☐ | |

### E-P Register payment · PR 6 · 19 boards

Sign in as: camila@ (assistant), paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-P01` | Elige un plan | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-P02` | Registrar pago · efectivo | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-P02a` | Registrar pago · efectivo cerrado por un pago en revisión | EP-B-48 | W | ☐ | ☐ | |
| ☐ | 2 | `E-P02b` | Registrar pago · sin sucursal donde cobrar | EP-B-49 | W | ☐ | ☐ | |
| ☐ | 2 | `E-P02c` | Registrar pago · aviso de rechazo en el pie (mismo diseño, once textos) | EP-B-50 | W | ☐ | ☐ | |
| ☐ | 1 | `E-P03` | Registrar pago · efectivo con factura (dos sucursales, al final) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-P03a` | Registrar pago · factura sin datos de una venta anterior | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-P03b` | Registrar pago · NIT o CI con caracteres que no acepta | EP-B-47 | W | ☐ | ☐ | |
| ☐ | 1 | `E-P04` | Registrar pago · renovación | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-P05` | Registrar pago · QR sin comprobante (al final) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-P05a` | Registrar pago · QR completo, arriba | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-P05b` | Registrar pago · QR completo, al final con la sucursal de la venta | EP-B-43 | W | ☐ | ☐ | |
| ☐ | 2 | `E-P05c` | Registrar pago · QR, preparando foto | EP-B-44 | W | ☐ | ☐ | |
| ☐ | 2 | `E-P05d` | Registrar pago · QR, subiendo la foto | EP-B-45 | W | ☐ | ☐ | |
| ☐ | 2 | `E-P05e` | Registrar pago · QR, comprobante listo para enviar | EP-B-46 | W | ☐ | ☐ | |
| ☐ | 1 | `E-P06` | Pago registrado · efectivo | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-P06a` | Pago registrado · efectivo, plan siguiente | EP-B-51 | W | ☐ | ☐ | |
| ☐ | 1 | `E-P07` | Comprobante enviado · QR | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-P07a` | Comprobante enviado · QR, plan siguiente | EP-B-52 | W | ☐ | ☐ | |

### E-H Horario and equipment faults · PR 6 · 15 boards

Sign in as: per board: every role.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-H01` | Horario · asistente | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-H01a` | Horario · otro día elegido | EP-B-56 | W | ☐ | ☐ | |
| ☐ | 2 | `E-H01b` | Horario · clases del día y una cancelada por mínimo plegada (Norte) | EP-B-57 | W | ☐ | ☐ | |
| ☐ | 1 | `E-H02` | Horario · administradora (solo lectura), al final | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H03` | Horario · coordinadora (solo lectura), con fallas abiertas | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H04` | Horario · día todo cancelado (otro día, plegado) | EP-B-59 | W | ☐ | ☐ | |
| ☐ | 2 | `E-H04a` | Horario · canceladas a la vista, causas distintas («3 canceladas» · Ocultar) | EP-B-58 | W | ☐ | ☐ | |
| ☐ | 1 | `E-H05` | Horario · día sin clases | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-H05a` | Horario · día sin clases, solo lectura (coordinadora) | EP-B-60 | W | ☐ | ☐ | |
| ☐ | 1 | `E-H06` | Fallas de equipos · abiertas | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H07` | Falla · detalle (por unidad, fuera de servicio) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H08` | Falla · ¿marcar resuelta? | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H09` | Fallas de equipos · tras marcar resuelta | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H10` | Fallas de equipos · resueltas | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H11` | Fallas de equipos · sin fallas abiertas (Norte) | — | W | ☐ | ☐ | |

### E-D Administrator · PR 7 · 130 boards

Sign in as: ana@ (administrator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-D01` | Inicio de la administradora · Hoy con pendientes | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D01a` | Hoy · todo al día (datos de este tablero: un día sin pendientes y las dos sucursales ya cerraron su caja) | EP-C-1 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D01b` | Hoy · pago confirmado | EP-C-2 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D01c` | Hoy · pago rechazado | EP-C-3 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D01d` | Hoy · dejaste de ver la app como Daniela | EP-C-5 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D01e` | Hoy · terminó el tiempo de ver la app como Daniela | EP-C-6 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D02` | Pagos pendientes · todo al día | EP-C-8 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D02a` | Pagos pendientes · por confirmar | EP-C-7 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D03` | Hoy · plan siguiente programado | EP-C-4 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D04` | Revisar pago · con descuento y factura | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D04a` | Revisar pago · al final, aviso de la factura sobre el botón | EP-C-12 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D04b` | Revisar pago · empieza más adelante, sin ser plan siguiente (dato de este tablero: Fabiola empieza el lun 30 nov) | EP-C-11 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D04c` | Revisar pago · todavía sin comprobante (dato de este tablero: Mariana no lo envió) | EP-C-13 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D04d` | Revisar pago · cargando el comprobante | EP-C-14 | L | ☐ | ☐ | |
| ☐ | 3 | `E-D04e` | Revisar pago · no se pudo mostrar el comprobante | EP-C-15 | X | ☐ | ☐ | |
| ☐ | 3 | `E-D04f` | Revisar pago · no se pudo registrar la decisión | EP-C-16 | X | ☐ | ☐ | |
| ☐ | 2 | `E-D04g` | Revisar pago · comprobante ampliado | EP-C-18 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D05` | Revisar pago · rechazar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D05a` | Revisar pago · rechazar, sin motivo todavía | EP-C-17 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D06` | Revisar pago · confirmado (solo lectura) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D06a` | Revisar pago · rechazado (solo lectura) | EP-C-9 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D06b` | Revisar pago · anulado (solo lectura) | EP-C-10 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D07` | Congelamientos · con un pedido (una decidida, retirada) | EP-C-19 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D08` | Congelamientos · sin pedidos | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D09` | Revisar congelamiento · pedido | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D09a` | Revisar congelamiento · ya empezó (dato de este tablero: pide desde el jue 26 nov) | EP-C-23 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D09b` | Revisar congelamiento · ya fue decidido | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D09b2` | Revisar congelamiento · no puedes decidir un congelamiento | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-D09b3` | Revisar congelamiento · no se pudo guardar la decisión | EP-C-24 | X | ☐ | ☐ | |
| ☐ | 3 | `E-D09c` | Revisar congelamiento · no se pudo cargar | EP-C-171 | X | ☐ | ☐ | |
| ☐ | 1 | `E-D10` | Revisar congelamiento · aprobado | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D10a` | Revisar congelamiento · rechazado, con su motivo (el vencimiento no se mueve) | EP-C-20 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D10b` | Revisar congelamiento · retirado por la clienta (el vencimiento no se mueve) | EP-C-21, EP-C-22 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D11` | Rechazar congelamiento · otro motivo, con mensaje | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D11a` | Rechazar congelamiento · sin motivo elegido | EP-C-25 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D11b` | Rechazar congelamiento · otro motivo, falta el mensaje | EP-C-26 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D12` | Cancelar una clase · otro día | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D12a` | Cancelar una clase · hoy, la próxima clase arriba | EP-C-27 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D12b` | Cancelar una clase · todas las sucursales | EP-C-28 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D12c` | Cancelar una clase · eligiendo la sucursal | EP-C-29 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D12d` | Cancelar una clase · elige otra fecha | EP-C-34 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D12e` | Cancelar una clase · fecha posterior elegida | EP-C-35 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D13` | Cancelar una clase · hoy ya no hay (Norte) | EP-C-30 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D13a` | Cancelar una clase · otro día sin clases | EP-C-31 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D13b` | Cancelar una clase · todas las clases del día canceladas | EP-C-32 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D13c` | Cancelar una clase · sin clases de ese tipo | EP-C-33 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D14` | Cancelar clase · confirmación | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D14a` | Cancelar clase · clase sin reservas | EP-C-36 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D14b` | Cancelar clase · una reserva | EP-C-37 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D14c` | Cancelar clase · reglas del estudio sin cargar | EP-C-38 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D14d` | Cancelar clase · rechazada (uno de cinco textos) | EP-C-39 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D15` | Cancelar clase · hecho | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D15a` | Cancelar clase · hecho, no tenía reservas | EP-C-40 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D15b` | Cancelar clase · hecho, tenía una reserva | EP-C-41 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D16` | Facturas · por subir | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D17` | Facturas · subidas | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D17a` | Facturas · subidas, todavía ninguna (dato de este tablero: todavía no se subió ninguna) | EP-C-42 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D18` | Facturas · nada por subir (dato de este tablero: las cuatro ya se subieron) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D19` | Factura del pago · por emitir | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D19a` | Factura del pago · pago anulado | EP-C-43 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D19b` | Factura del pago · la clienta no pidió factura | EP-C-44 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D19c` | Factura del pago · archivo rechazado | EP-C-49 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D19d` | Factura del pago · no se pudieron abrir los archivos | EP-C-50 | X | ☐ | ☐ | |
| ☐ | 2 | `E-D19e` | Factura del pago · actualiza la app para subir un PDF | EP-C-51 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D20` | Factura del pago · de dónde sale el archivo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D21` | Factura del pago · emitida | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D21a` | Factura del pago · emitida en PDF | EP-C-53 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D21b` | Factura del pago · factura ampliada | EP-C-54 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D21c` | Factura del pago · ¿quitar la factura? | EP-C-55 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D21d` | Factura del pago · factura quitada | EP-C-56 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D21e` | Factura del pago · no se pudo quitar | EP-C-57 | X | ☐ | ☐ | |
| ☐ | 1 | `E-D22` | Factura del pago · no se pudo subir (PDF elegido) | — | X | ☐ | ☐ | |
| ☐ | 3 | `E-D22a` | Factura del pago · no se pudo subir, con la foto elegida | EP-C-47 | X | ☐ | ☐ | |
| ☐ | 2 | `E-D22b` | Factura del pago · el pago fue anulado mientras tanto | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D22b2` | Factura del pago · el pago todavía no está confirmado | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D22b3` | Factura del pago · la clienta no pidió factura | EP-C-52 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D23` | Ver la app como… · el equipo | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D23a` | Ver la app como… · nadie a quien ver (dato de este tablero: nadie del equipo está activo) | EP-C-59 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D23b` | Ver la app como… · no se pudo empezar | EP-C-60 | X | ☐ | ☐ | |
| ☐ | 1 | `E-D24` | Ver la app como… · confirmar | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D25` | Viendo como Daniela · franja sobre su agenda | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D26` | Viendo como Daniela · su perfil | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D26a` | Viendo como Lorena (asistente) · franja y perfil de otro rol | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D26b` | Viendo como Gabriela (nutricionista) · franja y su perfil | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D26c` | Viendo como Ana (coordinadora) · franja y su perfil | EP-C-162 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D27` | Factura del pago · PDF elegido | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D27a` | Factura del pago · PDF subiendo al elegirlo | EP-C-45 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D27b` | Factura del pago · el PDF no se pudo subir al elegirlo | EP-C-46 | X | ☐ | ☐ | |
| ☐ | 1 | `E-D28` | Factura del pago · imagen elegida | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D28a` | Factura del pago · subiendo la factura | EP-C-48 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D29` | Factura del pago · PDF en grande | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D29a` | Factura del pago · PDF en grande sin páginas | EP-C-58 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D30` | Factura del pago · imagen en grande | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D31` | Sueldos del personal · por pagar, más adelante y pagado | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D31a` | Sueldos del personal · todo al día (dato de este tablero: Ana y Gabriela cobraron hoy) | EP-C-61 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D32` | Pagar sueldo · falta el comprobante | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32a` | Pagar sueldo · asistente (dato de este tablero: octubre de Lorena sin pagar) | EP-C-62 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32b` | Pagar sueldo · instructora (dato de este tablero: octubre de Camila sin pagar) | EP-C-63 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32c` | Pagar sueldo · coordinadora, con su QR con problema | EP-C-64, EP-C-65 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32d` | Pagar sueldo · sin QR (dato de este tablero: Gabriela no subió su QR) | EP-C-66 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32e` | Pagar sueldo · hoja del monto | EP-C-67 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32f` | Pagar sueldo · monto en cero | EP-C-68 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32g` | Pagar sueldo · hoja de la fecha | EP-C-69 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32h` | Pagar sueldo · fecha futura | EP-C-70 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32i` | Pagar sueldo · preparando la foto | EP-C-71 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32j` | Pagar sueldo · subiendo el comprobante | EP-C-72 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D32k` | Pagar sueldo · no se pudo subir el comprobante | EP-C-73 | X | ☐ | ☐ | |
| ☐ | 3 | `E-D32l` | Pagar sueldo · no se pudo marcar como pagado | — | X | ☐ | ☐ | |
| ☐ | 2 | `E-D32l2` | Pagar sueldo · fecha futura | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32l3` | Pagar sueldo · monto o fecha por revisar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32l4` | Pagar sueldo · su mes sigue abierto | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32l5` | Pagar sueldo · ya estaba pagado | EP-C-74 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D32m` | Pagar sueldo · ya no está por pagar | EP-C-75 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D32n` | Pagar sueldo · no se pudo cargar | EP-C-166 | X | ☐ | ☐ | |
| ☐ | 1 | `E-D33` | Pagar sueldo · comprobante adjunto | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D34` | Sueldos del personal · después de pagar (al final de la lista) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D35` | Detalle del sueldo · evaluaciones de Gabriela | EP-C-76 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D36` | QR de cobro del personal · QR visible | EP-C-77 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D36a` | QR de cobro del personal · avisar un problema | EP-C-78 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D36b` | QR de cobro del personal · no se pudo avisar | EP-C-79 | X | ☐ | ☐ | |
| ☐ | 2 | `E-D36c` | QR de cobro del personal · problema avisado | EP-C-80 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D36d` | QR de cobro del personal · sin QR (dato de este tablero: Gabriela no subió su QR) | EP-C-81 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D36e` | QR de cobro del personal · no se pudo cargar | EP-C-167 | X | ☐ | ☐ | |
| ☐ | 1 | `E-D37` | Fallas de equipos · resueltas, ninguna todavía (Norte) | EP-C-82 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D37a` | Fallas de equipos · sucursal abierta con sus fallas | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-D37b` | Fallas de equipos · una sola sucursal (dato de este tablero: el estudio tiene una sucursal) | EP-C-84 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D37c` | Fallas de equipos · sucursal abierta con tres sucursales (dato de este tablero: Centro, y una falla en Norte) | EP-C-83 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D38` | Falla · por cantidad, sin quedar fuera de servicio (dato de este tablero: una falla de Balones abierta en Achumani) | EP-C-85 | W | ☐ | ☐ | |
| ☐ | 2 | `E-D38a` | Falla · ¿marcar resuelta? (por cantidad) (dato de este tablero: una falla de Balones abierta en Achumani) | EP-C-86 | W | ☐ | ☐ | |
| ☐ | 3 | `E-D38b` | Falla · no se pudo marcar resuelta (dato de este tablero: una falla de Balones abierta en Achumani) | EP-C-87 | X | ☐ | ☐ | |

### E-F Profile, notifications, comments, referral code · PR 7 · 76 boards

Sign in as: per board: every role.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-F01` | Perfil · instructora | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F01a` | Perfil · con foto: «Cambiar foto» y «Quitar foto» (dato de este tablero: Daniela ya tiene foto) | EP-C-88 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F01b` | Perfil · subiendo la foto nueva | EP-C-89 | W | ☐ | ☐ | |
| ☐ | 3 | `E-F01c` | Perfil · no se pudo subir la foto | EP-C-90 | X | ☐ | ☐ | |
| ☐ | 2 | `E-F01d` | Perfil · quitando la foto (dato de este tablero: Daniela ya tiene foto) | EP-C-91 | W | ☐ | ☐ | |
| ☐ | 3 | `E-F01e` | Perfil · no se pudo quitar la foto (dato de este tablero: Daniela ya tiene foto) | EP-C-92 | X | ☐ | ☐ | |
| ☐ | 3 | `E-F01f` | Perfil · «Entrar con huella» apagado (Android) | — | N | ☐ | ☐ | |
| ☐ | 3 | `E-F01g` | Perfil · «Entrar con huella» encendido (Android) | EP-C-97 | N | ☐ | ☐ | |
| ☐ | 3 | `E-F01h` | Perfil · aviso «Face ID no está disponible» | EP-C-98 | N | ☐ | ☐ | |
| ☐ | 3 | `E-F01i` | Perfil · aviso «Tu huella no está disponible» (Android) | EP-C-99 | N | ☐ | ☐ | |
| ☐ | 2 | `E-F01j` | Perfil · instructora sin código de referido: «Tus pagos» con dos filas (Andrea Suárez) | EP-C-101 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F02` | Perfil · asistente (Face ID apagado) | EP-C-95 | N | ☐ | ☐ | |
| ☐ | 1 | `E-F03` | Perfil · administradora | EP-C-96, EP-C-102 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F04` | Perfil · coordinadora · ¿cerrar sesión? | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F05` | Perfil · contraseña actualizada (nutricionista, desplazado hasta abajo) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F06` | Notificaciones · con avisos sin leer | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-F06a` | Notificaciones · permiso desactivado: tarjeta sobre la lista | EP-C-103 | N | ☐ | ☐ | |
| ☐ | 2 | `E-F06b` | Notificaciones · grupo «3 clases asignadas» abierto | EP-C-105 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F06c` | Notificaciones · todo leído, tras «Marcar todo leído» | EP-C-106 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F06d` | Notificaciones (nutricionista) · grupos de evaluaciones | EP-C-110 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F07` | Notificaciones (administradora) · por revisar (tres comprobantes y un congelamiento) | EP-C-107 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F07a` | Notificaciones (administradora) · desplazado: ya revisados, decididos hoy y retirado por la clienta | EP-C-108, EP-C-109 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F07b` | Notificaciones (administradora) · otras etiquetas de grupo (dato de este tablero: avisos sin detalle de revisión) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F08` | Notificaciones · vacías (nutricionista; dato de este tablero: sin avisos) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F08a` | Notificaciones · vacías, rol sin agenda (coordinadora; dato de este tablero: sin avisos) | EP-C-104 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F09` | Cambiar contraseña · al llegar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F09a` | Cambiar contraseña · las contraseñas no coinciden | EP-C-111 | W | ☐ | ☐ | |
| ☐ | 3 | `E-F09b` | Cambiar contraseña · no pudimos cambiar la contraseña | EP-C-112 | X | ☐ | ☐ | |
| ☐ | 2 | `E-F09c` | Cambiar contraseña · la nueva tiene menos de 8 caracteres | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F10` | Cambiar contraseña · la actual no es correcta | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F11` | Envíanos tu opinión | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F11a` | Envíanos tu opinión · al llegar, sin tipo ni comentario | EP-C-113 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F11b` | Envíanos tu opinión · falta el tipo | EP-C-114 | W | ☐ | ☐ | |
| ☐ | 3 | `E-F11c` | Envíanos tu opinión · comentario demasiado corto | EP-C-115 | X | ☐ | ☐ | |
| ☐ | 3 | `E-F11d` | Envíanos tu opinión · no pudimos enviar tu comentario | EP-C-116 | X | ☐ | ☐ | |
| ☐ | 2 | `E-F11e` | Envíanos tu opinión · límite del día | EP-C-117 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F12` | Envíanos tu opinión · gracias | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F13` | Tu código de referido | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-F13a` | Tu código de referido · no se pudo cargar | EP-C-163 | X | ☐ | ☐ | |
| ☐ | 2 | `E-F13b` | Tu código de referido · aviso «Código copiado» | EP-C-122 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F13c` | Tu código de referido · cambiado hace menos de 30 días (dato de este tablero: lo cambió el sáb 21 nov) | EP-C-118 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F14` | Hoja «Editar tu código» · disponible | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F14a` | Hoja «Editar tu código» · ya está en uso | EP-C-120 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F14b` | Hoja «¿Cambiar tu código?» · confirmar | EP-C-119 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F14c` | Hoja «Editar tu código» · no permitido | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F14d` | Hoja «Editar tu código» · es tu código actual (al abrirla) | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-F14e` | Hoja «Editar tu código» · demasiado corto | — | X | ☐ | ☐ | |
| ☐ | 3 | `E-F14f` | Hoja «Editar tu código» · el servidor lo rechazó: cambiado hace poco | — | X | ☐ | ☐ | |
| ☐ | 2 | `E-F14g` | Tu código de referido · aviso «Código actualizado» | EP-C-123 | W | ☐ | ☐ | |
| ☐ | 3 | `E-F14h` | Hoja «Editar tu código» · error al guardar | EP-C-121 | X | ☐ | ☐ | |
| ☐ | 1 | `E-F15` | Notificaciones · deslizar para borrar | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F15a` | Notificaciones · borrada, con «Deshacer» | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F18` | Comentarios · nuevos | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F18a` | Comentarios · pestaña vacía (Nuevos con el filtro «Otro») | EP-C-124 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F18b` | Comentarios · más de 50: «Ver más comentarios» al final (dato de este tablero: 64 resueltos) | EP-C-125 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F18c` | Comentarios · «Revisados» abierta: el conteo pasa a ella | EP-C-126 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F19` | Comentario · detalle | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-F19a` | Comentario · guardado | EP-C-128 | W | ☐ | ☐ | |
| ☐ | 3 | `E-F19b` | Comentario · no se pudo guardar | EP-C-129 | X | ☐ | ☐ | |
| ☐ | 3 | `E-F19c` | Comentario · desde la app del personal (Android) | EP-C-130 | N | ☐ | ☐ | |
| ☐ | 3 | `E-F19d` | Comentario · no se pudo cargar | EP-C-170 | X | ☐ | ☐ | |
| ☐ | 1 | `E-F20` | Notificaciones (administradora) · comentarios con su texto | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F21` | Tu código de referido · código largo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F22` | Tu código de referido · hoja del sistema para compartir (ilustrativa) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F23` | Perfil · administradora · desplazado hasta abajo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F24` | Perfil · instructora · desplazado hasta abajo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F25` | Comentarios · hoja Filtrar | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-F25a` | Comentarios · hoja Filtrar con el conteo aún cargando | EP-C-127 | L | ☐ | ☐ | |
| ☐ | 1 | `E-F26` | Comentarios · con filtro «Problema» | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F27` | Perfil · asistente · desplazado hasta abajo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F28` | Perfil · instructora · ¿cerrar sesión? (desde abajo) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F29` | Perfil · nutricionista | EP-C-94 | W | ☐ | ☐ | |
| ☐ | 2 | `E-F29a` | Perfil · sin biometría en el celular: «Ajustes» con dos filas | EP-C-100 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F30` | Perfil · nutricionista · desplazado hasta abajo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-F31` | Perfil · coordinadora (su QR tiene un problema) | EP-C-93 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F32` | Perfil · coordinadora · desplazado hasta abajo | — | W | ☐ | ☐ | |

### E-M Mis pagos, statement, payout QR · PR 7 · 40 boards

Sign in as: daniela@ (trainer), gabriela@, camila@.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-M01` | Mis pagos · periodo en curso (instructora) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01a` | Mis pagos · periodo terminado, esperando aprobación (dato de este tablero: administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov) | EP-C-131 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01b` | Mis pagos · periodo terminado, aún no llega el día de aprobación (dato de este tablero: la liquidación de Ana cerró el mar 24 nov y su octubre se pagó el jue 26 nov) | EP-C-132 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01c` | Mis pagos · varias liquidaciones aprobadas sin pagar (dato de este tablero: el septiembre de Ana tampoco se pagó) | EP-C-133 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01d` | Mis pagos · último pago con comprobante: «Ver comprobante» en la tarjeta (dato de este tablero: Andrea, liquidada del dom 1 nov al mar 17 nov, cobró el mié 18 nov) | EP-C-134 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01e` | Mis pagos · último pago sin liquidación (dato de este tablero: como M01d, más un pago a mano de Bs 150,50 el jue 26 nov) | EP-C-135 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01f` | Mis pagos · periodo abierto de la nutricionista (dato de este tablero: el octubre de Gabriela se pagó el jue 26 nov) | EP-C-137 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01g` | Mis pagos · pagos sin ninguna liquidación: lista «Pagos» (dato de este tablero: a Lorena le pagaron a mano, sin liquidaciones) | EP-C-138 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01h` | Mis pagos · fila pagada cuyo pago ya no está en la lista: «Pagado» (dato de este tablero: el pago de septiembre de Daniela se anuló después) | EP-C-139 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M01i` | Mis pagos · comprobante abierto (dato de este tablero: como M01d) | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-M01j` | Mis pagos · no se pudo mostrar el comprobante (dato de este tablero: como M01d) | EP-C-143 | X | ☐ | ☐ | |
| ☐ | 1 | `E-M02` | Mis pagos · coordinadora: por cobrar, «Otros pagos» y su QR con problema al final (Ana Méndez) | EP-C-140, EP-C-141 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M03` | Mis pagos · por cobrar (nutricionista, Gabriela Rojas) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-M04` | Mis pagos · vacío (instructora; dato de este tablero: una instructora nueva, sin pagos ni QR) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-M04a` | Mis pagos · vacío (coordinadora): sin botón de agenda, con la fila del QR (dato de este tablero: una coordinadora nueva, sin pagos ni QR) | EP-C-142 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M05` | Mis pagos · asistente, desde Perfil: periodo abierto de un sueldo (Lorena Choque) | EP-C-136 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M06` | Liquidación · pagada con comprobante: franja con miniatura y flecha (octubre de Daniela) | EP-C-147 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06a` | Liquidación · periodo en curso, con su día de aprobación (noviembre de Ana Méndez) | EP-C-144 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06b` | Liquidación · cerrada, sin aprobar (dato de este tablero: administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov) | EP-C-145 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06c` | Liquidación · aprobada, sin pagar · nutricionista: «Evaluaciones» y su pista (octubre de Gabriela Rojas) | EP-C-146, EP-C-149 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06d` | Liquidación · pagada por un monto distinto del total (dato de este tablero: administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov; le pagaron Bs 1.250 el mié 18 nov) | EP-C-148 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06e` | Liquidación · coordinadora: base, clientas nuevas y bono, sin pista (octubre de Ana Méndez) | EP-C-150 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06f` | Liquidación · asistente: sueldo mensual, un solo concepto sin pista (octubre de Lorena Choque) | EP-C-151 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06g` | Liquidación · concepto de un tipo que la app no conoce: «Otros» (dato de este tablero: Lorena tiene Bs 120 de horas extra en noviembre) | EP-C-152 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M06h` | Liquidación · ya no está (dato de este tablero: administración volvió a calcular la liquidación que Daniela abrió) | EP-C-156 | W | ☐ | ☐ | |
| ☐ | 3 | `E-M06i` | Liquidación · no se pudo cargar (Daniela) | EP-C-164 | X | ☐ | ☐ | |
| ☐ | 1 | `E-M07` | Liquidación · un concepto por día (clases de octubre de Daniela) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-M07a` | Liquidación · un concepto: líneas sin fecha unidas en una fila (dato de este tablero: administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov, con líneas que no dicen su clase) | EP-C-153 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M07b` | Liquidación · un concepto: comisiones, una fila por clienta (dato de este tablero: administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov) | EP-C-154 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M07c` | Liquidación · un concepto: clase con clientas extra (dato de este tablero: la tarifa de Camila Rojas paga 4 clientas por clase y Bs 10 por cada extra) | EP-C-155 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M08` | Mi QR de cobro · administración avisó un problema (Ana Méndez) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-M08a` | Mi QR de cobro · problema avisado sin motivo (dato de este tablero: administración no escribió el motivo del QR de Ana) | EP-C-160 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M09` | Mi QR de cobro · guardado (Daniela) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-M09a` | Mi QR de cobro · aviso breve tras guardar (dato de este tablero: la instructora nueva de M04 acaba de subir su QR) | EP-C-157 | W | ☐ | ☐ | |
| ☐ | 2 | `E-M09b` | Mi QR de cobro · QR ampliado a pantalla completa (Daniela) | EP-C-161 | W | ☐ | ☐ | |
| ☐ | 3 | `E-M09c` | Mi QR de cobro · no se pudo cargar | EP-C-165 | X | ☐ | ☐ | |
| ☐ | 1 | `E-M10` | Mi QR de cobro · sin subir (dato de este tablero: la instructora nueva de M04) | — | W | ☐ | ☐ | |
| ☐ | 3 | `E-M10a` | Mi QR de cobro · no se pudo guardar (dato de este tablero: la instructora nueva de M04) | EP-C-159 | X | ☐ | ☐ | |
| ☐ | 1 | `E-M11` | Mi QR de cobro · subiendo (dato de este tablero: la instructora nueva de M04) | — | W | ☐ | ☐ | |
| ☐ | 2 | `E-M11a` | Mi QR de cobro · preparando la foto elegida (dato de este tablero: la instructora nueva de M04) | EP-C-158 | W | ☐ | ☐ | |

## Staff app · tablet (73 boards)

Boards in `design/staff/tablet/`. Devices: iPad Pro 11 · Android tablet.


### E-A Access and common states · PR 2 (access) / 5 (common) · 8 boards

Sign in as: every role (one pass each role for the shell).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-A04T-recuperar-contrasena` | Recuperar contraseña | ET-A-1 | W | ☐ | ☐ | |
| ☐ | 1 | `E-A06T-crear-contrasena` | Crear contraseña · activar cuenta | ET-A-2 | W | ☐ | ☐ | |
| ☐ | 1 | `E-A10T-cambio-de-correo` | Cambio de correo · confirmado | ET-A-3 | W | ☐ | ☐ | |
| ☐ | 1 | `E-A11T-permiso-de-notificaciones` | Permiso de notificaciones · primer inicio, sobre Mi agenda | ET-A-4 | N | ☐ | ☐ | |
| ☐ | 1 | `E-A12T-cargando` | Cargando · igual en toda la app (Mi agenda) | ET-A-5 | L | ☐ | ☐ | |
| ☐ | 1 | `E-A13T-error-de-carga` | Error de carga · igual en toda la app (Mi agenda) | ET-A-6 | X | ☐ | ☐ | |
| ☐ | 1 | `E-A14T-iniciar-sesion` | Iniciar sesión del equipo | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-A15T-hola-de-nuevo` | Iniciar sesión · bienvenida con Face ID («Hola de nuevo») | ET-A-7 | N | ☐ | ☐ | |

### E-I Trainer · PR 5 · 4 boards

Sign in as: daniela@ (trainer).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-I01T-mi-agenda-con-lista` | Mi agenda con la lista de la clase | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-I01T-mi-agenda` | Mi agenda · hoy con próxima clase (columna de 560) | ET-A-8 | W | ☐ | ☐ | |
| ☐ | 1 | `E-I06T-tomar-asistencia` | Tomar asistencia · falta marcar, con «Guardar asistencia» | ET-A-9 | W | ☐ | ☐ | |
| ☐ | 1 | `E-I10T-reportar-una-falla` | Reportar una falla · por unidad, falta contar qué pasó | ET-A-10 | W | ☐ | ☐ | |

### E-S Assistant's day and cash · PR 5 · 3 boards

Sign in as: camila@ (assistant).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-S01T-hoy` | Hoy · próxima clase, pendientes y más tarde | ET-A-14 | W | ☐ | ☐ | |
| ☐ | 3 | `E-S01T2-hoy-android` | Hoy · asistente en tablet Android (barra de pestañas de Android) | ET-A-68 | N | ☐ | ☐ | |
| ☐ | 1 | `E-S05T-cerrar-caja` | Caja · conteo con diferencia | ET-A-30 | W | ☐ | ☐ | |

### E-N Nutritionist · PR 5 · 3 boards

Sign in as: gabriela@ (nutritionist).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-N01T-mi-agenda` | Mi agenda · próxima cita y después | ET-A-11 | W | ☐ | ☐ | |
| ☐ | 1 | `E-N05T-mi-disponibilidad` | Mi disponibilidad · con horarios, el de Lunes elegido y su edición al lado | ET-A-12 | W | ☐ | ☐ | |
| ☐ | 1 | `E-N07T-nuevo-horario` | Nuevo horario · formulario vacío al lado de la lista | ET-A-13 | W | ☐ | ☐ | |

### E-C Clients (search, file, new client) · PR 6 · 7 boards

Sign in as: camila@ (assistant), paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-C01T-buscar-clienta` | Buscar clienta · asistente, nada elegido («Selecciona una clienta…») | ET-A-15 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C02T-buscar-clienta-con-ficha` | Buscar clienta · resultados con la ficha de la elegida al lado (C02 + C08) | ET-A-16 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C04T-buscar-clienta` | Buscar clienta · coordinadora, nada elegido | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-C05T-nueva-clienta` | Nueva clienta · completando | ET-A-23 | W | ☐ | ☐ | |
| ☐ | 3 | `E-C05T2-selector-de-pais-android` | Nueva clienta · selector de país abierto en tablet Android | ET-A-69 | N | ☐ | ☐ | |
| ☐ | 1 | `E-C08T-ficha` | Ficha a pantalla completa · abierta desde Nueva clienta, un aviso o Para contactar (estirada) | ET-A-20 | W | ☐ | ☐ | |
| ☐ | 1 | `E-C14T-buscar-clienta-coordinadora` | Buscar clienta · coordinadora, con la ficha de Carla al lado (contacto en lugar de venta) | ET-A-19 | W | ☐ | ☐ | |

### E-K Coordinator's contacts (Para contactar) · PR 6 · 1 boards

Sign in as: paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-K01T-para-contactar` | Para contactar · lista | ET-A-36 | W | ☐ | ☐ | |

### E-R Bookings for a client · PR 6 · 7 boards

Sign in as: camila@ (assistant), paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-R01T-reservar-una-clase` | Reservar una clase · hoy | ET-A-24 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R03T-detalle-de-clase` | Detalle de clase · puede reservar | ET-A-25 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R07T-reservas-en-el-panel` | Buscar clienta con «Reservas de Lucía» en el panel · próximas | ET-A-17 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R07T-reservas` | Reservas de Lucía a pantalla completa · próximas (estirada) | ET-A-21 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R10T-historial-en-el-panel` | Buscar clienta con «Reservas de Lucía» en el panel · historial | ET-A-18 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R10T-historial` | Historial de clases a pantalla completa (estirado) | ET-A-22 | W | ☐ | ☐ | |
| ☐ | 1 | `E-R12T-reprogramar-clase` | Reprogramar clase · lista de clases (estirado) | ET-A-26 | W | ☐ | ☐ | |

### E-P Register payment · PR 6 · 3 boards

Sign in as: camila@ (assistant), paula@ (coordinator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-P01T-elige-un-plan` | Elige un plan · planes disponibles en dos columnas | ET-A-27 | W | ☐ | ☐ | |
| ☐ | 1 | `E-P02T-registrar-pago` | Registrar pago · efectivo | ET-A-28 | W | ☐ | ☐ | |
| ☐ | 1 | `E-P06T-pago-registrado` | Pago registrado · efectivo | ET-A-29 | W | ☐ | ☐ | |

### E-H Horario and equipment faults · PR 6 · 5 boards

Sign in as: per board: every role.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-H01T-horario` | Horario · asistente, con la clase elegida al lado | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-H01T2-horario-clase-completa` | Horario · asistente, día con clases, la clase completa elegida al lado | ET-A-31 | W | ☐ | ☐ | |
| ☐ | 1 | `E-H02T-horario-administradora` | Horario · administradora, con «Cancelar una clase» y la clase elegida al lado | ET-A-32 | W | ☐ | ☐ | |
| ☐ | 1 | `E-H03T-horario-coordinadora` | Horario · coordinadora, con «Fallas de equipos» y la clase elegida al lado | ET-A-33 | W | ☐ | ☐ | |
| ☐ | 1 | `E-H06T-fallas-con-falla` | Fallas de equipos · abiertas, con la falla del Reformer 4 al lado (H06 + H07) | ET-A-37, ET-A-38 | W | ☐ | ☐ | |

### E-D Administrator · PR 7 · 16 boards

Sign in as: ana@ (administrator).

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-D01T-hoy` | Inicio de la administradora · Hoy | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D01T2-hoy-estirado` | Hoy · administradora, estirado (mosaicos en dos filas, como el código) | ET-A-39 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D02T-pagos-pendientes` | Pagos pendientes · con pagos, el de Mariana al lado | ET-A-40 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D02aT-pagos-con-revision` | Pagos pendientes con la revisión al lado | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-D04T-revisar-pago` | Revisar pago · con descuento y factura (Sofía elegida en Pagos pendientes) | ET-A-41 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D07T-congelamientos` | Congelamientos · con un pedido, el de Valeria al lado | ET-A-42 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D09T-revisar-congelamiento` | Revisar congelamiento · pedido | ET-A-43 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D12aT-cancelar-una-clase` | Cancelar una clase · hoy, elegir clase (estirado) | ET-A-44 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D14T-cancelar-clase` | Cancelar clase · motivo y confirmación, al lado de la clase elegida | ET-A-45 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D16T-facturas-con-factura` | Facturas por subir con la factura del pago elegido al lado, por emitir (D16 + D19) | ET-A-34, ET-A-35 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D23T-ver-la-app-como` | Ver la app como… · el equipo (columna de 560) | ET-A-50 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D25T-viendo-como` | Viendo como Daniela · franja a todo el ancho sobre su agenda | ET-A-51 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D31T-sueldos` | Sueldos del personal · por pagar, más adelante y pagado, con el de Ana al lado | ET-A-46 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D32T-pagar-sueldo` | Pagar sueldo · falta el comprobante (Gabriela elegida en Sueldos) | ET-A-47 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D35T-detalle-del-sueldo` | Detalle del sueldo · evaluaciones de Gabriela, al lado de Pagar sueldo | ET-A-48 | W | ☐ | ☐ | |
| ☐ | 1 | `E-D36T-qr-de-cobro-del-personal` | QR de cobro del personal · QR guardado, al lado de Pagar sueldo | ET-A-49 | W | ☐ | ☐ | |

### E-F Profile, notifications, comments, referral code · PR 7 · 10 boards

Sign in as: per board: every role.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-F01T-perfil` | Perfil · instructora (estirado) | ET-A-54 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F02T-perfil-asistente` | Perfil · asistente, con «Historial de pagos» (estirado) | ET-A-56 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F03T-perfil-administradora` | Perfil · administradora, con «Ver la app como…» y «Comentarios» (estirado) | ET-A-58 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F06T-notificaciones` | Notificaciones · con avisos sin leer (estirado) | ET-A-59 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F09T-cambiar-contrasena` | Cambiar contraseña · formulario (estirado) | ET-A-60 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F11T-envianos-tu-opinion` | Envíanos tu opinión · formulario (columna de 560) | ET-A-61 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F13T-tu-codigo-de-referido` | Tu código de referido · código (estirado) | ET-A-62 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F18T-comentarios-con-comentario` | Comentarios · nuevos, con el de Isabel al lado (F18 + F19) | ET-A-52, ET-A-53 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F29T-perfil-nutricionista` | Perfil · nutricionista (estirado) | ET-A-55 | W | ☐ | ☐ | |
| ☐ | 1 | `E-F31T-perfil-coordinadora` | Perfil · coordinadora (estirado) | ET-A-57 | W | ☐ | ☐ | |

### E-M Mis pagos, statement, payout QR · PR 7 · 6 boards

Sign in as: daniela@ (trainer), gabriela@, camila@.

| ✓ | Tier | Board | State | Inventory | Method | Apple | Android | Finding |
|---|---|---|---|---|---|---|---|---|
| ☐ | 1 | `E-M01T-mis-pagos` | Mis pagos · historial con el periodo en curso al lado (instructora) | — | W | ☐ | ☐ | |
| ☐ | 1 | `E-M01dT-mis-pagos-ultimo-pago` | Mis pagos · último pago (columna de 560) | ET-A-64 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M06T-liquidacion` | Liquidación · pagada, al lado del historial (octubre de Daniela) | ET-A-65 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M07T-liquidacion-por-dia` | Liquidación · un concepto por día, al lado de la liquidación | ET-A-66 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M09T-mi-qr-de-cobro` | Mi QR de cobro · guardado (estirado) | ET-A-63 | W | ☐ | ☐ | |
| ☐ | 1 | `E-M09bT-imagen-en-grande` | Imagen en grande · QR de cobro (columna de 480) | ET-A-67 | W | ☐ | ☐ | |
