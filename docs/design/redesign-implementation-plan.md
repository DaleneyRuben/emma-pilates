# Redesign implementation plan (option 3, both mobile apps)

How the approved «opción 3» boards in `design/` reach the code of `apps/client-mobile`, `apps/staff-mobile` and `packages/mobile-core`, phone and tablet. The admin web is out of scope.

Sources: the boards under `design/system`, `design/client/{phone,tablet}`, `design/staff/{phone,tablet}`; the kit in `docs/design/redesign/kit/` (the exact sizes, colours and states every board was composed from); [`redesign-coverage.md`](./redesign-coverage.md) (decisions per batch and the «parece un error del código» table); the 36 rules and the nine-question check; and the owner's ten decisions of 2026-12-01.

## Ground rules for every PR

- **The board wins** on wording, states, colours and spacing. Business rules (prices, who can freeze, what each role sees) stay as the code has them; a conflict stops the PR and goes to the owner as one A/B question with a recommendation.
- **One PR open at a time**, against `main`, branch `feature/redesign-<slug>`. The next starts after the merge.
- **Reuse first.** The kit in `docs/design/redesign/kit/parts.cjs`, `states.cjs` and `shell.cjs` is the component list. Each kit helper gets one React Native component in `packages/mobile-core/src/ui/`. Screens compose them; nothing restyles by hand what a component already draws.
- **TDD where there is logic**: copy builders («1 lugar», «Llena», «En 3 días», «Cancelas gratis hasta…»), the day-dot set, list/detail selection, the skeleton choice, the error-row fixes. Purely visual changes are checked by the existing render specs and on the devices.
- **400 lines max** per hand-written file. Several screens are already close: `session-detail-screen.tsx` (392), `evaluation-availability-screen.tsx` (373), `home-screen.tsx` (355), `bookings-screen.tsx` (340). Touching them means splitting first.
- **Style specs move with the look.** `palette-b-pieces`, `one-margin`, `on-tint`, `tab-bar-rule`, `no-discs`, `selected-states` and `type-scale-lint` encode the Rosa Emma rules. Each PR updates the ones its change contradicts, and adds the redesign rule that replaces them (for example «one solid button per screen»).
- **Verification** for every PR: typecheck, lint and Jest for the packages touched (`--maxWorkers=2`, under `/private/tmp/pilates-heavy.lock`); then a walk with screenshots compared side by side with the boards on the iPhone 16 Pro, the iPad Pro 11 (M4) and the Android emulator (`surface-verification` skill, `/private/tmp/pilates-sim.lock`); the existing Maestro flows of the area; and `docs/testing-guide.md` updated for the changed screens. Then an independent subagent review, fixes, and `gh pr ready`.
- **No native release, no store builds.** The fonts and the illustrations ship as JS assets, so nothing needs a new binary. If a PR ever needs a native module, it stops and asks.

## Order of PRs

Seven PRs. The owner asked for fewer, larger PRs on 2026-12-01: one PR per block that makes sense to review and test together. Each area ships phone and tablet together, so one walk on the iPhone, the iPad and Android covers the whole area. Error rows are numbered E1–E47 in the order of the coverage table (see the appendix).

**How `main` stays whole between PRs.** PR 1 changes the look of every screen at once (ground, colours, radii, type, tab bar, headers, buttons, loading). It keeps the props of the components the screens already use, so every screen still renders and every test still passes. The area PRs then bring each screen to its boards. Old components are deleted in the PR that moves their last caller. Between PRs an area that has not had its turn looks «new system, old layout», never broken.

| PR | Branch | What | Boards |
|---|---|---|---|
| 1 | `feature/redesign-foundation` | Visual base and every shared component, both apps | `design/system/` |
| 2 | `feature/redesign-client-access-home-profile` | Clients: access (shared with staff), Inicio, notifications, Perfil and account | C01, CW, CP, C02, C18–C26, C19, E-A* and their tablet boards |
| 3 | `feature/redesign-client-booking` | Clients: Reservar, class detail, Mis reservas, Reprogramar | C03–C06, 03T, 04T, 05T, 06T |
| 4 | `feature/redesign-client-plans-evaluations` | Clients: plans, payment, Mi plan, freeze, invoices, evaluations, Invita | C08–C17 and their tablet boards |
| 5 | `feature/redesign-staff-shell-day` | Staff: role shell (phone and tablet two-column), instructor, nutritionist, assistant's day and cash | E-I, E-N, E-S, E-A common states, their `T` boards |
| 6 | `feature/redesign-staff-clients-bookings` | Staff: clients, coordinator contacts, bookings, register payment, schedule and faults | E-C, E-K, E-R, E-P, E-H and their `T` boards |
| 7 | `feature/redesign-staff-admin-profile` | Staff: administrator, profile, notifications, comments, my pay | E-D, E-F, E-M and their `T` boards |

