# Redesign audit report («opción 3», both mobile apps)

Final audit of the «opción 3» redesign after its seven PRs (#421, #422, #423, #425, #426, #428, #430), before the native release 1.3.1. Walked against [`redesign-audit-checklist.md`](./redesign-audit-checklist.md). Nothing was fixed here: the owner chooses the fixes. Batch 1a of the client findings is already being fixed in [#437](https://github.com/DaleneyRuben/emma-pilates/pull/437) and is marked «fixed in #437» below (not yet walked on a device).

## Summary

- **Head audited:** `main` at `8abfcf43d` (2026-12-02).
- **Tests:** client-mobile Jest 168 suites / 918 tests, mobile-core 159 / 664, staff-mobile 132 / 640, all passing; `tsc --noEmit` and ESLint clean in the three packages.
- **Nothing is broken in the main journeys walked.** Sign-in, booking, cancelling, buying a plan up to the receipt, Mi plan, evaluations, Invita, Perfil and account pages (client); every staff role's home, agenda and roster, cash close (with E34), client search and file, pending payments and review, profile pages (staff). No crash, no red screen, no failed request.
- **The redesign is not finished on the staff tablet.** Owner decision 7 (list and detail side by side) is only built for Mi agenda and Buscar clienta. About fifteen screens drawn in two columns still stretch the phone view (S1).
- **Four planned code fixes did not land:** E35, E36, E37 and E38, assigned to PR 6 (S2–S5).
- **Two Android text truncations** in the client's class detail (C8, C9) and one on the staff payments list (S6).
- **Launch without a working network is broken in both apps** (B1, B2): a stalled network leaves the logo or a blank screen up for good, and no network lands on the sign-in screen instead of the error with «Reintentar». Not caused by the redesign.
- The rest are design differences against the boards: mostly back controls without the previous screen's name, labels and icons, fixed footers where the boards end the content with the action, and empty states with an icon instead of the illustration.

| Severity | Client | Staff | Both apps | Total |
|---|---|---|---|---|
| Bug | 2 | 5 | 2 | 9 |
| Design difference | 12 | 11 | — | 23 |
| Wording | — | 1 | — | 1 |
| Accessibility | — | — | 1 | 1 |
| Minor | 6 | 3 | 1 | 10 |
| Already fixed in #437 (client batch 1a) | 8 | — | — | 8 |

Rows marked «to confirm» were reported by an independent reviewer and not yet confirmed on a second look; they are counted separately at the end of each section.

## How it was verified

- **Devices:** iPhone 16 Pro (iOS 18.2), iPad Pro 11-inch (M4), Android phone `Medium_Phone_API_36.1`, Android tablet `Pilates_Tablet` (1600 × 2560 portrait; it had an old 1.2.1 build without `ExpoLocalAuthentication`, replaced with the phone's 1.3.0 development APKs). Development builds against a local API (port 3140), worker and Metro (8196 client, 8197 staff), text size at the default.
- **Data:** a fresh fixtures database (Test 5A: Lucía with an 8-class pack, Mariana without a plan, Sofía expired, Valeria expiring, Isabel with 0 classes; payments seeded with `apps/staff-mobile/.maestro/seed.mjs`, one rejected), and a copy of the walkthrough database `emma_vacia` for every staff role (seeded through the API: a class with five clients, three transfers to review).
- **Walks:** scratch Maestro flows (not committed) per account and role. 554 screenshots: iPhone 267, Android phone 111, iPad 121, Android tablet 55. Every board was rendered to PNG at its own size with Playwright and paired with the app shot.
- **Independent cross-checks:** four subagents, each given the boards, the screenshots and the code but not my findings: client phone, client tablet, staff phone, and the E1–E47 rows in code. Their findings were merged only after I confirmed them on a screenshot or in the code; the rest are listed as «to confirm».
- **Evidence:** the side-by-side sheets are on the branch [`evidence/redesign-audit`](https://github.com/DaleneyRuben/emma-pilates/tree/evidence/redesign-audit) (`s<N>.jpg` are my sheets, `xc1-*`, `xc2-*`, `xc3-*` the reviewers'). Each finding names its sheet.

## Owner decisions (2026-12-01)

| # | Decision | Status |
|---|---|---|
| 1 | No other clients' initials in the client app | Done (C02, C05, 02T, 05T); staff still see who comes (E-S01) |
| 2 | «Tus invitadas» with her own invitees | Not walked: no client with invitees in the data. Code present (`C16s`). |
| 3 | «N lugares», «1 lugar», «Llena» | Done (C03, 03T, C04) |
| 4 | Dot under booked days | Done (C03, 03T) |
| 5 | Promotions strip without «Ver más» | Not walked: no published promotion in the data |
| 6 | Option-3 wording | Done on the client screens walked; missing «Por revisar · N pagos» on Pagos pendientes (S8) |
| 7 | Staff tablet in two columns | **Only Mi agenda and Buscar clienta** (S1) |
| 8 | Mi agenda: next class on top | Done (E-I01, E-I01T) |
| 9 | Skeleton while loading | See «Forced states» |
| 10 | Destructive outline | Done in every sheet walked («Cerrar sesión», «Sí, cancelar reserva», «Rechazar»); see S15 for E-D04a |

## Error rows E1–E47

Checked in the code by an independent reviewer and confirmed by me for the rows below.

- **Fixed:** E1, E2, E3, E4, E5, E6, E7, E9, E11, E12, E14, E15, E17, E20, E21, E23, E24, E28, E30, E31, E34, E39, E40, E41, E42, E44, E45, E47.
- **Kept by design or board only:** E8, E13, E16, E18, E19, E22, E25, E26 (02Tn draws nothing either), E27, E29, E33 (PR 5 kept «Bs 0,00» on the zero-close sheet to match E-S06a; the summary still says «Bs 0»), E43, E46.
- **Not fixed:** E35, E36, E37, E38 (S2–S5); E32, board-dependent («Hoy no tienes clases» and «Sin equipos registrados» still offer no next step; PR 5 handed it to PR 6, which does not mention it).
- **Notes:** E10 now says «Emma Pilates Studio», but the installed app is named «Emma Pilates» (`apps/client-mobile/app.json:3`), so the Settings entry the message points to has another name. E6: if the reload after `session_has_capacity` fails, the whole detail turns into the failure screen.

## Client app

### Already fixed in #437 (batch 1a)

| # | Screen and state | Device | Board | Expected → actual | Sheet |
|---|---|---|---|---|---|
| C1 | Class detail (bookable, booked, full, no plan) | all | C04l, C04p, C04b, C04c, 04T | The action and its line end the content (rule 27) → a fixed white footer cut «Sobre la clase»; on tablet the button sat at the foot of the panel | s2, s3, s9, s14 |
| C2 | Class detail · back | iPhone, Android | C04l, C04b, C04p | «‹ Reservar» → bare chevron | s2 |
| C3 | Access on tablet · Crea tu cuenta, Recuperar | iPad, Android tablet | 01Tb, 20T | «‹ Iniciar sesión» → bare chevron | s18 |
| C4 | Mis reservas empty, history empty | all | C05b, C05e, 07Te | Illustration in a large disc (rule 24) → small icon disc | s10 |
| C5 | Recuperar contraseña · sent | iPhone, iPad | C20b, 20T | Left title and a white card with a check disc → centred solid badge and centred title | s13, s18 |
| C6 | Form error summary (all forms) | all | C01b2a | Destructivo title with alert icon → rosa profundo, no icon | s13 |
| C7 | Reservar on tablet · chosen class | iPad, Android tablet | 03T | Filled rosa profundo row → faint tint (iPad), nothing (Android) | s14, xc2 |
| C7b | Large hours and amounts | all | C04l, C08r, C09 | Proportional figures → `tabular-nums` spreads Lora's digits | s2, s6 |

### Open

| # | Sev. | Screen and state | Device | Board | Expected → actual | Suggested fix | Sheet |
|---|---|---|---|---|---|---|---|
| C8 | bug | Class detail · «Cancelas gratis hasta» | Android phone, Android tablet | C04p, 04T | «jue 3 dic · 06:30» → cut to «jue 3 dic ·», the time is lost | Let the value wrap (`booking/session-facts.tsx`) | s23 |
| C9 | bug | Class detail on tablet · date tag | Android tablet | 04T | «Jueves 3 de diciembre» → «Jueves 3 de» (fixed height 24) | `minHeight` in `booking/session-hero.tsx` | xc2 |
| C10 | design | Sign-in · wrong password | all | C01e | Destructivo border, icon and text → brown (`FormAlert` in `mobile-core/src/auth/auth-parts.tsx`) | Same tone as the fixed summary (C6) | s12 |
| C11 | design | Class detail · Instructora | all | C04*, 04T | Name only (batch 3) → initials disc before the name | Drop the face in the client app | s2 |
| C12 | design | Notificaciones · «Marcar leídas» | iPhone, iPad | C19, 19T | Outline pill with a check → white capsule with underlined text | Small outline button with the check | s11 |
| C13 | design | Perfil on tablet | iPad, Android tablet | 18T | Identity in a white card → on the ground, smaller avatar | Wrap it in the card | s15 |
| C14 | design | Long form scrolled (Crea tu cuenta) | iPhone, Android | C01b2b | Nothing under the status bar (rule 4) → content runs under the clock | Scrim or top inset | s23 |
| C15 | design | Pago · studio QR fails to load | iPhone, Android | C10q2 | Compact row with a solid «Reintentar» → tall centred block, outline «Reintentar» | `payments/transfer-qr-card.tsx:120` | s7 |
| C16 | design | Inicio · «Accesos rápidos» | iPhone, iPad | C02b, C02c, 02Tb | Rows in one card with a divider → one card per row | Group them | s9, s16 |
| C17 | design | Pushed screens and forms | all | C08r, C09, C10, C12, C13, C16, C17, C22–C25, C01b, 01Tb, 20T | No branch top right (batch 2) → branch on all | `decoration="none"` off the tab roots (`ui/ground.tsx:15`) | s6, s7 |
| C18 | design | Other empty states: day without classes, Mis facturas; 03Tc, 17Tb on tablet | all | C03, C17b, 03Tc, 17Tb | Illustration → small icon disc | Same fix as C4 | s1, s14 |
| C19 | design | Filter chips, «¿Cómo nos conociste?», branch capsule | all | C03, C01b, 03T, 01Tb | Work Sans 12/700, branch 14/600 → 14/400 | `pastilla` variant (`ui/chip.tsx:68`) | s2, s13 |
| C20 | design | «Invita a una amiga» | all | C02, C18, 02T, 18T | Heart icon → person with + | Change the glyph | s5, s10 |
| C21 | design | Reservar on tablet · day strip | iPad, Android tablet | 03T | Each day on a white tile → unselected days without a tile | White tile | s14 |
| C22 | minor | Editar perfil / Perfil · avatar | iPhone, iPad | C22, C18, 18T | Lora initials ~34 pt → smaller Work Sans bold | Serif variant for the large avatar (`ui/avatar-circle.tsx:32`) | s11 |
| C23 | minor | Inicio · payment rejected | iPhone | C02d | «Subir otro comprobante» with an upload icon → label only | Add the icon | s16 |
| C24 | minor | Trailing tags («1 lugar», «Llena», «N sin leer») | iPhone, iPad | C03, C18 | Centred in the row → top, level with the first line | Centre vertically | s2 |
| C25 | minor | «¿Cancelar esta reserva?» sheet | all | C05c, 05Tc | Rows with icon discs, no card → bare icons inside a white card | Disc rows | s4 |
| C26 | minor | Perfil · footer | all | C18s, 18T | Links 13/700, separate on tablet → regular weight, joined with «·» on tablet | `account/profile-footer.tsx:52` | s5 |
| C27 | minor | Sign-in | all | 01T, C01h | No hairline above «¿No tienes una cuenta?» → hairline; half the board's gap above the button | Match the board | s12 |

To confirm (reviewer only): C09 «Pagar Bs …» cut when scrolled to the end on Android (the shot may not have reached the end); country picker (C01b9) pale selected row without a search glyph on iOS and a full-screen list without title or «Cancelar» on Android; Cerrar mi cuenta discs in rosa 50 instead of rosa 100 (C24); «undo» and «sun» glyphs differ from the kit (C09, C05c); the logout glyph is mirrored (C18s); the Android tablet board 02T uses one 720 column where the app uses the iPad layout; «Elige una clase» panel without its card (03Tc); the last day tile cut at the card edge (13T).

Questions for the owner (not defects): the second line of a booking row says «instructora · sucursal», as C05d and C05c draw it, while C05 draws «sucursal · instructora»; Mi plan opened from Perfil says «‹ Perfil» where C12 draws the entry from Inicio.

## Staff app

### Open

| # | Sev. | Screen and state | Device | Board | Expected → actual | Suggested fix | Sheet |
|---|---|---|---|---|---|---|---|
| S1 | design (decision 7 not built) | Tablet: Mi disponibilidad + Nuevo horario, Horario of every role, Fallas, Pagos pendientes + Revisar pago, Congelamientos, Cancelar clase, Facturas, Sueldos / Pagar sueldo / staff QR, Comentarios, Mis pagos + Liquidación | iPad, Android tablet | E-N05T, E-N07T, E-H01T, E-H01T2, E-H02T, E-H03T, E-H06T, E-D02T, E-D04T, E-D07T, E-D14T, E-D16T, E-D31T–E-D36T, E-F18T, E-M01T, E-M06T, E-M07T | List left, the chosen item's detail right, chosen row marked → the phone column stretched (Mis pagos in a 560 column), rows push a new screen. Only Mi agenda (`trainer/trainer-agenda-screen.tsx`, `SplitPanels`) and Buscar clienta are two-column; the plan's shared `ListDetail` was never built. | Build `ListDetail` once and move each screen to it | s27, s28, s31 |
| S2 | bug (E35) | Client file without a phone | code | — | «Sin teléfono» → «Celular incompleto · email» (`assistant/client-overview-screen.tsx:157-164`; `client-file-header.spec.tsx:35-39` asserts the wrong text) | Say «Sin teléfono» | — |
| S3 | bug (E36) | Class detail for a client without a plan | code | — | No count → «0 clases disponibles» (`assistant/assistant-session-detail-screen.tsx:91-105`) | Hide the count without a plan | — |
| S4 | bug (E37) | Class detail after a refusal | code | — | Only the refusal → the refusal and «Se descuenta 1 clase de su plan…» together (`:246-277`) | Hide the note while a refusal shows | — |
| S5 | bug (E38) | New client with an email already used | code | — | Field error → also «Falta 1 dato para guardar» in the summary (`assistant/new-client-screen.tsx:78-96`) | Keep the server's email error out of the summary | — |
| S6 | bug | Pagos pendientes · row | iPhone | E-D02a | «Paquete de 8 clases · hace 34 minutos» on two lines → one line cut with «…», the time is lost | Allow two lines (`ui/person-row.tsx`) | s24 |
| S7 | design | Back without the previous screen's name: Pagos pendientes, Revisar pago, Rechazar, Nueva clienta, Cancelar clase, Congelamientos, Facturas, Fallas, Nuevo horario, Liquidación, Notificaciones, Envíanos tu opinión, Comentarios, Cambiar contraseña | iPhone, iPad | E-D02a, E-D04, E-D05, E-C05, E-D12, E-D07, E-D16, E-H06, E-N07, E-M06a, E-F06, E-F11a, E-F18, E-F09 | «‹ Hoy», «‹ Pagos pendientes», «‹ Perfil»… → bare chevron (the client file does say «‹ Clientas») | Pass `back` from `ui/use-previous-route.ts` on every pushed screen | s24, xc3 |
| S8 | wording (decision 6) | Pagos pendientes | iPhone, iPad | E-D02a, E-D02aT | «Por revisar» with «3 pagos» over the list → no title | Add the section title | s24 |
| S9 | design | Labels the boards put inside the card: Desglose, El equipo, Horarios semanales, Planes disponibles | iPhone | E-D04, E-D23, E-N05, E-P01 | Small-caps label inside the white card → Lora title above it (PR 5's staff-wide change). The boards disagree: E-S01 puts group titles above. | Decide one rule: an inside-label variant of `RowCard` (`ui/card-pieces.tsx`) or a Claude Design follow-up | s20 |
| S10 | design | Mi disponibilidad, Nuevo horario | iPhone, iPad, Android | E-N05, E-N07 | «Nuevo horario» and «Guardar» end the content (rule 27) → fixed at the foot | Move them into the content | s20 |
| S11 | design | Reportar una falla (trainer) | iPhone | E-I10 | «Enviar reporte» ends the content → fixed white footer that cuts «No se puede usar» | As PR 6 did for the front desk's fault | s30 |
| S12 | design | Mi agenda on tablet with the list beside | iPad | E-I01T | Rows with the class drawing; chosen row filled rosa profundo → no drawing, a thin Arcilla bar on the chosen row | Client row anatomy and the selected fill | s27 |
| S13 | design | Horario rows and Mi agenda's day list (every role) | iPhone, iPad, Android | E-H01, E-I01 | Class drawing at the left of each row → a vertical rule and the hour in large Lora | Row with `ClassThumb` | s29 |
| S14 | design | Main cards without the class drawing: Horario «Próxima», Quién viene | iPhone | E-H01, E-I05 | Class drawing at the right (rule 13) → none | Pass the class figure | s29, s30 |
| S15 | design | Revisar pago · «Rechazar» | iPhone | E-D04a | Underlined Destructivo link → Destructivo outline button (as decision 10 asks). Board and decision disagree. | Owner to choose | s24 |
| S16 | minor | Search field (Hoy, Buscar clienta) | iPhone | E-S01, E-C01, E-C04 | Upright placeholder and a soft border at rest → italic placeholder, no border (`assistant/client-search-parts.tsx:283`) | Remove the italic, add the border | s20 |
| S17 | minor | Mis pagos · history row | iPhone, Android | E-M01 | «dom 1 nov – mar 17 nov» on one line → breaks inside a date («mar 17» / «nov») | Non-breaking space inside each date | s25 |
| S18 | design | Two-line rows with a count or chevron (Pendientes, Reservas, Elige un plan, Mis pagos) | iPhone | E-S01, E-C08, E-P01, E-M01 | Count and chevron centred → top-aligned (`ui/plain-rows.tsx:141`) | Centre them | xc3 |
| S19 | minor | Perfil · scrolled | iPhone | E-F03 | No line under the title → short hairline under «Perfil» | Remove it | — |
| S20 | design | Profile and tab icons | iPhone | E-F01, E-F03, E-M01, E-D01, E-N01 | QR grid and gift on the profile rows, banknote for Pagos and Mis pagos, clock for Disponibilidad → picture, tag, receipt/card, calendar-with-check | Use the kit's glyphs (`navigation/staff-tab-icon.tsx`, profile rows) | xc3 |

To confirm (reviewer only): «Facturas por subir» count as a filled circle and outlined row icons on the search page (E-C01, E-C04); admin Hoy tile glyphs (E-D01); Revisar pago capsule, discs and Total style (E-D04); Rechazar notice without its outline (E-D05); chips and branch capsule on Reservar una clase and Cancelar clase (E-R01, E-D12); Horario's branch and day strip outside their card (E-H03); notification group rows and the empty state (E-F06, E-F08a); comment rows (E-F18); Mis pagos and Liquidación discs, notice and progress bar (E-M01, E-M06a); contact line on a white pill in the client file (E-C08); «Hoy» button weight (E-I01); «Para contactar» badge fill (E-K01); notification count shape (E-F01); the trainer profile shows «Quitar foto» with initials and no image (probably the database copy has no image files; recheck on fixtures).

Works as asked: Mi agenda (decision 8) with «Ver la lista»; Quién viene with «‹ Agenda» and its actions at the end; Hoy of the administrator with «Revisar» (E47); Cerrar caja without cash and E34 on the iPhone and Android (the link reads whole after coming back); on the iPad, Hoy of the assistant, Cerrar caja in its column and Buscar clienta with the file beside and the chosen row filled; destructive sheets in the #A04640 outline; «Cambiar contraseña» errors in Spanish.

## Forced states and large text

Both apps share the launch code in `packages/mobile-core/src/auth`, so these hold for both. They are not regressions of the redesign, but they break what the loading and error boards draw.

| # | Sev. | Screen and state | Device | Board | Expected → actual | Suggested fix | Sheet |
|---|---|---|---|---|---|---|---|
| B1 | bug | Launch with a stalled network (the server accepts the connection and never answers) | iPhone (client), Android (staff) | C02i, E-A12 | Skeleton, then the error with «Reintentar» → after 12 minutes the client app still shows the breathing logo and the staff app a blank screen. `restore()` → `resolveCredential()` has no time limit (`auth/session-manager.ts`; only email verification and sign-out are bounded). | Bound the launch session check (about 15 s) and fall to the error state | s33 |
| B2 | bug | Launch with the server unreachable | iPhone (client), Android (staff) | C02i2, C02i3, E-A13 | «No pudimos cargar…» with «Reintentar», or the offline notice → the sign-in screen, as if signed out (`auth/identity-provider.tsx:115` maps any restore failure to «signed-out»). The credential is kept, so a relaunch online signs her in again, but she may type her password for nothing. | A «Sin conexión · Reintentar» launch state instead of «signed-out» | s34 |
| A1 | accessibility | Largest text size (the apps cap it at 1.3×) · Reservar rows | iPhone | C03 | Rows grow and lines wrap (rule 30) → «Daniela Ortiz · 60…» cut with an ellipsis | Allow two lines on the row's second line | s35 |
| A2 | minor | Largest text size · Inicio plan ring | iPhone | C02 | The figure fits inside the ring → «21 de 24» touches the ring's stroke | Scale the figure with the ring or cap its size | s35 |

At the largest size Mis reservas and Perfil hold without clipping. In-app loading skeletons (decision 9) were not caught on a device: with the stalled network the apps never get past launch (B1), and with a live server the screens load faster than a screenshot. The skeleton components and their use are covered by the mobile-core specs.

Android phone: every staff role was walked (trainer, assistant, nutritionist, coordinator, administrator); it confirms S10, S13, S17 and E34.

## Not verified

- Committed Maestro suites under `apps/*/.maestro/` were not run: their `open-app.yaml` uses `clearState`, which the surface-verification skill forbids on development builds. The journeys they cover were walked with scratch flows instead.
- Decision 2 «Tus invitadas» with invitees, decision 5 promotions, Congelar plan and freeze states, the evaluation booking and payment states, invoices with an invoice, staff faults with a reported fault: the data had none of them.
- About 1,078 boards exist; 554 screenshots cover every main screen of each area at least once on the iPhone, and the main screens on the other three devices. The tier-2 and tier-3 states of the checklist that need a server refusal were checked in the code by the reviewers, not on a device.
- Batch 1a fixes in #437 were not walked here.