Why this cut:

- **PR 1 alone** because every later PR builds on it and it can be checked on its own: same screens, new system. Splitting tokens from components would ship a half-look that nobody can judge against a board.
- **Clients in three, by journey.** PR 2 is what a client sees first and the screens around her account. PR 3 is the booking loop, the heart of the app and its biggest change (decisions 3, 4 and 6). PR 4 is money and the services around the plan. Each one is a journey that one Maestro walk exercises end to end.
- **Access goes in PR 2** because the auth screens live in `mobile-core` and both apps use them: changing them once and walking both apps is cheaper than splitting.
- **Staff in three, by who uses it.** PR 5 lays the role shell (tab bars, headers, tablet list and detail) with the roles that only have their own day. PR 6 is the front-desk work that assistant and coordinator share. PR 7 is the administrator and the account pieces every role reaches from Perfil.
- **Tablet inside each area**, never at the end: the same screen is reviewed once, and the staff two-column component arrives in PR 5 with its first users.

### PR 1 · Visual base and shared components (mobile-core, both apps)

Tokens, theme and fonts:
- `ui/tokens.ts`: the `rediseno` block of `design/system/tokens.json`. Ground `#FEF6F2` (rosa 50) instead of rosa 100; main card gradient `#9C6864 → #93615D`; radii (card 20, main 24, button 18, cell 14, sheet 28); the four shadows; margin 16 on phones and 32 on tablets (`tabletPageMargin` from 40 to 32); 44 pt minimum target; veil `rgba(147,97,93,.5)`; Destructivo `#A04640`.
- `ui/type-scale.ts`: `hora-grande` (Lora 48), `titulo-lista` (Lora 18), `pestana` (Work Sans 12/500); line heights as `kit/base.cjs`. `ui/fonts.ts` loads `WorkSans_500Medium`. Small text may sit on the rosa 50 ground (rule 7); the type-scale lint is reworded.
- `ui/ground.tsx` (rosa 50, two soft blobs with `react-native-svg`, the branch top right), used by `Screen`. `assets/ill/` gets the illustrations copied from `design/system/ill/`; `design/` is not touched.

Components, one file each, from `kit/parts.cjs`, `states.cjs` and `shell.cjs`:
- `Button` (solid, outline, `danger` outline, `white`, `off` dashed with its reason, busy). **Decision 10:** every destructive call site (Cerrar sesión, Cerrar mi cuenta, Retirar solicitud, Rechazar, Cancelar clase/evaluación, Borrar) moves to `danger` outline here, in both apps.
- `StatePill`, `Card`, `MainCard` (`hero` and `heroBig`, illustration masked away from the text), `IconDisc`, `Avatar`, `ClassThumb`, `ListRow`/`RowList`/`Menu`, `PlanRing`, `StatTile`, `PairChoice`, `Notice`, `Facts`, `ProgressBar`, `FormField`, `Option`, `EmptyState`, `ErrorState`.
- **Decision 9:** `Skeleton` pieces and `ScreenSkeleton` (`list`, `main-card-list`, `form`, `detail`). `LoadingState` (61 call sites) becomes `ScreenSkeleton shape="list"`; each area PR gives its screens the exact shape. The breathing logo stays only in `launch-splash.ts`.
- `TabBar`: floating capsule, 16 pt from the sides on a phone, 460 centred on a tablet, a label on every tab, the active one in a filled disc, a fade under it, Android's 56 pt capsule, five tabs with uneven columns for assistant and coordinator. Replaces `ui/tab-bar.tsx` and `client-tab-bar.tsx`.
- `HomeHeader` (date or role capsule, bell, avatar only for clients), `ScreenTitle` (serif title, back with the previous screen's name), `SectionTitle`. The old `screen-header`, `screen-top-bar`, staff `back-bar` and `root-header` keep their props and draw the new header.
- `Sheet`, `Dialog`, `Toast`, `PromotionsStrip` (**decision 5:** «Promoción · 1 de 3», no «Ver más»), `DayStrip` with the dot (**decision 4**, dot set from a prop). `ListDetail` waits for its first users in PR 5.

Tests: tokens and type-scale specs; a contrast spec for every tone pairing against AA; a spec per new component (variants, a11y role and label, 44 pt target); the Rosa Emma style specs (`palette-b-pieces`, `one-margin`, `on-tint`, `tab-bar-rule`, `no-discs`, `selected-states`, `type-scale-lint`) rewritten to the redesign rules, including «at most one solid button».

Verified: the main journey of each app (sign-in, home, one list, one form, one sheet, the tab bar) on the three devices, for every staff role's tab bar. Fixes **E28** (Face ID says «iPhone» on an iPad, `auth/biometric-copy.ts`).

### PR 2 · Clients: access, Inicio, notifications, Perfil and account (phone and tablet)

- **Access** (C01*, CW*, CP*, the staff E-A* access boards, `auth-tablet-sheet`): the shared auth screens in `mobile-core/src/auth`. Result pages with a left title and an icon card; sign-in without a system header; field errors without «!». Fixes **E1** («Revisa tu celular» shows the error before typing), **E2** (the server and wait notices scroll «Crea tu cuenta» to the top), **E31** (recover-password error without an icon).
- **Inicio and notifications** (C02*, C19*, 02T): **decision 1:** `HeroAttendees` leaves the client app; staff keep it. Option-3 wording: ring «35 de 36», «En 3 días» and «Ver mi reserva» on the next class, payment and freeze notices as the main card. Promotions strip; offline notice under the greeting; home skeleton; on tablet «Tus próximas clases». Fixes **E3**, **E24** (one source for «Te quedan N clases esta semana»), **E26**.
- **Perfil and account** (C18, C20–C26, 18T, account on tablet): identity over the ground, plan card with the ring, «3 sin leer» tag, back with a name, comment types 44 pt high. Fixes **E20** (Spanish messages for an empty «Cambiar contraseña», shared with staff), **E21** (a failure that looks like success). **E22** follows the board.
- `home-screen.tsx` (355 lines) is split first.

### PR 3 · Clients: booking (phone and tablet)

C03*, C04*, C05*, C06* and 03T, 04T, 05T, 06T. `session-detail-screen.tsx` (392) and `bookings-screen.tsx` (340) are split first.
- **Decision 3:** free places in words with a «1 lugar» / «Llena» tag, in a tested `seatLabel()` used only by the client app; staff keep «8 de 8».
- **Decision 4:** the dot under days with a booking, from the client's upcoming bookings query, tested.
- Option-3 wording: «Cancelas gratis hasta…» on the next booking (2 h 30 from the existing policy value), «Después» label, rows that open their detail with a chevron, «Reservar otra clase» at the end, history rows with the time. Reprogramar with the selected option filled and the button at the end of the list. On tablet, Próximas and Historial side by side without the selector; «1 lugar» in the list and «1 de 8 libres» in the detail, as drawn.
- Fixes **E4**, **E5**, **E6**, **E7**, **E12**, **E23**. **E8** stays as code text.

### PR 4 · Clients: plans, payment, Mi plan, freeze, invoices, evaluations, Invita (phone and tablet)

C08–C17 and their tablet boards. `evaluation-availability-screen.tsx` (373) is split first.
- Pay and send buttons at the end of the content (rule 27); horizontal QR card; freeze card with its state in the line; illustrated empty states; Mis facturas in `SplitPanels` 392 on tablet.
- Evaluations: the hour first on the appointment card, «Cancelar» as a link. Invita: flat Rosa profundo code card; **decision 2:** «Tus invitadas» with her own invitees' names and initials, restyled to the touch-up board.
- Fixes **E9**, **E10**, **E11**, **E14**, **E15**, **E17**; **E13** checked and its dead branch removed if unreachable. **E18** needs nothing.

### PR 5 · Staff: shell, instructor, nutritionist, assistant's day and cash (phone and tablet)

- **Shell:** staff navigation inside `WideScreens`; staff home headers (role capsule, bell, no avatar); common states; a new `ListDetail` in mobile-core (list panel and detail panel, chosen row marked, first item chosen by default, push navigation on a phone; tested), with headers over the page edge on tablet. **Decision 7** starts here.
- **Instructor** (E-I*, E-I01T, E-A11T, E-D25T): **decision 8**, the next class on top and «Esta semana» under it, one card; attendance titled «Asistencia» with «Agenda» as back; agenda with the roster beside it on tablet. Fixes **E30**; **E32** follows the board.
- **Nutritionist** (E-N*, E-N05T, E-N07T) and **assistant's day and cash** (E-S*). Fixes **E33**; **E34** follows the board or goes to the owner.

### PR 6 · Staff: clients, contacts, bookings, register payment, schedule and faults (phone and tablet)

E-C*, E-K*, E-R*, E-P*, E-H* and their `T` boards: Clientas with the file beside it (panel of 360), schedule per role in two columns, faults with their detail. One solid button where the board has one; buttons at the end of the content. Fixes **E35**, **E36**, **E37**, **E38**.

### PR 7 · Staff: administrator, profile, notifications, comments, my pay (phone and tablet)

E-D*, E-F*, E-M* and their `T` boards: Hoy with «Revisar» (option 3) and the tiles in two rows; «Por revisar · 3 pagos» with the review beside it; freezes, cancel class («Sí, cancelar clase» in danger outline), invoices, archive, view-as strip (112/96 pt), salaries, pay and QR, faults; profile, comments, referral code, Mis pagos and the statement in two columns. Fixes **E39**, **E40**, **E41**, **E42**, **E43**, **E44**, **E45**, **E47**; **E46** follows the board.

### Size and review

PRs 1, 3 and 7 are the largest. Each is reviewed in commits by screen group (one commit per flow, tests first), so the review can go commit by commit, and the PR description lists every board covered with its screenshot pair. If a PR passes about 60 changed files outside tests, it is split along the commit groups above before it is marked ready, never in a way that leaves an area half moved.

## Questions that may go to the owner (one at a time, when the PR reaches them)

1. **E34**, cash close: may «Sí hay efectivo» be undone without changing branch? Recommendation: yes, with a «No hay efectivo» link.
2. **Privacy of initials.** The client app will stop showing other clients' initials. Should the backend also stop sending them to the client app? That is a backend change outside this scope; the recommendation is a separate PR.
3. **Text size.** Rule 30 asks for text enlarged to 200 %; the apps cap it at 1.3×. Recommendation: keep 1.3× now and test 200 % after the redesign.

## Not covered or waiting

- Boards from the touch-up PR («Tus invitadas», promotion without «Ver más», Mi agenda and Reservar on tablet) are read once `main` has them, before PRs 2, 3, 4 and 5.
- No board change is made by hand. If a board is wrong for a screen, the fix goes into a Claude Design follow-up.

## Appendix: error rows of `redesign-coverage.md` and their PR

| # | Row | PR | # | Row | PR |
|---|---|---|---|---|---|
| E1 | CP-A-37/38 «Revisa tu celular» | 2 | E25 | `C19` sample text | board only |
| E2 | Crea tu cuenta server/wait notice | 2 | E26 | CT-A-17 home without next class | 2 |
| E3 | Initials on the next class | 2 | E27 | CT-A-24 evaluation without offer | none (error state) |
| E4 | `C04h` closed waitlist | 3 | E28 | Face ID «iPhone» on iPad | 1 |
| E5 | Weekly notice of another week | 3 | E29 | `E-I01` «Ver la lista» | board only |
| E6 | CP-B-30 notice vs waitlist button | 3 | E30 | `E-I05a` no header | 5 |
| E7 | CP-B-64 «Otras clases de hoy» | 3 | E31 | `E-A04c` error without icon | 2 |
| E8 | CP-B-55 «1 clase desde noviembre» | 3 (note) | E32 | Empty states without next step | 5/6 (board) |
| E9 | «1 clases presenciales» | 4 | E33 | Bs 0 vs Bs 0,00 | 5 |
| E10 | «Emma Pilates» in QR notice | 4 | E34 | «Sí hay efectivo» one way | 5 (ask) |
| E11 | Invalid NIT field not marked | 4 | E35 | «Celular incompleto» with no phone | 6 |
| E12 | `C05c2` cancel without busy | 3 | E36 | «0 clases disponibles» | 6 |
| E13 | CP-C-47/59 «Tu plan vence el…» | 4 (check) | E37 | «Se descuenta…» after rejection | 6 |
| E14 | CP-C-45 error vanishes | 4 | E38 | Duplicate email as missing data | 6 |
| E15 | `C11c3` no spinner | 4 | E39 | Invoice after payment changed | 7 |
| E16 | Old `C01b2` board | board only | E40 | Payout QR row without chevron | 7 |
| E17 | CP-D-4 «Cuesta Bs 100 con tu plan» | 4 | E41 | «¿Cuánto le pagas?» hidden | 7 |
| E18 | CP-D-14 old server | none | E42 | QR back says «Perfil» | 7 |
| E19 | Old `C13h`, `C13f` boards | board only | E43 | «En curso · puede cambiar» | 7 |
| E20 | Empty «Cambiar contraseña» | 2 | E44 | Missing period after quote | 7 |
| E21 | Email change failure as success | 2 | E45 | «amigas» vs «clientas» | 7 |
| E22 | CT-A-4 feedback on tablet | 2 (board) | E46 | ET-A-39 inventory text | 7 (board) |
| E23 | «Cancelas gratis hasta…» on hero | 3 | E47 | `E-D01` «Revisar» link | 7 |
| E24 | 3 vs 4 classes this week | 2 | | | |
