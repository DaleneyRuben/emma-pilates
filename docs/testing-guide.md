# Beginner testing guide

This guide explains what you can test in the Pilates project today. It assumes
you are starting with no project knowledge.

The Spanish hand walk, from an empty database and through every screen, is
[`guia-de-recorrido.md`](./guia-de-recorrido.md). It does not load fixtures.
This file stays the technical guide: fixture Accounts, API checks, and the
numbered tests.

## What is ready to test?

| Area                         | What you can test now                                                                                                           | Current limit                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client mobile app            | Use the real email-only Login, registration, pending-email, recovery-request, verification, activation, and password-recovery screens on the iPhone and iPad Simulators or the Android emulator, then Home, class browsing and booking, Mis reservas, history, Plans and transfer payment with the invoice data, Mi plan, the referral code, Perfil with the profile photo, the inbox, and password change with the fixture Accounts (Tests 5, 9, 10); change the login email from Editar perfil and confirm it from the captured link (Test 34); the Promotions carousel on Inicio once the admin web publishes a Promotion (Test 18); every list refreshes when it regains focus and on pull (Test 5 B, Test 18); the Trainer credential, the tablet no-plan card, and the cancel-sheet sentence (Test 113) | Push notifications need a development build, not Expo Go (Test 46); Evaluations are reached from Perfil and Home (Tests 15, 18) |
| Staff mobile app             | Open the separate Staff Login app on the iPhone and iPad Simulators or the Android emulator, log in with a fixture Staff Account, and verify that Client registration is unavailable; review transfers and cancel a Session as the Administrator (Test 10); search, invite, book, and take cash with the invoice data for a Client as the Assistant (Test 11); see the agenda and record attendance as a Trainer (Test 12); read her statements and payments in «Mis pagos» as a Trainer, Coordinator or Nutritionist (tab) or Assistant (Perfil) (Test 95); report an equipment fault from a Session as a Trainer (Test 82); the bare Branch on S13, the S14 commas, and the receipt's own ratio (Test 113); the calmer Notificaciones, Client file, Cerrar caja and Horario (Test 177); the redesign picks E1–E9 (Test 187) | — the Nutritionist agenda and Mi disponibilidad work too (Test 15) |
| Nutritionist Evaluations (API) | Publish, replace, and end Availability Blocks as the fixture Nutritionist; browse slots, book, list, and cancel Evaluations as a Client; see the agenda and cancel as staff through Swagger or curl (Test 7) | The same journeys work in both apps (Test 15); reminders need the worker and real time to pass |
| Local development fixtures   | Load deterministic Branches, Plans, Class Types, Sessions, Subscription states, referrals, the Nutritionist's Availability Blocks, and active Client and Staff Accounts with one command | Sessions beyond the fixtures' first 30 days appear only while the worker runs (it extends Session Schedules hourly); the fixtures ship no Promotion or receipt image (create them in the admin web, Test 33, or through Swagger, Test 32) |
| Backend health               | Confirm that the API is alive, ready (PostgreSQL reachable and every migration applied), and passing the read-only smoke checks; read its JSON request logs | The worker is checked only through its heartbeat log; email, push, and object storage are not part of readiness |
| API documentation            | Open Swagger and inspect or send requests to every current endpoint                                                             | Swagger does not make unfinished journeys complete; production hides it (BE-025, Test 63)                                                                                                            |
| Client registration          | Register from the mobile app or Swagger and use change-email, resend, and cancellation actions; in the app «Revisa tu correo» survives a restart until you verify, cancel, or log in (Test 5) | The worker writes every captured email under `apps/backend/.data/email-capture/` (Test 34); on the iOS Simulator paste its token into Swagger (Universal Links wait for gate 9); on Android the link opens the app (Test 57) |
| Pending registration actions | Correct the email, request another verification email, or cancel using the continuation returned by registration                | Resend deliberately gives the same neutral response whether it sends or suppresses an email                                                                   |
| Email verification           | Confirm that an unknown token returns `invalid`; complete a real verification with the token from `.data/email-capture` (Test 34) | On the iOS Simulator the link opens nothing until gate 9; on Android it opens the app (Test 57)                                                                                                    |
| Login and logout             | Log in from the mobile app, restore the protected credential at startup, inspect identity in Swagger, and revoke it             | Log out from Perfil with a confirmation in both apps (Test 9)                                                                                                  |
| Login throttling             | Confirm repeated failures temporarily stop password checks and return `Retry-After`                                             | Use a made-up email so you do not throttle an Account you need                                                                                                |
| Email request limits         | Fill the device or network budget for registration, resend, email correction, and recovery: the API answers `429` `authentication_email_throttled` with `Retry-After`, and the apps and admin web show «Demasiadas solicitudes…» with the wait (Test 5 G) | Every admitted request counts, even one for an unknown address or a suppressed email; reset by marking your local `email_requested` rows deleted |
| Account security             | Request recovery from mobile, reject expired links before password entry, and complete activation and recovery with the token captured under `.data/email-capture` (Test 34) | On Android the links open the app's screens (Test 57); on the iOS Simulator only the automated tests reach them until gate 9                                                        |
| Mobile development builds    | Install the EAS development builds of both apps on the iPhone 16 Pro and iPad Simulators and the Android emulator, run them against Metro, and run the Maestro journeys on them (Test 45) | Each new native build spends one of the free plan's monthly builds; push notifications are Test 46 |
| Mobile error reporting       | Force an error in either app on the development builds and read the event a local receiver gets, then the same in Better Stack (Test 47) | Native crashes and release names need a build made since EXT-013; source maps upload only from EAS release builds with the Better Stack token |
| Database backups             | Run the daily backup job against MinIO, check the bucket against the retention rules, and restore the dump into a throwaway database (Test 43) | Production dumps go to R2 from Northflank's `backup` job; the drill needs the read-only restore token |
| Automated checks             | Run mobile identity, backend, API-contract, type, lint, and build checks                                                        | Database integration tests require Docker Desktop or an explicitly disposable PostgreSQL test database                                                        |
| Admin web                    | Log in as the fixture Administrator, see the neutral rejection and the throttling countdown, request recovery, use the user menu, change the password, and log out (Test 24); then open the admin shell: the nine-destination rail and its tabs, the old addresses that still work, the global search, the Branch cell, and the narrow-browser menu (Test 23); build the week in Horario (one-off Sessions, weekly schedules from a date, Trainer swaps, last-resort cancellation, who booked a class and its waitlist, booking a Client into it) and manage Sucursales, Tipos de clase, and Planes (Test 25); look up Clients with the plan and Fundadora chips, «Le quedan», «Vence» and «Invitada por», open the Client file's Resumen, Reservas, Pagos, and Evaluaciones tabs, and create, change (name, phone, Role, Branches), and deactivate Staff Members, and correct, resend, reopen, or cancel a pending invitation (Test 26); review, confirm, and reject transfer Payments with the enlarged receipt, then mark invoices issued, filter the unbilled sales, and export the accountant's CSV (Test 27); run Supplies, Withdrawals, payroll, Expenses, and Expense Categories (Test 28); register Equipment, record and resolve its faults, and see Horario flag the Sessions with more places than working machines (Test 82); read the Evaluation and Referral lists (Test 29); read the income and expense report for every Branch or one, and the accrued, cash, and deferred figures (Tests 30 and 99); read the month's indicators (Test 100), its narrated report (Test 103), and its recommendations (Test 102); run the Playwright critical journeys against the built app and a disposable database (Test 31); create, publish, reorder, unpublish, and delete Promotions with their images (Test 33); reach the production API through the production admin web and see its origin and cookie checks (Test 38); make a page crash and recover inside the shell (Test 64); see the logo while the admin web loads and while a slow page arrives (Test 66); see that the Client detail offers no «Acceso de prueba» or courtesy class (Test 78); void a confirmed sale with a reason from Pagos (Test 89); grant campaign extra classes from Clientes (Test 90); type dates as `dd/mm/aaaa` and times as `09:00` on the Session, payroll, expense, promotion, and report forms (Test 111); tell an expired Plan from a Client who never bought one on Clientes (Test 113); read Horario and the report at 1024 px (Test 114) | Activation and recovery links are read from `.data/email-capture` (Test 34), not from a mailbox; the Playwright journeys run in Chromium only |
| Public pages                 | Open the privacy, support, and account-deletion pages locally or at `app.emmapilatesstudio.com` and check their headers (Test 58) | Static text with no form: a deletion request is an email to `soporte@`, closed by an operator from AW22 |
| Studio website               | Open the «Muy pronto» page locally at 390, 768, 1024, and 1440 px, follow its five links, and once it is live check the apex, the `www` redirect, and its headers (Test 242) | One page, no form; the Cloudflare project and domains are set up by hand (ADR-0115) |
| Promotion Contacts           | Open Clientas › Cuenta cerrada (AW35 until FIX-065), search, export the CSV, and erase a contact on a copy of the fixtures (Tests 59, 159) | Personal data of former Clients; erasing is permanent, so never on `pilates_dev_sim` itself |
| One Evaluación nutricional   | Perfil has one evaluation row; the screen puts the next Evaluation on top with its state (gratis, pago en revisión, pagada, turno liberado) and actions, the turnos below, «Anteriores» at the foot, and reschedules on the same screen (Test 151, FIX-057) | Walkthrough finding 70, the owner's option A (design follow-up 264) |
| Cash Close                   | Close the day's cash from the Staff app (S25) as the Assistant or the Administrator, and review the history with differences and unclosed days on AW151 (Test 76) | One close a day per Branch and never undone, so use a copy of the fixtures; a sale voided after the close lowers the day's «Ajuste» (Test 89) |
| Founder membership           | The first 40 Clients get 15 % off from the first Plan except the single class, rounded to the nearest whole boliviano (Test 123 A), a renewal deadline on Mi plan, and a Fundadoras list (Test 88) | The nightly loss needs the worker; a gap of exactly 7 uncovered days keeps the membership |
| Launch screen                | Cold-start either app on a Release build made locally and see the logo on its rosa halo over crema until Login is drawn (Test 65) | Native: Expo Go cannot show it, and the store builds carry it only from REL-009's next round |
| Promotion Contacts           | Every active Client is a promotions contact (Clientas lists her; AW35 did until FIX-065) whether or not she agreed, Perfil has no «Recibir promociones» switch, and closing the Account with the box ticked keeps a «Cuenta cerrada» contact (Test 155, FIX-060; Test 60 for app builds before it) | The owner's decision on walkthrough finding 85; the closure part is permanent, so use a copy of the fixtures |
| Coordinator                  | Sign in as the fixture Coordinator on the admin web (Horario with Nutrición and a class's bookings and waitlist, where she books a Client, Clientes with «Editar perfil» and Congelamientos, Promociones › Carrusel, Referidos and Contactos, Comentarios, Insumos with withdrawals and restocks only, Equipos, Personal where she assigns a Trainer's Branches and reads everyone else, Reglas del estudio read-only, no amount anywhere) and in the Staff app (Client search, «Nuevo cliente» with the invitation card since FIX-040, Bookings, «Cancelar una clase», no sale; client file with WhatsApp, Llamar and Anotar contacto (Test 177); her own «Mis pagos» tab (Test 95)); correct a Client's name and phone as the Administrator too; read the authorization matrix of every endpoint (Test 77) | The counts-only statistics come with STU-003 and «Para contactar» with BKM-013 |
| Impersonation                | As the Administrator, see and act in the Staff app as a Trainer, Assistant, Nutritionist, or the Coordinator for 30 minutes from Perfil → «Ver la app como…», under the banner with «Salir», and the same through the API with its audit records and refused commands (Test 67) | Nothing is sent to the Staff Member |
| Feedback                     | Send «Envíanos tu opinión» from Perfil in both apps, see it arrive on the admin web's «Comentarios» with its version, build, system, and Role, triage it to Resuelto with «Qué cambiamos», and export the CSV (Test 80) | Ten per Account in 24 hours; the Administrators' push needs the worker and a development build (Test 46) |
| Worker and background jobs   | Watch the hourly Session and slot extension (Test 5 A), the Minimum Bookings cancellation, the window-close snapshot, and the Waitlist closures (Test 13), the retention sweep (Test 16), the pending-Account, image, and Purchase-Intent sweeps (Test 68), the Evaluation, class, and Plan reminders (Tests 7 and 105), the push receipts (Test 46 E), the email delivery and capture (Test 34), the notifications a studio change sends (Test 69), and the nightly studio facts recompute (Test 98) | Each sweep runs on its own interval; back-date a row to see it sooner, never on a database you keep |
| Rules and problem codes      | Every rule a journey can break answers a stable code: registration (Test 4), limits (Tests 5 G–H, 63), Evaluations (Test 7), staff (Test 17), catalog (Test 21), Back Office (Test 22), closure (Test 35), bookings, payments, uploads, and the rest (Test 70) | Some codes need a race or an Account state the fixtures do not hold; Test 70 says which |
| Screen states                | The mobile apps' load failures, action failures, offline banner, and link screens (Test 71); Inicio from the last profile when the phone has no connection (Test 75); the admin web's empty studio, empty filters, load failures, the startup «Sin conexión» page, and the unknown address (Test 72) | The admin web's «No tienes permiso…» copies need a `403` an Administrator cannot provoke (Jest covers them) |
| Accessibility                | The code audit of Dynamic Type, reading order, Reduce Motion, and admin keyboard order (Test 115) | The device pass was not run: VoiceOver, TalkBack, and the largest text size are still unread |
| Operations                   | Release to staging and promote (Test 40), pause and resume staging, copy production into staging, personal data requests, incidents, secrets rotation, the monthly reminder, the restore drill, and the uptime monitors (Test 74); CI's audit, gitleaks, migrations-drift, and public-site jobs and Dependabot (Test 73); the mobile release workflows refuse to publish without the owner secret (Test 108); backups (Test 43); monitors and error reporting (Tests 37, 44, 47); production checks (Test 38); connections (Test 39) | Most steps touch the provider consoles the user holds; the guide names what to rehearse without production |
| Weekly cap (retired)         | No cap any more ([booking ADR-0016](../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)): a Client books every class her allowance holds in one week, a Plan may only recommend a number, and a late cancellation is allowed and deducts the class (Test 234) | Test 91 describes the retired cap; `classesLeftThisWeek` and the Client's `weeklyClassCap` stay in the API, deprecated and always empty; the admin Plan's `weeklyClassCap` is deprecated and names the recommendation when it is 3 or 4 (its null keeps it), so the current admin web keeps working |
| Money format                 | Whole bolivianos in both apps («Bs 560») and centavos on the admin web («Bs 560,00») (Test 112) | A leftover fraction of a boliviano is not in the fixtures; the unit tests cover the rounding. Credit is retired (PAY-005), so no screen shows a credit line |
| Mobile builds and stores     | EAS development builds (Test 45), local release builds for the launch screen and the QR save (Tests 51, 65), the staging variant beside the store app (Test 55), Play Internal testing on production (Test 48), and the release bundle smoke (Test 19); raising a Session's capacity promotes its Waitlist, and an Attendance correction is audited (Test 83) | Each EAS build spends one of the month's 15; iOS store builds go to TestFlight after the owner's one-time setup (mobile-release runbook) |
| Trainer pay periods          | Calculate and approve a Trainer's pay by month in Sueldos › Personal (Test 213 L) or by «Otro período» (a range of days; a day or a week by its address), see an approved day keep the month from paying it again, and read the period in «Mis pagos» (Test 127) | The Coordinator stays monthly; the worker drafts whole months only, so a Trainer already paid by day or week that month is drafted by hand |
| Studio transfer QR           | Upload the studio's transfer QR in Ajustes › QR del estudio, see it and its date, and read the same image on the apps' QR route; the Coordinator does not see the tab (Test 128) | Until the first upload the server's `TRANSFER_QR_IMAGE_PATH` file is served; a storage outage fails the route instead of falling back |
| Weekly series and booking window | Edit the booking window in Reglas del estudio, cancel an empty class from Horario, give a weekly series a «Vigente hasta», pause and resume it, and reach a wider window's later days through «Otra» in both apps (Test 129) | A pause holds one range at a time; resuming early brings back only the classes the pause withdrew that have not started |
| Second walkthrough fixes | The rail's labels at 12 px, a missed Minimum Bookings check settled when the worker comes back, «Fecha de apertura» as dd/mm/aaaa, and phones without +591 (Test 130) | The phone normalization migration runs once on deploy |
| The web's sign-in with the logo | Login, «¿Olvidaste tu contraseña?» and «Crea tu contraseña» with the studio's logo beside the form, their notices, errors and the throttled wait, at 1440 and 420 px (Test 131) | Busy buttons last only while a request is in flight |
| Phones with a country code | «Celular» with a flag prefix and a country list in Regístrate (required), Editar perfil, Nuevo cliente, Invitar a alguien and the client's «Editar perfil» on the web; numbers with their flag in every list; WhatsApp in the number's own country (Test 132) | A store build older than FIX-037 registers without a phone |
| Staff profile photo | A Staff Member sets or removes her photo from Perfil; the Administrator or the Coordinator does it for anyone from Estudio › Personal; the photo shows in the top bar, Personal, Horario, the Staff app's class detail and the client's class detail; class rows name the Trainer without a photo (Test 135) | The upload needs the worker; a phone that already loaded a photo keeps it until the asset changes |
| Settled review notices | A confirmed or rejected receipt and a decided Freeze mark every Administrator's «… por revisar» notice read; a Minimum Bookings cancellation notice names its day (Test 141) | Notices already stale before FIX-046 stay unread |
| Walkthrough 59, 74, 88 | «Hace un momento» under a minute in both apps' Notificaciones and Pagos pendientes; «Celular incompleto» on Clientes and the client file for a missing or unusable phone; Comentarios names who sent each one, linked to the Client's file (Test 157) | A phone saved before the rule can only be fixed by the Client or from «Editar perfil»; nothing rewrites it |
| Staff payout QR | A Staff Member uploads her bank QR from the gallery in Perfil › «Tu QR de cobro», Sueldos' «Aprobar Bs …» and Pagados › Registrar pago show it with Ampliar and Guardar QR, and Administration reports a problem with it, which hides it until she uploads a new one and notifies her (Test 166, Test 213 H) | The upload needs the worker; «Subir comprobante» opens Pagados on the person, not her payment's panel |
| Capacity and Attendance (API) | Raise a full Session's capacity and watch the Waitlist take the new seats in queue order; correct a saved Attendance and read the audit record that names both outcomes (Test 83) | The admin web and the Staff app show the same results only after you look there; this check is curl |
| Calmer admin web pages | Horario's white blocks with one amber dot for a class short of Equipment and faint dashed cancelled classes, Inicio's «Por resolver» list first with grouped recommendations, and Sueldos' one card per person with its own «Aprobar Bs …» (Test 178) | Recommendations are grouped on the web only; the API still lists one per weekday and per Client |
| Client app redesign picks | Inicio led by the next class with its free places and who else is coming by initials (C7), a payment in review or rejected and a coming Freeze as one block on top (C8, C1), the lock and the frozen-day card on Reservar (C1), the class detail as a block over a table (C4), Elige tu plan with the plan to renew on top (C3), Notificaciones with topics and links (C2), the evaluation appointment block with the next three turnos (C5), and registration's one summary and short errors (C6) (Test 186) | A Freeze needs a quarterly Plan, which the Test 5A fixtures lack, so C1 uses Carla on the walkthrough database; the attendee initials need an API from this branch (an older one leaves the places and circles out) |
| Staff app redesign picks | The Trainer's week with classes per day and the next class with who is coming (E1), the roster before and during the class with «Vino» / «No vino» (E6), the statement as a «TOTAL» block whose concepts open by day (E2), «Mis pagos» for every paid role (E8), the Palo de rosa Plan, the role's actions and the Coordinator's WhatsApp, Llamar and Anotar contacto on the client file (E4), Registrar pago with large options, a day strip and the invoice switch (E3), the Nutritionist's next appointment with WhatsApp (E5), the Assistant's «Hoy» (E7), and the freeze review with a refusal reason (E9) (Test 187) | The client file's Pagos and Evaluaciones rows need staff endpoints not built yet; transfer receipts are not on the Assistant's Hoy because only the Administrator confirms them |
| Rosa Emma in the apps        | Both apps on the approved Rosa Emma system: the 200 header band behind the status bar, the 600 hero, 500 blocks, white cards with the rosa shadow, the 600 tab pill, class-type bars, and the joined undated lines of an old Liquidación (Test 189) | The boards in `design/client/phone` and `design/staff/phone` are the reference; a screen the boards never drew keeps the shared pieces' look |
| Type scale in the apps       | Every text in both apps is one of the follow-up 285 styles: Lora 500 only for titles and figures, Work Sans for everything else, no text under 12 pt, small text only on white, 50 or 600, italic field examples, the same weight for a chosen chip or tab, text that grows with the phone up to 1.3 times (Test 191) | Text at the phone's largest accessibility sizes stops growing at 1.3 times by design |
| Admin web round 2 | Insumos with one «Nuevo insumo» and «Retiro» · «Reposición» per row, Equipos' row links, compact phone cards for every list, pills only for exceptions, titles that match the menu, one date filter in Informes › Dinero, and a readable Simulador (Test 182) | Report summary tables (Totales por mes, Gastos por categoría, Proyección) keep their labelled cards at 420 px |
| Resend a Client activation link from the admin web | Clientas › a pending Client's Resumen: the «Pendiente de activación» aviso with her link's expiry and «Reenviar enlace», the success line, and the server's wait after a second click (Test 26, step 3) | A self-registered Client still verifying her email shows the aviso without the link |
| Login with the logo | Both apps open Login on the rosa band with the studio's logo and the form in a white sheet anchored to the bottom, no «Ej.:» under the email, the sheet above the keyboard, a 560 pt column on iPad (Test 193) | — |
| Client app on tablet | Every Client screen on the iPad and Android tablets in both orientations: the 84 pt tab bar with each icon beside its label, the 40 pt page with the 36 pt title beside the back button, centred columns, two-column screens, and Reservar and Mis facturas as a list beside the chosen item (Test 196) | Needs a native build with `supportsTablet` (release 1.2.3); card internals keep their phone sizes |
| Biometric device key | The short offer, the prompt on every launch, «Hola de nuevo» after cancel or sign-out, «Usar otra cuenta», the offline error, Perfil's switch, server revocation (Test 195) | Needs a development build; Expo Go has no Face ID permission |
| Phones checked by libphonenumber | Every «Celular» field, the backend and the tester script accept any real mobile Google's libphonenumber knows (a Bolivian `57007684` too) and refuse fixed lines (`22123456`), with «Ese número no parece un celular de <país>.»; every country in the list (Test 197) | The country names come from Node's Spanish ICU names when the list is regenerated |
| Walkthrough fixes without new design | A failed email-link check offers «Reintentar» and «Ir a iniciar sesión»; signing out after using a link opens Login; the invoice picker opens with «Elegir una imagen» or «Elegir un PDF»; a Guest Pass only from a host with a paid Plan and `codeActive` on the referrals API; the receipt notice read for every Administrator; faster uploads and 1024 px profile photos (Test 198) | The app copy for an inactive code waits for its design; the worker's instant pickup needs an approved migration |
| Walkthrough designs: sign-in and forms | «Todavía no confirmaste tu correo» on Login, «Revisa tu correo» that leaves once the email is confirmed elsewhere, no «Guardar contraseña» where Face ID or a fingerprint works, buttons at the end of every form and always on, and «Código de Lucía» on «Crea tu cuenta» (Test 199) | The «Guardar contraseña» rule needs real phones with and without biometrics to see the system's own prompt |
| Walkthrough designs: payments, photo, invoice, referrals | The receipt uploads on pick with its progress, then «Comprobante listo» with «Cambiar», the × and the receipt big; the notification offer after sending it; the profile photo at once under a ring, with «Reintentar» only on failure, and «Guardar cambios» at the end of Editar perfil; the Staff invoice chosen first, a PDF uploaded at once and shown page by page, and sent with «Subir factura»; «Invita a una amiga» shares the link through the system sheet, shows each friend's next step, and asks a host without a paid Plan to buy one (Test 201) | The invite link opens no page yet |
| Notifications and comments (walkthrough designs) | Swipe a notification away in either app and bring it back with «Deshacer»; notices older than 30 days leave the list; the Administrator's «Por revisar» and «Ya revisados» with whose receipt or Freeze and how it was decided; comment notices with the author and the start of the text; «Comentarios» from Perfil with Nuevos / Revisados / Resueltos, «Filtrar» and the triage (Test 200) | No «Borrar todas» by design; a notice removed more than two minutes ago cannot be brought back |
| Invite link and the guest's Inicio | `links…/client/invite/CODE`: Google Play with the code on Android, one «Copiar código y abrir App Store» on iPhone, both stores elsewhere, a WhatsApp preview; the app opens «Crea tu cuenta» with the code; «Te invitó Lucía» and «Reservar mi clase gratis», «Usaste tu clase gratis…», and «El código de Lucía todavía no está activo» (Test 202) | The app half (invite links opening the app, the install referrer, the clipboard offer) needs the 1.3.0 native build |
| Class detail knows your bookings | A class she booked opens with «Ya reservaste esta clase», **Cancelar reserva** and «Cancelas gratis hasta …»; a class at the time of another of hers keeps «Reservar esta clase» off with «Ya tienes Mat Pilates a las 10:00 ese día…» and **Ver esa reserva** (Test 203) | «Ver esa reserva» opens Mis reservas, not that one booking |
| One left margin, error screens and profiles | The band, section titles, cards and footers share one 16 pt left edge; «No pudimos verificar tu enlace», «Enlace ya utilizado» and «Correo verificado» use the payment status layout; both Perfil screens end with «Ayuda y legal»; Staff Perfil has the deep-rose identity card and serif section titles (Test 204) | No «Términos y condiciones» row yet: the public site has no terms page |
| Sharing the code from one card | Client «Invita a una amiga» and Staff «Tu código de referido» show the code on one line with «Copiar código», «Compartir tu código» (the system sheet with the invite link) and «Editar código» in the same card; a friend who signs up with a Trainer's code becomes that Trainer's Client (Test 205) | The link's app half needs the 1.3.0 native build |
| A bounced email | «Revisa tu correo» says «El correo rebotó» with «Cambiar correo» once Resend reports a hard bounce; the Clientas file says «El correo rebotó» instead of «Pendiente de activación» and offers no resend (Test 206) | The admin web cannot change a Client's email (IDN-008); she corrects it in the app, or the Staff app corrects a staff invitation |
| Fixes from the testing session | The Staff app keeps answering after «Ahora no» on the first sign-in with Face ID; no «Save Password?» over «¿Entrar con Face ID?»; a triaged comment's notice turns read; a friend without a Guest Pass reads «No recibió la clase gratis.»; Inicio says whose code was not active (Test 207) | «Save Password?» needs a real iPhone |
| «Cerrar sesión» last | Both Perfil screens end with **Cerrar sesión** alone on a white card in brick red (`#A04640`); «Cuenta» (Client) and «Ajustes» (Staff) no longer hold it; the «¿Cerrar sesión?» sheet's button is filled in the same red; the Client keeps the version and «Cerrar mi cuenta» under it, the Staff app has nothing under it (Test 208) | The iPad's Perfil (18T) keeps its outlined «Cerrar sesión» in the left column: its board was not redrawn |
| Perfil with no single-row group | Every role's Perfil: the Role and Branches under the Staff name, «Tu cuenta» gone; Client «Tu plan» · «Ajustes» · «Ayuda», Staff «Tus pagos» (the Administradora «Administración») · «Ajustes» · «Ayuda» (none for the Administradora or while seeing the app as someone); «Envíanos tu opinión» and «Preguntas frecuentes» (the support page); no group with one row, with or without Face ID; a two-line footer straight on the page in `#8A5B57` with «Política de privacidad» (and the Client's «Cerrar mi cuenta») (Test 209) | The iPad's Perfil (18T) keeps its outlined «Cerrar sesión» and puts the footer in the left column: its board was not redrawn. The Face ID switch keeps its note under the label («Sin escribir tu contraseña»), which the boards do not draw |
| No badge after sign-out | Signing out releases this phone's push registration (`account_devices` row `logout`, even if an older session of the phone was never revoked), so nothing reaches the icon after a sign-out or a reinstall; the app icon's badge is cleared whenever nobody is signed in (Test 210) | The icon badge needs push permission and a real push to be seen |
| Face ID switch after «Ahora no» or «No permitir» | Perfil keeps **Entrar con Face ID** (**Entrar con huella**) on a phone that supports it after «Ahora no», and turning it on asks for Face ID; where iOS refuses Face ID to the app («No permitir»), the switch stays and opens the app's Ajustes; a Face ID locked out or no longer set up says «Face ID no está disponible» (Test 211) | **Needs a native build** (`expo-local-authentication`, release 1.3.1); the Simulator never asks for the app's Face ID permission, so «No permitir» is seen only on an iPhone |
| Booking toasts on a Plan bought over a Guest Pass | A class from the Plan bought over a spent Guest Pass confirms «Te quedan N clases en tu plan», not «Usaste tu clase gratis…», and cancelling it says «La clase volvió a tu plan · Te quedan N clases» (Test 212) | Needs the 1.3.1 app with the API from the same release; an older API leaves the app reading the Subscription in force today, as 1.3.0 did |
| App improvements 1.3.1 | The week's classes used turns Reservar off with the reopening Monday (C04r); without a plan Inicio's rows have no lock, a class offers **Ver planes** and the evaluation shows real times with a sheet (C02b, C04c, C13b, C13b2); «Quedan N lugares» from 3 in both apps; invoice data saved once and one «Factura» switch per payment; the Staff QR receipt shows its upload and takes «Pide factura»; the Staff client overview refreshes on a pull and on return; «Mi QR de cobro» from the gallery with a problem Administration reports instead of an expiry; the Agenda heading counts only running classes and saving attendance returns to the Agenda; the Administrator and the Coordinator see and resolve equipment faults, with a push for each new one; staff payments: salaries set in Estudio › Personal, monthly statements for the Assistant and the Nutritionist, Sueldos › Personal on the web, and the Administrator's Mosaico home with Sueldos and a pay screen that needs the receipt (Test 213) | Saved invoice data, the payout QR problem and staff payments need the API, the worker and their migrations from the same release (Test 213 C, H, L) |
| Staff app redesign round 2 | Every sheet closes from its X; a disabled button reads its reason; errors in red; «N/8 reservas»; the Assistant's «Clase» with «Llegó» and «Agregar una clienta»; a blind cash count; Ventas and «¿Te equivocaste?»; the Administrator's Inicio, the Confirmar pago queue, Asistencia por revisar, Días libres and Venta con error; Evaluaciones in Horario with «Liberar horario» or «Cancelar evaluación»; the Coordinator's Inicio, Para contactar and Anotar contacto; Pedir días libres and a «Hasta» on availability (Test 236) | Needs the API and migrations from `feature/staff-usability-batch`; voiding a sale stays on the admin web |
| Classes without attendance and unmarked evaluations | The Trainer's agenda card «Falta tomar asistencia» with «+N clases más sin asistencia» and its sheet; Mis pagos lists only what is paid with «N clases sin asistencia · no se pagan todavía»; the Nutritionist's «Sin marcar» section and «Asistió» / «Faltó» from the start time with no limit; approval refused while something is unmarked (Test 237) | The cutoff `attendanceMarkingSince` = 1 Dec 2026 waits for the owner's confirmation |
| Client app redesign round 2 | No loose helper lines; «Cancela y vuelve a tu plan hasta» everywhere; the waitlist tag and «Lista de espera cerrada»; blocked bookings as disabled buttons with their reason; plans as «8 clases» with «Clase suelta · Bs 80 · 30 días»; shorter Mi plan, evaluation, Perfil and access copy (Test 238) | Lines that follow the cancellation window need the studio rules from the same API |
| Six fixes for 1.6.0 | Revisados tags an observed sale «Nuevo comprobante» once her new receipt arrived, as Por confirmar does; an enabled button's outline is solid on Android («Confirmar cambio», «Guardar en fotos»); toggling «Llegó» reopens the Session's one attendance review; the Maestro flows welcome-and-studio and late-cancel run on Android; the staff email budget waits its turn under load; the password stays filled while signing in (Test 244) | Revisados needs the API of the same release; the Maestro flows need API_URL and a disposable database |
| Invoice zoom and the payout QR | The invoice PDF viewer (Staff «Factura del pago», Client Factura) zooms on Android too: a two-finger pinch from 1× to 4× around the fingers, a drag while zoomed, a double tap for 2× and back; the Staff Administrator saves Pagar sueldo's «QR de cobro» to Photos and shares it (Test 243) | On the Android emulator a two-finger pinch needs a real trackpad or Ctrl-drag; `adb` cannot inject one |

## Where each designed screen is tested

The design index ([`docs/design/prompts/README.md`](./design/prompts/README.md))
names every screen; this table says which tests walk each one, so a screen
can be found by its design name. Since Rosa Emma every Client and Staff
screen's look is also walked by Test 189 against its board under `design/`.

| Client app | Tests |
| --- | --- |
| 01 Iniciar sesión / Registrarse, «Revisa tu correo», «El registro venció» | 1, 4, 5, 19, 49, 50, 52, 79, 115, 142, 186, 238 |
| 02 Inicio, 03 Reservar, 04 Detalle de sesión | 5, 18, 46, 54, 69, 71, 75, 91, 104, 107, 112, 113, 115, 126, 133, 160, 176, 186, 234, 238 |
| 05 Mis reservas, 06 Reprogramar, 07 Historial de clases | 5, 12, 19, 61, 69, 91, 104, 113, 126, 186, 238 |
| 08 Elige tu plan, 09 Detalle del plan, 10 Pago, 11 Estado del pago | 10, 19, 41, 51, 53, 70, 81, 87, 88, 89, 112, 126, 176, 186, 238 |
| 12 Mi plan | 5, 18, 71, 81, 85, 87, 88, 89, 158, 160, 238 |
| 13 Evaluación nutricional (with the booked ones since FIX-057, the appointment block since C5), 14 Confirmar evaluación | 15, 18, 19, 54, 93, 112, 149, 151, 160, 186, 208, 238 |
| 16 Invita a una amiga (17 Mi crédito retired by PAY-005) | 10, 18, 86, 238 |
| 18 Perfil, 19 Notificaciones | 9, 18, 46, 54, 60, 104, 105, 151, 160, 176, 186, 208, 238 |
| 20 Recuperar contraseña, 21 Crea tu contraseña | 1, 5, 6, 57, 71, 238 |
| 22 Editar perfil, 23 Cambiar contraseña, 24 Cerrar mi cuenta | 9, 34, 35, 49, 50, 52, 53, 104, 238 |
| 25 Envíanos tu opinión | 19, 80, 209, 238 |
| 01T–25T, the same screens on a tablet | 196, 238 |

| Staff app | Tests |
| --- | --- |
| S01 Iniciar sesión, S18 Recuperar contraseña, S19 Crea tu contraseña | 1, 5, 50, 52, 57, 71, 142, 236 |
| S02 Mi agenda, S03 Lista de asistentes (Entrenadora) | 12, 13, 19, 61, 69, 82, 106, 109, 110, 115, 187, 236, 237 |
| S26 Reportar una falla (Entrenadora) | 82, 187, 236 |
| Hoy (Asistente, E7) | 11, 187, 236 |
| S04 Buscar cliente, S05 Nuevo cliente, S06 Resumen del cliente | 5 H, 11, 19, 49, 54, 79, 85, 87, 89, 160, 177, 186 H, 187, 236 |
| S07 Reservar una clase, S08 Detalle de sesión, S09 Elegir plan, S10 Confirmar pago en efectivo | 11, 19, 81, 87, 88, 89, 112, 126, 187, 236 |
| S11 Pagos pendientes, S12 Revisar pago | 10, 19, 46, 49, 51, 106, 112, 113, 145, 236 |
| S13 Cancelar una clase, S14 Cancelar sesión, Horario (HOR) | 10, 19, 20, 113, 145, 236 |
| S15 Mi agenda, S16 Mi disponibilidad, S17 Formulario de horario (Nutricionista) | 15, 19, 93, 149, 187, 236, 237 |
| S20 Notificaciones, S23 Perfil | 9, 18, 46, 67, 95, 106, 187, 208, 236 |
| S29 Mis pagos (every paid role since E8) | 95, 124, 127, 187, 236, 237 |
| CON Congelamientos, Revisar congelamiento | 92, 124, 160, 187, 236 |
| S21 Reservas de la clienta, S22 Historial de la clienta | 11, 54, 236 |
| S24 Ver la app como…, the impersonation banner | 67, 71, 236 |
| S27 Envíanos tu opinión | 19, 80, 209, 236 |
| Round 2 screens: Clase (H12, H13), Evaluaciones and Evaluación (H14, H15), Asistencia por revisar (D41), Días libres (D44), Venta con error (D43), Inicio de coordinación (K06), Anotar contacto and Contactos (K07, C16), Pedir días libres (N11), Sin marcar (N13) | 236, 237 |

| Admin web | Tests |
| --- | --- |
| AW01 Iniciar sesión, AW30 Recuperar contraseña, AW32 Crear contraseña, AW33 Menú de usuario | 24, 31, 44, 131 |
| AW36 Reglas del estudio (from AW33) | 75, 112 |
| P09 Ajustes › QR del estudio | 41, 128 |
| AW34 Selector de sucursal, the shell, the tab bar and «Más», «Página no encontrada» | 23, 31, 64, 66, 72, 252 |
| AW02 Horario, AW03 Formulario de sesión | 25, 31, 50, 64, 69, 82, 111, 114 |
| AW04–AW07 Planes, Tipos de clase and their forms; AW19–AW20 Sucursales | 25, 70, 72, 81, 112 |
| AW08–AW10 Insumos, AW31 Movimientos de insumos (was Retiros e insumos consumidos) | 28, 72, 162 |
| AW37 Equipos | 82, 161 |
| AW11–AW12 Nómina, AW13–AW15 Gastos and Categorías de gasto | 28, 31, 62, 72, 95, 96, 111, 112, 163 |
| AW16 Reporte de ingresos y gastos | 30, 31, 93, 94, 99, 111, 112, 114, 163 |
| AW42 Simulador | 97, 101 |
| AW17–AW18 Promociones, AW35 Contactos para promociones (Clientas › Cuenta cerrada since FIX-065) | 31, 33, 59, 60, 72, 111, 155, 159 |
| AW21–AW22 Clientes, Detalle de cliente, the campaign grant | 26, 31, 35, 72, 77, 78, 79, 85, 89, 90, 113, 115, 157, 158, 160, 252 |
| AW39 Para contactar | 84 |
| AW40 Fundadoras (the Fundadora chip on Clientas since WEB-040) | 26, 88 |
| AW41 Congelamientos | 92 |
| AW23–AW24 Personal | 26, 31, 72, 79, 142 |
| AW25 Evaluaciones nutricionales, AW26 Referidos (AW27 Créditos retired by PAY-005) | 29, 72, 93, 149 |
| AW28–AW29 Pagos, Revisar pago | 27, 31, 62, 72, 89, 112, 145 |
| AW38 Comentarios | 80, 157 |
| AW151 Caja | 76, 112 |

## Before you begin

You need:

- macOS with Xcode and an iOS Simulator to test the iPhone app;
- Node.js, Corepack, and pnpm;
- PostgreSQL for manual backend testing; and
- Docker Desktop only if you want to run the automated database integration
  tests with their default setup.

The local services use these default ports:

| Service                 | Default port |
| ----------------------- | -----------: |
| Backend API and Swagger |       `3100` |
| Client Expo server      |       `8081` |
| Staff Expo server       |       `8082` |
| Admin web               |       `5173` |
| PostgreSQL 18           |       `5433` |

These defaults avoid the `8080`, `3000`, `3005`, and `3015` ports used by the
other local project.

Open Terminal and move into the project:

```sh
cd /Users/rubendaleney/projects/emma
```

Install the project dependencies:

```sh
corepack enable
pnpm install
```

You only need to install dependencies again when `pnpm-lock.yaml` changes or
you start from a new copy of the project.

## Test 1: open both mobile apps in the iOS Simulator

### A. Open the Client app

Start the Client app:

```sh
pnpm --filter @pilates/client-mobile ios
```

Expo should start an iOS Simulator and install the development app. The first
build can take a few minutes.

You should see:

- the rosa band with the studio's logo filling the top (Test 193);
- a white sheet at the bottom with the email and password fields;
- the **Iniciar sesión** button; and
- **¿Olvidaste tu contraseña?** and, at the bottom, "¿No tienes una cuenta?
  **Regístrate**".

Tap **Regístrate**. The screen has a back arrow and the title «Crea tu
cuenta» (C6, Test 186). Confirm that the form asks for name (hint «Ej.: Lucía
Mendoza» under the field), email («Ej.: tu@correo.com»), mobile, password
(«Mínimo 8 caracteres»), and password confirmation, then **¿Cómo nos
conociste?** as chips, plus a collapsed **¿Tienes un código de referido?**
that opens a **Código de referido** field. **Celular** has **🇧🇴 +591**
preselected (FIX-037, Test 132) and keeps «8 dígitos» inside the field. Two different
passwords show «! Las contraseñas no coinciden» under the second field and
send nothing; fewer than 8 characters show «! Usa al menos 8 caracteres». The
button reads **Crear cuenta** and
"¿Ya tienes una cuenta? **Inicia sesión**" returns to Login. Tap **¿Olvidaste tu
contraseña?** and confirm that recovery asks only for email, under a top bar
with a back chevron and the title **Recuperar contraseña** (the chevron, read
as "Volver", returns to Login; the bar stays after sending and on the limit
notice). After sending, **Revisa tu correo** sits centred under a sage circle
with a check. The other outcome screens use the same layout under the Emma
wordmark: **Tu cuenta está activa** (21, S19) and **Tu correo cambió** (22)
with the sage check, and a dead or unusable link with a Palo de rosa circle
(a clock for an expired, used, or removed link, an envelope while 22
confirms, a struck circle for an invalid email-change link, an at sign for an
address already in use). These navigation checks do not need the backend.
Once signed in, every screen opened from a tab or a list (Mi plan, Mis referidos,
Notificaciones, Editar perfil, Cambiar contraseña, a Plan, and the rest) opens
under the same top bar, the chevron (read as "Volver") and the screen's title
over a thin rule. A Plan's bar shows the Plan's name, a class opened from
Reservar shows a small grey "Reservar una clase" instead of a title, and
Notificaciones keeps **Marcar leídas** at the end of the bar (**Marcar todo
leído** in the Staff app, Test 177). In the Staff
app, the Assistant's client overview, the class list, the class detail, the
plan picker, the cash payment, and the Trainer's attendance list keep their
large title under a chevron; the other pushed screens (Notificaciones,
Reservas de la clienta, Historial de clases, Revisar pago, Cancelar una
clase, and the schedule form) use the bar. Each tab's first screen
(Perfil, Mi disponibilidad with **Nuevo horario** fixed at the bottom, and
the rest of Test 124 A) has no back arrow. On an iPad the pre-session screens sit in a
centred phone-width column. Every screen in both apps sits on the same light
warm Superficie as Login, and its cards (the plan, the Perfil groups, the
class cards, the Branch picker) are white with a thin warm-beige border and
16-point rounded corners (most also carry a barely visible shadow), so the
top bar's thin rule is visible against the screen. In the Staff app, a Client
without a Plan shows «Sin plan activo» centred in a dashed, lightly tinted
box under a Palo de rosa card icon, with «Esta clienta no tiene clases
disponibles. Registra un pago para activar un plan y poder reservar.» below
it; on the iPad the empty right panel shows a person icon in a 64-point
circle, «Selecciona un cliente para ver sus detalles» in Lora, and «Busca por
nombre, teléfono o correo en el panel izquierdo. Su ficha se abrirá aquí, sin
perder la lista.», with no card behind it.

Both apps catch a screen that fails while drawing (MOB-053). Instead of the
full-screen red box of Expo Go or a closed app in a release build, the failed
screen is replaced by the recovery screen: «Algo salió mal» in Lora, the note
«No pudimos mostrar esta pantalla. Inténtalo de nuevo; si vuelve a pasar,
cierra la app y ábrela otra vez.», and a **Reintentar** primary button,
centred on the same Superficie with no card and no icon (design follow-up
89). Only the failed screen is replaced: in the Client app the tab bar stays
and the other tabs keep working; in the Staff app the Role's stack stays, so
the iOS back swipe from the left edge returns to the previous screen.
**Reintentar** draws the failed screen again from scratch. A failure above
every screen (Login, the providers) shows the same screen over the whole
viewport and **Reintentar** restarts the app's tree. You cannot reach it
without a defect: to see it, make a screen throw while rendering (for
example a temporary `throw new Error("probe")` at the top of a screen's
render, never committed), reload, and tap through to that screen. In Expo Go
the development LogBox still opens over it with a dismissible «Render Error»
and the boundary's «Console Error» (React Native treats a component error as
fatal for LogBox even when a boundary catches it); tap **Dismiss** on each to
see the recovery screen. A release build has no LogBox. The error and its
component stack go to `console.error`, and the boundary also reports the
error when the bundle was built with `EXPO_PUBLIC_ERROR_REPORTING_DSN`
(Test 47). Expo Go has no such DSN, so there the report stays in the console.

### B. Open the Staff app

Leave the Client Expo server running and open a second Terminal window. From the
project directory, start the Staff app:

```sh
pnpm --filter @pilates/staff-mobile ios
```

Expo Go displays one project at a time, so the Simulator switches from the
Client project to the Staff project. Both development servers may remain
running. You should see the same approved Login styling («Emma Pilates
Studio» in Lora, no tagline) with an **Acceso del equipo** pill, the email placeholder "tu@emmapilates.bo"
(the Client app shows "tu@correo.com"; recovery follows the same rule),
**Iniciar sesión**, and **¿Olvidaste tu contraseña?**, but you must not see
**Regístrate**. Staff Accounts
are created by authorized Staff workflows, never through Client registration.

The two projects also have different native application identifiers, so Client
and Staff development or release builds can be installed side by side. Expo Go
is only a shared preview host and does not demonstrate that side-by-side
installation.

On a clean installation, these checks prove that each Expo project starts, the
approved fonts load, the design background and safe area are applied,
SecureStore contains no active credential for that app, startup restoration
finishes safely, and the correct unauthenticated flow is selected. Both
development apps use
`http://127.0.0.1:3100/api/v1` by default; non-local API URLs must use HTTPS.

### Quick accessibility check

On the simulated iPhone, open **Settings > Accessibility > VoiceOver** and turn
VoiceOver on. Return to the app and tap the primary button. VoiceOver should
announce “Iniciar sesión, button.” Turn VoiceOver off when finished.

To submit registration, Login, or recovery, keep Expo open and complete
**Test 2: prepare the local backend** in a second Terminal window.

### If the Simulator does not open

1. Open Xcode once and accept any requested license or component installation.
2. In Xcode, open **Window > Devices and Simulators** and confirm that an iPhone
   simulator exists.
3. Run the applicable Client or Staff command again.
4. If Expo was already running, press `i` in its Terminal window.

Press `Ctrl+C` in Terminal when you want to stop Expo.

## Test 2: prepare the local backend

These steps create and update a database named `emma_pilates` on your own
computer. Never run them with a shared-development or production database URL.

The project runs on **PostgreSQL 18** everywhere (production, staging, CI,
and your computer; the shared development database was retired by EXT-016). Locally it is Homebrew's
`postgresql@18` on port **5433**, so it can sit beside an older PostgreSQL on
5432 that other projects use. Install and start it once:

```sh
brew install postgresql@18
sed -i '' 's/^#port = 5432/port = 5433/' /opt/homebrew/var/postgresql@18/postgresql.conf
brew services start postgresql@18
```

Then, in every Terminal you use for this guide, point the PostgreSQL command
line tools (`createdb`, `dropdb`, `psql`, `pg_isready`) at it. Every such
command in this guide assumes these two lines:

```sh
export PATH="/opt/homebrew/opt/postgresql@18/bin:$PATH"
export PGPORT=5433
```

Make sure it is running:

```sh
pg_isready
```

A response containing `5433 - accepting connections` means it is ready. Then
create the local database and configuration file:

```sh
createdb emma_pilates
cp -n apps/backend/.env.example apps/backend/.env
```

If `createdb` says the database already exists, that is fine. The `-n` option
keeps an existing `.env` file instead of overwriting your local settings.

If you created `apps/backend/.env` before the default changed, open it and make
sure it contains:

```dotenv
PORT=3100
```

If you created `apps/backend/.env` while the project still used port 5432,
change its `DATABASE_URL` to
`postgresql://YOUR_MAC_USER@localhost:5433/emma_pilates` (Prisma needs the
user name in the URL).

If `pg_isready` does not report `accepting connections`, run
`brew services list` and start `postgresql@18` with
`brew services start postgresql@18`. Leave any other PostgreSQL service as it
is.

Apply the project's already approved, committed migrations:

```sh
pnpm --filter @pilates/backend db:migrate:deploy
```

This creates the current Pilates tables and the pg-boss job-queue tables in
your local database.

Start the backend:

```sh
pnpm dev:backend
```

Keep this Terminal window open. The API normally uses
`http://localhost:3100`.

## Test 3: check the API and use Swagger

Open these addresses in a browser:

- Health check: [http://localhost:3100/health/live](http://localhost:3100/health/live)
- Interactive API documentation: [http://localhost:3100/docs](http://localhost:3100/docs)

The health check should show:

```json
{ "status": "ok" }
```

The readiness check at
[http://localhost:3100/health/ready](http://localhost:3100/health/ready)
answers `{ "status": "ready", "release": "local" }` once PostgreSQL is
reachable and every migration in `apps/backend/prisma/migrations` has been
applied. If you pull new code without running `pnpm db:migrate:dev`, it answers
503 with the problem code `not_ready` and names no dependency. Set `RELEASE_ID`
before starting the API to see a different release.

With the API running, the smoke check reads the same endpoints plus the
OpenAPI document and confirms that a protected route rejects anonymous callers.
It never books, pays, or changes anything:

```sh
cd apps/backend
SMOKE_EXPECTED_RELEASE=local pnpm smoke
```

It prints one JSON report and exits with status 1 when any check fails; a wrong
`SMOKE_EXPECTED_RELEASE` makes the readiness check fail with "serving release
local, expected …".

Swagger and `/openapi.json` are served locally and on staging only; production
answers 404 for both (BE-025), and its release workflow runs the smoke check
with `SMOKE_API_DOCUMENTATION=hidden`, which fails if production serves them.

The API terminal now prints one JSON line per request with `environment`,
`service`, `release`, `reqId`, the method, and the path (never the query
string, headers, or body). Every response carries the same identifier in its
`x-request-id` header; send your own `x-request-id` (8 to 128 letters, digits,
`.`, `_`, `:`, or `-`) and it is kept. An unexpected failure answers the generic
"An unexpected error occurred" problem and logs one error line with that
`reqId` and only the error type, code, message, and stack. The worker prints
its heartbeat and failure records the same way with `service` set to `worker`.

Swagger is the easiest way to test the backend without learning command-line
HTTP tools:

1. Open an endpoint row.
2. Select **Try it out**.
3. Edit the example JSON if the endpoint needs input.
4. Select **Execute**.
5. Read the response code and response body shown below the form.

## Test 4: try the current registration journey

Use the endpoints in this order. Use a new email address for a clean test, such
as `your-name+1@example.com`.

### A. Start registration

In Swagger, open `POST /api/v1/client-registrations` and send:

```json
{
  "name": "Ana Clienta",
  "email": "ana+1@example.com",
  "password": "a local test password",
  "acquisitionChannel": "instagram"
}
```

Expected response code: `202`. `acquisitionChannel` is «¿Cómo nos
conociste?» (BKM-011, Test 79); a request without it, as older store builds
send, still registers and records `unknown`.

The response looks like this:

```json
{
  "status": "verification_required",
  "email": "ana+1@example.com",
  "registrationContinuation": "a-long-secret-value"
}
```

Copy `registrationContinuation`. It is the temporary secret used for the next
three actions. Treat it like a password and do not commit it to Git or share it
in screenshots.

### B. Correct the pending email

Open `POST /api/v1/client-registrations/email-corrections` and send your copied
secret with a different email:

```json
{
  "registrationContinuation": "paste-your-secret-here",
  "email": "ana.corrected+1@example.com"
}
```

Expected response code: `202`. The response should contain
`verification_required` and the corrected email.

### C. Request another verification email

Open `POST /api/v1/client-registrations/verification-resends` and send:

```json
{
  "registrationContinuation": "paste-your-secret-here"
}
```

Expected response code: `202`, with:

```json
{ "status": "verification_required" }
```

The response is intentionally neutral. For privacy and abuse prevention, it
does not reveal whether an email was queued or temporarily rate-limited for
that address. Only the device or network budget (Test 5 G) answers otherwise:
`429` `authentication_email_throttled` with `Retry-After`, the same for every
address. Registration and email correction share that budget.

### D. Test an invalid verification token

Open `POST /api/v1/client-email-verifications` and send:

```json
{
  "verificationToken": "not-a-real-verification-token"
}
```

Expected response code: `200`, with:

```json
{ "status": "invalid" }
```

### E. Cancel the pending registration

Do this last because it deletes the pending registration. Open
`POST /api/v1/client-registrations/cancellations` and send:

```json
{
  "registrationContinuation": "paste-your-secret-here"
}
```

Expected response code: `204`. A `204` response has no body. Reusing that
continuation afterward should not expose whether the old pending registration
still exists.

### Check request validation

To see the standard error format, try registration with an empty name, an
invalid email, and an empty password:

```json
{
  "name": "",
  "email": "not-an-email",
  "password": ""
}
```

Expected response code: `400`. The response uses Problem Details and includes
the stable code `invalid_request`.

Press `Ctrl+C` in the backend Terminal when you are finished.

## Test 5: try Login, current identity, throttling, and logout

The mobile email-link UI is connected. With the worker running, every
captured email lands under `apps/backend/.data/email-capture/` (Test 34), so
you can verify a second registration with its real token; the older shortcut
of marking it verified directly in your local database still works. Never use
that shortcut on a shared or production database.

### A. Load the local development fixtures

With the migrations applied (Test 2), load the deterministic development data:

```sh
pnpm --filter @pilates/backend db:fixtures
```

The command refuses to run when `NODE_ENV=production`, and running it again is
safe: it updates the same rows instead of duplicating them. Re-running it also
resets every fixture Session to its scheduled start and end time while keeping
cancellations, so run it again if class times ever look shifted by four hours.
It creates three Branches (Centro, Equipetrol, Urubó), three Class Types, the
four designed Plans (Paquete de 8 clases, Bs 560; Paquete de 12 clases,
Bs 780; Mensual 16 clases, Bs 1 050, each valid 30 days; Trimestral 36 clases,
Bs 2 100, valid 90 days with a Weekly Cap of 4), weekly Session Schedules with the next 30 days of
Sessions, Gabriela's weekly Availability Blocks with their next 30 days of
Evaluation slots, and these active Accounts. Every fixture Account uses the password `emma-local-2026`.

| Email                        | Role          | Representative state                          |
| ---------------------------- | ------------- | --------------------------------------------- |
| `lucia@example.com`          | Client        | Active Plan with 5 of 8 classes left          |
| `valeria@example.com`        | Client        | Active Plan expiring in 3 days, 2 classes left; paid in cash; referred by Sofía |
| `isabel@example.com`         | Client        | Active Plan with no classes left              |
| `sofia@example.com`          | Client        | Expired Plan; referred Valeria and Mariana (both pending: PAY-005 retired the Bs 60 Credit; a database loaded before it keeps an old award row that nothing shows) |
| `mariana@example.com`        | Client        | Never purchased a Plan; referred by Sofía; Inicio shows the no-plan card (Test 113) |
| `emma.vargas@example.com`    | Trainer       | Leads Sessions in all three Branches          |
| `daniela.ortiz@example.com`  | Trainer       | Leads Sessions in Centro and Urubó            |
| `andrea.suarez@example.com`  | Trainer       | Leads Pilates Prenatal in Equipetrol          |
| `camila.rojas@example.com`   | Assistant     | Assigned to Centro                            |
| `paola.mendoza@example.com`  | Administrator | Covers every Branch                           |
| `carolina.rivas@example.com` | Coordinator   | Every Branch; operations without money (ADR-0102, ADR-0108) |
| `gabriela.flores@example.com`| Nutritionist  | Assigned to Centro                            |

The 30-day window starts on the day you run the command. With the worker
running (`pnpm --filter @pilates/backend start:worker`), it fills every Session
Schedule and Availability Block up to 30 days ahead when it starts and again
every hour, so you no longer need to re-run the command to keep classes ahead.
It only adds Sessions: it never moves, reopens, or deletes one, skips a
Session that would overlap another at the same Branch or for the same Trainer,
and ignores schedules at an archived Branch, for an archived Class Type, or
whose Trainer is not assigned to that Branch.

The running worker also cancels, once and for good, every fixture Session that
has fewer than 2 Bookings three hours before it starts, and tells its Trainer
and its booked Clients. Book a class with two Clients first if you want to
keep it for a manual test (Test 13).

These fixtures are for your local databases only, whose data is public and
resettable. Never load them into production.

### B. Log in from the mobile app

Keep the backend and Client Expo server running. In the iOS Simulator, open the
Client app, enter `lucia@example.com` and the fixture password, then tap
**Iniciar sesión**. The access screens name «Emma Pilates Studio» in Lora,
with no tagline (follow-up 227); registration has «Crea tu cuenta» with a
back arrow instead (C6, Test 186 H). The app should open **Inicio** (MOB-074,
board `C02`): today's date in small capitals over "Hola, Lucía", and on the
right a Lino bell (with the unread count in a Rosa profundo pill; it opens
**Notificaciones** with a back arrow) and her avatar (it opens **Perfil**).
With a booked class, the Palo de rosa «TU PRÓXIMA CLASE · HOY» (or «·
MAÑANA», «· JUE 19») block leads Inicio, before the promotion (C7, Test 186
A): «08:00 · Reformer Pilates» in Lora, «Branch · Trainer», «N de M libres»
(or «Último lugar», «Clase llena») top right, and who else is coming as
Crema initials circles (five at most, then «+N»); it opens **Mis reservas**.
Under the promotion (Test 18), the solid **Reservar otra clase** button
(**Reservar una clase** with nothing booked) is the screen's one strong
action, and under it the plan is a light row, tappable as a whole with a «›»
(Test 176, FIX-082): «Paquete de 8 clases · **5 restantes**» over «Vence el
…» (with a weekly cap, «Esta semana te quedan N · vence el …»; **Por
vencer** near the end). There is no **Mi plan** pill and no **Activo** pill.
A payment in review or rejected (C8) and an approved Freeze running or
starting within 7 days (C1) add their own Palo de rosa block at the top
(Test 186 B–C). «Accesos rápidos» are two Lino tiles with a plain
grey icon (Evaluación nutricional, Invita a una amiga). Log in as `mariana@example.com`
to see the no-plan hero instead: a «Desde Bs …» pill, «Elige tu plan y
empieza a moverte», «Mat y Reformer · paga por QR o en el estudio», and the
white **Comprar un plan** pill; the booking row is locked at 60 % with «Necesitas
un plan activo», and the two tiles read «Agenda tu cita» and «Su primera clase
es gratis». Close and reopen the app; startup Session restoration should
return to **Inicio** without asking for the password again.

The tab bar at the bottom is Lino with four line icons over **Inicio**,
**Reservar**, **Mis Reservas**, and **Perfil**. The **Perfil** tab carries no
unread pill any more (owner, 2026-11-02): the count is on the Inicio bell.
Every screen with a back arrow hides the tab bar; it returns on the tab's
first screen. On an iPad the labels stay under the icons. The open tab's
pill is clearly wider than its label (16 pt each side, at least 72 pt) and
stays round on Android when you switch tabs. The bar keeps 8 pt over the
pill; under it, iOS leaves the home indicator's room minus 14 pt (never less
than 8 pt), so the labels neither sink onto the indicator nor float above a
wide gap, and Android leaves 4 pt plus its gesture bar. The Staff app's
five-tab bars keep «Para contactar» and «Disponibilidad» whole.

**Comprar un plan** opens **Elige tu plan**; tapping a Plan shows its detail
(Test 10 walks through the payment). The **Perfil** tab shows the Account
summary and the sections described in Test 9 A; **Editar** lets you change
the name and phone and saves through the API (changing the email is Test 34).

The **Reservar** tab lists the fixture Sessions for the selected Branch, day,
and Class Type (past Sessions of today are hidden). With one Branch it shows
«Sucursal **Centro**» fixed, without a chevron; from the second Branch the
**Sucursal:** pill opens «Elige una sucursal» (walkthrough n.º 7). The day
chips are 48 × 60 Lino tiles (today reads «Hoy»; the chosen day is Palo de
rosa, the screen's one accent) and the Class Types are tabs over a hairline
(the chosen one underlined in Palo de rosa). With a weekly cap, one notice
above the days says «Te quedan N clases esta semana» (Test 176). The list
starts with the day in small capitals and «N clases», then one Lino card
with a row per Session split by hairlines: the start in Lora 20, the Class
Type over «Trainer · 50 min», and the seats as grey text («N cupos»,
**Lleno**; «Quedan 2» or «Queda 1» in amber), no pill and no chevron. Empty states have actions (walkthrough n.º 6): a Class Type
with nothing that day reads «Hoy no hay {tipo}» (or «El martes no hay …»)
with **Ver todas las clases** (clears the filter) and, when that type has a
class later in the week, **Ver el jueves 5**; a day with no classes at all
reads «Este día no hay clases» with **Ver mañana** (or **Ver el …** for
another day). A Sunday at any Branch and Prenatal at Centro reach them.
Tapping a Session opens its detail (`C04`): a Palo de rosa block with the day
(«JUEVES 19 DE NOVIEMBRE»), «08:00 · Reformer Pilates» in Lora and «50
minutos · termina 08:50»; the header is only the arrow. Then a Crema table:
Instructora (photo or initials and name), Sucursal, Lugares («3 de 12
libres», «Último lugar» or «Clase llena»), and «Cancelas gratis hasta · jue
19 nov · 07:30» (or «Te avisamos si se libera un lugar» when full); «Sobre la
clase»; and at the bottom **Reservar esta clase** over «Usarás 1 de tus N
clases.» («Usarás tu última clase.» with one left), or «La lista de espera no
usa clases de tu plan» over **Unirme a la lista de espera** (C4, Test 186 E).
**Reservar esta clase** creates a real Booking and lands on **Mis reservas** with the
Rosa profundo toast «Reserva confirmada · Te quedan N clases en tu plan»,
which stays until closed or the screen changes; the permission sheet (Test
46) now reads «No te pierdas ninguna clase». Inside the Cancellation Window a
full class drops the waitlist offer and reads «Falta poco para la clase, así
que la lista de espera ya cerró.» (Test 76). A Client without remaining
classes sees the disabled button with **Comprar un plan**.

**Mis reservas** (`C05`) has **Próximas | Historial** tabs under the title
(the old **Historial de clases** screen is now the second tab; walkthrough
n.º 8). Each upcoming Booking is a Lino card: a day tile, the Class Type in
Lora 20, «HH:MM – HH:MM · Trainer · Branch», then, under a hairline, the text
button **Cancelar reserva** in Error. Inside the 2 h 30 window the line ends
«· faltan menos de 2 h 30» and the button is **Reprogramar** in Rosa enlace;
a Waitlist entry shows «En lista de espera» and **Salir de la lista de
espera**. **Cancelar reserva** opens the sheet «¿Cancelar esta reserva?» with
the class and «La clase vuelve a tu plan» as rows and the solid Error
**Sí, cancelar reserva**. With nothing upcoming the tab shows a calendar,
«Aún no tienes reservas», «Cuando reserves una clase, aparecerá aquí.» and
**Reservar una clase**. **Reprogramar** (`C06`) shows «Tu reserva actual»
marked **Se reemplaza**, then «Otras clases de hoy» as rows of one Lino group
(the start in Lora, the class over «Trainer · N cupos», a radio; the chosen
row on Rosa tinte), «Tu lugar de las HH:MM se libera al confirmar» and
**Confirmar cambio**; with no options it reads «No hay otras clases hoy» with
**Volver a mis reservas**. The **Historial** tab keeps the monthly list
(«Has asistido a» and the month groups); with no attendance it centres a
clock and «Todavía no tomaste clases», without a button.

Every list keeps itself current (UX-004). With **Mis reservas** open, switch
to **Inicio**, book a class for Lucía from Swagger or the Staff app, and come
back: the new card appears within a second, with no loading logo and the
existing cards still in place (before UX-004 it stayed hidden until the app
restarted). Returning from a screen a list opened (Detalle de sesión,
Reprogramar, Historial) refreshes it the same way. Pull any list down
(**Reservar**, **Mis reservas**, **Historial de clases**, **Mi plan**, **Mis
evaluaciones**, **Notificaciones**, **Mis referidos**, and
**Inicio** as before): the platform's spinner in Palo de rosa turns while the
list refetches and the list stays under it.

That Client Account must not authenticate in the Staff app. Use a Staff fixture
such as `emma.vargas@example.com` in the Staff app instead; it must be rejected
by the Client app.

For an incorrect password, the mobile app shows "El correo o la contraseña no
son correctos." in a box above the fields, whether or not the Account exists.
After the backend returns `429` (six failures with the same made-up email),
a neutral box with a Palo de rosa clock reads "Demasiados intentos. Intenta
de nuevo en un momento." with
"Podrás intentarlo en 0:30." counting down from the server's `Retry-After`,
and **Iniciar sesión** stays disabled until it ends.

After **Crear cuenta** the app shows **Revisa tu correo**: the address with a
**Cambiar correo** link, "El enlace vence en 24 horas; el correo indica la
fecha y hora exactas.", **Reenviar correo** (always answered "Si el envío está
disponible, recibirás un correo nuevo. Solo funciona el enlace más
reciente."), **Volver a iniciar sesión**, the 7-day cleanup note, and a quiet
**Cancelar registro** that asks "¿Cancelar tu registro?" first. **Cambiar
correo** opens under a top bar titled **Cambiar correo** whose chevron returns
to **Revisa tu correo**, and explains that the links sent to the old address
stop working. The device/network limit frames ("Demasiadas solicitudes…" after
the same clock, with "Podrás reenviarlo en m:ss.") appear once the API answers `429`; Test 5 G shows how to reach them.
The registration form itself answers that `429` with the same clock notice
above the fields: "Demasiadas solicitudes. Intenta de nuevo en un momento; si
ya recibiste un enlace, sigue sirviendo." with "Podrás intentarlo en m:ss."
counting down, the fields keep what you typed, and **Crear cuenta** stays
disabled until the wait ends (MOB-032).

The pending registration stays on the device (in SecureStore) until it is
finished: close the app from the app switcher (or Expo Go) and open it again,
and it starts on **Revisa tu correo** with the same address instead of Login.
It is forgotten when you verify the email from a link on this device, cancel
the registration, register again, or log in to any Client Account; after a
cancellation or a login, the next launch opens Login. Seven days after the
last registration, correction, or resend, the next launch shows «El registro
venció» once (with **Registrarme de nuevo**) and then forgets it. You cannot
wait seven days by hand, so the automated tests cover that frame.
A link opened at launch wins over the kept registration (MOB-056): when the
app starts from the email's verification link while **Revisa tu correo** is
still being restored, it shows the link's screen («Correo verificado» or
«Enlace no válido»), never «Revisa tu correo» on top of it; a verified email
completes and forgets the registration as above, an invalid link leaves it
stored, so the next launch without a link opens **Revisa tu correo** again.
Expo Go cannot receive the link (LNK-001), so the automated tests cover this
frame too.

### C. Log in through Swagger

In Swagger, open `POST /api/v1/authentication-sessions`. You may leave the
optional `x-client-identifier` header empty for this manual test. Send:

```json
{
  "email": "ana.login+1@example.com",
  "password": "the same password used during registration"
}
```

Expected response code: `201`. Copy the returned `credential`. It is a secret,
so do not commit it or include it in screenshots.

### D. Inspect the signed-in identity

Select **Authorize** at the top of Swagger and paste the raw credential into
the `bearer` field. Swagger adds the `Bearer` prefix for you.

Open `GET /api/v1/authentication-sessions/current`. Expected response code:
`200`. The response should identify the Account as a Client and include its
`clientId`.

### E. Log out

Open `DELETE /api/v1/authentication-sessions/current`. Expected response code:
`204`. Calling the current-session endpoint again with the old credential
should now return `401` with `authentication_required`.

### F. See progressive throttling safely

Use a made-up email such as `nobody.login-test@example.com`. Submit the same
wrong Login six times. Those attempts return the same neutral `401`
`authentication_failed` response. Submit once more before 30 seconds pass.
That request should return `429`, stable code `login_throttled`, and a
`Retry-After` header. The response does not reveal whether the email belongs to
an Account.

### G. See the device and network email limits

Registration, verification resend, email correction, and password recovery
share two budgets besides the per-address one (BE-012). Every request the
budgets admit counts, whether or not an email goes out, so they reveal nothing
about an address:

| Lane | Registration, resend, and correction (shared) | Recovery |
| ---- | --------------------------------------------- | -------- |
| Device (`x-client-identifier`, or the admin web's client cookie) | 10 in 15 minutes, 30 in 24 hours | 5 in 15 minutes, 10 in 24 hours |
| Network (the connection address) | 50 in 15 minutes, 200 in 24 hours | 25 in 15 minutes, 100 in 24 hours |

A full lane answers `429` with code `authentication_email_throttled`, the
neutral detail "Too many requests from this device or network. Try again
later", and `Retry-After` in seconds; nothing is sent and no link changes. A
missing or malformed identifier counts against the network lane only, and a
`X-Forwarded-For` header you send is ignored. Use a disposable copy of your
database (`createdb -T pilates_dev_sim pilates_test_limits`, run the API on it,
drop it afterwards), because the budgets apply to everyone on your machine.

1. **Device lane.** From a terminal, send eleven resends with the same
   identifier (the continuation does not need to be real):

   ```sh
   for i in $(seq 11); do curl -s -o /dev/null -w "%{http_code} " -X POST \
     http://127.0.0.1:3100/api/v1/client-registrations/verification-resends \
     -H 'content-type: application/json' -H 'x-client-identifier: my-test-device-0001' \
     -d '{"registrationContinuation":"not-a-real-continuation"}'; done
   ```

   The first ten print `202`, the eleventh `429` (add `-D -` to see
   `Retry-After: 900`). A recovery request from the same identifier still
   answers `202`: recovery has its own budget.
2. **Network lane in the apps.** The Simulator shares your Mac's address, so
   requests from the terminal fill the same network lane. Register in the
   Client app until it shows **Revisa tu correo**, then send 49 more resends
   without the header (the loop above with `seq 49` and no
   `x-client-identifier`). **Reenviar correo** now shows "Demasiadas
   solicitudes. Intenta de nuevo en un momento; el enlace que ya tienes sigue
   sirviendo." with "Podrás reenviarlo en 14:59." counting down and the button
   disabled; **Cambiar correo** shows the same notice with "Podrás intentarlo
   en m:ss.". Go back to Login, tap **Regístrate**, and submit the form with
   a new address: it shows "Demasiadas solicitudes. Intenta de nuevo en un
   momento; si ya recibiste un enlace, sigue sirviendo." above the fields with
   "Podrás intentarlo en m:ss." and **Crear cuenta** disabled, and no Account
   is created. For recovery, send 25 requests to
   `/api/v1/password-recovery-requests` (any email), then use **¿Olvidaste tu
   contraseña?** in the Client app (20), the Staff app (S18), or the admin web
   (AW30): each shows "Demasiadas solicitudes. Intenta de nuevo en un momento;
   si ya recibiste un enlace, sigue sirviendo." after a clock icon, with
   "Podrás pedirlo en m:ss.", under the **Recuperar contraseña** top bar in
   the apps.
3. **Reset.** The budgets forget events after 15 minutes and 24 hours. To
   start over on your local copy, mark them deleted (rows are never removed):

   ```sh
   psql -d pilates_test_limits -c "update system.authentication_throttle_events set deleted_at = now() where event_kind = 'email_requested' and deleted_at is null"
   ```

### H. See the staff email limit

Every staff command that can email an activation or verification link also
counts against a budget of the signed-in staff Account (BE-013): the
Assistant's **Crear cuenta** (S05), **Reenviar enlace**, **Cambiar correo**,
and **Enviar enlace de verificación** (S06), and the Administrator's
**Guardar** on a new member, **Reenviar enlace**, and **Cambiar correo**
(AW24). They share **20 requests in 15 minutes and 100 in 24 hours per
Account**, in the Staff app and the admin web together. Every signed-in
request counts, whether or not an email goes out; a request without a valid
sign-in gets `401` and counts nothing. The budget is separate from the device
and network lanes of G: staff requests never use them up.

A full budget answers `429` with code `staff_email_throttled`, the detail
"Too many emails were requested from this Account. Try again later", and
`Retry-After` in seconds. Nothing is created or sent and no link changes. The
per-address limit still answers `email_throttled` as before. Use a disposable
copy of your database, as in G.

1. **From a terminal.** Sign in as `camila.rojas@example.com` (`POST
   /api/v1/authentication-sessions`, keep the `credential`), then send 20
   invitations to new addresses:

   ```sh
   for i in $(seq 21); do curl -s -o /dev/null -w "%{http_code} " -X POST \
     http://127.0.0.1:3100/api/v1/assistant/client-invitations \
     -H "Authorization: Bearer $CREDENTIAL" -H 'content-type: application/json' \
     -d "{\"name\":\"Prueba $i\",\"email\":\"prueba.limite$i@example.com\"}"; done
   ```

   The first twenty print `201`, the twenty-first `429` (add `-D -` to see
   `Retry-After: 900`). Paola, the Administrator, still creates a Staff Member
   (`201`): each Account has its own budget.
2. **In the apps.** With Camila's budget full, **Nuevo cliente** shows
   "Enviaste muchos correos en poco tiempo. Espera un momento para enviar
   otro; los enlaces que ya enviaste siguen sirviendo." after a clock icon,
   above the fields, with "Podrás intentarlo en m:ss." and **Crear cuenta**
   disabled; the fields keep what you typed. A pending Client's overview
   shows the same notice in the invitation card with "Podrás enviarlo en
   m:ss." when you tap **Reenviar enlace**, **Guardar correo**, or **Enviar
   enlace de verificación**, and the button stays disabled. In the admin web,
   fill Paola's budget the same way (20 `POST
   /api/v1/administrator/staff-members/{id}/activation-link`), then
   **Personal** › a pending member › **Reenviar enlace** shows the notice at
   the top of the panel, above the Nombre row, with "Podrás enviarlo en
   m:ss.", and **Nuevo miembro** ›
   **Guardar** shows it at the top of the form with "Podrás intentarlo en
   m:ss." and **Guardar** disabled.
3. **Reset.** Mark the staff events deleted (rows are never removed):

   ```sh
   psql -d pilates_test_limits -c "update system.authentication_throttle_events set deleted_at = now() where event_kind = 'staff_email_requested' and deleted_at is null"
   ```

## Test 6: try Account security

Keep the backend running and use Swagger. For the signed-in step, complete
Test 5 through **D. Inspect the signed-in identity** first and leave its bearer
credential authorized in Swagger.

### A. Inspect an invalid one-time link

Open `POST /api/v1/authentication-links/inspection` and send:

```json
{ "token": "not-a-real-link-secret" }
```

Expected response code: `200`, with:

```json
{ "status": "invalid" }
```

The response deliberately contains no Account ID, email, Client, or Staff
Member information. A real link answers `current` or `expired` with its
`purpose`; an activation link whose invitation the 30-day cleanup removed
answers `removed` (an invitation cancelled by staff still reads `expired`).

### B. Request password recovery

Open `POST /api/v1/password-recovery-requests` and send either a real local
Account email or a made-up address:

```json
{ "email": "ana.login+1@example.com" }
```

Expected response code: `202`, with:

```json
{ "status": "accepted" }
```

The same response is returned when the address is unknown or temporarily
rate-limited. This prevents the endpoint from revealing who has an Account.
After 5 requests in 15 minutes from one device, or 25 from one network, it
answers `429` `authentication_email_throttled` with `Retry-After` instead,
whatever the address (Test 5 G).

### C. Change the signed-in Account password

Open `PATCH /api/v1/accounts/current/password`. Swagger uses the bearer
credential you authorized during Test 5. Send:

```json
{
  "currentPassword": "the same password used during registration",
  "newPassword": "a different local test password"
}
```

Expected response code: `204`. The current Authentication Session remains
active, but every other Authentication Session for that Account is revoked.
Confirm the current session still works with
`GET /api/v1/authentication-sessions/current`.

Submitting the old password to `POST /api/v1/authentication-sessions` should
now return the neutral `401` `authentication_failed` response. The new password
should create a new Authentication Session.

If `currentPassword` is wrong, the change returns `400` with stable code
`current_password_incorrect` and changes nothing.

### D. What requires automated tests for now

The backend can activate an Account and complete password recovery with valid
single-use links; since IDN-008 the worker writes each captured email under
`apps/backend/.data/email-capture/` (Test 34), so the recovery token can be
pasted into `POST /api/v1/password-recoveries`. Link expiry, recovery-wide
session revocation, and the replacement credential remain covered by the
automated tests.

## Test 7: read the Client discovery data

Load the fixtures (Test 5A), log in through Swagger as `lucia@example.com`, and
authorize the returned credential. These read-only endpoints back the Client
Home, class browsing, Plan, and profile screens:

| Endpoint                                | What you should see                                                       |
| --------------------------------------- | ------------------------------------------------------------------------- |
| `GET /api/v1/clients/current`           | Lucía's name, email, phone, and referral code                             |
| `GET /api/v1/clients/current/subscription` | `status: active` with 5 of 8 classes left and `YYYY-MM-DD` dates      |
| `GET /api/v1/plans`                     | The four Plans with prices in centavos (`56000` is Bs 560)                |
| `GET /api/v1/branches`                  | Centro, Equipetrol, and Urubó with addresses                              |
| `GET /api/v1/class-types`               | Mat, Prenatal, and Reformer Pilates with descriptions                     |
| `GET /api/v1/sessions?branchId=…`       | Sessions in a Branch with Class Type and Trainer names and free seats     |
| `GET /api/v1/sessions/{sessionId}`      | One Session with its Branch, Class Type description, Trainer, and seats   |
| `GET /api/v1/plans/{planId}`            | One Plan (the app's Detalle del plan); an unknown id answers `404 plan_not_found` |
| `PATCH /api/v1/clients/current` `{ name, phone }` | Saves the name and phone (Perfil → Editar); an empty name answers `400 client_name_required` |
| `GET /api/v1/bookings` / `GET /api/v1/bookings/history` | Upcoming Bookings and Waitlist Entries (Mis reservas) / attended classes, newest first (Historial); each upcoming item carries `capacity`, `bookedCount` (hers included) and `attendeeInitials`, the other booked Clients' initials in booking order («VQ», never names; C7, Test 186 A) |

The commands behind Reservar and Mis reservas, each with an
`idempotency-key` UUID where it changes something, are
`POST /api/v1/sessions/{id}/bookings` (`201`; for a full Session
`POST …/waitlist-entries` instead), `DELETE /api/v1/bookings/{id}`,
`POST /api/v1/bookings/{id}/reschedule` `{ "targetSessionId" }`, and
`DELETE /api/v1/waitlist-entries/{id}`; the Assistant sends the same with
`{ "clientId" }` in the body (Test 11). Their rule codes are in Test 70.

Log in as `valeria@example.com`, `sofia@example.com`, or `mariana@example.com`
to see the `expiring_soon`, `expired`, and `none` Subscription statuses. A Staff
credential receives `403` with `booking_access_denied` from the two
`clients/current` endpoints; its own profile is
`GET /api/v1/staff-members/current` (name, Role, Branches, the Staff Perfil
of Test 9 E), which a Client credential gets `403` from in turn.

The notification inbox is available to every signed-in Account:
`GET /api/v1/notifications` (cursor pages), `GET /api/v1/notifications/unread-count`,
`POST /api/v1/notifications/{id}/read`, and `POST /api/v1/notifications/read-all`.
A Client promoted from a Waitlist receives "¡Tienes un cupo!…" inside the same
transaction, and the worker records "Tu plan vence en 3 días." once for every
Subscription that ends in three days (Valeria's fixture qualifies today).

### Buying a Plan through Swagger (PAY-002)

Log in through Swagger as `mariana@example.com` (no Subscription). Every
command below needs an `idempotency-key` header with a fresh UUID; sending the
same key again returns the same result instead of a duplicate.

| Step | Endpoint                                              | What you should see                                                                     |
| ---- | ----------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1    | `GET /api/v1/transfer-instructions`                   | `qrImageUrl` (`…/transfer-instructions/qr`); the three bank fields stay empty (Test 41) |
| 2    | `POST /api/v1/purchase-intents` `{ "planId": … }`     | `201` with frozen Plan snapshots, `amountDueCentavos`, `state: open`, 24 h `expiresAt`  |
| 3    | `GET /api/v1/purchase-intents/current`                | The same open Intent; `404 purchase_intent_not_found` once it is submitted or expired    |
| 4    | `POST /api/v1/uploads` + `PUT …/object` + `…/finalize`| A `TRANSFER_RECEIPT` image asset that the worker leaves `READY` (Test 32 has the upload steps) |
| 5    | `POST /api/v1/purchase-intents/{id}/receipt`          | `receiptAttached: true`; another asset replaces the first one                            |
| 6    | `POST /api/v1/purchase-intents/{id}/submit` `{ "invoiceData": { "taxId", "name" } }` | `201` pending transfer Payment; the Administrator inbox gets "Comprobante por revisar". The body is optional: none, `{}`, or `"invoiceData": null` is «Sin factura» (PAY-007); half the data or a NIT/CI with symbols is `400 invalid_request` |
| 6b   | `GET /api/v1/clients/current/invoice-data`            | `{ "invoiceData": … }`: the NIT or CI and name of your latest sale that had any, or `null` |
| 7    | `GET /api/v1/payments/current`                        | Your latest Payment with `state`, amounts, and `rejectionReason` once decided            |
| 8    | `GET /api/v1/clients/current/credit`                  | Deprecated since PAY-005: always `0`, `0`, and an empty `activity`, for store builds that still read it |
| 9    | `GET /api/v1/clients/current/referrals`               | Your referral code and referred Clients as "Nombre A."                                  |

Rules you can check: a second open Intent returns `409 purchase_intent_open_exists`;
`lucia@example.com` (active Plan) gets `409 subscription_not_expired`. Since
PAY-005 there is no Credit: every Intent has `creditReservedCentavos: 0` and
`amountDueCentavos` equal to the Plan price, and the deprecated
`POST /api/v1/credit-purchases` always answers `409 credit_insufficient`.
Registration accepts an optional `referralCode` (another Client's code); an
unknown code fails the whole registration with `400 referral_code_invalid`.
Open Intents expire 24 h later through the worker.

### Reviewing transfers as the Administrator (STAFF-001)

Log in through Swagger as `paola.mendoza@example.com` (Administrator) and
authorize that credential:

| Endpoint                                              | What you should see                                                                    |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `GET /api/v1/administrator/payments/pending`          | Pending transfers oldest first with client, Plan, amount, `submittedAt`, receipt flag  |
| `GET /api/v1/administrator/payments/{paymentId}`      | The review projection plus `receiptUrl`                                                |
| `GET …/payments/{paymentId}/receipt`                  | The rebuilt `readable` JPEG (`?variant=thumbnail` for the small one), `no-store`; Trainers and Clients get `403` |
| `POST …/payments/{paymentId}/confirm`                 | `state: confirmed`, a new Subscription starting today, the Client notified             |
| `POST …/payments/{paymentId}/reject` `{ "reason" }`   | `state: rejected` with the trimmed reason; the Client can start a new purchase         |
| `POST /api/v1/administrator/sessions/{id}/cancel`     | `{ affectedBookings }`: every Booking refunded, waitlist closed, Clients + Trainer told |
| `POST …/payments/{paymentId}/invoice-issued`           | PAY-007: «Factura emitida» with `issuedAt` and `issuedByName`; a repeat changes nothing; a pending or rejected Payment answers `409 payment_not_confirmed`, an Assistant `403 administration_access_denied` |
| `DELETE …/payments/{paymentId}/invoice-issued`         | The mark undone (`invoiceIssued: null`); both write an audit record (`payment.invoice_issued_marked` / `…_unmarked`) |
| `GET /api/v1/administrator/payments?invoice=unissued`  | Only confirmed sales with Invoice Data not marked yet; every row now carries `method`, `invoiceData`, and `invoiceIssued` |

Repeating the same decision returns the same result; the opposite decision
answers `409 payment_confirmation_conflict`. A future Session without
Bookings is cancelled too and answers `{ "affectedBookings": 0 }` (FIX-027,
Test 123 C); a started or cancelled one answers `409 session_not_cancellable`.

### Acting for a Client as the Assistant (STAFF-003)

Log in through Swagger as `camila.rojas@example.com` (Assistant assigned to
Centro) and authorize that credential. Administrators may call the same
endpoints; Trainers and Clients get `403`.

| Endpoint                                                   | What you should see                                                                                      |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/assistant/clients?query=luc`                  | Up to 20 Clients whose name, email, or phone contains the text (2+ characters), with `accountStatus`     |
| `GET /api/v1/assistant/clients/{clientId}`                 | Name and contact, Subscription status with `YYYY-MM-DD` dates, next Booking, last two classes (`creditAvailableCentavos` is a deprecated `0`) |
| `GET …/clients/{clientId}/bookings`                        | Upcoming Bookings and Waitlist Entries with `branchId` and `actionable` (true only at your Branches)     |
| `GET …/clients/{clientId}/class-history`                   | Attended classes, newest first                                                                           |
| `GET …/clients/{clientId}/plan-quotes`                     | Every Plan with the cash `amountDueCentavos`, its full price (`creditAppliedCentavos` is a deprecated `0`) |
| `POST …/clients/{clientId}/cash-payments` `{ planId, branchId, invoiceData? }` | `201` with the confirmed cash Payment and the new Subscription; needs an `idempotency-key` UUID; `invoiceData` (`{ taxId, name }` or `null` for «Sin factura») is PAY-007 |
| `GET …/clients/{clientId}/invoice-data` | PAY-007: `{ invoiceData }`, the NIT or CI and name of her latest sale that had any, or `null`; Trainers and Clients get `403` |
| `POST /api/v1/assistant/client-invitations` `{ name, email, phone? }` | `201 invited` with the new `clientId`; the worker queues the 7-day activation email           |
| `GET /api/v1/assistant/client-invitations/{clientId}`      | The pending invitation with `pendingExpiresAt` (30 days), `activationExpiresAt`, and `cancellable`; a Client who registered herself answers `404 client_verification_pending` |
| `POST …/client-invitations/{clientId}/email-corrections` `{ email }` | New email, old links invalidated, fresh link sent                                              |
| `POST …/client-invitations/{clientId}/resends`             | A fresh link; a second send within a minute answers `429 email_throttled` with `Retry-After` (seconds)   |
| `POST …/client-invitations/{clientId}/verification-emails` | `202 { clientId, email }`: a fresh 24-hour verification link for a Client who registered herself; `404` for a staff invitation |
| `POST …/client-invitations/{clientId}/cancellation`        | `204`; afterwards the invitation, Account, and Client are marked removed (`404 client_invitation_not_found`) |

Inviting an email that already has a pending invitation answers `201
invitation_resent`; a pending self-registration answers `201
verification_pending` and sends nothing (the Assistant offers the link with
`…/verification-emails`); an active Client or a Staff Member answers `409
email_in_use`. A self-registration is never managed as an invitation: reading,
resending, correcting, or cancelling it answers `404
client_verification_pending`, and no activation link is issued for her. Every limited invitation email answers `429 email_throttled`
with `Retry-After`. Booking for a Client uses the
existing `POST /api/v1/sessions/{id}/bookings` with `clientId` in the body, and
cancelling, rescheduling, or leaving the Waitlist uses the same endpoints as the
Client — all of them only for Sessions at your assigned Branch. A cash Payment
for a just-invited Client works before activation; from then on the invitation
cannot be cancelled (`409 invitation_has_activity`) and the 30-day cleanup keeps
the Client.

### Nutritionist Evaluations through Swagger (NUT-002)

The fixtures give `gabriela.flores@example.com` (Nutritionist, Centro) three
weekly Availability Blocks — Monday 09:00–13:00, Thursday 15:00–18:00, and
Saturday 09:00–12:00 — from the day you first load them, already cut into
45-minute slots for the next 30 Bolivia days. Log in as Gabriela and as
`lucia@example.com` and authorize each credential in turn. Commands marked
with a key need an `idempotency-key` header with a fresh UUID.

| Who | Endpoint | What you should see |
| --- | --- | --- |
| Client | `GET /api/v1/evaluation-slots?from=&to=&branchId=` | Bookable slots grouped by Bolivia `date`, each with Branch, Nutritionist, and `durationMinutes: 45`, plus `months` marking each month `available` or `used` |
| Client | `GET /api/v1/evaluation-slots/{slotId}` | One slot with `bookable` |
| Client | 🔑 `POST /api/v1/evaluation-slots/{slotId}/evaluations` | `201 booked` with `cancellableUntil` (start − 3 h); Gabriela's inbox gets "Nueva evaluación agendada: …" and Lucía keeps all her classes |
| Client | `GET /api/v1/evaluations?scope=upcoming` / `scope=past` | Booked Evaluations (past ones newest first, `cursor` pages); cancelled ones are not listed |
| Client | `DELETE /api/v1/evaluations/{evaluationId}` | `204`; the slot and the month are free again and Gabriela is told |
| Nutritionist | `GET /api/v1/nutritionist/evaluations` | Her upcoming booked Evaluations with the Client's name and `kind` `first` or `follow_up` |
| Nutritionist | `DELETE /api/v1/nutritionist/evaluations/{evaluationId}` | `204` at any time before the start; the Client gets "El estudio canceló tu evaluación…" and an `evaluation.cancelled_by_staff` audit row is written |
| Nutritionist | `GET /api/v1/nutritionist/availability-blocks` | Current and scheduled blocks by weekday with `effectiveFrom`, `effectiveUntil`, `slotsPerWeek`, and `upcomingBookedCount` |
| Nutritionist | 🔑 `POST /api/v1/nutritionist/availability-blocks` | `201` with the new block; its slots exist immediately |
| Nutritionist | 🔑 `POST …/availability-blocks/{blockId}/replacement` | The ended block, its replacement from the chosen date, and how many unbooked slots were withdrawn and booked Evaluations kept |
| Nutritionist | `POST …/availability-blocks/{blockId}/end` `{ "effectiveFrom" }` | The block ends from that date; booked Evaluations keep their slots |

Rules you can check: a second Evaluation in the same Bolivia month answers
`409 evaluation_month_used` (a slot at 20:15 on the last day of a month still
counts for that month); a slot starting within 3 hours is not listed and
answers `409 evaluation_booking_closed`; a taken or withdrawn slot answers `409
evaluation_slot_unavailable`; `valeria@example.com` (Plan ends before the slot)
and `mariana@example.com` (no Plan) get `409 no_eligible_subscription`;
cancelling within 3 hours of the start answers `409
evaluation_cancellation_window_closed`. Block times must sit on the 15-minute
grid and hold at least one 45-minute slot (`400
availability_block_invalid_range`), start today or later (`400
availability_block_effective_date_past`), be at a Branch assigned to the
Nutritionist (`403 branch_not_assigned`), and never overlap her other blocks,
even at another Branch (`409 availability_block_overlap`). Clients, Trainers,
and Assistants get `403 booking_access_denied` on the Nutritionist routes, and
staff get it on the Client routes.

With the worker running (`pnpm --filter @pilates/backend start:worker`), slots
are extended every hour as the 30-day horizon moves, and each booked
Evaluation gets "Recordatorio: tu evaluación nutricional es mañana…" 24 hours
before (only if it was booked earlier than that) and "…es en una hora…" one
hour before, each at most a minute late.

## Test 8: run the automated checks

You do not need to understand the test code to run it. A successful Jest run
ends with green `PASS` lines and no failed suites.

### Backend unit tests

```sh
pnpm --filter @pilates/backend test
```

This currently covers backend domain behavior, security helpers, registration
rules, job behavior, and worker building blocks. It does not run the separate
backend end-to-end or database integration suites. It needs no database, no
Docker, and no environment variable, and a bare `pnpm exec jest` (or an
editor's Jest runner) gives the same result as the script: the unit suite runs
as CommonJS, and because pg-boss ships only ES modules, Jest substitutes the
double in `apps/backend/src/__mocks__/pg-boss.ts` for the package there. The
e2e and integration suites run as ES modules and load the real package, which
is why only their scripts set Node's `--experimental-vm-modules` flag.

It also runs the architecture checks, including the audit catalog check: every
audit action code the backend writes must be listed in
[`docs/security/audit-event-catalog.md`](./security/audit-event-catalog.md),
and every listed code must be written somewhere. If you add or rename an
audited action, update that catalog in the same change or this test fails.

The unit suite also checks mobile contract compatibility (ADR-0016): the
committed `apps/backend/openapi/openapi.json` must not remove or change
anything the previous mobile release relies on, compared with
`apps/backend/openapi/mobile-baseline.json`. Run it alone with
`pnpm check:api-compat`; [the OpenAPI README](../apps/backend/openapi/README.md)
explains the rules and when to move the baseline.

### Mobile automated tests

```sh
pnpm --filter @pilates/mobile-core exec jest --runInBand
pnpm --filter @pilates/client-mobile exec jest --runInBand
pnpm --filter @pilates/staff-mobile exec jest --runInBand
```

The shared mobile-core tests verify ordinary and biometric SecureStore
credential persistence, explicit Face ID/fingerprint unlock, biometric-key
invalidation, generated-client bearer requests, startup Account restoration,
logout and Account cache cleanup, safe authentication-link parsing, and
startup/foreground native link ingress. They also exercise the visible Login,
registration, pending-email correction/resend/cancellation, verification,
activation, recovery-request, password-recovery, neutral rejection, and
server-timed throttling flows.

The Client and Staff app tests verify that each application has its own
credential namespace, links, navigation, and identity eligibility. They also
prove that Client registration exists only in the Client app, Client Accounts
cannot enter the Staff app, and Staff Roles cannot enter the Client app.

The error boundary (MOB-053) is specified in mobile-core's
`src/ui/render-error-boundary.spec.tsx` (a child that throws while rendering
shows the recovery screen, the error and its component stack reach
`console.error`, **Reintentar** draws the children again and succeeds once
the child no longer throws, or shows the recovery screen again when it still
does) and in each app's `src/render-errors.spec.tsx`, which mock one screen
(Inicio, the Trainer's agenda) and the authentication flow to throw and
expect the recovery screen in place, the Client tab bar still present, and
the screen or Login back after **Reintentar**.

Both app suites fail a spec on any React `act()` warning (MOB-054): each
`jest.setup.ts` declares the act environment, delivers TanStack Query's
notifications synchronously so a query settles inside the awaited call that
produced it, and collects every «not wrapped in act», «not configured to
support act», and «overlapping act» line from `console.error`, which the
`afterEach` and `afterAll` hooks expect to be empty. A spec that lets one
through fails with the warning printed above it; the fix is always to `await`
the RNTL 14 call that is still in flight (`render`, `fireEvent.*`, `cleanup`,
`rerender`, `unmount` are asynchronous) or to `waitFor` the state the screen
is still loading.

All three mobile suites exit on their own, without `--forceExit`, wherever
they run (MOB-057). TanStack Query schedules a five-minute garbage-collection
timer for every query and mutation that loses its last observer, which RNTL's
cleanup makes happen at the end of every spec; each `jest.setup.ts` therefore
gives TanStack's `timeoutManager` a provider whose timers do not hold the Node
process (`unref`), so Jest exits as soon as the last spec is done while
`staleTime`, `gcTime`, retries, and the persister's throttle still fire during
a spec (Jest's own five-second hook timeout holds the process then). The
timers went unnoticed on a Mac because Jest hands each spec file to a worker
and kills the worker half a second after the run; where Jest runs the suite
in its own process (`--runInBand`, `--detectOpenHandles`, or a machine with
two cores such as CI's runner, whose `maxWorkers` is then 1) they kept the
process alive for exactly five minutes after the summary. To see the
difference yourself, run any suite with `--runInBand`: before MOB-057 the
summary was followed by «Jest did not exit one second after the test run
has completed» and a five-minute wait. Jest's `--detectOpenHandles` never
named them because a timer scheduled from a promise continuation has no
test-file frame on its stack, which is the filter Jest's collector applies.
If a suite lingers again, trace it with an `async_hooks` setup file that logs
every `Timeout` still referenced after the last spec, as MOB-057's temporary
diagnostic did.

Both app suites run against a frozen clock (MOB-051): their Jest config fakes
`Date` only, at 2026-10-08 14:00 UTC (10:00 in Bolivia), so a spec that
builds a Session «in one hour» or an Evaluation «today at 23:00» means the
same thing whenever you run it; timers, `waitFor`, and the other
asynchronous APIs stay real. Specs that need a particular instant still set
it explicitly in their fixtures.

The same three packages are linted and format-checked (MOB-050), and so is
the tooling package that holds their shared ESLint config and the release
smoke script (MOB-055):

```sh
pnpm --filter @pilates/tooling lint
pnpm --filter @pilates/mobile-core lint
pnpm --filter @pilates/mobile-core format:check
pnpm --filter @pilates/client-mobile lint
pnpm --filter @pilates/client-mobile format:check
pnpm --filter @pilates/staff-mobile lint
pnpm --filter @pilates/staff-mobile format:check
```

Each `lint` runs ESLint over the package with the shared flat config in
`packages/tooling/eslint/mobile.js` (`@pilates/tooling`, the development-only
package ADR-0013 reserves for tooling configuration): the recommended
JavaScript and typescript-eslint rules, the React Hooks rules, and
`no-restricted-imports` patterns that refuse deep imports into
`@pilates/api-contracts` or `@pilates/mobile-core`, imports of another
application, and relative paths that leave the package. A clean run exits 0
and prints nothing: since MOB-052 every React Hooks rule of the recommended
set, the React Compiler rules `react-hooks/set-state-in-effect` and
`react-hooks/purity` included, is an error, and no warning is left. A notice
that a navigation carries («Reserva confirmada», «Pago confirmado») is read
from the route param through `useTransientNotice`, which clears the param
when the notice's time is up, and a screen that compares a deadline with
«now» reads the clock once through `useMountedAt` when it appears, so neither
pattern needs an effect that copies into state or a `Date.now()` in render.
`format:check` runs Prettier separately, as the admin web does, with
`printWidth: 100` in each package's `.prettierrc`; `pnpm --filter <package>
format` rewrites the files. `@pilates/tooling` has its own
`eslint.config.mjs` (the recommended JavaScript rules with Node's globals,
nothing else: the package holds plain Node ES modules) that covers its
`eslint/mobile.js` and `scripts/mobile-release-smoke.mjs`, the script
behind each app's `release:smoke` (Test 19); it has no Prettier script,
because adding one would mean a new dependency on that package. Jest never runs ESLint, so a lint error does not
fail the tests; the project commit skill lints every staged TypeScript file,
and CI's quality-mobile job runs both checks, and the tooling lint, before the suites.

### Biometric testing limitation

The iOS Simulator can prove that the app starts, bundles, and displays the Face
ID entry when a protected credential exists, but it does not enforce SecureStore
biometric authentication like a physical iPhone. Expo Go also cannot test this
Face ID configuration because it does not contain this project's native Face ID
permission message.

A complete manual biometric test therefore requires a Pilates development or
release build (Test 195 walks the offer, the launch prompt, «Hola de nuevo»,
«Usar otra cuenta», the Perfil switch and server revocation). On the iPhone 16
Pro Simulator an enrolled Face ID answers the launch prompt at once, so the
bare-logo moment and a cancelled launch prompt are seen only on a phone. Run
the mobile automated tests above for the key, unlock, cancel, failure,
invalidation and PR #372 migration paths without exposing a real credential.

### Admin web automated tests

```sh
pnpm --filter @pilates/admin-web test
```

These Jest and Testing Library tests render the whole admin web against an
in-memory router. Login shows one neutral rejection, counts down the server's
`Retry-After`, and returns to the page you wanted; the startup session read
restores a signed-in browser; a later `authentication_required` returns to
Login once; recovery requests stay neutral; the create-password page inspects
the link first and handles current, expired, used, and invalid links for both
activation and recovery; and the user menu changes the password and logs out
on desktop and narrow widths. Every sidebar entry opens its page, the current
section is marked, the Branch selector switches Branches and explains the
studio-wide pages, the narrow-browser drawer and bottom sheet work, unknown
paths land on "Página no encontrada", and list pages normalize `?page=` and
`?pageSize=`. Mock Service Worker answers the generated API client so the
same-origin fetcher, the RFC 9457 problem normalizer, and the retry policy
are checked without a backend. The table and form foundations are covered
too. `pnpm --filter @pilates/admin-web lint`, `typecheck`, `build`, and
`format:check` are the remaining quality checks for that app. The Playwright
journeys through the built app and the real backend are Test 31.

The suite exits on its own, without `--forceExit`, wherever it runs
(WEB-016). Its custom environment (`jest.environment.cjs`) copies the fetch
and stream globals jsdom lacks from Node, and until WEB-016 it copied
`MessageChannel` and `MessagePort` too; React's scheduler prefers a
`MessageChannel` over `setTimeout` when one is in scope, and Node's
`MessagePort` with a message listener is a referenced handle that nothing
ever closes, so once Jest ran the suite in band (`--runInBand`, or CI's
two-core runner) the process never exited: not after five minutes, ever. The
environment no longer copies the two, nothing the specs load needs them, and
the scheduler falls back to `setTimeout` as in any jsdom environment.
TanStack Query's five-minute garbage-collection timers, MOB-057's cause in
the mobile suites, exist here as well but do not matter: they are scheduled
through jsdom's `window.setTimeout`, and the environment's teardown closes
the window and clears them. To see the difference yourself, run any
rendering spec with `--runInBand`: before WEB-016 the summary was followed
by «Jest did not exit one second after the test run has completed» and a
process that never ended. `--detectOpenHandles` cannot name the port (it is
created while the `scheduler` module loads, with no test-file frame on its
stack); an `async_hooks` setup file that logs every resource still
referenced after the last spec names it in one run, as WEB-016's temporary
diagnostic did.

A green run prints nothing (WEB-018). Two guards hold that line: `useMockServer`
in `src/test/msw.ts` records every request that MSW's «error» strategy rejects
(its `request:unhandled` event) and fails the test that issued it, and
`jest.setup.ts` collects React's «not wrapped in act» lines from
`console.error` and fails the spec that let one through, as the mobile setups
do (MOB-054); both still print the original message above the failure, so the
failing spec shows which request or update it was. Before WEB-018 every run
logged 17 «[MSW] Error: intercepted a request without a matching request
handler» lines and 34 act warnings: six specs rendered or walked to a page for
the shell's sake (the sidebar marker, the session guard, a badge, the logout)
and checked only its heading, so the page's own reads (expenses, expense
categories, promotions, clients, referrals, evaluations, nutritionists) found
no handler while the test still ran, and two specs drove `router.navigate` and
`queryClient.fetchQuery` outside any Testing Library call, so the renders they
caused landed outside an act scope. `src/test/page-handlers.ts` answers those
pages' reads with empty lists for such specs, the two specs hold an `act`
scope around the calls they make themselves, and the one test that makes the
startup boundary catch a network error expects React's report of it instead of
letting it print. The lines looked CI-only but never were: Jest 30 picks its
agent reporter when an AI-agent variable (`CLAUDECODE`, `AI_AGENT`, and
others) is in the environment, and that reporter prints a file's `PASS` line
and console output only when the file fails, so a green suite run from an
assistant's shell is a bare summary; `--verbose` prints the console output as
it happens, and a plain terminal or the CI runner prints everything.

### Backend HTTP end-to-end tests

```sh
pnpm --filter @pilates/backend test:e2e
```

These start the NestJS HTTP application inside Jest and verify routes, status
codes, validation, and response shapes. The registration use cases are mocked
in this suite, so this is an HTTP contract check rather than a real database
journey.

The suite has no database. `apps/backend/test/setup-environment.ts` pins
`DATABASE_URL` to a placeholder that reaches nothing (port 1 on localhost),
ignoring any value exported by your shell, and boots the application modules
without the job runtime (`BOOT_WITHOUT_JOB_RUNTIME=true`), the way the offline
OpenAPI generator does, so the pg-boss factories return a stub instead of
starting pg-boss. The gate is `apps/backend/src/jobs/boot-without-job-runtime.ts`;
never set it for a running API, whose stub cannot send a job, so every command
that schedules one would fail. The
retired name `OPENAPI_GENERATION` no longer has any effect. If a
spec ever tries to open a connection, it fails with `ECONNREFUSED 127.0.0.1:1`
rather than touching a real database. The real-database boot of the whole
application is covered by `client-registration-runtime.integration-spec.ts`
in the integration suite below.

The Node.js `ExperimentalWarning` about VM Modules is expected for this command.

### Real PostgreSQL integration tests

Start Docker Desktop, wait until it reports that Docker is running, then run:

```sh
pnpm --filter @pilates/backend test:integration
```

These tests create a temporary PostgreSQL container, apply the committed
migrations, verify real constraints and transactions, and remove the container
afterward. They do not use or erase your `emma_pilates` database.

Without Docker, point the suite at your local PostgreSQL server through a
throwaway admin database whose name starts with `pilates_test_`:

```sh
createdb pilates_test_admin
TEST_DATABASE_URL="postgresql://$USER@localhost:5433/pilates_test_admin" \
  pnpm --filter @pilates/backend test:integration
```

Every test file still gets its own freshly migrated `pilates_test_*` database
on that server and drops it when it finishes, so files never see each other's
rows; the admin database itself stays empty. Any other database name is
refused.

You may stop a run at any time with Ctrl-C. Each of those databases is watched
by a small background Node process started with it, outside Jest and outside
the terminal's Ctrl-C. When the test run ends without dropping the database
(Ctrl-C, a closed terminal, a `kill`, a crash, or a run that fails before its
cleanup), the watcher drops that one database, by its exact generated name, and
exits. The watcher never touches the admin database or any other database. To
confirm nothing was left behind, list the server's databases:

```sh
psql -l | grep pilates_test_
```

Only your admin database (and any you created by hand) should be listed, never
a `pilates_test_` name followed by twelve letters and digits.

### Quality and generated-contract checks

Run these from the project root:

```sh
pnpm lint
pnpm typecheck
pnpm build
pnpm check:api
```

What they mean:

- `lint` checks code-style and common programming mistakes in every package
  with a `lint` script (the backend, the admin web, and since MOB-050 the three
  mobile packages, which print nothing since MOB-052, see
  «Mobile automated tests»); the admin web, the mobile packages, and the
  backend each keep Prettier as a separate `format:check` script
  (`pnpm --filter @pilates/backend format:check` for the backend). The
  backend's ESLint config also runs Prettier, so `pnpm lint` already fails
  on a formatting difference there; CI runs `format:check` as well;
- `typecheck` checks TypeScript types without running the apps;
- `build` proves that the current applications compile; and
- `check:api` proves that the committed OpenAPI document and generated API
  client match the backend controllers.

### CI

Every pull request and every push to `main` runs
[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) on GitHub Actions
(EXT-004). It checks; it deploys nothing, and it needs no secret. The test
jobs are one per surface and level, named `<surface>-<level>` (EXT-005).
Each job runs on a fresh Ubuntu runner after the shared setup in
`.github/actions/setup/action.yml` (Node from `.nvmrc`, pnpm from the root
`packageManager` field, cached pnpm store, `pnpm install --frozen-lockfile`,
`prisma generate`, and, for the job that asks for it, Playwright's pinned
Chromium from a cache keyed by the Playwright version).

Two jobs run on every pull request and every push, because an advisory or a
leaked value is not tied to a surface (EXT-019). Test 73 says how to run
them on the Mac:

- **audit** runs `pnpm audit --audit-level high`;
- **secrets** runs gitleaks over the pull request's commits, or the pushed
  ones.

The rest wait for a **changes** job, which reads the pull request's whole
list of changed files. A push to `main` runs every chain. The three surface
chains are:

- **quality-api** (backend lint, `format:check`, typecheck, and build;
  api-contracts typecheck and build) → **contracts** (`check:api`,
  `check:api-compat`), **api-unit** (the backend unit suite), and
  **api-integration** side by side. **api-e2e** (the supertest suites, which
  boot the application without a database) waits for contracts and api-unit.
  **api-integration** is the Prisma repositories and PostgreSQL behaviour
  against a `postgres:18-alpine` service container, through
  `TEST_DATABASE_URL` on a `pilates_test_ci` admin database that lives and
  dies with the runner. Since EXT-023 it is six shards,
  `api-integration (1/6)` through `(6/6)`, plus **api-integration (backup)**
  for the backup spec. Each has its own runner, PostgreSQL, and S3Mock, and
  each starts as soon as quality-api passed. The six shards pick files by
  measured time (`scripts/print-integration-shard.mjs`), so a slow file
  does not land with the others;
- **quality-web** (admin-web lint, `format:check`, typecheck, build) →
  **web-unit** (the admin-web Jest suite). **web-e2e** (the twenty-nine
  Playwright journeys of Test 31 through the built backend and the built
  admin web, on a `postgres:18-alpine` service container with a
  `pilates_test_ci` admin database, WEB-017) starts from the path filter
  when the pull request touches the admin web or the backend;
- **quality-mobile** (tooling lint; lint, `format:check`, and typecheck of
  mobile-core, client-mobile, and staff-mobile) → **mobile-unit**, one job
  per package (`mobile-unit (@pilates/client-mobile)`, staff-mobile, and
  mobile-core, EXT-023).

The same path filter starts two more checks: **migrations** when the API
paths change (Test 73), and **public-site** when `apps/public-site/**` or
`.github/**` changes. A change to `.github/workflows/ci.yml` starts every
chain.

contracts, api-unit, api-integration, web-unit, and mobile-unit start only
after their surface's quality job passed. **api-e2e** also waits for the
contracts job and the unit suite. **api-integration** starts beside those
two, as soon as quality-api passed, so a stale contract still lets the
database shards run. **web-e2e** builds the backend itself and starts from
the path filter. A lint or type error in quality-api therefore stops
contracts, api-unit, api-e2e, and the integration shards. No job mixes
levels, so a job carries only what its level needs: api-unit, api-e2e,
web-unit, and mobile-unit have no service container and no database
variable; each api-integration shard and web-e2e have their own service
container and `TEST_DATABASE_URL`. There is no mobile-e2e job by decision:
Maestro on a macOS runner belongs to REL-001.

On a pull request the **changes** job starts a chain only for the surfaces
it touches: `apps/backend/**` for api (and for web-e2e), `apps/admin-web/**`
for web, the three mobile packages for mobile, `packages/tooling/**` for
mobile (its only consumers today), `packages/api-contracts/**` for all three
(every contract change touches the committed generated client), and the
shared files (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`,
`.nvmrc`, `.github/**`) for all three. A docs-only pull request still runs
**changes**, **audit**, and **secrets**; the surface chains stay skipped.
A push to `main` always runs everything. Jobs that never started show as
skipped.

A full run is set by the slowest integration shard. On run 40238852703,
before the files were spread by measured time, shards 1 and 6 took 2
minutes 53 seconds and 3 minutes 3 seconds. Jest's own times move with the
runner, so compare shards between runs of the same shape.

The four frontend Jest steps run with `--ci` alone and exit on their own:
the runner has two cores, so Jest runs each suite in band and every handle a
spec leaves behind would hold the process. The three mobile setups keep
TanStack's timers from doing so (MOB-057, about three minutes for the
mobile-unit job), and the admin web's environment keeps React's scheduler
off a Node `MessagePort` (WEB-016, about two and a half minutes for the
web-unit job). No step uses `--forceExit` any more. A green web-unit job
prints no `console.error` line (WEB-018): a request no handler answers and a
React act warning each fail the spec instead of scrolling past. The
api-integration job raises Node's heap (`NODE_OPTIONS=--max-old-space-size=4096`)
because the in-band ESM run grows past the runner's default limit; the
backend scripts keep the shell's `NODE_OPTIONS` next to their own
`--experimental-vm-modules` for that reason. The web-e2e job needs no flag
of its own: the global setup's teardown stops the API, the worker, and the
preview server and drops the database, and the step exits with Playwright's
result. Its failures are read through the `web-e2e-test-results` artifact
(Test 31).

A newer push to a pull request replaces the run in progress. A push to
`main` never cancels the run already going, because Release Staging waits
for CI on that exact commit (EXT-019). To read a failed run, open the pull
request's "Checks" tab or run `gh run list --branch <branch>` and
`gh run view <run-id> --log-failed`: the failing job names the script that
failed, and the log of that step is the same output you would see locally
from the commands in the subsections above. Each job has a timeout (15
minutes for the quality and test jobs, 20 for each api-integration shard,
10 for migrations, 5 for audit, secrets, public-site, and changes), so a
hung step fails instead of waiting forever.

## Test 9: try Perfil, the inbox, and password change in the apps

Load the fixtures (Test 5A) and start the API and the Client app (Test 5B).

### A. Client Perfil

Log in as `sofia@example.com` and open the **Perfil** tab (`C18`). Below the
summary card come three groups of v2 icon rows (a Rosa tinte disc, the
label, a quiet chevron; Test 209): «Tu plan» (**Plan actual** with its
state, **Evaluación nutricional**, **Invita a una amiga**, **Facturas**;
since FIX-057 no **Mis evaluaciones**, Test 151), «Ajustes»
(**Notificaciones** with «N sin leer» on the right, **Cambiar contraseña**
and the Face ID switch; since FIX-060 there is no **Recibir promociones**
switch nor its note, Test 155) and «Ayuda» (**Envíanos tu opinión**,
**Preguntas frecuentes**). Then **Cerrar sesión** alone on a white card,
centred, in brick red (Destructivo `#A04640`), which opens the «¿Cerrar
sesión?» sheet (Test 208). Under it, straight on the page, two small lines:
"Emma Pilates Studio · versión 1.3.0" (the installed app version, Test 76)
and "Política de privacidad · Cerrar mi cuenta", both underlined links. The **Perfil** tab no longer
carries the unread pill; the count is on the Inicio bell (VoiceOver reads
"Notificaciones, 2 sin leer"). From the bell, an empty inbox offers **Volver
al inicio**.

**Profile photo (MOB-020).** The summary card's circle shows two initials
until a photo is attached. Put an image into the Simulator's library first
(`xcrun simctl addmedia <udid> photo.jpg`; the fixtures ship no photo), start
the worker (it rebuilds the upload), then tap **Editar**. Above the fields, a
larger circle with the initials and the link **Cambiar foto**. Tapping it
opens the photo library; pick an image and it appears inside the circle at
once, centre-cropped, with "Subiendo foto…" under it while the upload runs
(declare, upload, finalize, wait for the worker, attach: a few seconds). Then
a second link, **Quitar foto**, appears; no line about cropping shows
(follow-up 247, FIX-041). **Volver** shows the same photo in the Perfil summary card.
**Quitar foto** removes it: the initials come back on both screens. HEIC
photos are converted to JPEG on the phone; the API keeps a 320 px display
and a 96 px thumbnail variant without metadata and releases them at once when
the photo is replaced or removed (check `system.audit_records` for
`client.photo_changed` / `client.photo_removed`). Through Swagger the same
journey is `POST /api/v1/uploads` with `purpose: profile_photo` (Test 32A),
`PUT /api/v1/clients/current/photo` with the ready `imageAssetId`,
`GET /api/v1/clients/current/photo?variant=display|thumbnail` (`no-store`),
and `DELETE /api/v1/clients/current/photo`.

### B. The notification inbox

Sofia has no notifications by default, so the inbox centres the bare empty
state of frame 19 (MOB-041): a quiet 34 pt bell, "No tienes notificaciones."
in Lora 21, and the muted supporting line, with no box behind them. To see
the full screen, create a few rows for her Account with `psql` (development
database only):

```sql
insert into system.notifications
  (id, account_id, category, type, business_event_key, title, message, created_at)
select gen_random_uuid(), a.id, 'booking_schedule', 'session_cancelled',
       'manual:' || gen_random_uuid(), 'Clase cancelada',
       'Tu clase de Reformer Pilates fue cancelada. Tu clase fue reembolsada a tu plan.',
       now() - interval '40 minutes'
from system.accounts a where a.email = 'sofia@example.com';
```

Pull the Perfil tab again: the badge shows `1`, and **Notificaciones** lists the
row under **Nuevas · 1** (C2, Test 186 F): its title «Clase cancelada», a
topic icon in a Palo de rosa circle, the message, a relative time such as
"Hace 40 minutos" with a dot next to it (under a minute it reads "Hace un
momento", never "Hace 0 minutos"; yesterday's rows read "Ayer, 18:05", older
ones "Hace 2 días"), and the link **Reservar otra clase** under it, which
opens Reservar and marks the notice read. Tap **Marcar leídas**: the action
disappears, everything moves under **Anteriores** (the icon circle turns
Rubor and the dot goes), and the row and tab badges are gone when you go
back. Tapping a single row also marks it read.

### C. Change the signed-in password from the app

Open **Cambiar contraseña**. The **Guardar contraseña** button stays disabled
until the three fields are filled and the two new passwords match; a mismatch
shows "Las contraseñas no coinciden." under the last field. A wrong current
password returns you to the form with "La contraseña actual no es correcta."
under the first field. A correct change returns to Perfil, and the new password
works on the next login. Reload the fixtures afterwards to restore the shared
test password.

### D. Log out with confirmation

Tap **Cerrar sesión**. A bottom sheet slides up over the dimmed screen (the
design's confirmation sheet, not the system dialog, UX-002): «¿Cerrar sesión?»
in Lora, the note "Vuelves al inicio de sesión y tendrás que entrar de nuevo
con tu correo y contraseña.", **Cerrar sesión** filled in brick red
(`#A04640`) with white text (Test 208) and a quiet **Cancelar** link.
**Cancelar** (or the Android back button) closes the sheet and keeps you
signed in; **Cerrar sesión** spins while the session is revoked and returns
to Login. The sheet is the same in the Staff app (E) and
on Android, where the old native dialog drew Material teal buttons.

### E. Staff Perfil

Start the Staff app on port 8082 (`pnpm --filter @pilates/staff-mobile start`)
and open `exp://127.0.0.1:8082` in Expo Go. Log in as
`emma.vargas@example.com`. **Perfil** is the last tab of every role (Test
124 A); no root shows an avatar any more, and the unread count sits on the
root's bell and on the **Notificaciones** row. Perfil shows her photo or
initials with **Cambiar foto** (Test 135 A), her name and email, and «Tu
nombre y tu correo los actualiza administración.», with «Instructora · Centro,
Equipetrol, Urubó» under her name (Test 209); «Tus pagos» with **Historial de
pagos**, **Tu QR de cobro** (Test 166) and **Tu código de referido**;
«Ajustes» with **Notificaciones** (with the unread count), **Cambiar
contraseña** and the Face ID switch; «Ayuda» with **Envíanos tu opinión**
and **Preguntas frecuentes**; then **Cerrar sesión** alone on a white card in
brick red (Test 208) and the footer «Emma Pilates Studio · versión …» /
«Política de privacidad».
Log in as `paola.mendoza@example.com` to see «Administradora · Todas las
sucursales», no note beside **Cambiar foto** (item 8), and
**Ver la app como…** first under «Administración». The staff inbox draws the same
bare empty state as the Client's (quiet bell, Lora title) with the line "Te
avisaremos aquí cuando haya algo que necesite tu atención." and **Volver a
mi agenda** for the Trainer and the Nutritionist.

### F. Offline behaviour

The apps are online-first. When the device loses connectivity, a banner reads
"Sin conexión. Mostrando la última información guardada." and only the class
schedule, upcoming Bookings, the Subscription summary, and the signed-in
Client's own profile stay visible from the Account-scoped cache; everything
else needs the connection back. The banner
follows the device's connectivity (NetInfo feeds TanStack Query's
`onlineManager`), so on the Android emulator `adb shell svc wifi disable`
and `adb shell svc data disable` show it (and `enable` hides it); the iOS
Simulator shares the Mac's network, so there it is easiest on a device with
airplane mode. Test 71 walks the other states (load errors, action errors,
link screens), and Test 75 walks Inicio's own offline copy.

### Time zones

The backend pins every Prisma connection to UTC. If a timestamp you inserted
with `psql` shows up four hours off in the app, the API you are running is
older than this guide: rebuild it with `pnpm --filter @pilates/backend build`.

## Test 10: buy a Plan and check the referral code in the Client app

Load the fixtures (Test 5A) and start the API and the Client app (Test 5B).
The fixtures give Sofía an expired Plan and two referred friends; Mariana has
no Plan and no referrals. Since PAY-005 nobody earns, holds, or spends Credit
(booking ADR-0009): no screen and no email mentions it.

### A. The referral code from Perfil

Log in as `sofia@example.com` and open **Perfil** (`C18`). Under «Tu plan»
the rows read **Plan actual**, **Evaluación nutricional**, **Invita a una
amiga** and **Facturas** (Test 209); there is no **Mi crédito**.

Tap **Invita a una amiga** (`C16`, Test 176 D). One Lino card holds «Tu
código» with `REF-SOFIA` large in Lora and an outlined copy icon («Copiar
código»), the solid **Compartir tu código** under it (the system share sheet,
with a message that contains the code) and **Editar código** centred below.
«Cómo funciona» is three plain lines («1. Compartes tu código.», «2. Tu amiga
toma una clase gratis.», «3. Si compra su primer plan, tú ganas una clase.»)
over «Una amiga por mes. La clase gratis es una sola vez para ella.». «Tus
invitadas» lists each friend with her initials and status; with none it reads
«Aún no invitaste a nadie. Cuando una amiga use tu código, la verás aquí.» as
plain text. Nothing mentions Credit (PAY-005). Mariana sees the same screen with `REF-MARIANA`.

### B. Buy a Plan with a bank transfer

The receipt upload is verified by the background worker, so start it next to
the API before this step:

```sh
pnpm --filter @pilates/backend start:worker
```

As Sofía, tap **Comprar un plan** on Home (her Plan is expired), pick
**Paquete de 8 clases**, and check **Detalle del plan** (`C09`): the Rosa
profundo hero with the price `Bs 560`, «Qué incluye» as rows, «Fecha de
inicio», and «Desglose» with **Precio del plan** and **Total** `Bs 560` (a
founder price adds the struck list price, a «15 % de descuento» pill, and a
«Descuento 15 %» row with «−Bs …» in Rosa enlace), with no Credit line. Elige
tu plan shows «Oferta por tiempo limitado · 15 % en tu plan» above the list
while the discount applies. Tap **Pagar Bs 560**, fixed at the bottom under
«Pagas por QR y subes tu comprobante».

**Pago por transferencia** (`C10`) shows the amount on the Rosa profundo hero
(«Monto exacto a transferir», «Plan … · empieza hoy»), then «1 · Paga con el
QR del estudio» with the studio QR (locally the placeholder image from
`apps/backend/.data/transfer-qr.png`) and the line "Escanéalo con tu app
bancaria y transfiere el monto exacto."
and nothing else: since PAY-003 the QR is the only transfer instruction, with no
beneficiary, bank, or account line (Test 41 checks the endpoint). Under «2 ·
Sube tu comprobante», tap **Elegir comprobante**: the system photo picker opens with no permission prompt on
either platform (MOB-065; the Simulator ships with sample photos). Picking one re-encodes it as
a JPEG of at most 2048 px on its longest side (UPL-003, Test 53), uploads it
through `/api/v1/uploads` (hash, PUT, finalize, wait until `READY`) and attaches
it to the Purchase Intent; the row shows the thumbnail, «Comprobante listo» and
a × to remove it, and **Enviar comprobante** becomes available.

Under the receipt, the **Factura** row (follow-up 294, Test 213 C) has a
switch for this payment. With nothing saved it starts off; turning it on
opens «Datos de facturación» with **NIT o CI** and **Nombre o razón social**
(a NIT or CI takes digits, letters, and hyphens; "45/67" shows "Usa solo
números, letras y guiones."), «Guardar para próximos pagos» and **Usar en
este pago**, which waits until both are filled. Type `4567891` and `Sofía
Guzmán`, keep «Guardar para próximos pagos» on and tap **Usar en este pago**,
then **Enviar comprobante**. On her next purchase the row starts on with «NIT
4567891 · Sofía Guzmán» (Test 27 shows them to the Administrator).

**Estado del pago** (`C11`) is centred: an hourglass in a Rosa tinte disc,
"Tu pago está en revisión", the owner's copy "Nuestro equipo está revisando
tu comprobante. Suele tomar unos minutos en horario de atención. Te
avisaremos apenas esté listo.", the Plan and the amount as rows, and the
**Volver al inicio** button (no link). A confirmed payment shows a check,
"¡Pago confirmado!", «Tu plan ya está activo. Nos vemos pronto en el
estudio.», the Plan and its end, **Reservar una clase** and **Ir al inicio**;
never an emoji and never the system green. While the transfer is under review, **Comprar
un plan** answers with the pending Payment instead of a new Intent. Coming back to **Continuar al pago** with an open Intent
reopens the same Intent (the API answers `409 purchase_intent_open_exists`).

### C. Review the transfer in the Staff app

Start the Staff app (Test 9E) and log in as `paola.mendoza@example.com`. The
Administrator root is **Pagos pendientes**: a **Por confirmar** line with the
count and "Bs 560 en total", then one card per transfer, oldest first: the
Client's first letter in a tinted circle, her name in Lora over the Plan, a
Palo de rosa chevron on the right, and under a thin rule the amount in Lora
and an amber clock with how long ago it was sent ("Hace 3 minutos", "Ayer,
19:40"; "hace un momento" under a minute, FIX-063) (MOB-042). With nothing to review the screen shows one small
card: a green check, «Todo al día» and «No hay pagos por confirmar» (Test 177
E).

Tap Sofía's card. **Revisar pago** shows name and Plan, **Monto a verificar**
with `Bs 560`, the **Pendiente** badge, "Transferencia · enviado el 22 de
septiembre, 14:05", and the **Comprobante** image loaded through the
authenticated API, drawn at the receipt's own proportions (a portrait
receipt is tall, not letterboxed in a square; UX-012, Test 113). If that
download fails the screen says «No pudimos mostrar el comprobante.» with
**Reintentar**, and **Confirmar pago** stays disabled until the image is on
screen (Test 81); **Rechazar** stays available. **Ampliar** (or tapping the
image) opens it full screen
with pinch zoom; close it with the ✕ in the top-right corner, below the status
bar. Scroll down: **Confirmar pago** returns to the list with a two-second
"Pago confirmado" notice and the card gone (a Plan that starts later names
its start instead, Test 145). **Rechazar**, under it, does not
reject yet: it unfolds **Motivo del rechazo** with "La clienta verá
este mensaje para corregir y volver a enviar."; **Confirmar rechazo** stays
disabled until you type a reason, then returns to the list with "Pago
rechazado". The same endpoints remain available in Swagger (Test 7,
"Reviewing transfers").

Back in the Client app, after a confirmation Sofía's Home shows the new Plan
and the inbox row "Tu pago fue confirmado…" opens **Estado del pago** with
"¡Pago confirmado!" and **Ir al inicio**. After a rejection the same screen
shows an alert on the Error disc, "No pudimos confirmar tu pago", the reason
followed by "Sube uno nuevo para activar tu plan.", the Plan and «Monto
esperado», and **Subir otro comprobante** opens a fresh **Pago por
transferencia** for the same Plan.

### D. Cancel a Session as the Administrator

From **Pagos pendientes** tap **Cancelar una clase**. Pick the Branch (the
**Sucursal:** pill with its pin and down chevron, then a Branch chip), a day
chip, and a Class Type chip (**Todas** by default); the list shows every
Session of that day including full ones, except the ones that already
started (the backend refuses to cancel those, MOB-044). Each card ends in a Palo de rosa
chevron beside the time and the Class Type in Lora, names the Trainer after a
person icon and the bare Branch name («Centro») after a pin (the pill
already says «Sucursal:»; UX-012), and closes with "N reservas" and
the seat pill under a thin rule: "N cupos" in Palo de rosa oscuro on Palo de
rosa tinte, "Llena" in grey on a neutral sand pill, never red (MOB-042,
MOB-047).
No match reads "No hay clases con estos filtros." / "Prueba otro día, otra
sucursal u otro tipo de clase.". Tap a card: **Cancelar sesión** repeats the
Session, "N clientas afectadas", and an amber warning "Esto no se puede
deshacer" with the live counts ("Se cancelarán las 2 reservas de esta clase,
se reembolsará una clase a cada clienta afectada, incluso si ya no podían
cancelar por su cuenta, y se les notificará.", plus "También se notificará a
las N en lista de espera." when someone waits; commas, no em dashes, UX-012,
Test 113) above the red **Sí, cancelar
sesión** and the plain **Cancelar**. Confirming
shows **Sesión cancelada** with "Se notificó a las N clientas afectadas." ("Se
notificó a la clienta afectada." for one) and "Se reembolsó una clase a cada
clienta."; **Volver** returns to the search.
The fixtures ship no Bookings, so book a class from the Client app first
(Test 7). Since FIX-027 the API also cancels a future Session without
Bookings (`{ "affectedBookings": 0 }`, Test 123 C); the Staff app's copy for
that case belongs to the app side of FIX-027.

### E. No Credit for a referral

Confirm Sofía's transfer as above, then confirm one for Mariana (whom Sofía
referred). Sofía gets nothing: in `psql`, `booking.credit_ledger_entries` has
no new row and Mariana's Referral stays `pending`. A store build from before
PAY-005 still works against this API: it reads `GET
/api/v1/clients/current/credit` as `Bs 0` and never offers to pay with Credit.

## Test 11: act for a Client as the Assistant in the Staff app

Start the Staff app (Test 1B) with the backend and worker running (Test 2 and
the worker command from Test 5) and log in as `camila.rojas@example.com`
(Assistant assigned to Centro). Her tabs are **Hoy · Clientas · Horario ·
Caja · Perfil** (Test 124 A); she opens on **Hoy** (Test 187 E7) and
**Clientas** opens on **Buscar clienta**.

### A. Find a Client and read her overview

Type at least two characters in **Buscar por nombre, teléfono o correo**
("luc", "7001", or "lucia@"). Each result is a white row with the Client's
first letter in a tinted circle, her name over «phone · email» (one line,
trimmed with an ellipsis when the row is narrower, MOB-046), and a Palo de
rosa chevron (MOB-042); a still-pending Client carries a **Pendiente** tag
before the chevron. With no match the screen
reads «No encontramos a nadie» with «Revisa cómo lo escribiste o crea una
ficha nueva.» and **Nuevo cliente** as the next step. Screen titles stay «cliente» («Buscar cliente», «Nuevo
cliente», «Ver cliente», «Selecciona un cliente…»); prose
about the person says «clienta» (UX-005). Tap Lucía: the overview shows her
Plan in a Palo de rosa block (Test 177 B), the Freeze on its own row when she
has one, **Reservar clase** and **Registrar pago** side by side on top (only
the one that applies; **Registrar pago** outlined beside **Reservar clase**),
then the rows **Reservas** (her next class on the right) and **Historial de
clases** (Test 187 E4). A Client without a
Plan reads «Sin plan activo» under a card icon, with «Registra un pago para
activar un plan y poder reservarle clases.» and **Registrar pago en
efectivo**, and no **Reservar clase**.

### B. Bookings, cancellation, and history

**Reservas** opens **Reservas de la clienta** under the banner "Viendo
reservas de: Lucía Fernández". Cards mirror the Client app: **Cancelar** for a
reservation outside the 2 h 30 window, **No cancelable** plus **Reprogramar**
inside it, **En lista de espera** plus **Salir de la lista de espera**.
**Reprogramar** opens **Reprogramar clase** under the banner with the same
option cards as the Client's (Test 5 B: the shared Session card with the
«N cupos» pill at the footer's right and a 2 px Palo de rosa border once
selected; MOB-048). Items
at a Branch you are not assigned to keep their action disabled with "Solo en
tus sucursales". Cancelling asks "¿Cancelar esta reserva de Lucía Fernández?"
on the shared confirmation sheet (UX-014), then **Sí, cancelar reserva** and
**Volver**. With nothing upcoming the screen centres a quiet calendar, "Esta
clienta no tiene reservas próximas." in Lora 21, the line "Puedes reservarle
una clase desde el horario del estudio.", and **Reservar una clase** under
them (MOB-041; `lucia@example.com` has a Plan and no upcoming Booking in the
fixtures). **Historial de clases** opens
**Historial de clases** under "Viendo historial de: …", drawn exactly like the
Client's own (Test 5 B): «Ha asistido a» over «N clases desde <mes>», then
month groups ("Septiembre 2026" with its count) of rows between thin rules
with the day column, the Class Type, and «Entrenadora · Sucursal». A Client
without attendance reads «Esta clienta aún no tiene clases en su historial.»
under the quiet clock, with no supporting line.

### C. Book a class for her

**Reservar clase** opens **Reservar una clase** with the banner "Reservando
para: Lucía Fernández", the **Sucursal:** pill, the seven day chips, and the
Class Type chips (each chip shows its name, including **Todas**; UX-015);
the Session cards look exactly like the Client's (Test 5 B:
the time and the Lora Class Type, the seat pill in the same tones with
**Llena** for a full class, the Trainer after a person icon, the chevron), and
like the Client's list it leaves out today's Sessions
that already started (a Client cannot be booked into one, MOB-044). The
Session she already holds a Booking in (her «Próxima reserva» on the
overview) carries the neutral **Ya reservada** pill instead of the seat
count, and its detail shows "La clienta ya tiene esta clase reservada."
where **Reservar** would be, with no button (UX-003; a class she only waits
for keeps its count). Tap a Session: the detail shows Trainer, Branch, date, time, duration,
and a white box with «X de Y cupos disponibles» beside a **Con cupos** pill
(Palo de rosa oscuro on Palo de rosa tinte); a full class reads «0 de Y cupos
disponibles» beside **Completa** on the neutral sand pill, never red or green,
and no bar is drawn (MOB-048; follow-up 87). **Reservar** books it for the Client and lands
on **Reservas de la clienta** with the "Reserva confirmada" notice. A full
class offers **Unirme a la lista de espera** ("Clase llena. Se avisará a la
clienta si se libera un cupo."); a Client without classes left sees **Reservar**
disabled, "La clienta no tiene clases disponibles en su plan.", and
**Registrar pago**. After booking, **Volver** goes straight back to her
overview, not to the Session you just booked. Rescheduling works the same
way.

### D. Take a cash Payment

Open `mariana@example.com` (no Plan) and tap **Registrar pago**.
**Elige un plan** shows "Registrando pago para: Mariana Peña" and the Plans
under «Planes disponibles» at their full price, with no Credit notice
(PAY-005). Tap one: **Registrar pago** opens with a Palo de rosa block (Test
187 E3): her initials, «Mariana Peña · <plan>», «A cobrar» and the amount
large, «N clases · Bs …» (the list price) and «Descuento · −Bs N» when there
is a founder price. «Cómo paga» offers two large options, **Efectivo**
(«Entra a la caja de hoy») and **QR** («Subes el comprobante»); the chosen
one is Rosa profundo. «Empieza» is a strip of days (on a renewal, «el actual
vence el …» beside it). **Pide factura** is a switch («Sin factura si no la
pide» while off; PAY-007): on, it shows NIT o CI and Nombre o razón social,
prefilled from her last sale («Datos de su última compra. Confírmalos con la
clienta.»); with a field missing the button stays off and says what is
missing. When you are assigned to several Branches a chip row asks
«Sucursal donde recibes el efectivo». **Confirmar Bs N en efectivo**
activates the Plan at once and shows the centred «¡Pago registrado!» with
the Plan, «Cobrado en efectivo» and «Vence»; **Volver a Clientes** returns
to **Buscar cliente**. A Client who already has a next Plan queued reads «Ya
tiene un plan siguiente.» on the overview and is offered no cash sale
(UX-003). Should two Assistants race, the confirmation still
answers «La clienta ya tiene un plan activo.» The QR way is Test 124 D.

### E. Invite a new Client and manage the invitation

From **Buscar cliente** tap **Nuevo cliente**. Fill **Nombre**, **Correo
electrónico**, and **Celular** (required, with its country; Test 132), pick one answer under
**¿Cómo nos conoció?** (a form label in normal case, not small capitals, and
the chosen chip's label in semibold since C6), and for «Una instructora» or «Recomendación de una
amiga» optionally type **Código de la instructora (opcional)** or **Código de
la amiga (opcional)** (Test 79); the form explains
"Le enviaremos un enlace de activación al correo. Vence en 7 días." **Crear
cuenta** creates the pending Client, queues the activation email (the worker
delivers it to the local capture), and opens her overview with the card
**Cuenta pendiente de activación** · «El enlace vence el …», **Reenviar
enlace**, and a ⋯ button («Más opciones de la invitación») that opens the
sheet «Invitación de Ana» with **Cambiar correo** («Anula los enlaces al
correo anterior»; **Nuevo correo**, **Guardar correo**, **Cancelar**),
**Cancelar invitación** («Libera el correo y anula la cuenta pendiente»;
confirmed with «¿Cancelar la invitación de …?» and **Sí, cancelar
invitación**, then back to **Buscar cliente**) and **Cerrar**. A second
send within a minute shows, inside the card, a white box with a clock: "Ya
enviamos un correo a esa dirección hace poco. El enlace vigente sigue
sirviendo." with "Podrás reenviarlo en 0:59." counting down from the server,
and **Reenviar enlace** disabled with a plain border. Too many emails from your own Account in a short
time show "Enviaste muchos correos en poco tiempo…" instead (Test 5 H). Creating her again with the same email reopens the
invitation: her overview starts with "Ana ya estaba pendiente de activación.
Le enviamos un enlace nuevo y conservamos sus datos.". An email of another
account answers "Este correo ya pertenece a otra cuenta. No se creó ni se
cambió nada." under the field. A Client who registered herself from the app is
not sent anything: the form says her email waits for verification and offers
**Enviar enlace de verificación** (24 hours, `POST
/api/v1/assistant/client-invitations/{clientId}/verification-emails`) and **Ver
cliente**. Her overview, from **Ver cliente** or from the search, shows the
same offer in place of the invitation card: no **Cuenta pendiente de
activación**, **Cambiar correo**, **Reenviar enlace**, or **Cancelar
invitación**, because she already chose a password; its button is the card's
48 pt one, and a second send within a minute shows the same white clock box
as **Reenviar enlace**. To create one, register
from the Client app (Test 4) and search for her by email. Once the pending Client has a Payment or Booking, **Cancelar
invitación** in the sheet reads «Ya tiene pagos o reservas, así que se
mantiene» (the API answers «La cuenta ya tiene pagos o reservas, así que la
invitación se mantiene.») and the account stays pending until she activates
it.

### F. Tablet layout

Open the same Metro URL in an iPad Simulator (for example iPad Pro 11-inch)
with Expo Go installed. **Buscar cliente** becomes a split view: the search
and results sit in a left column and the right panel shows a person icon in
a circle, "Selecciona un cliente para ver sus detalles", and "Busca por
nombre, teléfono o correo en el panel izquierdo. Su ficha se abrirá aquí, sin
perder la lista.". A result row keeps «phone · email» on one trimmed line in
the 360 pt column (MOB-046). Tapping a result highlights it and shows her
overview in the right panel without navigating away; **Próximas reservas** and
**Historial de clases** also open in that panel (the empty reservations
state centres in the panel with its button), with **Volver** returning
to the overview. **Reservar clase**, **Registrar pago**, and
**Nuevo cliente** open full-screen: the classes (each card with its Trainer
line and chevron) and the Plans show as a two-column grid, and the Session detail, the cash confirmation, and the new
Client form sit in a centered card. Finishing a booking, a cash Payment, or a
new Client returns to the split with that Client in the panel (also when the
same email reopened her invitation, with its notice). Cancelling an
invitation clears the panel.

Client search ignores accents and case: "lucia" finds Lucía Fernández and
"guzman" finds Sofía Guzmán (STAFF-004).

## Test 12: see the agenda and record attendance as a Trainer

Load the fixtures (Test 5A) and start the backend. Open the Staff app (Test
1B) and log in as `emma.vargas@example.com` with `emma-local-2026`.

1. **Mi agenda** greets you by name ("Hola, Emma", MOB-043) under the
   **Entrenadora** eyebrow (UX-007). The day strip names each day ("Mié 21",
   "Sáb 24", "Dom 25") instead of a bare number, and today is the filled
   chip. It lists today's Sessions you lead, the ones that already started
   included (attendance opens when the class starts, MOB-044 and decisions §18.16). Each card
   ends in a Palo de rosa chevron beside the 24-hour time ("07:00 – 07:50",
   as the Client's list writes it) and the Class Type in Lora,
   names the Branch after a small pin, and closes with "N de M reservados"
   after a person icon and a **Con cupos** pill (Palo de rosa oscuro on Palo
   de rosa tinte) or a **Completa** pill (grey on a neutral sand pill, never
   green) under a thin rule (MOB-042, MOB-047). Book a class for today as
   `lucia@example.com` in the Client app (or through Swagger) first if the
   list is empty. The strip «Esta semana · clases por día» shows under each
   day how many classes she has («—» for none). Today's next class is the
   Palo de rosa block «Próxima» («Próxima · en N min» within the hour) with
   «Branch · 60 min» and Crema initials circles of who is coming (five, then
   «+N»); tapping it opens the list (Test 187 E1).
2. Tap a Session to open its roster. Before the class: a Palo de rosa block
   «Empieza en N min» («Empieza a las 08:00» further off) over «08:00 · Mat
   Pilates» and «jue 19 nov · Centro · N de M lugares · N clienta(s)
   nueva(s)»; «Quién viene · N clientas» with each Client's «12.ª clase», or
   «Primera clase: explícale el método» and a **Nueva** pill; a **Tomar
   asistencia** button and the link **Reportar una falla de equipo**. Once
   the class starts, or on **Tomar asistencia**, the block reads «En curso ·
   termina HH:MM» over «Marcadas N de M», and each Client has **Vino** and
   **No vino** choices (Test 187 E6). Since the redesign round 2 the roster
   reads «Quién viene» with no count, the choices are **Asistió** and
   **Faltó**, and the block and the disabled button read as in Test 236 D
   («Hoy · Achumani», «Guardar a las 11:00»). A past Session with no bookings
   centres the plain
   empty state (quiet calendar, **Sin reservas**, "No hay reservas para esta
   sesión.") and leaves **Guardar asistencia** disabled, because there is
   nothing to save (UX-009, Test 110). Before the start, **Guardar
   asistencia** stays disabled with «Podrás guardar la asistencia cuando
   empiece la clase.» (the API answers `403` before the start, Test 61).
3. Mark every Client and tap **Guardar asistencia** (enabled only once every
   Client has an outcome, and never while the roster is empty): "Asistencia
   guardada." appears under the button ("No pudimos guardar la asistencia."
   if the API refused). "Vino" classes then appear in the Client's **Ver
   historial** as «Ha asistido a» with the month group of Test 5 B.
4. Open the roster again: the saved outcomes are restored, and a changed
   outcome can be saved as a correction. A correction writes an audit record
   naming both outcomes (Test 83); the first save does not.

The same data is available through Swagger as `GET
/api/v1/trainer/sessions?on=YYYY-MM-DD`, `GET
/api/v1/trainer/sessions/{sessionId}/roster`, and `POST
/api/v1/sessions/{sessionId}/attendance`; other Roles get `403`. Each
schedule item carries `attendeeInitials` (TrainerScheduleSessionDto), the
roster carries `capacity` (TrainerSessionRosterDto) and each of its bookings
`classNumber`, her n-th class counting earlier held classes she did not
miss, `1` for a first class (TrainerRosterBookingDto). A `403`
or `500` on Mi agenda or the roster shows «No pudimos cargar tu agenda.» or
«No pudimos cargar la lista de asistencia.» with **Reintentar**, and a later
success loads the screen (Test 81).

## Test 13: watch the worker apply the Minimum Bookings and close a Waitlist

Load the fixtures (Test 5A), start the backend, and start the worker with
`pnpm --filter @pilates/backend start:worker`. The worker checks every minute
(and once when it starts) for:

- **Sessions starting within three hours** (the lead time in Studio
  Settings, BKM-009). A Session with fewer Bookings than the Minimum Bookings
  (2, editable in the admin web's Reglas del estudio, Test 75) is
  cancelled with cause `minimum_not_met` and no actor. Each of its Bookings is
  cancelled as `session_cancelled` with no actor and the class goes back to the
  Client's Plan. Each booked Client receives a push and an inbox entry
  "Tu clase de Mat Pilates del martes 22 de septiembre, 18:00 se canceló
  porque no llegó al mínimo de reservas. Te devolvimos la clase a tu plan. Ese
  día hay lugar en Reformer 19:00 y Mat Pilates 20:00." (the notice always
  names the day, never "de hoy", because it stays in the inbox afterwards) It names the later Sessions that day at the same
  Branch that still have places and that she has not booked (four at most,
  then "y N más"), or ends "Ese día ya no quedan otras clases con lugar."; tapping
  it opens Mis Reservas. The open Waitlist Entries close as
  `session_cancelled` and each waitlisted Client receives "La clase de … a la
  que estabas en lista de espera fue cancelada." The Trainer receives "Tu
  clase de Mat Pilates del martes 22 de septiembre, 18:00 se canceló: no llegó
  al mínimo de 2 reservas.", which opens their agenda. A Session that reaches the minimum
  stays scheduled. Either way the check is recorded in
  `empty_booking_check_completed_at` (the column kept its BOOK-004 name) and
  never runs again for that Session, even if its Bookings later drop. A
  check missed while the worker was down runs when it comes back (FIX-033,
  Test 130 B). Before the start it cancels as above. Once the class has
  started, a class with nobody booked is cancelled as `minimum_not_met`
  without a notice, and a class with someone booked is left to be taught.
- **Sessions whose Cancellation Window has closed** (2.5 hours before the
  start, from Studio Settings). Each scheduled Session records its live
  Bookings in `bookings_at_window_close` once, as they stood at the close:
  a cancellation after the close still counts, and a Booking made after
  it does not, however late the sweep runs. A cancellation before the
  close, a Reschedule, and a worker restart do not change the number once
  it is written. Trainer pay (BKO-006) counts this number. A cancelled
  Session gets none. One Session whose settlement fails, for any reason,
  does not stop the rest of that sweep; the worker logs
  `minimum_bookings_check_failed` with its id and the next sweep retries
  it.
- **Sessions that have started.** Their remaining open Waitlist Entries close
  as `session_started`, without a notification.

To see it without waiting for a real class, pick today's Session that starts
in the next three hours with one Booking or none (or book one for
`lucia@example.com` in a Session four hours away and wait), keep the worker
running for a minute, then:

1. Log in to the Staff app as that Session's Trainer (usually
   `emma.vargas@example.com`) and open the inbox from Perfil: the
   cancellation notice is there.
2. In the Client app as `lucia@example.com`, open the inbox from Perfil: the
   notice names the other Sessions with places, the Session no longer appears
   in the class list, her Plan shows the class back, and `GET
   /api/v1/sessions/{sessionId}` returns `404`.
3. In `psql`, `SELECT cancellation_cause FROM booking.sessions WHERE id =
   '<sessionId>'` answers `minimum_not_met`; a scheduled Session inside its
   window has a `bookings_at_window_close` value.

Book the Session with two Clients first and it stays scheduled through the
check. The worker logs only a sanitized `minimum_bookings_check_failed`,
`window_close_snapshot_failed`, or `started_waitlist_closure_failed` event if a
sweep fails.

## Test 14: bootstrap the first Administrator on an empty database

The bootstrap command creates the very first Administrator of a new
environment (see the
[runbook](./runbooks/first-administrator-bootstrap.md)). Try it on a throwaway
database so your fixture data stays intact:

```sh
createdb pilates_test_bootstrap
cd apps/backend
export DATABASE_URL=postgresql://$USER@localhost:5433/pilates_test_bootstrap
pnpm exec prisma migrate deploy
BOOTSTRAP_ADMINISTRATOR_EMAIL=duena@example.com \
BOOTSTRAP_ADMINISTRATOR_NAME="Dueña del estudio" pnpm admin:bootstrap
```

It prints `administrator_bootstrap_completed` with `status: created`. Then:

1. Run the same command again within a minute: `email_throttled`. After a
   minute it prints `status: activation_resent` (a fresh Activation Link).
2. Run it with a different email: `bootstrap_pending_for_another_email`.
3. Run it against the fixture database
   (`DATABASE_URL=…/pilates_dev_sim`): `administrator_already_active`, because
   `paola.mendoza@example.com` is already an active Administrator.

Every refusal changes nothing. Drop the throwaway database afterwards with
`dropdb pilates_test_bootstrap`. To complete the activation, either start the
worker on that database and take the `activation` email's `token` from
`apps/backend/.data/email-capture/` (Test 34), or print the queued link with
`node dist/src/administrator-activation-link-main.js` (Test 42 C); paste it
into the admin web's `/crear-contrasena?token=…` page (Test 24, step 10).

## Test 15: book an Evaluation and manage the Nutritionist's availability

Load the fixtures (Test 5A) and start the backend and both apps (Test 1).

**In the Client app** as `lucia@example.com`:

1. Open **Perfil → Evaluación nutricional** (`C13`): a line that says what
   her plan gives (Lucía's 30-day plan: «Cuesta Bs 70 con tu plan.»; a
   trimestral: «Tu primera evaluación del trimestre es gratis.», then «Ya
   usaste la gratis de este trimestre · Bs 70.»), the Nutritionist with «Nutricionista · 45 min ·
   Branch», then the day chips (48 × 60 Lino tiles, as in Reservar). Only
   days with an open turno appear; each turno is 45 minutes and disappears 3
   hours before it starts. With more than one Branch, each turno names its
   Branch.
2. Tap a time and check **Confirma tu cita** (`C14`): the Rosa profundo hero
   with the date, the time in large Lora, and «45 minutos · Nutricionista ·
   Branch», then three rows («Es gratis: no usa clases de tu plan», «Te
   avisamos un día y una hora antes», «Cancela hasta 3 horas antes»). Tap
   **Confirmar evaluación**. You land back on **Evaluación nutricional** with
   the «Evaluación confirmada» toast (a paid one says «Comprobante enviado»);
   since FIX-057 there is no separate Mis evaluaciones (Test 151).
3. The booked one sits on top in a Palo de rosa block (C5, Test 186 G): «TU
   CITA · EN N DÍAS» (HOY / MAÑANA), «Lun 23 nov · 09:45» in Lora, a Crema
   initials circle with «Nutricionista · Branch · 45 min», «Gratis · primera
   del trimestre · llega 10 min antes» (a paid one: «Bs 70 · Pagada / Pago
   en revisión / Pago rechazado · llega 10 min antes»), and inside it
   **Cambiar fecha** (paid only) and **Cancelar** as Crema-outlined buttons.
   Under the block: «Puedes cancelarla hasta 3 horas antes.». Below come
   «¿OTRA EVALUACIÓN?» with **Ver más días**, «Próximos horarios con Gabriela
   · Bs 100» (or «· Gratis»), the next three turnos as Crema boxes with an
   Arcilla border (weekday, day, time; each opens Confirma tu cita), the plan
   line and «Puedes reservar hasta 3 horas antes.». **Ver más días** opens
   the full day chips and grid in place. The turnos hide while a released
   slot waits for its new time (Test 160), and «Anteriores» sits at the foot
   (rows with «Realizada» or «Incluida»). Tap **Cancelar** and confirm: the sheet says the
   turno is freed and "Podrás reservar otra evaluación para este mes." (or
   "para noviembre" when the Evaluation is next month's), and the screen goes
   back to «Reserva tu evaluación». Inside 3 hours of the start the line reads
   «Ya no se puede cancelar.» and the button is gone.
4. Book one again and open **Evaluación nutricional**: days in that month
   disappear. When no unused month has open turnos, the screen shows "Ya usaste
   tu evaluación de este mes." (naming the month when the used one is a later
   month). A Client with no Plan that covers an Evaluation (the server's
   `planCoversEvaluation`, Test 208) and nothing booked sees the real days
   and times under a card «Necesitas un plan activo» with «Con el plan
   trimestral, la primera evaluación del trimestre es gratis.» and **Ver
   planes**, even with past Evaluations; a time opens a sheet that never
   books (Test 213 B). A studio cancellation reaches the inbox as "…Ya puedes
   reservar otra este mes." (or "…otra para octubre.").

**In the Staff app** as `gabriela.flores@example.com`:

1. **Mi agenda** leads with the next Evaluation in a Palo de rosa block
   (Test 187 E5): «Próxima cita» («En curso» once it started), «Mañana ·
   09:45» («Hoy · …», or «Lun 23 nov · …» further out), her initials and
   name, «Primera evaluación · 45 min · Pagada» («Seguimiento», no «Pagada»
   while unpaid), **Escribirle por WhatsApp** (opens WhatsApp to her phone;
   «Sin teléfono para WhatsApp» or «Celular incompleto para WhatsApp» when
   it cannot) and **Cancelar evaluación**. The rest come under «Después»,
   each with the time in Lora over "45 min", the Client, «lun 23 nov ·
   Seguimiento · Pagada» and its own **Cancelar evaluación**. Tap **Cancelar
   evaluación** and confirm: the Client is notified, the turno is freed, and
   the "Evaluación cancelada" strip fades after 8 seconds. An Evaluation that
   already started offers no **Cancelar evaluación**.
2. **Mi disponibilidad** lists the weekly blocks from Monday to Sunday with
   their turnos and bookings, and "Desde…"/"Hasta…" when a block starts later
   or ends.
3. **Nuevo horario** (fixed at the bottom): pick a day, a start and end on the 15-minute grid, and
   the date it starts ("A partir del", today by default). The preview counts the
   turnos ("1 turno de 45 min", "3 turnos de 45 min"), and reopening a time
   sheet marks the current time in Palo de rosa profundo with a check. A
   Nutritionist with two Branches also picks the Branch. An overlapping block is refused with "Se
   superpone con otro de tus horarios."
4. Tap a block to edit it ("Aplicar cambios desde") or **Quitar horario**
   (**Eliminar horario** before the redesign round 2, Test 236 V).
   When it already has bookings, a sheet confirms that those Evaluations stay.

## Test 16: watch the worker's retention sweeps

When the worker starts, and then every hour, its `retention_sweep` marks
housekeeping rows that have outlived their provisional retention (BE-008)
as removed: idempotency records past their own expiry and at least 48 hours
old, Authentication Sessions 90 days after they were revoked or expired,
throttle events 30 days after they stopped counting, and notifications 180
days after they were read. Unread notifications and audit records are never
touched. Nothing is physically deleted
([ADR-0086](./adr/0086-soft-delete-every-database-row.md)): the row stays
with `deleted_at` set and leaves every list. To see it, insert an old read
notification for a fixture Account in `pilates_dev_sim` (for example
`read_at = now() - interval '200 days'`), start the worker, and a few
seconds later the row has `deleted_at` and the inbox no longer lists it.
The worker logs only a sanitized `retention_sweep_failed` event if a sweep
fails. The other housekeeping sweeps (pending Accounts, abandoned and
released images, open Purchase Intents) are Test 68.

## Test 17: manage Staff Members as the Administrator (API)

The admin web now does all of this on the Personal page (Test 26); to try
the API directly, use Swagger or curl as `paola.mendoza@example.com` (Test 3
shows how to log in and authorize):

1. `GET /api/v1/administrator/staff-members` lists every Staff Member with
   `page`, `pageSize` (up to 100), and optional `role`, `branchId`, and
   `status` (`pending`, `active`, `deactivated`) filters;
   `GET …/staff-members/{id}` reads one (the admin web's panel, Test 26;
   `404 staff_member_not_found` for an unknown id).
2. `POST /api/v1/administrator/staff-members` with a name, email, Role, and
   Branches creates a pending Staff Member and queues the Activation Link
   email. An Administrator is created without Branches (they hold every
   Branch; Branches sent for one answer `400 invalid_branch_assignment`);
   every other Role needs at least one active Branch.
3. `POST …/{id}/activation-link` sends a new link while the person is still
   pending (at most one per minute per email; a limited send answers `429
   email_throttled` with `Retry-After` in seconds). While pending,
   `POST …/{id}/email-corrections` `{ email }` moves the invitation to a new
   address (old links stop working, a fresh 7-day link and 30-day window;
   `400 email_unchanged` for the same address) and
   `POST …/{id}/invitation-cancellation` answers `204` and marks the Account,
   the Staff Member, and its Branch rows removed (both answer `409
   staff_member_not_pending` once activated). Creating a member with a pending
   member's email reopens that invitation (`201` with `invitationReopened:
   true`, Role and Branches unchanged); a Client's email answers `409
   email_belongs_to_client` and another Staff Member's `409 email_in_use`.
4. `PUT …/{id}/role` and `PUT …/{id}/branches` change the Role or the
   Branches. A Nutritionist's Availability Blocks end from today when her Role
   changes or she loses a Branch (booked Evaluations stay). A Trainer who still
   leads upcoming Sessions or Session Schedules cannot lose that Branch, change
   Role, or be deactivated (`409 trainer_has_upcoming_sessions`).
5. `POST …/{id}/deactivation` disables the Account and signs it out
   everywhere.

You cannot change or deactivate yourself (`409 own_staff_member`) or remove the
last active Administrator (`409 last_administrator`). Other Roles get `403`.

## Test 18: the Promotions carousel, Home shortcuts, Mi plan, and notification taps

In the Client app as `lucia@example.com`:

0. **The promotions.** With the two Promotions of Test 33 published
   (the fixtures ship none), **Inicio** shows the carousel under the
   greeting, with no section label (follow-up 319, `C02p`): one compact card
   per published Promotion in the admin web's order, as wide as the plan card
   under it, with the 72 pt thumbnail, «Promoción · 1 de 2», the headline in
   Lora 18 and the description. Nothing peeks on the right. Swipe sideways to
   page one card at a time and watch the dots under the strip follow (the
   current one is a longer dark pill; VoiceOver reads the count from the card
   and skips the dots). The pink disc in each card's top-right corner pulses
   twice when Inicio opens, then stays still; with **Reducir movimiento** on
   it never moves. With a single Promotion the eyebrow reads «Promoción» alone
   and there are no dots.
   **Tap a card** (`C02v`): its image opens over a near-black screen at full
   width, with the headline and description under it, «2 de 2» top-left and
   the round **Cerrar** × top-right. Swipe sideways to the other Promotion,
   swipe down (or tap ×, or Android's back) to close. **Pinch** or
   **double-tap** the image to zoom (`C02v2`): the copy hides, one finger pans
   the enlarged image, which stays under «2 de 2» and **Cerrar** and never
   covers them, swiping sideways is off, and a double tap returns to the
   whole image. While the list loads, a beige placeholder card holds the
   space; with nothing published, or when the API cannot be reached, the
   section disappears and the rest of Inicio stays. Unpublish both in the
   admin web (Test 33, **Dejar de publicar**) and pull Inicio down to
   refresh: the section is gone. On a tablet (follow-up 320) the card spans
   the row it sits in: on the Android tablet in portrait it is as wide as the
   plan card (`02Tp`); on the iPad, with a next class, the strip spans the
   whole width between the two pairs (`02Tp2`). The next card stays hidden in
   the side margin at every size. Turn the iPad to landscape and tap a card
   (`02Tv`): the image fits the screen's height, centred, with the headline
   and description under it, lined up with its left edge. Rotate with the
   viewer open on «2 de 2»: it stays on that promotion, whole and centred, in
   both orientations, and back on Inicio the strip still shows that card. With
   VoiceOver or TalkBack on, the open promotion is one adjustable element:
   swipe up or down to step between promotions.
1. **Inicio** shows the solid **Reservar una clase** button under the
   carousel and the shortcuts under «Accesos rápidos» (`C02`, FIX-082): two
   Lino tiles with a plain grey icon,
   **Evaluación nutricional** (it opens the one evaluation screen, with the
   booked one on top when there is one; VoiceOver reads «Próxima: …» as its
   hint) and
   **Invita a una amiga**. Without an active Plan both shortcuts are white
   rows with a chevron: **Reservar una clase** with «Mira los horarios»
   (it opens Reservar) and **Evaluación nutricional** with «Agenda tu cita»
   (Test 213 B); a payment in review or rejected keeps the booking row's
   lock; there is no «Invita a una amiga» without a paid Plan
   (walkthrough n.º 22, C02b, C02c, C02d, C02j).
2. Tapping the plan row anywhere opens **Mi plan** (`C12`, Test 176 E): a
   Lino card with the plan name and an «Activo» dot, the classes left in
   large Lora «de N clases restantes» and «Vence el …»; the solid **Renovar
   mi plan** right under it (it opens Elige tu plan) over «Eliges cuándo
   empieza el nuevo: entre el … y el …» (or the founder discount line);
   «Detalles» as rows (Empezó, Vence, Siguiente plan when there is one); no
   **Reservar una clase** at the bottom; once expired, «Último plan · …»,
   **Vencido**, «0 clases disponibles», «Venció el …», and «Elige tu próximo
   plan» with **Comprar un plan**. As `isabel@example.com` (no classes left)
   the hero reads «0 de N clases restantes». Mi plan
   refreshes when it regains focus and on pull (UX-004): confirm Lucía's
   pending transfer in the admin web while the screen is open elsewhere and
   it shows the new Plan on its next focus, without the loading logo.
3. In **Perfil → Notificaciones**, tapping an Evaluation notice opens Mis
   evaluaciones, a class-cancelled notice opens Mis reservas, a payment notice
   opens the payment status, and a Plan notice opens Mi plan.

In the Staff app, a Trainer's "Tu clase … se canceló" notice and a
Nutritionist's Evaluation notices open **Mi agenda**. An Assistant notice
that names a Client opens that Client (Test 81). The Staff roots (Mi
agenda, the results of Buscar cliente, Pagos pendientes, the Nutritionist's
agenda, Mi disponibilidad) and both apps' Notificaciones refresh when they
regain focus (closing the roster, a review, or a client refetches the list
behind it) and on pull, with the same Palo de rosa spinner (UX-004).

## Test 19: run the mobile critical journeys and the release smoke check

The committed Maestro flows under `apps/client-mobile/.maestro` and
`apps/staff-mobile/.maestro` are the critical journeys. Each flow's header
names the fixture Account it logs in as and what it needs beyond the
fixtures; this test is the checklist for the whole suite.

**Before a run.** Rebuild the database from the migrations and load fresh
fixtures **before each suite** (Test 5A; stop the API and worker first:
`dropdb pilates_dev_sim && createdb pilates_dev_sim`, then `db:migrate:deploy`
and `db:fixtures` on it). The Staff suite needs the fixtures as they ship,
not a database the Client suite has used: its seed buys Plans for Mariana and
Sofía, which the Client suite gives a pending transfer and closes. A quick way
to reset between suites is a template: load the fixtures once into
`pilates_journeys_base`, then `dropdb --force pilates_journeys && createdb
pilates_journeys -T pilates_journeys_base` before each suite, with the API and
the worker restarted on it (the fixtures' 30-day window and Valeria's
three-day Plan count from the day the template was loaded, so rebuild the
template on a new day). Start the API **and the worker** on it
(`pnpm --filter @pilates/backend start:worker`): `profile-photo.yaml`
uploads a photo that stays «processing» until the worker rebuilds it, and
without the worker the flow times out waiting for «Quitar foto». Serve both
apps in development mode (Expo Go cannot run a production bundle here): the
staff Metro on 8082 and the client Metro on any free port (8083 below,
because another project holds 8081 on this machine). The studio QR on 10 is
the untracked placeholder `apps/backend/.data/transfer-qr.png` (Test 10B); a
fresh git worktree does not have it, so copy it from your main checkout or
`purchase-plan-transfer.yaml` finds only the grey placeholder. Then seed what
the fixtures do not ship:

- **Two published Promotions** with the headlines of Test 33, «Nueva sala de
  Reformer en Urubó» and «Clases de Barre los sábados», created in the
  admin web (Test 33) or through Swagger (Test 32C) with the worker running
  for their image variants. `home-plan-and-notifications.yaml` asserts those
  two headlines; its `PROMOTION_1` and `PROMOTION_2` defaults cannot be
  changed from the command line, because a flow's `env:` value wins over
  `-e` (a `-e EMAIL=sofia@example.com` against the booking flow's Lucía
  default still logs in as Lucía).
- **Two notifications for Lucía**, which the same flow opens from Perfil →
  Notificaciones: an Evaluation cancelled by the studio («El estudio
  canceló tu evaluación nutricional…»: book one of Gabriela's slots as
  `lucia@example.com` through `POST /api/v1/evaluation-slots/{slotId}/evaluations`,
  then cancel it as `gabriela.flores@example.com` with
  `DELETE /api/v1/nutritionist/evaluations/{id}`), and a class cancelled by
  administration («Tu clase de … fue cancelada por administración.»: book a
  Session inside her Plan as Lucía, then cancel it as
  `paola.mendoza@example.com` with
  `POST /api/v1/administrator/sessions/{id}/cancel`). Both must fall inside
  Lucía's Plan (it ends 20 days after the fixtures), or the API refuses the
  booking.
- **One image in each Simulator's photo library** for `profile-photo.yaml`:
  `xcrun simctl addmedia <udid> photo.jpg` (Maestro has no command that
  reaches the library, so the flow picks the first grid cell of whatever is
  there).

**Run.** From each app folder, with the device's UDID (the iPhone 16 Pro and
the iPad Pro 11 here; shut the iPhone down before the iPad run, or the iPad
driver does not connect):

```sh
cd apps/client-mobile
maestro --udid <udid> test -e APP_ID=host.exp.Exponent -e APP_LINK=exp://127.0.0.1:8083 \
  -e PASSWORD=emma-local-2026 -e API_URL=http://127.0.0.1:3100 .maestro
# rebuild the database here, then:
cd ../staff-mobile
API_URL=http://127.0.0.1:3100 node .maestro/seed.mjs
maestro --udid <udid> test -e APP_ID=host.exp.Exponent -e APP_LINK=exp://127.0.0.1:8082 \
  -e PASSWORD=emma-local-2026 -e API_URL=http://127.0.0.1:3100 .maestro
```

`API_URL` is the API the apps talk to: several flows seed their own classes
through it before they log in (`.maestro/scripts/seed.js`, run by Maestro's
`runScript`, so the flow reads the new Session's id and day). With a
development build (Test 45) instead of Expo Go, pass the app's id and the
dev-client link: `-e APP_ID=com.emmapilates.client -e
"APP_LINK=exp+emma-pilates-client://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8083"`
(`com.emmapilates.staff` and `exp+emma-pilates-staff://…8082` for Staff).
On the Android emulator the development launcher ignores the `exp+` link:
pass the app's own scheme instead,
`"APP_LINK=emmapilates-client://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8083"`
(`emmapilates-staff://` for Staff), run `adb reverse tcp:<port> tcp:<port>`
for both Metro ports and the API's, and use `--udid emulator-5554`. The
launcher can still drop the first link while it starts, so
`subflows/open-app.yaml` sends it again on Android. Android's photo picker
labels each photo «Photo taken on …» and wants «Done»;
`subflows/pick-first-photo.yaml` handles both pickers, and the emulator's
library needs one image too (on this machine the emulator still holds
`mob065-receipt.png` in Pictures; a push into Pictures with `adb` is refused).

`seed.mjs` (Node, no dependencies) does what Maestro's scripts cannot: Mariana
and Sofía each buy the 8-class Plan by transfer with a generated receipt
image (so the worker must be running), and Emma gets a five-minute class at
Centro starting about two minutes later with Lucía booked, which has ended by
the time the suite reaches the Trainer's attendance. It prints one line per
item; run it once per fresh database.

The flows find controls by `testID` (MOB-066), not by their Spanish labels:
the login fields and button (`login-email`, `login-password`,
`login-submit`), the Client tabs (`tab-home`, `tab-booking`, `tab-bookings`,
`tab-profile`), and per-item ids such as `session-card-<id>`,
`browse-day-<YYYY-MM-DD>`, or `pending-payment-<id>`. Text is still asserted
where it is the behaviour under test (a refusal message, a confirmation).

Since NOT-002 a booking, an Evaluation, and a Staff role's first home can
raise the notification sheet while the system has not asked yet (the Client
app titles it «No te pierdas ninguna clase»; the Staff app keeps «¿Te
avisamos?»). The flows answer «Ahora no» through `subflows/dismiss-push-permission.yaml`,
which finds the sheet by its `push-permission-sheet` and
`push-permission-decline` test ids
(an optional step, so a device that already answered runs as before), and they
do it **before** asserting «Reserva confirmada» or «Evaluación confirmada»:
the sheet hides the screen beneath it from Maestro, and those notices last
eight seconds.

The Client suite runs its eleven flows in the order its `config.yaml` pins
(Maestro's own order is not the file order): `login-errors-and-recovery`
(a wrong password shows «El correo o la contraseña no son correctos.», then
«¿Olvidaste tu contraseña?» sends Lucía a recovery link that is captured,
never opened), `book-and-cancel-class`
(Lucía books the first Session of the day and cancels it; Sofía's fixture
Plan is expired, so she cannot book), `email-change` (Lucía asks, resends, and cancels an email
change; the captured link of Test 34 is not read), `evaluation-book-and-cancel`
(Lucía), `home-plan-and-notifications` (Lucía; the Promotions and
notifications above), `profile-photo` (Lucía; the worker and the library
photo above), `profile-without-promotions` (Lucía; Test 155), `purchase-plan-transfer` (Mariana buys
the first Plan from Home: 08 → 09 → 10 with the studio QR → a receipt from
the library → 11 «Pago en revisión»; the worker and the library photo
again), `waitlist-join-and-leave` (the flow seeds a one-seat class tomorrow at
05:00 in Centro that Valeria fills; Lucía joins its Waitlist from 04 and
leaves it from 05), `reschedule-booking` (the flow books Lucía on a class
about 10 minutes away, inside the 2 h 30 window where 05 offers
«Reprogramar», and a later one the same day for Valeria, both ten minutes
long; Lucía moves to it; it fails after about 23:30, when the second class
would fall on the next day), and last `close-account` (Sofía closes her Account for good,
Test 35: nothing after it logs in as her, but the database is spent, so
rebuild it before the next run instead of re-applying the fixtures). The
three seeding flows add classes at Centro early tomorrow and in the next
hour, which is why they run after the flows that read today's fixture
schedule.

The Staff suite runs its ten flows in its `config.yaml` order:
`administrator-pending-payments`
(Paola; «No hay pagos pendientes.» is accepted, so no transfer is needed),
`administrator-view-as` (Paola sees the app as Emma from Perfil and leaves
with «Salir», Test 67), `assistant-client-search` (Camila finds Lucía), `nutritionist-availability`
(Gabriela publishes and removes a Friday block), `trainer-agenda-and-inbox`
(Emma; an empty day is accepted), then the journeys that change things:
`administrator-review-payments` (Paola confirms Mariana's transfer and
rejects Sofía's with a reason, S12; both come from `seed.mjs`),
`administrator-cancel-session` (the flow seeds a class tomorrow at Centro
booked by Lucía; Paola cancels it from S13 and S14 reports one Client told
and refunded), `assistant-create-client` (Camila creates «Paula Maestro»
with a new `maestro.<time>@example.com` address on every run, S05, and lands
on the pending invitation, S06), `assistant-cash-payment-and-booking` (Camila
takes Isabel's cash Payment for the first Plan, S08–S10, then books her into
a class the flow seeds tomorrow at Centro, S07 and S11), and last
`trainer-attendance` (Emma opens `seed.mjs`'s finished class, waits for it to
end if needed, marks Lucía «Asistió», and saves, S03). Every run changes the
database: rebuild it before each suite and between the iPhone and the iPad.

**The floating dev-tools button.** In development mode Expo Go and the
development builds draw a dev-menu button over the top-right corner of
every screen, where the Staff avatar «Tu cuenta» and the Nutritionist's
«+ Nuevo horario» sit. Every Staff flow parks it first through
`subflows/park-dev-gear.yaml`. On iOS the button is in the view hierarchy as
`gearshape.fill`, and a `swipe` from that element moves it to the
bottom-right corner, on the phone and on the tablet alike. On Android a swipe
opens the dev menu instead and the button's touch area covers the whole
avatar, so the subflow taps it («Tools»), switches **Tools button** off in
the menu, and closes it. Each step runs only when the button is on screen. The Client flows tap nothing under it. A render error in
Expo Go opens LogBox over the recovery screen (Test 1); none of the
committed flows provokes one.

To check that the release bundles build, run
`EXPO_PUBLIC_API_URL=https://api.example.com pnpm --filter @pilates/client-mobile release:smoke`
(and the same for `@pilates/staff-mobile`). The script behind it is the
`pilates-mobile-release-smoke` bin of `@pilates/tooling`
(`packages/tooling/scripts/mobile-release-smoke.mjs`, linted by that
package's `lint`, Test 8). It prints `mobile_release_smoke_passed` with both
bundle sizes. Store builds and updates follow the
[mobile release runbook](./runbooks/mobile-release.md) and need the Expo,
Apple, and Google accounts first.

## Test 20: search every Branch as the Administrator

In the Staff app as `paola.mendoza@example.com`, open **Cancelar una clase**,
tap **Sucursal**, and choose **Todas las sucursales**: the day's Sessions of
every Branch appear together, each card naming its Trainer and Branch
("Emma Vargas · Urubó"). The API behind it is
`GET /api/v1/administrator/sessions?from=…&until=…` (Administrators only).

## Test 21: manage the catalog, schedules, and reports as the Administrator (API)

The admin web does all of this on its pages (Tests 25, 29, and 30); to try
the API directly, use Swagger or curl as `paola.mendoza@example.com` (Test 3
shows how to log in and authorize). Other Roles get
`403 administration_access_denied`. The rule codes these commands answer
(`invalid_catalog_value`, `class_type_name_taken`, `invalid_schedule`,
`effective_date_invalid`, `session_not_editable`) are listed in Test 70.

1. **Catalog**: `GET`/`POST /api/v1/administrator/branches`, `PUT …/{id}`,
   and `POST …/{id}/archive`; the same for `class-types`. A Branch or Class
   Type that still has upcoming Sessions or schedules cannot be archived
   (`409 branch_in_use`, `409 class_type_in_use`). Plans are created and
   edited under `plans`, and `PUT plans/{id}/visibility` with
   `{"visible": false}` hides one from the Client catalog.
2. **Weekly schedules**: `POST /api/v1/administrator/session-schedules` with a
   Branch, Class Type, Trainer, weekday (1–7), `startsAtLocal` ("16:00"),
   capacity, and `effectiveFrom` (a Bolivia date) creates the schedule and
   reports how many Sessions it created. `POST …/{id}/replacement` changes the
   time, Trainer, or capacity from an effective date: unbooked future Sessions
   move or change, booked ones stay, and the worker does not recreate the old
   start. `POST …/{id}/end` stops it from a date. `POST …/batch` takes the
   same Branch, Class Type, Trainer, capacity, and `effectiveFrom` once, plus
   `rows` (1 to 7 of `{"weekday": 2, "startsAtLocal": "06:00"}`), and creates
   one schedule per row in one transaction, answering `{"schedules": [...]}`
   with each row's counts; rows that repeat or overlap each other answer
   `409 schedule_rows_overlap` with the row named in `detail` ("Row 2
   repeats row 1") and nothing is saved, as with `trainer_not_assignable`.
   A reassigned Trainer gets a
   notice such as "Se te asignó una clase: Mat Pilates, sábado 26 de
   septiembre, 16:00.".
3. **Single Sessions**: `POST /api/v1/administrator/sessions` adds a one-off
   Session; `PATCH …/{id}` changes its start, Trainer, or capacity. Overlaps
   answer `409 session_overlap`, and capacity below the booked count answers
   `409 capacity_below_bookings`. Raising the capacity promotes the Waitlist
   into the new seats (Test 83).
4. **Oversight**: `GET evaluations?from=…&until=…&branchId=…` (booked
   Evaluations of one Branch, each with `kind` `first` or `follow_up`),
   `DELETE evaluations/{id}` (cancels it for the Client), `GET
   referrals?query=sofia` (with the studio's `awardedCount` and
   `pendingCount` and each referrer's `referrerReferralCount`; since PAY-005
   no Referral is awarded and `GET credits` answers `404`), and
   `GET reports/income?from=…&until=…&branchId=…` (income by month and method;
   with a Branch only its cash counts).

## Test 22: run the Back Office as the Administrator (API)

These are the API calls behind the admin web's Back Office pages (Test 28);
use Swagger or curl as `paola.mendoza@example.com` (Test 3 shows how to log in
and authorize). Every
route below lives under `/api/v1/administrator/`; other Roles get
`403 back_office_access_denied`. The four `POST`s that record a Withdrawal,
Restock, Salary Payment, or Expense need an `Idempotency-Key` header with a new
UUID; sending the same key and body again returns the first result without
recording twice, and the same key with a different body answers
`409 idempotency_key_reused`.

1. **Supplies** (Insumos): `POST supplies` with a Branch, `name`,
   `initialQuantity`, and `lowStockThreshold` creates one; `GET
   supplies?branchId=…` pages that Branch's active Supplies (`page`,
   `pageSize`, and `status=active|archived|all`) with `lowStock` set when the
   quantity is at or below the threshold and the Branch's `lowStockCount` on
   every page. `PUT supplies/{id}`
   changes only the name and threshold; the stock never changes by editing.
   A second active Supply with the same name at that Branch answers
   `409 supply_name_taken`. `POST supplies/{id}/archive` hides it from the
   list and blocks further movements (`409 supply_archived`).
2. **Withdrawals and Restocks**: `POST supplies/{id}/withdrawals` with
   `{"quantity": 3}` takes units out and returns the new `quantityOnHand`;
   asking for more than is on hand answers `409 insufficient_stock` and
   changes nothing. `POST supplies/{id}/restocks` puts units back in.
   `GET withdrawals?branchId=…&month=2026-09` lists the month's Withdrawals,
   newest first, with the units per Supply in `totals` (the consumption
   report).
3. **Payroll** (Nómina): `POST salary-payments` with `staffMemberId`,
   `amountCentavos` (Bs 3 500 is `350000`), and `paidOn` (a Bolivia date, not
   in the future, otherwise `400 date_in_future`). `PUT salary-payments/{id}`
   corrects it; `GET salary-payments?staffMemberId=…&from=…&to=…` lists them.
4. **Expenses** (Gastos): `POST expense-categories` with a `name`; `DELETE
   expense-categories/{id}` works only while no Expense uses it
   (`409 expense_category_in_use`). `POST expenses` with a Branch, category,
   `amountCentavos`, and `incurredOn`; `PUT expenses/{id}` corrects the
   category, amount, or date (never the Branch); `GET expenses?branchId=…`
   lists them, eliminated ones included with `voidedAt`, `voidedByName`, and
   `voidReason`. `POST expenses/{id}/void` with an optional `reason` (1–300
   characters) eliminates one (FIX-069, Test 163): `409 expense_voided` the
   second time, and a `PUT` on it answers the same.
5. **Report**: `GET reports/expenses?from=…&until=…` (the same instants as
   `reports/income`) totals Expenses by category and by month plus every
   Salary Payment. Add `&branchId=…` and only that Branch's Expenses count:
   Salary Payments are studio-wide and appear only in the all-Branches view.

Recording or correcting a Salary Payment or Expense writes an audit record
(`salary_payment.*`, `expense.*`).

## Test 23: open the admin web shell in a browser

The admin web is a website, not one of the mobile apps. Start its development
server:

```sh
pnpm dev:admin
```

Open [http://localhost:5173](http://localhost:5173) in any browser (the tab is
titled after the page, "Horario · Emma", and loads Lora and Work Sans from
Google Fonts; before you sign in it reads "Iniciar sesión · Emma"). While
it loads, the page shows only the Emma logo on the cream background
(Test 66).
Every page now needs a signed-in Administrator, so start the backend
(Test 2) and log in first as Test 24 describes; `/api/v1` is proxied to
`http://127.0.0.1:3100` like the Vercel origin will do.

To try the built app instead of the development server (what a deployment
serves), build it and start the preview server on port 4173 with the same
proxy; the backend must then also trust that origin:

```sh
pnpm --filter @pilates/admin-web build
pnpm --filter @pilates/admin-web preview
```

```sh
DATABASE_URL="postgresql://$USER@localhost:5433/pilates_dev_sim" ADMIN_WEB_TRUSTED_ORIGINS="http://localhost:5173,http://localhost:4173" pnpm dev:backend
```

The built app is split by page: the shell, the Login pages, and the session
check load first, and each page's code arrives the first time you open it
(or as soon as you point at its rail destination or tab). In the browser's developer
tools (Network) you can see one small `*-route-*.js` file per page.

1. **The rail.** On a desktop-width window the session opens on **Inicio**
   («Buenos días, Paola», the day and the Branch). Inicio (WEB-043, laid
   out as FIX-084's «Pendientes primero», Test 178) opens with **Por
   resolver**: one white list, a row per waiting thing (salaries to approve
   first, then transfers to review, freezes to decide, clients to contact,
   new comments, low stock), each with **Revisar** opening its tab, or «Todo
   al día: nada espera tu respuesta.». Below it two quiet cards, **Hoy**
   (classes · bookings · occupancy, each of today's classes, **Ver
   horario**) and **Cobrado hoy** for the whole studio (Efectivo, QR, how
   many wait for review, **Ver pagos**), then **Recomendaciones** grouped by
   person. Carolina sees **Clientas** (active, new this month, renewal)
   instead of Cobrado hoy and the freezes, contacts, comments and low-stock
   rows, never transfers or salaries (ADR-0108). At 420 px the cards stack in one column. On the left, a narrow
   Lino rail carries the brand mark «E» and nine destinations, each an icon
   over its name: **Inicio, Horario, Clientas, Promociones, Comentarios,
   Dinero, Estudio, Informes, Ajustes** (follow-up 232). The current one is
   a Rosa profundo pill. A destination with something waiting shows a count
   on its icon: Clientas the people to contact, Dinero the transfers to
   review, Estudio the selected Branch's low-stock Supplies. There is no
   "Descuentos" and no "Créditos" (`/promociones/creditos` shows «Página no
   encontrada»).
2. **Tabs.** Click **Dinero**: the address becomes `/dinero/pagos` and the
   page has its title (Lora) with its actions on the right, then the tabs
   **Pagos · Caja · Sueldos · Gastos**, the current one underlined.
   **Sueldos** has a second row of views (**Personal · Pagados**, «Personal» replacing «Por aprobar» since Test 213 L: every
   statement of the month, the Coordinator's included, then the payments
   made), Gastos has **Editar categorías** opening the categories in a
   panel, and Estudio › **Insumos** has **Stock · Movimientos**.
   The other destinations: Horario (Clases · Nutrición), Clientas (Todas ·
   Para contactar · Congelamientos), Promociones (Carrusel ·
   Clases de campaña · Referidos · Contactos), Estudio (Personal · Insumos
   · Equipos), Informes (El mes · Dinero · Simulador; El mes ends with
   «Recomendaciones del mes») and Ajustes (Tipos de clase · Planes ·
   Sucursales · Reglas del estudio · QR del estudio, the last for the
   Administrator only, Test 128). Fundadoras is no longer a tab: it is
   the **Fundadora** chip on Clientas › Todas (WEB-040, Test 26).
   Every page is on v2 (follow-up 233): Lino cards and tables with no
   border or shadow on Marfil, Rosa tinte secondary buttons, text buttons
   without underline, and notices as a Lino line with a Palo de rosa bar.
3. **Old addresses.** Every address of the old sidebar still works and
   lands on its new page with its filters: `/back-office/gastos?page=2`
   opens `/dinero/gastos?page=2…`, `/ajustes/planes` opens
   `/ajustes/planes`, `/reporte` opens `/informes/dinero`,
   `/clientas/fundadoras` and `/back-office/fundadoras` open
   `/clientas?filter=founder` with the **Fundadora** chip on, and
   `/reglas-del-estudio` opens `/ajustes/reglas-del-estudio` (no longer in
   the account menu).
4. **Top bar and search.** The top bar shows «Emma Pilates Studio», the
   search field «Buscar una clienta» (Ctrl K focuses it; since FIX-091 it
   finds only Clientas, Test 185 W9), the Branch cell and Paola with
   «Administración».
   Type `caja`: the list offers **Dinero · Caja** and **Buscar «caja» en
   Clientas**; the arrow keys move between them and Enter opens the
   highlighted one. Type a name such as `Lucía` and press Enter: Clientas ›
   Todas opens with that search. Esc closes the list.
5. **Branch cell.** On a Branch page (Inicio, Horario, Caja, Gastos,
   Insumos, Equipos) the top bar shows **Sucursal Centro**. Click it: a
   popover lists Centro, Equipetrol, and Urubó with their addresses, marks
   the current one with a check, and ends with **Gestionar sucursales**
   (opens Ajustes › Sucursales). Choosing Urubó closes the popover, the cell
   reads **Sucursal Urubó**, and you stay on the same page. Esc or a click
   outside closes it. It works from the keyboard too: open it with Enter,
   the current Branch has focus, the arrow keys (and Home/End) move between
   Branches, and Enter chooses. On a studio-wide page (Clientas,
   Promociones, Comentarios, Pagos, Sueldos, Personal, Informes except
   Dinero, and Ajustes) the cell reads **Todo el estudio** instead and
   cannot be opened; the Branch you chose is still there on the next Branch
   page. The choice also survives a full reload and a typed address
   (finding 121): with Urubó chosen, reload **Dinero › Caja** or type
   `/horario` in the address bar and the cell still reads **Sucursal
   Urubó**. The browser remembers it per account, so another person signing
   in here gets their own last Branch (Centro if they never chose one); if
   the remembered Branch was archived the cell falls back to the first
   active one, and a browser that blocks site data still lets you switch (it
   just forgets on reload). On Informes ›
   **Dinero** the cell is replaced by "El reporte usa su
   propio filtro de sucursal" (Test 30). Press Tab on a fresh page and the
   first thing focused is a **Saltar al contenido** link that jumps past
   the rail; after any navigation focus lands on the new page's content.
6. **Narrow browser.** Make the window narrower than 1024 px (or open the
   address on a phone). The rail disappears behind the **Abrir menú** button
   in the top bar (with «Emma Pilates Studio», a search button and the
   avatar). It opens a Lino drawer with the nine destinations and their
   counts, which closes after you pick one or with **Cerrar menú**. The
   Branch cell sits above the tabs and opens as a sheet from the bottom.
7. **The account menu.** Click Paola: the menu has only **Cambiar
   contraseña** and **Cerrar sesión** (Test 24).
8. **Unknown address.** Open `http://localhost:5173/no-existe`: "Página no
   encontrada" with **Volver al inicio**. A list address with a bad page,
   such as `/promociones/referidos?page=abc&pageSize=500`, is accepted and
   treated as page 1 of 20.

Later tests written before follow-up 232 say «sidebar»: read it as the rail
and the destination's tabs; their old addresses redirect to the new ones.
The account cell on the right shows the signed-in Administrator; Test 24
walks through its menu. Press `Ctrl+C` in the Terminal to stop the server.

## Test 24: log in to the admin web

The admin web keeps its Authentication Session in a browser cookie that page
scripts cannot read, and only an Administrator may sign in. Use a browser on
your computer (any modern one; Safari may refuse the local `Secure` cookie on
`http://localhost`, so prefer Chrome or Firefox for this test).

Start the backend against the local simulator database and load the fixtures
(Test 2 and Test 5 A), then start the admin web in a second Terminal:

```sh
DATABASE_URL="postgresql://$USER@localhost:5433/pilates_dev_sim" pnpm --filter @pilates/backend db:fixtures
DATABASE_URL="postgresql://$USER@localhost:5433/pilates_dev_sim" pnpm dev:backend
pnpm dev:admin
```

1. **Signed out.** Open
   [http://localhost:5173/ajustes/planes](http://localhost:5173/ajustes/planes).
   You land on Login (WEB-044, Test 131: the studio's logo on a pale rose
   panel, then **Inicia sesión**, **Correo electrónico**, **Contraseña**,
   **Iniciar sesión**, **¿Olvidaste tu contraseña?**) with no sidebar, and
   the address remembers `redirect=/ajustes/planes…`.
2. **Neutral rejection.** Log in as `camila.rojas@example.com` with the fixture
   password `emma-local-2026`. She is an Assistant, so the card says "El correo
   o la contraseña no son correctos.", exactly as for a wrong password or an
   unknown email, and keeps what you typed.
3. **Log in.** Log in as `paola.mendoza@example.com` / `emma-local-2026`. You
   return to **Planes**. Reload the page: you stay signed in (the session is
   restored at startup). In the browser's developer tools (Application →
   Cookies) the `__Host-emma-admin-session` cookie is HttpOnly, Secure,
   SameSite Lax, has no Domain (host-only), and expires in 12 hours;
   `__Host-emma-admin-client` is the random browser identifier used only for
   throttling.
4. **User menu.** Click **Paola Mendoza** in the top bar: her name, email,
   "Administración", **Cambiar contraseña**, and **Cerrar sesión** (in red
   text). **Cambiar contraseña** opens the 408 px side panel ("Tu sesión
   seguirá abierta en este navegador."). **Guardar contraseña** stays disabled
   until all three fields are filled and the two new ones match; a wrong
   current password is marked on its field. If you do change it, every other
   session of the Account (the Staff app, for example) is signed out, and you
   must use the new password next time; run the fixtures command again to
   restore `emma-local-2026`.
6. **Show the password** (WEB-022, design follow-up 92). Every password
   field (**Contraseña** on the Login card, the three fields of **Cambiar
   contraseña**, and both fields of the emailed **Crear contraseña** page)
   starts hidden, with an eye inside its right end. Click the eye: the typed
   text appears, the icon gets a slash, and its label becomes **Ocultar
   contraseña**. The value and the caret stay where they were, and the focus
   stays in the field. Click again to hide it. Each field toggles on its own.
   With the keyboard, **Tab** from a field reaches its eye (focus ring) and
   **Space** or **Enter** toggles it without submitting. Logging in works
   the same with the password shown.
7. **Log out.** Open the menu, choose **Cerrar sesión**: it first asks
   "¿Cerrar sesión?" with **Cancelar**, which has focus (press Enter to keep
   your session). Confirm, and you are back on Login;
   the session cookie is gone and going back to a page asks you to log in.
   A session that ended behind the browser's back (log out from a second
   tab, or `DELETE /api/v1/admin-web/authentication-sessions/current` with
   the cookie jar) sends the next click to Login with "Tu sesión terminó.
   Vuelve a iniciar sesión." and brings you back to that page after Login;
   with the cookie gone, `GET /api/v1/admin-web/authentication-sessions/current`
   answers `401 authentication_required`.
8. **Throttling.** On Login, submit a made-up email such as
   `nobody.admin-login@example.com` with any password six times. The seventh
   try shows "Demasiados intentos. Intenta de nuevo en un momento." in a
   neutral box with a clock (not red text, since WEB-044), a countdown from
   the server ("Podrás intentarlo en 0:30" at first) and a disabled button.
9. **Recovery.** **¿Olvidaste tu contraseña?** opens **Recuperar contraseña**.
   Any email gives the same "Revisa tu correo" state ("El enlace vence en 30
   minutos.") whether or not it belongs to an Account. Once the device or
   network budget is full (Test 5 G), a note with a clock above the field
   reads "Demasiadas solicitudes. Intenta de nuevo en un momento; si ya
   recibiste un enlace, sigue sirviendo." with "Podrás pedirlo en m:ss." and
   **Enviar enlace** stays disabled.
10. **Links.** Open
    [http://localhost:5173/crear-contrasena?token=not-a-real-link-secret](http://localhost:5173/crear-contrasena?token=not-a-real-link-secret):
    "Este enlace no es válido". With the worker running, real links are in
    `apps/backend/.data/email-capture/` (Test 34): paste a captured activation
    or recovery link's `token` after `?token=` to see the form, or a used or
    superseded one for "Este enlace ya no es válido". An activation link whose
    invitation the 30-day cleanup removed (to fake one locally, set that
    pending Account's `pending_expires_at` to the past in `pilates_dev_sim`)
    shows "Esta invitación ya no está activa" with **Volver a iniciar
    sesión**. Finish each kind once: an activation link (a Staff Member
    invited in Test 26) saves the password through
    `POST /api/v1/account-activations` and returns to Login with "Tu cuenta
    está activa. Inicia sesión con tu nueva contraseña." and no session; a
    recovery link (step 9, for Paola) goes through
    `POST /api/v1/admin-web/password-recoveries` and lands on Horario
    signed in, her other sessions revoked. Either token answers `expired` a
    second time and the page shows the used-link state.
11. **Narrow browser.** At a phone width the top bar keeps only the avatar, the
   menu opens from the bottom, and **Cambiar contraseña** fills the screen.

A request that changes something with the session cookie from any other site
is refused with `403 untrusted_origin`; you can see it with curl after logging
in with the same command-line cookie jar (`curl -c jar -H "Origin:
http://localhost:5173" …` to log in, then `curl -b jar -X DELETE -H "Origin:
https://attacker.example" http://localhost:5173/api/v1/admin-web/authentication-sessions/current`).

## Test 25: run the schedule and the catalog in the admin web

Start the backend on `pilates_dev_sim` after loading the fixtures and start
the admin web, exactly as Test 24 describes, and log in as
`paola.mendoza@example.com` / `emma-local-2026`. Every time and date below is
Bolivia time, whatever time zone your computer uses.

1. **Horario.** The landing page shows the selected Branch's week: seven day
   columns, a time axis, and one block per Session with the Class Type, the
   start and end time, the Trainer, and the booked seats ("0/12"); a full
   Session reads "Llena · 3 en espera". On a 1024 px laptop the Class Type
   sits on its own line and reads in full ("Reformer Pilates", never
   "Refo…"), the time on the next, and the seats on a third (Test 75). The subtitle counts the week's
   Sessions ("Sucursal Centro · sala única · 10 sesiones esta semana"). The
   arrows and **Hoy** move between weeks and the address remembers the week
   (`/?week=2026-09-28`). Choosing another Branch in the top bar redraws the
   grid for it without leaving the page: "Cargando el horario…" first, then
   that Branch's Sessions, never the previous Branch's under the new name.
2. **Nueva sesión.** **+ Nueva sesión** opens the 408 px side panel, and
   focus lands on **Una sola vez** (UX-018). **Una sola
   vez** asks for Tipo de clase, Entrenadora (only Trainers assigned to the
   Branch), Fecha, Hora, **Duración** (60 minutes to start, 5 to 240, with a
   fixed "min" inside the box), and Capacidad (filled from the Class Type).
   Fecha and Hora are typed, not the browser's calendar: `21102026` shows
   `21/10/2026` and `0900` shows `09:00`, on an English computer too (Test 111).
   A Class Type has no duration (WEB-027): every Session chooses its own, so
   a one-off Saturday 18:00 Mat Pilates of 75 minutes shows 18:00 – 19:15 on
   the grid. **Cada semana** swaps Fecha and Hora for **Días y horas** and
   **Vigente desde**: one row per day, each with its Día, its Hora, and its
   own Duración box (60 to start). **Agregar día** adds a row for the next
   day at the last row's time and minutes (up to seven); the × button removes a row (there is none while only one row is
   left). For example Martes 06:00, Jueves 06:00, and Sábado 08:00 from next
   Monday: **Guardar** creates the three weekly schedules together and the
   page says "3 series semanales creadas: 12 sesiones en los próximos 30
   días." (one row keeps "Serie semanal creada: …"). Two rows on the same day
   and time are refused before anything is sent ("Ya está el jueves a las
   06:00." under the second row, both of its fields in red), and so is a row
   that starts inside another row's own duration ("Se cruza con …"): Lunes
   07:00 for 120 minutes and Lunes 08:00 clash, Lunes 07:00 for 45 and
   Lunes 08:00 do not. Nothing is
   saved if the Trainer or Class Type is refused. Each row is its own weekly
   schedule afterwards: click one of its Sessions and the **Serie semanal**
   tab (FIX-091, Test 185 W1; formerly **Esta y las futuras**) shows only
   that day and time. **Guardar** with empty fields marks each one;
   a Session that overlaps another says "Se cruza con otra sesión…".
   **From an empty slot** (desktop width only): point at an empty hour of a
   day column, for example Friday at 10:00. It shows a pale fill, a dashed
   rose border, and "+ 10:00"; click it and **Nueva sesión** opens with
   **Una sola vez**, that Fecha, and Hora `10:00` already filled in, in the
   Branch from the top bar, and every other field empty as with the button.
   Every field can still be changed; **Cada semana** starts on that weekday
   with **Vigente desde** on that date. An hour a Session covers completely
   has no slot, and a block still opens **Editar sesión**. With the keyboard,
   **Tab** from a block moves to the next empty hour of that day (the dashed
   border and a dark focus ring) and **Enter** opens the panel. A slot on a
   past day opens the form too, and **Guardar** says "Elige una fecha desde
   hoy." under Fecha. At a phone width the day list has no slots: only
   **+ Nueva sesión** creates there.
3. **Editar sesión.** Click a block. The panel names the day, time, and
   "N de M lugares reservados" (plus "N en lista de espera"). A Session a
   weekly schedule generated offers **Solo esta sesión** (change its Trainer,
   date, time, Duración, or capacity; Duración starts at the Session's own
   minutes, and a new start keeps them unless you change them; capacity
   cannot go below the booked seats) or
   **Esta y las futuras**, since FIX-091 the **Serie semanal** tab (change the weekly schedule from a **Vigente desde**
   date, with the series' own Duración: unbooked Sessions move, booked ones
   stay, and the page says how many of each). **Terminar la serie** stops the schedule from a date after asking.
   **Vigente hasta (opcional)** and **Pausar la serie** (BKM-018) are Test 129.
   **Who booked (WEB-039).** Above the form the panel lists **Reservaron
   (N)** with each Client's name ("Nadie reservó todavía." when empty; a
   recorded Attendance adds "Asistió" or "No vino") and, when someone waits,
   **Lista de espera (N)** numbered in queue order with "Entra sola si se
   libera un lugar". Names only: no plan and no amount. **Reservar a una
   clienta** (or **Agregar a la lista de espera** on a full class) turns the
   panel into the booking view: type two letters of a name, email, or phone
   in **Buscar clienta**; a Client with no active plan shows "Sin plan
   activo" and cannot be picked. **Elegir**, then **Confirmar la reserva**
   (or **Agregar a la lista**, after "La clase está llena: la clienta entra
   a la lista de espera en el puesto N.") books her as Paola, and the panel
   returns to the class saying "Mariana Peña quedó reservada." (or "… quedó
   en la lista de espera.") with her name in the list. A refusal stays on
   the confirmation with the reason by its code: for example "… ya usó sus
   clases de esta semana.", "… no tiene un plan activo con clases para esta
   fecha.", or "… ya está reservada en esta clase.". The booking goes
   through the admin web's own session cookie (FIX-058, walkthrough finding
   77): signed in as Paola, `POST /api/v1/sessions/{sessionId}/bookings`
   and `…/waitlist-entries` answer `201`, and the Client sees the class in
   Mis reservas in the Client app. A request the API answers `401` while
   your session is still open shows "No pudimos reservar. Inténtalo de
   nuevo." on the confirmation and keeps you on Horario; only a session
   that really ended goes to Login with "Tu sesión terminó.". **Volver a la clase**
   goes back without booking. A class that has started shows "Clase pasada:
   solo lectura." with its list and no booking button or form. Signed in as
   `carolina.rivas@example.com`, the Coordinator sees and books the same way.
4. **Cancelar sesión.** Every Session that has not started offers it
   (FIX-027). A Session below the Studio Rules' minimum also says "Si no llega
   a 2 reservas, el sistema la cancela sola 3 h antes de empezar." (both
   numbers come from Reglas del estudio). An empty Session asks "No tiene
   reservas. Se cancela y desaparece de la app." and then says "Sesión
   cancelada.". A booked one says every Booking is refunded even inside the
   2 h 30 window and that the waitlist is notified; afterwards the Session
   disappears from the grid and the page says "Sesión cancelada: N reservas
   reembolsadas y avisos enviados.". To try that, book a Session first as a
   Client (Test 10 or the Staff app, Test 11).
5. **Sucursales, Tipos de clase, Planes.** Each is a dense table with
   pagination and one filter in the address (`?status=archived`,
   `?visibility=hidden`). **+ Nueva …** and a row open the side panel. A new
   Branch asks for **Nombre** and **Dirección** under "Aparecerá en el
   selector de sucursal al guardarla."; an existing one explains that it
   already appears in the top bar and in every Back Office record that
   depends on it, so renaming moves nothing, and its **Archivar sucursal**
   dialog says it leaves the selector, receives no new Sessions, and keeps
   its history. Plans
   show prices as `Bs 1.050,00`, last 30, 60, or 90 days (**Vigencia**), may
   carry a **Tope semanal** of 3 or 4 only when they last 60 or 90 days, and
   always carry a class count (Test 81); **Ocultar en la app** hides one from
   the Client catalog.
   A Class Type needs a description, and a taken name is marked on its field.
   Tipos de clase has no Duración column and its form no Duración field: the
   length of a class is chosen in Horario. Both apps' Session detail shows
   the Session's own minutes («90 minutos» for an 18:00 – 19:30 class), on
   the Client's 04 and the Assistant's S08 alike.
   **Archivar sucursal** / **Archivar tipo de clase** ask first; Centro is
   refused ("No puedes archivarla: tiene sesiones programadas…") because it
   has upcoming Sessions.
6. **Narrow browser.** At a phone width the week becomes day tabs with one
   day's Sessions, tables become one card per row, and every panel fills the
   screen.

Fecha, Hora, and Vigente desde are the studio's own fields (Test 111): they
show `dd/mm/aaaa` and `09:00`, never the browser's `mm/dd/yyyy` or `09:00 AM`.
The changes you make stay
in `pilates_dev_sim`; run the fixtures command again to restore the fixture
Accounts and catalog (it does not remove Sessions or schedules you created).

## Test 26: look up Clients and manage Staff Members in the admin web

Start the backend on `pilates_dev_sim` after loading the fixtures and start
the admin web, exactly as Test 24 describes, and log in as
`paola.mendoza@example.com` / `emma-local-2026`.

1. **Clientes.** **Clientas › Todas** lists every Client of the studio,
   read-only: no **+ Nuevo** button, because accounts are born in the Staff app
   or by registration. The subtitle counts them in the feminine ("6 clientas ·
   5 con plan activo · 2 fundadoras") and the footer says "Mostrando 6 de 6
   clientas". The columns are **Clienta** (with «Fundadora n.º N» under a
   founder's name), **Contacto**, **Plan** (or **Vencido** when the last
   Plan expired, or **Sin plan** when she never bought one), **Le quedan**
   ("9 de 16", «—» without an active Plan), **Vence** (the Plan's last day
   as `dd/mm/aaaa`, «Venció el dd/mm/aaaa» for an expired one, «—» if she
   never bought one), **Invitada por** (the Client or Trainer whose code she
   used, «—» otherwise) and **Estado**: **Activo**, **Expirado** (had a Plan
   before), or **Sin plan** (never bought one). The top bar says «Todo el
   estudio».

   **Chips (WEB-040).** Under the search, the chips **Todas · Con plan ·
   Sin plan · Expirado · Fundadora**, one at a time, **Todas** on at first.
   Each chip narrows the table, goes back to page 1, and stays in the
   address (`?filter=active`, `none`, `expired`, `founder`; **Todas**
   removes it); it combines with the search. Under **Fundadora**, Paola also
   reads «n de 40 lugares de fundadora otorgados» (the old Fundadoras
   page's count, reserved places included); a lost place no longer counts
   as a Fundadora. The list is
   `GET /api/v1/administrator/clients?filter=founder&q=…`; an unknown chip
   answers `400 invalid_request`.
2. **Search.** Type in **Buscar por nombre, correo o teléfono**: after a
   moment the address gains `?q=…` and the table shows the matches. Accents
   and capitals do not matter ("guzman" finds Sofía Guzmán). A search that
   matches no one keeps the table header and says "No se encontró ninguna
   clienta.", "Revisa cómo escribiste el nombre o el teléfono.", and where
   accounts come from, with "Mostrando 0 de 6 clientas" and both page buttons
   disabled.
3. **Detalle de cliente.** Click a Client: the side panel (the whole screen on
   a phone) opens with focus on her name (UX-018) and shows "Cliente desde dd/mm/aaaa", the contact, the Plan with its
   dates and remaining classes ("5 de 8"), how many Clients she referred, and
   her referral code; there is no Crédito block (PAY-005). Without an active Plan the
   block reads "Sin plan activo", plus "Último plan vencido el dd/mm/aaaa." if
   she had one. A Client invited from the Staff app who has not created her
   password yet shows **Pendiente de activación** as a pink aviso with a
   clock: «Todavía no abrió el enlace del correo para crear su contraseña.»,
   «El enlace vence el jue 5 mar.» («venció» once it lapsed), and the link
   **Reenviar enlace**, the same resend as the Staff app (Test 11 E). Click
   it: «Enviamos un nuevo enlace de activación.» appears in the aviso, the
   date becomes 7 days from now, and a new email lands in
   `apps/backend/.data/email-capture/`. Click again at once: a clock notice
   «Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue
   sirviendo.» with «Podrás reenviarlo en m:ss.» replaces the result and the
   link stays disabled until the wait ends (too many emails from your own
   Account show «Enviaste muchos correos…» with «Podrás enviarlo en…»). If
   she activated in the meantime the aviso says «Ya activó su cuenta o la
   invitación ya no existe; vuelve a abrir la ficha.». If her invitation
   cannot be read (the API is down), the aviso says «No pudimos comprobar su
   enlace de activación.» with **Reintentar**. A Client who registered
   herself and has not verified her email shows the aviso without the link
   (its password sentence does not fit her yet; the Staff app's
   verification offer is not on the web). The reads are `GET
   /api/v1/assistant/client-invitations/{clientId}` and `POST
   …/{clientId}/resends` (`429 email_throttled` or `staff_email_throttled`
   with `Retry-After`, `404 client_invitation_not_found`). Nothing else
   here is editable;
   the only action is «Cerrar cuenta» in the footer (Test 35), which a
   deactivated account does not offer. The list is
   `GET /api/v1/administrator/clients?q=…&page=…&pageSize=…` and the panel
   `GET …/clients/{clientId}` (`404 client_not_found` for a closed or
   unknown one).

   **The Client file's tabs (WEB-040).** Under her name the file has the
   tabs **Resumen · Reservas · Pagos · Evaluaciones**, on **Resumen** (the
   summary above, with its footer actions) at every opening. Each other tab
   loads its list only when opened, with its own loading line and empty
   line:
   - **Reservas**: «Próximas», her booked classes as «dd/mm/aaaa · hh:mm ·
     Entrenadora · Sucursal» with **En espera** on a waitlist entry («No
     tiene clases reservadas.» when none), then «Historial», the classes she
     took («Todavía no tomó ninguna clase.»). Booking her into a class is
     done from Horario (Test 25).
   - **Pagos** (Paola only): her latest sales with the date, **Efectivo** or
     **Transferencia**, the amount («Bs 502,00») and **Pendiente**,
     **Confirmado**, **Rechazado** or **Anulado**, then **Ver en Dinero**,
     which opens Dinero › Pagos searching her name. The list is
     `GET /api/v1/administrator/payments?clientId=…` (still `403` for the
     Coordinator).
   - **Evaluaciones**: «Primera evaluación» or «Seguimiento» with the
     date, the Nutritionist and the Branch, **Próxima** or **Hecha**, newest
     first. The list is `GET /api/v1/administrator/evaluations?clientId=…`
     with no `from`/`until`; without `clientId`, both stay required
     (`400 invalid_request`).
   At 420 px the file fills the screen with the same tabs, which scroll
   sideways if they do not fit.
4. **Personal.** Back Office → **Personal** lists every Staff Member with the
   Role as a plain label (Entrenadora, Asistente, Administración, Nutricionista;
the same four names as the Staff app and the user menu, UX-005),
   the contact, the Branches ("Todas" for an Administrator), and **Activo**,
   **Pendiente**, or **Desactivado**. The **Rol** filter shows one Role at a
   time and stays in the address (`?role=trainer`).
5. **Nuevo miembro.** **+ Nuevo miembro** opens the 408 px panel: Nombre,
   Correo electrónico ("Le enviaremos un enlace de activación a este correo.
   Vence en 7 días."), **Celular** (required, with the country prefix of
   Test 132 E and "La recepción lo usa para escribirle por WhatsApp."), the Roles, and
   the Branches as chips. Choosing **Administración** replaces the chips with
   "Todas las sucursales (implícito por el rol)". **Guardar** with empty fields
   marks each one; an email of another Staff Member is marked on its field,
   and a Client's email says "Este correo pertenece a una cuenta de clienta. No
   se creó ni se cambió nada; usa otro correo.". Saving closes the panel and
   says "Invitación enviada a …: tiene 7 días para activar su cuenta."; there
   is never a temporary password. The email of a member still pending reopens
   that invitation instead (a new link, Role and Branches unchanged) and the
   page says "… ya tenía una invitación pendiente. La abrimos y enviamos un
   enlace nuevo; su rol y sus sucursales no cambiaron." (within a minute of
   the last email it answers "Ya enviamos un correo a esa dirección hace
   poco…" instead).
6. **Editar miembro.** Click a Staff Member. Since FIX-038 (decision
   §20.22) the panel opens with her photo (Test 135 B), then **Nombre** and
   **Celular** (FIX-037's field with the flag prefix) are fields for every other
   member, active or pending: correct the name, type `70000001` for a member
   without a phone (Camila Rojas), and **Guardar**: the list shows the new name
   and `🇧🇴 +591 70000001`, and the page says "Guardamos los cambios de <new
   name>.". The phone follows Test 197's rule (`12345` shows "Ese número
   no parece un celular de Bolivia." and nothing is
   sent), a stored phone from before the rule (`+54 9 11 5555 0000`) can stay
   as it is while you change something else (it is never rewritten unless
   you edit it), and clearing a stored phone refuses the save with "Escribe
   tu celular. Lo necesitamos para escribirte por WhatsApp.". When the name or
   phone saves but a Role or Branch change after it is refused, the panel
   says "Guardamos el nombre y el teléfono, pero no el resto." before the
   reason. Each change writes a `staff_member.contact_changed` audit record
   with the old and new values (`PUT
   /api/v1/administrator/staff-members/{id}/contact`, Administrator only: a
   Coordinator gets 403). An active member's login email is a read-only row
   between the two fields (a confirmed change for staff is FIX-039). Change
   the Role or the Branches and **Guardar**: the page says
   "Guardamos los cambios de …". The chips list the active Branches; a
   member still assigned to a Branch archived since shows only the active
   ones, and saving sends only those (the archived assignment is dropped
   rather than refused). A Trainer who still leads upcoming Sessions
   (Emma Vargas) keeps her Branch and the panel explains to swap her in
   Horario first. A pending member shows **Pendiente de activación** between
   the Nombre and Celular fields (there is no separate Correo row), in a pale
   card with a thin beige border: the address with **Cambiar correo** at the
   end of the same line (Nuevo correo, "Los enlaces enviados a … dejarán de
   funcionar; enviaremos uno nuevo de 7 días.", then **Guardar correo** and
   **Cancelar** side by side at the bottom of the card), when the link
   expires, "Si no activa su cuenta en 30 días desde el último envío o
   cambio, la invitación se elimina. Es distinto de los 7 días de cada
   enlace.", and a full-width white **Reenviar enlace** (greyed text and
   border while it waits); a second email within a minute shows,
   after a clock icon at the top of the panel above the Nombre field, "Ya
   enviamos un correo a esa dirección hace poco. El enlace vigente sigue
   sirviendo." and "Podrás reenviarlo en 0:59." from the server's wait, with
   **Reenviar enlace** disabled. Its
   footer offers **Cancelar invitación** ("¿Cancelar la invitación de …?"):
   the links stop working, the email is freed, and the member leaves Personal
   (marked removed, never deleted). An active member's footer offers
   **Desactivar cuenta** instead, which asks first and then signs the person
   out everywhere. Your own account and a deactivated one open read-only.
7. **Horario follows.** After a Staff change, **+ Nueva sesión** in Horario
   offers the updated list of Trainers for the selected Branch.

Every change stays in `pilates_dev_sim`; the fixtures command restores the
fixture Accounts but does not delete Staff Members you created. With the
worker running, the activation email lands in the local capture (Test 34):
paste its `token` into the admin web's link page (Test 24, step 10) to activate
the new person. Cancelled invitations and removed members stay as rows marked
removed.

## Test 27: review transfer Payments in the admin web

Start the backend on `pilates_dev_sim` after loading the fixtures, start the
worker next to it (receipt uploads are verified by the worker), and start the
admin web, as Tests 10 and 24 describe. Raise a transfer with a receipt as
`mariana@example.com` from the Client app (Test 10B) or through Swagger (Test
7, "Buying a Plan through Swagger"). Then log in to the admin web as
`paola.mendoza@example.com` / `emma-local-2026`.

1. **The badge.** The rail shows the number of transfers waiting on
   **Dinero** on every page, and the Dinero tabs show it on **Pagos**; with
   nothing waiting there is no number.
2. **Pagos.** Back Office → **Pagos** lists the studio's transfers and, since
   PAY-007, its cash sales,
   not only one Branch's (the Branch selector says this page is not filtered
   by Branch). There is no **+ Nuevo** button: Clients raise Payments from the
   app. The subtitle reads "Todo el estudio · 1 transferencia esperando
   revisión". The **Estado** filter starts on **Pendiente**, oldest first;
   **Todos**, **Confirmado**, and **Rechazado** stay in the address
   (`?status=all`; the page reads
   `GET /api/v1/administrator/payments?status=…&q=…&page=…&pageSize=…`,
   while the Staff app's list is `…/payments/pending`, Test 7). Each row
   shows the Client, **Tipo** (**Plan** or **Evaluación**), the Plan, the amount she
   transferred as `Bs 560,00` on the right (never a Credit line, even on a
   Payment from before PAY-005), the decision date in Bolivia time once the
   sale is decided and the submission date while it is pending
   (`23/09/2026 · 22:51`), and **Pendiente**, **Confirmado**, or **Rechazado**.
   A **Método** column says **Transferencia** or **Efectivo**; Credit-only
   Payments never appear. **Buscar por cliente** finds a name without accents
   or capitals ("mariana").
3. **Only pending rows open.** A **Confirmado** or **Rechazado** row does
   nothing; the row is the whole record.
4. **Revisar pago.** Click a pending Client: the side panel (the whole screen
   on a phone) shows the Client and Plan, **Monto a verificar**, the date,
   **Transferencia**,
   and the receipt image read straight from the API (never cached). A paid
   Evaluation uses the same panel: its receipt lives on the Payment, and
   confirming or rejecting it does not activate a Plan. **Ver en
   grande** (or a click on the image) opens it above everything; Esc, the ✕,
   or a click outside returns to the panel as it was.
5. **Confirmar pago** asks first ("¿Confirmar el pago de Mariana Peña?"); after
   confirming, the panel closes, the page says "Pago de Mariana Peña
   confirmado: su plan Paquete de 8 clases empieza hoy.", the badge drops, and
   Clientes shows her new Plan.
6. **Rechazar** replaces the buttons with **Motivo del rechazo** ("La clienta
   verá este mensaje para corregir y volver a enviar."), which has focus so
   you can type at once; **Confirmar rechazo**
   stays disabled until you type a reason, refuses more than 300 characters,
   and **Cancelar** goes back. After rejecting, the page says "Pago de Mariana Peña
   rechazado: le avisamos el motivo." and she can send a new receipt.
7. **Someone else first.** Open a pending Payment, decide it from the Staff app
   (Test 10C) or Swagger, then press **Confirmar pago** in the browser: the
   panel says "Otra persona ya decidió este pago." with the new state (and the
   reason of a rejection) and offers no buttons.

8. **Factura** (PAY-007, follow-up 147; since FIX-044, Test 136). Choose
   **Estado: Todos**. The **Factura** column shows the NIT or CI with the name
   under it, or "Sin factura" (Valeria's fixture cash sale). A **Confirmado**
   row with invoice data shows **Por emitir**, and its **⋯** menu (FIX-091)
   offers **Subir factura**, which opens the payment's panel; an uploaded one shows **Emitida** "por <name> ·
   dd/mm/aaaa". «Marcar emitida» and «Deshacer» are gone. The **Factura**
   filter's **Factura por subir** (`?invoice=unissued`) lists only the
   confirmed sales with invoice data and no file yet (an old «Emitida · sin
   archivo» mark included), or "No hay facturas pendientes." when there are
   none.
9. **Exportar CSV** downloads `pagos-aaaa-mm-dd.csv` with every row the
   filters match, every page, not only the one on screen: «Fecha», «Cliente»,
   «Plan», «Método», «Monto (Bs)», «Estado», «NIT o CI», «Nombre o razón
   social», «Factura emitida», «Emitida por», «Emitida el». Open it in a
   spreadsheet and compare it with the filtered table.

Payments, their Subscriptions, and the Credit ledger are append-only money
history, so the Payments you make here stay in `pilates_dev_sim`; the fixtures
command does not remove them. Closing a Client's Account (Test 35) erases the
NIT or CI and name from her sales and keeps the **Emitida** mark.

## Test 28: run the Back Office in the admin web

Start the backend on `pilates_dev_sim` after loading the fixtures and start
the admin web, exactly as Test 24 describes, and log in as
`paola.mendoza@example.com` / `emma-local-2026`. The fixtures add no Back
Office rows; everything below is created from the screens (an earlier walk
may have left some in `pilates_dev_sim`). Dates are Bolivia dates whatever
time zone your computer uses; money is written `Bs 1.050,00`.

1. **Insumos.** Back Office → **Insumos** lists the selected Branch's
   Supplies with **Cantidad en stock** on the right and an amber **Stock
   bajo** pill when the stock is at or below the Supply's alert threshold.
   The subtitle counts them ("Sucursal Centro · 1 con stock bajo") and the
   rail shows the same count on **Estudio** (and the Insumos tab), on every page;
   choosing another Branch in the top bar changes both. Since FIX-088 (Test
   182) the header has only **+ Nuevo insumo**; each row has **Retiro** and
   **Reposición**, which open the panels below with that Insumo chosen.
2. **Nuevo insumo.** The side panel asks for **Nombre**, **Cantidad en stock**
   (typed only now), and **Umbral de alerta**; **Guardar** with empty fields
   marks each one. A name another active Supply of the Branch already has is
   refused on its field. Saving says "Insumo «…» creado con N unid.".
3. **Editar insumo.** Click a Supply: the stock is read-only ("Cambia solo con
   «Registrar retiro» y «Registrar reposición»."); the name and threshold can
   change. **Archivar insumo** asks first ("¿Archivar este insumo?", with
   **Volver** and **Archivar**) and the
   Supply leaves Insumos and Registrar retiro; its Withdrawals and Restocks
   stay in the history. There is no delete.
4. **Registrar retiro.** Choose an Insumo (each option shows its stock, "(6
   unid.)") and a quantity. More than the stock marks the field ("Solo hay 6
   unid. en stock.") and disables **Registrar**. After recording, the page
   says "Retiro registrado: quedan N unid. de …" and the table and sidebar
   count update. If someone else takes units while the panel is open (a
   second browser, or Test 22's API call), **Registrar** is refused and the
   panel shows the new stock. A Withdrawal cannot be edited or undone; make up
   for an over-recorded one with a Reposición.
5. **Registrar reposición.** The same panel with **Cantidad repuesta** and no
   maximum; afterwards "Reposición registrada: ahora hay N unid. de …".
6. **Movimientos de insumos.** The **Movimientos** view (beside **Stock**)
   opens the Branch's Withdrawals and Restocks for the current month,
   newest first, with **Insumo**, **Movimiento** (Retiro or Reposición),
   **Cantidad**, **Registró** (who recorded it), and the date and time; "N
   movimientos en septiembre de 2026." above them and the units withdrawn
   per Supply under **Consumo del mes** (Withdrawals only). The arrows move
   between months (not past the current one), **Insumo** filters by one
   Supply, archived ones included as "(archivado)", and **Movimiento** by
   Todos, Retiros or Reposiciones; all three stay in the address
   (`?month=2026-08&supplyId=…&kind=restock`). A month without movements
   says "Sin movimientos en este rango." ("Sin retiros…", "Sin
   reposiciones…" under those filters). **Insumos** stays highlighted in the
   sidebar and **Volver a Insumos** goes back (Test 162).
7. **Sueldos pagados.** **Dinero › Sueldos › Pagados** (titled «Sueldos
   pagados» since FIX-088) lists every Salary Payment of the
   studio (the Branch selector says the page is not filtered by Branch), with
   **Empleado**, **Monto**, and **Fecha**, and an **Empleado** filter.
   **+ Registrar pago** asks for the Staff Member (a deactivated one is
   listed as "(cuenta desactivada)" for a final payment), the amount (`3.500`
   or `3.500,00`), and the date, which cannot be after today. The date is
   typed as `dd/mm/aaaa` (Test 111), not chosen from the browser's calendar.
   Clicking a row
   corrects it ("Guardamos la corrección del pago de …"); a payment is never
   deleted, and each record and correction writes an audit record.
   **Comprobante** (BKO-008) is optional: **Subir foto del comprobante**
   takes a JPG, PNG, or WebP of at most 10 MB («La imagen pesa más de 10
   MB.» otherwise) and shows «Comprobante adjunto» with **Ver** and
   **Cambiar**. To add one to a payment already recorded, open it and only
   upload the photo; **Guardar** sends it. A replaced photo stays in the
   audit record. The table's **Comprobante** column shows **Ver**, which
   opens the photo enlarged, or «—»; at 420 px each payment card gains a
   **Comprobante** line with the same **Ver** or «—». The Staff Member it pays sees it in «Mis pagos» (Test 95).
8. **Gastos.** Back Office → **Gastos** lists the selected Branch's Expenses
   with a **Categoría** filter. **+ Nuevo gasto** says which Branch it is
   recorded in ("Se registra en la sucursal Centro."), and **+ Nueva
   categoría** opens a row to add a category without leaving the form; the
   date is typed as `dd/mm/aaaa` (Test 111). The
   new one is chosen at once. Each row shows **Editar** on its right, which
   opens «Editar gasto» like the category name does. A correction changes the
   category, amount, or date, never the Branch; **Eliminar gasto** under
   **Guardar** marks it eliminated after a confirmation (Test 163). A pasted address naming a category (or, in
   Nómina, a Staff Member) the studio does not have falls back to **Todas**
   / **Todos** once the list loads.
9. **Categorías de gasto.** The studio's categories, the same for every
   Branch (the selector says the page is not filtered by Branch). A category
   an Expense uses shows "En uso" and its delete icon is disabled; an unused
   one is deleted after "¿Eliminar «…»?"; an eliminated Expense does not
   count as a use (Test 163). The row at the bottom adds one; a
   name that already exists (ignoring capitals) is refused.
10. **Narrow browser.** At a phone width every table becomes one compact card
    per row (FIX-088, Test 182), each Insumo card with its **Retiro** and
    **Reposición** links, every panel fills the screen, and the
    drawer keeps the Insumos count.

Supplies, Withdrawals, Restocks, Salary Payments, and Expenses are never
deleted (Withdrawals and Restocks cannot even be edited; an eliminated
Expense stays listed and counts for nothing, Test 163), so what you create
here stays in `pilates_dev_sim`; only an unused category can be deleted. Date
pickers follow the browser's language, as Test 25 notes.

## Test 29: read the Evaluation and Referral lists in the admin web

Start the backend on `pilates_dev_sim` after loading the fixtures and start
the admin web, exactly as Test 24 describes, and log in as
`paola.mendoza@example.com` / `emma-local-2026`. The fixtures hold no
Evaluations: book a few first as Clients (Test 15, or Test 7's API calls as
`lucia@example.com` and `valeria@example.com`, whose Plans cover this
month). The fixtures' Referrals belong to Sofía (an earlier walk or Test 10
may have added more). Both pages are read-only: there is no
**Nuevo** button, and clicking a row opens nothing.

1. **Evaluaciones nutricionales.** Back Office → **Evaluaciones
   nutricionales** shows the selected Branch's booked Evaluations for the
   current Bolivia week: **Cliente** with "Primera evaluación" or
   "Seguimiento" under the name (a Client's second Evaluation is a
   Seguimiento), **Nutricionista**, and **Fecha y hora** ("jue 24/09 ·
   15:00", Bolivia time whatever your computer's zone). The subtitle counts
   them ("Sucursal Centro · 2 evaluaciones agendadas"); there is no status
   column. The arrows and **Hoy** move between weeks, and **Nutricionista**
   narrows to one of the Branch's Nutritionists; both stay in the address
   (`?week=2026-09-28&nutritionistStaffMemberId=…`). A week without
   Evaluations says "Sin evaluaciones en este rango.".
2. **Branch scope.** Evaluations happen at a Branch, so choosing another
   Branch in the top bar shows only that Branch's Evaluations. To see one at
   Equipetrol, assign Gabriela to Centro and Equipetrol in **Personal**,
   publish a block there as Gabriela (Test 15), and book it as a Client.
3. **Referidos.** Promociones → **Referidos** lists every Referral with
   **Cliente que refiere** (and "N referidas en total" under her name),
   **Cliente referido**, and **Fecha de registro**; since PAY-005 there is no
   Estado column and no Credit. The subtitle counts the whole studio
   ("2 referidos") and stays put while you search; **Buscar por nombre de
   cliente** finds either Client, ignoring accents ("mariana pena"). A search
   that finds nothing keeps the table's header and says "No se encontró
   ningún referido.".
4. **Créditos is gone.** The sidebar has no **Créditos**, and
   `/promociones/creditos` shows «Página no encontrada» (PAY-005).
5. **Studio-wide pages.** On Referidos the Branch selector says "Esta página
   no se filtra por sucursal — …" and switching Branch changes nothing on
   the page.
6. **Narrow browser.** At a phone width each row becomes a compact card
   (Test 182) and the week stepper and the search stay above the cards.

## Test 30: read the income and expense report in the admin web

Start the backend and the admin web as Test 24 describes and log in as
`paola.mendoza@example.com`. The fixtures' confirmed Payments give some
income; record an Expense in two Branches and a Salary Payment first (Test
28) so every rule shows. Money is written `Bs 1.050,00`, dates are Bolivia
dates whatever your computer's time zone.

1. **Opening.** **Reporte** opens on **Todas las sucursales** and the last six
   months up to today (**Desde** / **Hasta**, typed as `dd/mm/aaaa`, Test 111; the subtitle repeats them). The
   top bar shows "El reporte usa su propio filtro de sucursal" instead of the
   Branch cell.
2. **Three figures.** **Ingresos** (green rule) is every confirmed Payment in
   the range, with the cash and transfer split under it; **Gastos** (red rule)
   is payroll plus every Branch's Expenses; **Neto** is the difference, with a
   minus sign when expenses win ("−Bs 2.690,50").
3. **Mes por mes.** One pair of bars per month of the range, empty months
   included, green for income and red for expenses; pointing at a month (or
   tabbing to it) shows its two figures. **Totales por mes** lists the same
   numbers exactly, with a total. A month name ("mayo de 2026") and an amount
   ("Bs 780,00") stay on one line at 1024 px, and so does each tile caption
   (Test 75).
4. **Gastos por categoría.** In Todas las sucursales the first row is
   **Nómina** ("Viene de Nómina, no de las categorías"), then each Expense
   Category, then **Total de gastos**.
5. **One Branch.** Choose Centro in **Sucursal**: income counts only the cash
   collected at Centro, expenses only Centro's Expenses, the Nómina row is
   gone, and a line says "La nómina y los ingresos por transferencia se ven
   solo en «Todas las sucursales»." Archived Branches are listed as
   "(archivada)" so their history stays readable. The Branch and the range
   stay in the address (`?branch=…&from=2026-09-01&to=2026-09-24`); an
   address naming a Branch the studio does not have falls back to **Todas
   las sucursales**.
6. **Range.** Change **Desde** or **Hasta**; a start after the end says "La
   fecha inicial no puede ser posterior a la final." and keeps the last
   report. A range with no movement says "Sin ingresos ni gastos en este
   rango.".
7. **After a confirmation.** Confirm a pending transfer in **Pagos** (Test
   27) and come back: Todas las sucursales grows by its amount, a single
   Branch does not change.
8. **Narrow browser.** At a phone width the figures stack, the chart keeps
   its pairs, and both tables become cards.

Date pickers follow the browser's language, as Test 25 notes.

## Test 114: read Horario and the report on a 1024 px laptop

The design draws the admin web at 1440 px and at 420 px only. A 13-inch
laptop is 1024 px wide, and that width used to cut every Session block to
"Refo…" and wrap the report's month names. Start the backend and the admin
web as Test 24 describes, log in as `paola.mendoza@example.com`, and set the
browser window to 1024 × 900.

1. **Horario.** The 96 px icon rail stays (it collapses only below 1024 px,
   behind "Abrir menú"). Each
   Session block is three
   lines: the Class Type in full ("Reformer Pilates", not "Refo…"), then the
   time ("07:00 – 07:50") with the Trainer, then the seats ("0/12", or
   "Llena · 3 en espera"). Neither the type nor the time wraps.
2. **Reporte.** Open Informes › **Dinero**. In **Totales por mes**, "mayo de 2026" and
   "Bs 780,00" each stay on one line. The three tiles stay in one row, and
   their captions ("Ingresos", "Gastos", "Neto") stay on one line; only the
   sentence under a figure may wrap.
3. **The drawn widths.** At 1440 px the rail is the same 96 px and the
   same block still names the Class Type and the time on their own lines. At
   420 px the rail is gone behind "Abrir menú", the week is day tabs, and
   the report's month names and amounts still do not wrap inside their cards.

Playwright covers the same three widths (`e2e/laptop.spec.ts`, inside Test
31's suite).

## Test 31: run the admin web's critical journeys with Playwright

These are the end-to-end journeys ADR-0043 asks for: the built admin web
(`vite preview`) talking to the real backend on a database the suite creates
for itself, loads the development fixtures into, and drops at the end. They
cover only what the Jest tests cannot: a real cookie, the real proxy, the real
backend rules.

You need PostgreSQL running locally with an admin database whose name
starts with `pilates_test_` (Test 8 creates `pilates_test_admin`; any other
name with that prefix works, including `pilates_test_fixtures`), the `psql`
command on your PATH, and the
Chromium build Playwright caches (`pnpm --filter @pilates/admin-web exec
playwright install chromium` downloads it once; this project pins
Playwright 1.61.0, whose Chromium is build 1228). Nothing else may be
listening on ports 3101 or 4173. Then, from the project root:

```sh
pnpm test:admin-e2e
```

The script builds the backend and the admin web, then runs
`playwright test` in `apps/admin-web`. Its global setup prints the three
process ids (the API, the worker, and the preview server), the ports, and
the `pilates_test_*` database name it made, and its teardown stops the three
servers and drops that database. Since WEB-034 the worker runs too, because
the payment journeys send a real transfer receipt the way the Client app
does, and only the worker turns it into variants. The twenty-six journeys
take about a minute:

1. **Sessions.** Paola signs in and lands on Horario; the
   `__Host-emma-admin-session` cookie is HttpOnly, Secure, SameSite Lax, and
   host-only, and page scripts cannot read it. She logs out from the user
   menu and the old address asks her to sign in again. A signed-out visit to
   `/ajustes/planes?page=2` returns there after Login. When the session is
   ended behind the browser's back, the next click returns to Login with
   "Tu sesión terminó" and signing in again lands on the page she was on.
2. **Branch scope.** In Horario, next week shows Centro's Mat Pilates; after
   choosing Equipetrol in the top bar the grid shows Pilates Prenatal and no
   Mat Pilates, and the week in the address does not move.
3. **A filtered table.** Personal narrowed to Entrenadora puts
   `role=trainer` in the address, shows the three Trainers, and keeps both
   after a reload.
4. **A mutation.** Gastos starts empty on the fresh database; an Expense of
   Bs 450,50 is recorded at Centro with the category "Mantenimiento" typed
   into the form's inline row, the notice and the row appear, and Equipetrol
   still has no Expenses.
5. **Authorization.** Camila, an Assistant, gets the same neutral rejection
   as a wrong password; a state-changing request sent with the session cookie
   from `https://attacker.example` is refused with `403 untrusted_origin`
   while the session stays valid.
6. **Narrow browser.** At 420 px the sidebar is behind **Abrir menú**, the
   Branch selector opens as a bottom sheet, Personal shows one compact card
   per member (name, Role and Branches, status), and nothing scrolls sideways.
7. **Promociones.** The empty carousel, two drafts saved without an image,
   the second dragged above the first by its handle (the "Soltar en posición
   1" line, the saved order surviving a reload), and one deleted after the
   confirmation.
8. **Client closure (AW22).** Sofía, whose transfer the journey sends
   first, cannot be closed: the dialog refuses at once with «No se puede
   cerrar todavía…» and «Ir a Pagos», its button disabled. Lucía's dialog
   lists her Plan ending without refund and the erasure line, closing her
   says «Cuenta de Lucía Fernández cerrada.», and she is gone from the four
   remaining Clients after a reload.
9. **Transfer review (AW28/AW29).** Mariana's and Sofía's transfers (sent
   through the API with a receipt the worker finalised) wait in Pagos.
   Mariana's panel shows «Monto a verificar», Bs 560,00, the receipt image
   (read from the API) and its enlargement; confirming asks first and says
   «Pago de Mariana Peña confirmado: su plan Paquete de 8 clases empieza
   hoy.». A transfer bought for a later Start Date, or a renewal queued
   after the current Plan, says that day instead, in the question and in
   the notice («… empieza el sábado 31 de octubre.»). Sofía's is rejected with a reason («Confirmar rechazo» stays
   disabled until one is typed). Under `?status=all` both rows read
   Confirmado and Rechazado and no longer open.
10. **Staff (AW23/AW24).** Valentina Soria is invited as a Nutritionist at
    Centro («Invitación enviada a valentina@emmapilates.bo: tiene 7 días
    para activar su cuenta.»), her row reads Pendiente and her panel
    «Pendiente de activación» with «Reenviar enlace» and «Cancelar
    invitación». Camila Rojas is deactivated after the confirmation («Camila
    Rojas ya no tiene acceso: cerramos todas sus sesiones.»), reads
    Desactivado, and opens read-only. Her invitation is cancelled from the
    panel («Sí, cancelar invitación» → «Cancelamos la invitación de Valentina
    Soria.») so Personal shows its six fixture members again.
11. **Session create and edit (AW03).** In next week's Horario, a one-off
    Reformer Pilates with Daniela Ortiz next Saturday at 11:00 for 75
    minutes (capacity 12 filled from the Class Type) appears as
    «11:00 – 12:15»; from Editar sesión (no «Solo esta sesión» choice for a
    one-off) the hour moves to 12:00 and the block follows, also after a
    reload.
12. **Report (AW16).** Ingresos, Gastos, and Neto agree with each other
    (Neto is the difference, parsed from the tiles, since earlier journeys
    may have confirmed a transfer or recorded an Expense), the chart and both
    tables are there, Centro shows only its cash (Valeria's Bs 780,00) and
    its Expenses with the Nómina row gone, a start after the end keeps the
    last report, and January 2020 says «Sin ingresos ni gastos en este
    rango.».
13. **Clientas › Cuenta cerrada (FIX-065, Test 159).** Valeria closes her
    own Account through the API keeping promotions; the old
    `/promociones/contactos` opens Clientas with the «Cuenta cerrada» chip,
    which lists her with her phone and today's date and never Mariana; the
    search narrows and empties; «Exportar CSV» downloads
    `clientas-cuenta-cerrada-aaaa-mm-dd.csv` with the BOM header and her row;
    under «Todas» she is gone and the export
    (`clientas-todas-aaaa-mm-dd.csv`) holds Mariana but not her; and «Dejar
    de enviar a Valeria Quiroga» → «Borrar contacto» leaves «Nadie cerró su
    cuenta pidiendo seguir recibiendo promociones.».
14. **Security headers (WEB-030, WEB-037).** Every response carries the
    policy of Test 62 and the overlays lock the page behind them; that test
    reads the journey.
15. **A 1024 px laptop (UX-011, Test 75).** Horario at 1024 × 900 keeps the
    sidebar and a Reformer block whose type reads «Reformer Pilates» in full,
    on its own line, without wrapping; Reporte keeps a month name and an
    amount in «Totales por mes», and the three tile captions, on one line.
    The same block is checked at 1440, where the sidebar is the wide one,
    and at 420 the sidebar is gone behind «Abrir menú».
16. **Dates and times (UX-008, Test 111).** Nueva sesión at 1440 and at 420
    types `21/10/2026` and `09:00` into Fecha and Hora. The fields show
    those values, with placeholders `dd/mm/aaaa` and `hh:mm`, and never a
    month-first date or AM/PM.
17. **The Coordinator (IDN-009, Test 77).** She signs in and reaches Horario,
    Clientes, and Personal, and the page holds no «Bs». A money address
    returns her to Horario, and the API refuses that data.
18. **Unbilled sales (PAY-007, Test 27; FIX-044, Test 136).** A cash sale
    with invoice data waits under «Factura por subir». The CSV holds what the
    filter shows, and uploading a PDF from its panel (the worker checks it)
    shows **Descargar factura**, downloads it under its own name, and turns
    the row **Emitida** with who uploaded it.
19. **The month report (STU-007, Test 103).** Indicadores at 1440 and at 420
    shows «Informe del mes», and a question on that report gets an answer.
20. **The simulator (STU-005, Test 101).** Simulador shows the three horizons
    (3, 6, and 12 months) at 1440 and at 420.
21. **Booking a Client from Horario (FIX-058, Test 25).** A Reformer class
    created tomorrow evening at Centro, «Reservar a una clienta», Valeria
    Quiroga, **Confirmar la reserva**: the page stays on Horario, says
    "Valeria Quiroga quedó reservada." and lists her under «Reservaron (1)».
22. **The type scale and contrast (follow-up 285, Test 190).** Every admin
    route (27 signed in as Paola, 4 signed out), plus a Client's panel, a
    Staff Member's panel, the new class panel and the Branch selector open,
    at 1440 and at 420 px: every
    visible text keeps to one of the scale's styles, none is under 12 px,
    small text sits only on white, crema, 50 or 600, no text is dimmed by
    opacity, capitals come only from `etiqueta`, and axe's `color-contrast`
    rule finds nothing. Each route prints a `type-audit` line with its counts.

`session.spec.ts` is the three parts of item 1. `authorization.spec.ts` is
the two parts of item 5. `laptop.spec.ts` is the two widths of item 15.
`date-fields.spec.ts` runs item 16 at both widths, and `simulator.spec.ts`
runs item 20 at both widths; `horario-booking.spec.ts` is item 21.
`type-scale.spec.ts` is item 22, one test per route or open panel and width
(70). With the files the items above do not name, twenty-three files make
twenty-nine journeys and the 70 type checks.

To run one file or watch the browser, use Playwright directly from
`apps/admin-web`, for example
`pnpm exec playwright test e2e/session.spec.ts --headed`. A failed journey
leaves a screenshot and a trace under `apps/admin-web/test-results/`
(`pnpm exec playwright show-trace <file>` opens it). The API, the worker,
and the preview server write their stderr to
`apps/admin-web/test-results/e2e-backend.stderr.log`,
`e2e-worker.stderr.log`, and `e2e-preview.stderr.log`, so a backend that crashed at startup ("The backend
did not answer…") can be read there; `E2E_DEBUG=1 pnpm test:admin-e2e`
prints it in the terminal instead. If a run is killed
before its teardown, stop the servers it left (`lsof -ti tcp:3101`,
`lsof -ti tcp:4173`) and drop its database (the name is in the run's first
line; `psql -l | grep pilates_test_` lists them). The teardown itself waits
at most five seconds for each server before killing it.

Set `TEST_DATABASE_URL` to another `pilates_test_*` admin database, or
`E2E_API_PORT` and `E2E_WEB_PORT` to other ports, when the defaults collide
with something on your machine.

CI runs the same twenty-six journeys in the **web-e2e** job of
[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) (WEB-017). The job
starts from the path filter when the pull request touches the admin web or
the backend, and on every push to `main`. The job runs
`pnpm test:admin-e2e` exactly as above, on a `postgres:18-alpine` service
container: a `psql` step first creates the `pilates_test_ci` admin database
the api-integration job also uses, and
`TEST_DATABASE_URL` points the global setup at it, so the run creates its
own `pilates_test_*` database beside it as it does locally (the setup's line
and the teardown's «stopped the three servers and dropped database …» line
are both in the step's log). The runner has no browser, so the shared setup
action installs the pinned Chromium (`playwright install chromium`, kept in
GitHub's cache under `~/.cache/ms-playwright` by Playwright version, about
fifteen seconds to download when the cache is cold). It skips
`playwright install-deps`: the `ubuntu-24.04` image already has Chromium's
system libraries, and that apt step once took over ten minutes on a slow
Ubuntu mirror.
The backend starts with its development defaults: no secret is needed. A
failed run uploads `apps/admin-web/test-results/` (the traces, the
screenshots, and the API, worker, and preview stderr) as the `web-e2e-test-results`
artifact, kept for seven days, from the run's summary page; download it,
unzip it, and open a trace with `pnpm exec playwright show-trace <file>`. A
green run uploads nothing. The job takes about three minutes (the setup
with the browser about 1 m 20 s, both builds about 35 s, the journeys about
45 s on the two-core runner since WEB-034 added seven, with the worker's
boot and two receipt uploads inside them).

## Test 32: image variants and Promotions through Swagger

Start the backend and the worker on `pilates_dev_sim` after loading the
fixtures (Tests 5A and 10B). The worker is what rebuilds every upload into its
serving variants (ADR-0073; the sizes are in
[`UPL-002-image-variants.md`](./implementation/UPL-002-image-variants.md)).

### A. Upload an image and watch the variants appear

Log in through Swagger as any fixture Account. Every upload takes three calls:

| Step | Endpoint                                  | What you should see                                                                              |
| ---- | ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1    | `POST /api/v1/uploads`                    | `{ purpose, mediaType, byteSize, checksum }` (base64 SHA-256 of the bytes) → `201` with `uploadUrl` |
| 2    | `PUT /api/v1/uploads/{id}/object`         | The raw bytes with their `Content-Type` → `204` (curl: `--data-binary @file`)                   |
| 3    | `POST /api/v1/uploads/{id}/finalize`      | With an `idempotency-key` → `202 processing`                                                     |
| 4    | `GET /api/v1/uploads/{id}`                | `processing`, then `ready` a second later (`failed` with the worker stopped never happens: it waits) |

Once it is `ready`, `apps/backend/.data/uploads/private/<purpose>/<id>/` holds
one file per variant (`readable` and `thumbnail` for a receipt, `display` and
`thumbnail` for a profile photo, `promotion_480/960/1440` for a Promotion) and
the `pending/<purpose>/<id>` original is gone. A Promotion image smaller than
1200×675 ends `failed` with `image_dimensions_too_small`; an animated image
with `image_animated_not_allowed`. Failed originals stay under `pending/` until
the three-day cleanup (Test 68, ADR-0089) removes them. The refusals the
three calls answer before anything is stored (a wrong media type, size,
checksum, or order of calls) are listed in Test 70, «Uploads».

### B. The receipt variants in the review screens

Raise a transfer with a receipt as a Client without a Plan (Test 7, "Buying a
Plan through Swagger"; `mariana@example.com` unless an earlier walk already
bought her one, then `isabel@example.com`). As `paola.mendoza@example.com`,
`GET /api/v1/administrator/payments/{paymentId}/receipt` answers the
`readable` JPEG (longest edge 2048 px, metadata stripped) and
`?variant=thumbnail` the 800 px one; `?variant=original` is a `400`. The admin
web's Revisar pago (Test 27) and the Staff app's review (Test 10C) keep their
routes and show the readable variant in the panel and enlarged. A receipt
uploaded before this change has no variants and is served from its original
while that file exists.

### C. Promotions as the Administrator

Still as Paola, upload a horizontal image of at least 1200×675 with
`purpose: promotion` (section A), then:

| Step | Endpoint                                                      | What you should see                                                                       |
| ---- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1    | `POST /api/v1/administrator/promotions` (`idempotency-key`)   | `{ headline, description, displayStartsOn, displayEndsOn, imageAssetId }` → `201`, `state: draft`, last `displayOrder`; the same key replays the same row |
| 2    | `GET /api/v1/administrator/promotions`                        | Every live Promotion in carousel order with `state` (`draft`, `scheduled`, `active`, `ended`) and `image.thumbnailUrl` |
| 3    | `GET …/promotions/{id}/image?variant=promotion_480`           | The private 480×270 WebP, `no-store`                                                      |
| 4    | `POST …/promotions/{id}/publish`                              | `state: active` when today is inside the window; without an image `409 promotion_image_required` |
| 5    | `GET /api/v1/promotions` (as `lucia@example.com`)             | Only published Promotions inside their window, each with three public `image.sources` URLs |
| 6    | `GET /api/v1/promotion-images/{asset}/{kind}/{version}`       | No credential needed; `Cache-Control: public, max-age=31536000, immutable`               |
| 7    | `PUT …/promotions/order` `{ "promotionIds": [...] }`          | Every live id exactly once, or `409 promotion_order_incomplete`                            |
| 8    | `PUT …/promotions/{id}`                                       | Edits copy, window, or image; a new or removed image unpublishes (follow-up 39)           |
| 9    | `POST …/promotions/{id}/unpublish`                            | `state: draft`; the public URLs answer `404` from then on                                 |
| 10   | `DELETE …/promotions/{id}`                                    | `204`; the row is archived and its image released                                          |

An Assistant or a Client gets `403 administration_access_denied` from every
`administrator/promotions` route. When the worker next runs its hourly sweep
(or right after it starts), the released variants disappear from
`.data/uploads` and `system.image_variants` gets their `deleted_at`. Archived
Promotions stay in `booking.promotions`; the fixtures command does not remove
them.

## Test 33: manage Promociones in the admin web

Start the backend and the worker on `pilates_dev_sim` after loading the
fixtures (Test 32: the worker rebuilds every uploaded image), start the admin
web, and log in as `paola.mendoza@example.com` / `emma-local-2026`, as Test 24
describes. The fixtures ship no Promotion, so the page starts empty. Have a
horizontal image at hand: JPG, PNG, or WEBP, at least 1200 × 675 pixels and
under 20 MB (any landscape photo; a portrait one works too and shows the
crop).

1. **Empty carousel.** Promociones → **Promociones** reads "Ninguna
   promoción en el carrusel" under the title, then one box: "Todavía no hay
   promociones." and "Crea la primera con «Nueva promoción»; las clientas la
   verán en el inicio de la app cuando la publiques.". The Branch selector
   is not applied: Promotions belong to the studio.
2. **Nueva promoción.** The side panel ("Entrará al final del carrusel")
   starts with the image: drop a file on the dashed target or click **Sube
   una imagen**. The target reads "Subiendo la imagen…" while the three
   upload calls and the worker run (a second or two), then the preview
   appears at 16:9 with the file name and size ("portada.jpg · 1600 × 900")
   and **Cambiar imagen** / **Quitar**. A portrait or very wide file shows
   its discarded edges dimmed and says which ones are lost. A file smaller
   than 1200 × 675, another format, or one over 20 MB is refused under the
   target before anything is uploaded. Fill **Título** (80 characters),
   **Descripción** (280), **Fecha de inicio**, and **Fecha de fin** (typed
   as `dd/mm/aaaa` or picked from the calendar, Tests 111 and 150);
   **Publicar** stays disabled until all of them and the image exist, while
   **Guardar borrador** saves a private draft with only its title and
   description (an empty submit marks the empty copy, not the dates; an end
   date before the start is refused on its field). A draft without dates
   reads "Sin fechas todavía" on its card.
3. **States.** A draft card reads **Borrador** and, without an image, shows
   "Sin imagen" in place of the thumbnail. **Publicar** makes it **Activa**
   when today falls inside the window, **Programada** before it, and
   **Finalizada** after it. The page says what happened ("Promoción «…»
   publicada.") and the card shows its position badge and the 480 px
   thumbnail read from the API with your session (never cached).
4. **Reorder.** Drag a card by its six-dot handle: the lifted card tilts,
   the others dim, and a line reads "Soltar en posición N"; dropping saves
   the whole order and the badges renumber. From the keyboard, focus a handle,
   press the space bar, move with the arrows, press the space bar again to
   drop (Escape puts it back). Reload: the order stays, and `GET
   /api/v1/promotions` as `lucia@example.com` (Test 32C) lists the published
   ones in that order.
5. **Editar promoción.** Click a card: the panel names its position, shows
   the current image ("Imagen actual · 1600 × 900"), and, on a published
   Promotion, whether today is inside the range. A published one offers
   **Guardar cambios** and **Dejar de publicar**; a draft offers **Guardar
   borrador** and **Publicar**. **Cambiar imagen** or **Quitar** on a
   published one warns that it stops being published when saved: save, see
   the card drop to **Borrador**, then publish it again.
6. **Eliminar promoción.** The link under the footer asks first ("¿Eliminar
   la promoción «…»?", **Volver** / **Eliminar**); afterwards the card is
   gone and the page says so. The row is archived, never removed, and its
   image is released: the worker deletes the variants at its next hourly
   sweep or when it starts.
7. **Narrow browser.** At 420 px the cards stack with the handle on the
   left, the headline wraps to two lines, and the panel is a full-screen
   sheet with the dates stacked.

Deleted Promotions stay archived in `booking.promotions`; the fixtures
command does not remove them. A refused upload leaves nothing behind; one the
worker refused waits under `pending/` for the three-day cleanup (Test 68).

## Test 208: Courtesy Access books a paid Evaluation, and no Plan sees C13b first (owner, 2026-11-27)

Run the API and the worker on a copy of `pilates_golden` and the Client
Metro (Test 1). In the admin web as Paola, give a fixture Client with no
Plan in use Courtesy Access (client detail → **Acceso de prueba** → **Dar
acceso**), for example Mariana.

A. **Courtesy Access pays for its Evaluation.** As that Client open
   **Inicio → Evaluación nutricional** (or **Perfil → Evaluación
   nutricional**): the plan line says «Cuesta Bs 70 con tu plan.» and every
   turno costs the studio price, never «Gratis», even if the courtesy range
   is 90 days or longer. Pick a turno: **Confirma tu cita** shows the QR;
   upload a receipt and confirm. The screen comes back with «Comprobante
   enviado» and the appointment reads «Bs 70 · Pago en revisión». Paola
   finds it in **Pagos pendientes**. `GET /evaluation-slots` answers
   `planCoversEvaluation: true`, `includedEvaluation: "none"`;
   `POST /evaluation-slots/{id}/evaluations` answers `409`
   `evaluation_payment_required`.
B. **No Plan: C13b up front.** As `mariana@example.com` without a Plan (or
   `sofia@example.com`, expired; or a friend with only a Guest Pass), open
   **Evaluación nutricional** from Inicio or Perfil: with nothing booked the
   screen shows the real days and times under a card «Necesitas un plan
   activo», «Con el plan trimestral, la primera evaluación del trimestre es
   gratis.» and **Ver planes** (C13b, follow-up 294); tapping a time opens
   the C13b2 sheet with **Ver planes** and **Volver**, never Confirma tu
   cita. On the iPhone and on the iPad, even with past Evaluations. `GET /evaluation-slots` answers `planCoversEvaluation:
   false`. If the Plan ends while she is on Confirma tu cita, the booking
   still answers «Necesitas un plan activo para reservar tu evaluación.».
C. **A paid quarterly Plan keeps its free one.** As a Client with a paid
   trimestral (`ana@example.com` in the integration fixtures, or buy one):
   «Tu primera evaluación del trimestre es gratis.», a turno says «Gratis»
   and books with no QR. When she also holds Courtesy Access on the same
   dates, the paid Plan wins.

Specs: `evaluation-courtesy-plans.integration-spec.ts`,
`pick-covering-subscription.spec.ts`, `evaluation-offer.spec.ts`,
`evaluation-no-plan.spec.tsx`; Maestro: `apps/client-mobile/.maestro/evaluation-no-plan.yaml` (B).

## What you cannot test yet

The following are not ready for manual product testing:

- the studio website on `emmapilatesstudio.com` (Test 242, «On
  production») until the `emma-pilates-website` Pages project, its two
  custom domains, and the `www` Redirect Rule are created after the merge
  (AFT-045); until then only the local check runs;
- from the invoice zoom (Test 243): an automated two-finger pinch on the
  Android emulator. `adb shell input` has one finger and the emulator
  console's multi-touch events arrive as a scroll; pinch by hand with Ctrl and
  a drag in the emulator window, or on a real phone;
- from the walkthrough fixes without new design (Test 198): the app copy for
  a host whose code is not active yet («Activa tu código comprando un plan»,
  «El código de Lucía todavía no está activo») waits for its design; the
  worker picks an upload up within half a second by polling, and waking it at
  once (pg-boss LISTEN/NOTIFY on the upload queue) needs an approved
  migration;
- from the Client app on tablet (Test 196): the boards' larger tablet sizes
  inside cards (Lora 64 on Mi plan, 44 on Detalle del plan, 48 on the
  referral code, the 05T and 10T heroes drawn as one row) and the row-style
  day and month headers keep their phone styles; «Reservar otra clase» under
  05T is not added (the phone has no such button); the footers of 11T, 14T,
  22T, 23T and 25T keep the phone's fixed panel (centred at the column's
  width) instead of the boards' inline button;
- from the staff app redesign picks (Test 187): the **Pagos** and
  **Evaluaciones** rows of E4's staff client file need new staff read
  endpoints, which are not built; transfer receipts to review are not on the
  Assistant's **Hoy** (E7), because only the Administrator confirms them;
- from FIX-091 (Test 185): the campaign history has no Clientas or Clases
  columns (the API keeps only each campaign's name and date); a freeze panel
  shows no earlier freezes of the same clienta; the break-even reads in Bs,
  not in clientas;
- parts of the client v2 boards (MOB-074) the API or the app cannot do yet:
  «¡Quedan solo N lugares con 15 % de descuento!» on Elige tu plan (the API
  does not expose the places left, BKM-019), the «Más elegido» pill (no Plan
  field), **Copiar** on Invita a una amiga (no clipboard module in the
  builds; long-press the code instead), readable codes such as «LUCIA»
  (clients still get `REF-…`), «Tomó su clase» (the API only knows the class
  was booked), «Pagado Bs … · QR» on Mi plan (the subscription carries no
  payment), and the v2 restyle of the shared recovery and activation
  screens beyond the brand name (registration has its own form since C6,
  Test 186 H);
- the mobile apps were not walked for BKM-014: the invitation screen was
  verified by Jest and the registration rules by curl, not on a device
  (Test 86);
- from the Client file's **Reservas** tab (WEB-040): cancelling a class,
  «Reservar una clase», and whether she attended («Asistió», «No asistió»;
  the history lists the classes only). Cancelled and missed Evaluations are
  not listed under **Evaluaciones**. Book and cancel from Horario (Test 25);
- changing the login email of an active Staff Member or Client from the
  admin web: it needs a confirmed change the new address opens, and the
  Staff app and the web have no page for that link yet (FIX-039). A pending
  member's email changes with **Cambiar correo** (Test 26);
- the Coordinator correcting a Client's «¿Cómo nos conociste?» on AW22:
  the Role arrives with IDN-009, so today only the Administrator can (Test 79);
- accrued revenue by validity days: decisions §11 asks for it beside the
  cash view, and Test 94 shows only cash. STU-002 owns the accrued view;
- a PDF receipt on a Salary Payment: Nómina takes a photo only (BKO-008,
  Test 28 step 7);
- the break-even in students per class, occupancy, and clients: Test 97
  shows it in bolivianos and Test 101 repeats the month. The diagnosis's
  section 3.4 asks for the other expressions, and neither page draws them;
- opening an emailed link on iOS: Universal Links need the Apple Developer
  team (gate 9), so on the iOS Simulator paste the captured token into
  Swagger (Test 34). On Android the link opens the app with a development
  build whose host you approve by hand, or with a staging build (Test 57);
  the tap from a real email on a store build runs with REL-010, because the
  current Play builds predate LNK-001's intent filters;
- «El registro venció» on a device, which needs seven days to pass after the
  registration (the automated tests show it);
- enforcing a SecureStore Face ID prompt in Expo Go or the iOS Simulator;
- a sale voided after the cash close showing as a negative «Ajuste» on AW151
  needs a closed day and then a void (Test 89; a late cash sale already shows
  as a positive adjustment, Test 76);
- the app's own Face ID permission («¿Permitir que Emma Pilates use Face
  ID?» and **No permitir**): the Simulator never asks it, so Test 211 F is
  seen only on an iPhone; Test 211 G stands in with Face ID un-enrolled;
- real push delivery on iOS, which needs the APNs key (gate 9): the
  Simulators show pushes only through `xcrun simctl push`, while Android
  receives real pushes on the development, staging, and Play builds
  (Tests 46 and 48);
- iOS store builds and TestFlight (gate 9), and the Play closed test and
  production release (REL-003 to REL-007);
- the Playwright journeys in Firefox or WebKit (only Chromium is installed);
- an invoice itself: the studio issues invoices outside the system (no SIAT,
  booking ADR-0012), so the apps only keep the NIT or CI, the name, and the
  «Factura emitida» mark (PAY-007);
- the Coordinator's counts-only statistics (attendance, occupancy, new
  Clients, renewals), which STU-003 builds on Studio Management's facts
  (ADR-0103), and her «Para contactar» list, which BKM-013 adds to the admin
  web and to her Staff app stack;
- the admin web's «No tienes permiso…» refusal copies, an email change for
  an Account that is not active (`account_not_active`), and a registration
  that refers to itself (`referral_self_reference`): each needs a state the
  API never lets a tester reach, so the Jest and e2e suites cover them
  (Tests 70 and 72);
- the Coordinator resolving an equipment fault: the Role arrives with
  IDN-009, so until then only an Administrator resolves one (Test 75);
- the inbox's fallback for a notification type the push catalog does not
  know («Emma Pilates» / «Tienes una notificación nueva.», silent): nothing
  sends one until a new type ships;
- real push delivery on iOS devices and the `InvalidCredentials` receipt
  Expo answers for them until the APNs key is uploaded (gate 9, Test 46);
- store-review rows are left out of the facts and of Test 99 since AFT-039
  (Test 240). Extra classes (BKM-008) are not counted in «Clases pendientes
  de dar». The renewal percent uses active clients as the denominator, not
  plans that expired this month: the fact table cannot see those;
- client no-shows, a renewal gap, and the other twelve diagnosis rules are
  not findings yet (Test 102): the fact tables cannot support them, or the
  tables they need are not on this branch. Since FIX-073 the worker's daily
  studio run recomputes them (Test 167);
- a model-written report (Test 103): no model is called and no key is
  configured. The sentences are the pure function over the month's counts;
- Dynamic Type, VoiceOver, and TalkBack on a device (Test 115): the audit
  is a code reading, so the largest text size and the screen readers have
  not been walked;
- photographing a front-desk transfer receipt (Test 116): the installed
  Staff binary does not contain `expo-image-manipulator`, so that path still
  needs a new development build.

Some underlying rules for these areas may already have unit tests or approved
architecture, but that does not make the feature manually usable. The
[backlog](./implementation/BACKLOG.md) tracks every item above, the provider
accounts each one needs ("External accounts and provider gates"), and the
production readiness checklist.

## When reporting a problem

Please include:

1. which numbered test you were following;
2. the exact command or Swagger endpoint;
3. what you expected;
4. what happened instead;
5. the response code and response body, if applicable; and
6. a screenshot for visual issues.

Do not include passwords, registration continuations, verification tokens,
database URLs containing credentials, or values from `.env`.

## Test 34: change the login email and read the captured emails

Since IDN-008 an active Account changes its email only after opening a link
sent to the new address (the rule is in
[`IDN-008-email-change-proposal.md`](./implementation/IDN-008-email-change-proposal.md)).
Start the API and the worker on `pilates_dev_sim` (Test 5A); the worker is
what delivers the emails, and in local development it also writes each one as
a JSON file under `apps/backend/.data/email-capture/`
(`<time>-<purpose>-<recipient>.json`, with `subject` and `link`).

### A. In the Client app

Log in as `lucia@example.com`, open **Perfil → Editar**. The **Correo
electrónico** field is editable now (the note «escríbenos al estudio» is
gone). Type `lucia.nueva@example.com` and tap **Guardar cambios**: the screen
stays on Editar perfil, the field goes back to the current address, and a
card reads **Revisa tu correo nuevo** with the new address and the 24-hour
deadline. **Reenviar correo** answers «Te enviamos otro enlace.» whether or
not an email went out (one per address per minute, five per hour, ten per day,
like registration); **Cancelar cambio** removes the card. Saving with the
same address only saves name and phone and returns to Perfil. Meanwhile the
capture directory holds two files: `email_change` to the new address (with
the link) and `email_change_notice` to the current one (no link). The
screen's four calls are `POST /api/v1/accounts/current/email-change`
`{ "email" }` (`202`), `GET …/email-change` (the pending card, `pending: null`
with nothing pending), `POST …/email-change/resends`, and
`DELETE …/email-change`; the last two answer `404 email_change_not_pending`
once the card is gone, and every one of them `403 impersonation_forbidden`
from an impersonating Administrator (Test 67).

### B. Confirm the change

The iOS Simulator cannot open the link (Universal Links wait for gate 9; on
the Android emulator a development build opens it, Test 57). Copy the `token`
from the `email_change` file's `link` and send it to `POST /api/v1/email-changes` as
`{ "token": "…" }` (Swagger, no credential needed): `{ "status": "changed" }`
the first time, `expired` the second. Pull Perfil: the summary shows
`lucia.nueva@example.com`, the signed-in session keeps working (ADR-0030),
Login now needs the new address and refuses the old one, and
`system.audit_records` holds `account.email_change_requested` and
`account.email_changed` (with `previousEmail`). Change it back the same way
before other tests, or reload the fixtures.

### C. What stays neutral

Asking for an address that another Account already uses (`sofia@example.com`)
answers `202` and shows the same pending card, but no email is written and
no link can ever be opened; asking for the current address answers `400`
`email_unchanged`. A password change or recovery cancels the pending change.
The admin web's client detail (AW22) always shows the current address.

### D. Other captured links and the Spanish templates

The same directory holds registration verification (`verification`),
activation (`activation`), and recovery (`password_recovery`) emails, so
Tests 4 and 6 can be completed with real tokens through
`POST /api/v1/client-email-verifications`, `POST /api/v1/account-activations`,
and `POST /api/v1/password-recoveries`. `POST /api/v1/authentication-links/inspection`
tells a captured activation or recovery link apart: `current`, `expired`, or
`removed` (Test 6A); the admin web's link page opens the same tokens
(Test 24, step 10). The directory is ignored by Git and
safe to delete.

Since EML-001 each file is the real message: `subject`, `text` (plain text),
and `html` (a simple card in the design palette with the link as a Palo de
rosa button and as a bare URL). The subjects are «Confirma tu correo para
activar tu cuenta» (24 horas), «Activa tu cuenta en Emma Pilates Studio»
(7 días), «Crea una contraseña nueva» (30 minutos), «Confirma tu correo
nuevo» (24 horas), and, for the current address of an email change, «Alguien
pidió cambiar el correo de tu cuenta» (no link). Links start with
`AUTHENTICATION_LINK_BASE_URL` (`https://links.emmapilates.test` locally;
`https://links.emmapilatesstudio.com` on production and `links-staging.` on
staging, LNK-001, Test 57). Open the `html` value in a browser to see
the card; the copy comes from design follow-ups 33–38 and the IDN-008 rule.
No file ever holds a raw address in its name or in the worker's log: the
worker logs a digest of the recipient (`AUTHENTICATION_EMAIL_DIGEST_KEY`),
and so does `system.email_suppressions` (Test 56).

## Test 35: close a Client Account

BE-007 lets a Client close their own Account (Perfil → «Cerrar mi cuenta»,
screen 24) and an Administrator close a Client's (AW22 → «Cerrar cuenta»).
Closing is permanent, so use a disposable database, not the one you keep:

```sh
createdb -T pilates_dev_sim pilates_test_closure
DATABASE_URL="postgresql://$USER@localhost:5433/pilates_test_closure" \
  pnpm --filter @pilates/backend start
```

1. Log in as `sofia@example.com` (Test 3 shows how) and read
   `GET /api/v1/clients/current/credit`: `0` (deprecated since PAY-005).
2. `POST /api/v1/accounts/current/closure` with `{"password": "wrong"}` returns
   `400` `current_password_incorrect`; with `{}` it returns `400`
   `invalid_request`.
3. Repeat with the fixture password and `"keepPromotions": true`. It returns
   `200` with the counts: the classes left on the ended Plan and
   `forfeitedCreditCentavos: 0` (deprecated since PAY-005). A `keepPromotions` that is not a boolean returns `400`;
   leaving it out means `false`.
4. The old credential now returns `401`, and logging in again with the same
   email and password returns `401`.
5. Log in as `paola.mendoza@example.com` and
   `POST /api/v1/administrator/clients/{id}/closure` for `lucia@example.com`'s
   Client id (`GET /api/v1/administrator/clients?q=lucia` before closing). A
   second call returns `404` `client_not_found`, and Lucía no longer appears in
   the Clientes list.
6. In `psql`, see the two `account.closed` audit records (actor role empty for
   Sofía's own closure, `administrator` for Lucía's); since PAY-005 no
   `account_closure` ledger entry is written. Both closures erased the personal
   data (BE-021, ADR-0097): `booking.clients` shows «Cliente eliminado» with no
   phone and no `profile_image_asset_id`, and `system.accounts` shows
   `cerrada-<account id>@cuentas-cerradas.invalid` with no `password_hash`.
   `booking.promotion_contacts` holds one row, Sofía's name, email, and phone
   with `consented_at` set, and none for Lucía (an Administrator's closure
   never keeps one). Sofía's audit `metadata` says `"keptPromotionContact":
   true`.
7. A Client with a transfer Payment awaiting review gets `409`
   `closure_payment_pending` and nothing changes; confirm or reject the Payment
   in Pagos first (Test 27).

In the Client app (API on the copy, `EXPO_PUBLIC_API_URL=http://127.0.0.1:3100/api/v1`),
log in as `sofia@example.com`, open Perfil, scroll to the Error-tone
«Cerrar mi cuenta» link under «Cerrar sesión», read the consequences (her
plan ends; nothing about Credit) and the note that her name,
email, phone, and photo are erased, see the «Quiero seguir recibiendo
promociones de Emma Pilates» box unticked, tick it (the whole row toggles it),
type the password, and confirm: the app returns to Iniciar sesión with «Cerramos tu cuenta. Gracias
por entrenar con nosotras.». The Maestro flow `.maestro/close-account.yaml`
does the same.

In the admin web, open a Client in Clientes and press «Cerrar cuenta» at the
foot of the panel: the dialog lists what applies to her and ends with «Se
borran su nombre, correo, teléfono y foto. Sus pagos y clases se conservan
sin sus datos, para la contabilidad del estudio.» (WEB-029), and after
confirming the list reloads without her under «Cuenta de … cerrada.». For
`isabel@example.com`, whose transfer awaits review, the dialog refuses at
once and links to Pagos.

Drop the copy afterwards: `dropdb pilates_test_closure`.

## Test 36: Vercel previews (retired)

Pull-request previews of the admin web and the shared development API on
Render and Neon they called were retired on 2026-10-17 (EXT-016,
[ADR-0091](./adr/0091-retire-the-shared-development-environment.md)). Vercel
now deploys only `main` (`git.deploymentEnabled` in
`apps/admin-web/vercel.json`), and only the production host proxies
`/api/v1`; any other Vercel address of a deployment answers `404` there.

What the preview used to prove is covered elsewhere:

- everything the admin web does, locally against `pilates_dev_sim`
  (Tests 23–33) and in the Playwright journeys (Test 31);
- that `middleware.ts` and the Vercel Functions under `api/` import nothing
  local, which Vercel's separate compilation needs, by
  `src/vercel/compiled-alone.spec.ts` in the admin-web Jest suite (CI's
  web-unit job);
- the deployed proxy, the `__Host-` cookies over HTTPS, and the origin
  check, on production after every merge (Test 38).

If the production admin web answers `500 MIDDLEWARE_INVOCATION_FAILED`, read
the deployment's Logs in Vercel: the middleware failed to load or run.


## Test 37: check the Better Stack monitors fire and recover

Better Stack's free plan (ADR-0081, ADR-0066) holds the three monitors
below plus the «Database backup» heartbeat (Test 43) and, since 2026-10-21,
the «Production admin web», «Public pages», and «Link host» monitors (Test
74), all alerting by email to the account's only team member. Its dashboard is at
https://betterstack.com; the error DSN and the heartbeat URL are credentials
and live only in your own `apps/backend/.env` (commented out) and in the
hosts' environments, never in the repository.

**Production API readiness** (Uptime → Monitors) checks
https://p01--api--mmps25fn9k9x.code.run/health/ready every 3 minutes. It was
the paused «Dev API readiness» monitor until 2026-10-13. Northflank and Aiven
never sleep, so the check costs nothing. To test it:

1. In Northflank, open the `api` service and click **Pause**.
   `curl -s -o /dev/null -w "%{http_code}\n" https://p01--api--mmps25fn9k9x.code.run/health/ready`
   answers `503` («no healthy upstream»).
2. Within about 6 minutes (one check plus the 3-minute confirmation period)
   the monitor turns **Down** and «New incident started» arrives.
3. Click **Resume**; once `curl` answers `200` (about 5 minutes on 0.2 vCPU),
   the monitor turns **Up** and «Incident resolved» arrives within about 3
   minutes.

**emma-pilates-api** (Error tracking → Applications) receives the API's
unexpected failures through the Sentry SDK when `ERROR_REPORTING_DSN` is set.
Only failures that are not an `HttpException` are reported, so 4xx answers and
readiness's deliberate `503` never are. An event carries the error type, a
string `code` as the `error_code` tag (Prisma's `P1010`, for example), the
stack's file, function, and line, environment, release, service, and the
request's `x-request-id` as `request_id`; never the message, the request, a
user, local variables, or the host name, because driver messages can echo
query arguments. Search the host's logs for the `request_id` to read the full
message. The **Incidents** integration (Error tracking → Integrations) emails
on **New error occurs** and **Error is automatically re-opened**. To test it
locally:

1. Uncomment `ERROR_REPORTING_DSN` in `apps/backend/.env`, then
   `pnpm --filter @pilates/backend build`.
2. From `apps/backend`, start the API on a database that does not exist:
   `DATABASE_URL=postgresql://postgres@localhost:5433/missing_database BOOT_WITHOUT_JOB_RUNTIME=true PORT=3199 node --env-file=.env dist/src/main.js`.
3. `curl -i -X POST -H "Content-Type: application/json" -d '{"email":"probe@example.com","password":"probe-password-123"}' http://localhost:3199/api/v1/authentication-sessions`
   answers `500` `unexpected_error`; note its `x-request-id`.
4. In Better Stack the error appears (or re-opens) as
   `PrismaClientKnownRequestError`; its event's **Tags** show `error_code` and
   that `request_id`, **Request** and **Breadcrumbs** are empty, and an email
   arrives. **Resolve** it; «Incident resolved» arrives.
5. Stop the API and comment the DSN out again.

The production API on Northflank reads the same `ERROR_REPORTING_DSN` from its
`production` secret group, so its unexpected failures arrive here with
environment `production` and the commit as release.

**Worker heartbeat** (Uptime → Heartbeats) expects a ping every minute with
a one-minute grace. The worker pings `WORKER_HEARTBEAT_URL` after every
30-second heartbeat whose queue counts it could read; a failed read logs
`worker_heartbeat_failed` and skips the ping, and a failed ping logs
`worker_heartbeat_ping_failed` without the URL. Before EXT-002
production had no worker, because `worker-main` refused
`NODE_ENV=production`, and the heartbeat stayed **paused**. To test it:

1. **Resume** the heartbeat and uncomment `WORKER_HEARTBEAT_URL`.
2. From `apps/backend`, run the worker on `pilates_dev_sim`:
   `DATABASE_URL=<your local URL ending in /pilates_dev_sim> node --env-file=.env dist/src/worker-main.js`.
   Within a minute the heartbeat turns **Up**.
3. Stop the worker (`Ctrl+C`); about two minutes later the heartbeat turns
   **Down** and «New incident started» («Missed heartbeat») arrives.
4. Start the worker again; «Incident resolved» arrives within a minute.
5. Stop the worker, **Pause** the heartbeat, and comment the URL out again.


## Test 38: check the production API and the production admin web

Production runs on free plans (EXT-003, gate 4): the API on Northflank
(https://p01--api--mmps25fn9k9x.code.run, US Central), the database on Aiven
(PostgreSQL 18, DigitalOcean US West), and the admin web on Vercel Hobby
(https://emma-pilates-admin.vercel.app), whose `/api/v1` the Vercel proxy
sends to Northflank. [The release runbook](./runbooks/production-release.md)
says how a commit gets there and where each setting lives.

**What production can and cannot do yet.** It answers health, OpenAPI, and
every endpoint's validation and authorization, refuses untrusted admin
origins, stores data in Aiven and images in R2, and runs the worker (EXT-002)
and the daily backup (EXT-009). The first Administrator was activated through
a link printed in the `api` shell, so the admin web can be signed into
(step 4). Since EXT-001 the worker sends the authentication emails through
Resend (Test 56), and since LNK-001 their links open the apps on Android
(Test 57); iOS waits for gate 9. The transfer instructions are the studio's
real QR image (PAY-003).

1. From the repository root, with the commit Northflank shows on the `api`
   service:

   ```sh
   SMOKE_BASE_URL=https://p01--api--mmps25fn9k9x.code.run SMOKE_EXPECTED_RELEASE=<full commit hash> pnpm --filter @pilates/backend smoke
   ```

   It prints `"passed":true` (liveness, readiness with that release, OpenAPI,
   and an anonymous request refused `401` as a problem).
2. Through the admin web's proxy, an admin login from a foreign origin is
   refused before any password check:

   ```sh
   curl -s -X POST -H "Origin: https://attacker.example" -H "Content-Type: application/json" -d '{"email":"probe@example.com","password":"probe-password-123"}' https://emma-pilates-admin.vercel.app/api/v1/admin-web/authentication-sessions
   ```

   answers `403` `untrusted_origin`. (`/api/v1/authentication-sessions`, the
   mobile login, is not origin-checked and answers `401`.)
3. In a private browser window, open https://emma-pilates-admin.vercel.app and
   sign in with a made-up account (`probe@example.com`,
   `probe-password-123`). The form says «El correo o la contraseña no son
   correctos.»; DevTools → Network shows `authentication-sessions` `401`
   `authentication_failed` in RFC 9457 form; Application → Cookies holds only
   `__Host-emma-admin-client`, HttpOnly, Secure, SameSite Lax, Path `/`,
   host-only. Reload `/ajustes/planes`: the login page loads, not a `404`.
4. **Signed in** (WEB-010, verified 2026-10-14). In a private window with
   DevTools → Network (Preserve log), sign in as the production
   Administrator. `admin-web/authentication-sessions` answers `201` and
   `authentication-sessions/current` `200`. Before any screenshot of
   Application → Cookies, right-click the header and untick **Value** (the
   session cookie is a credential). The two cookies are
   `__Host-emma-admin-client` and `__Host-emma-admin-session`, both
   HttpOnly, Secure, SameSite Lax, Path `/`, host-only; `document.cookie` in
   the Console prints `''`. Pages load (empty while production has no
   Branches), a reload keeps the session, and «Cerrar sesión» returns to
   the login page, removes the session cookie, and keeps the client one;
   Back stays on the login page.
5. To re-measure the hops (ADR-0087), send
   `curl https://p01--api--mmps25fn9k9x.code.run/api/v1/hop-probe` and the same
   path through `https://emma-pilates-admin.vercel.app`, then search the path
   in the `api` service's Logs and open each line: `forwardedFor` is `1`
   directly and `2` through Vercel (measured 2026-10-13; a request with two
   forged `X-Forwarded-For` entries showed `3`, so Northflank appends).
   `TRUSTED_PROXY_HOPS=1`, plus one with the proxy proof, lands on the
   visitor.

Test 37 covers the production readiness monitor firing and recovering.

## Test 39: count database connections per process

Each process (the API and the worker) holds one Prisma pool and one pg-boss
pool, and `DATABASE_POOL_MAX` caps the two together (BE-018, ADR-0027). The
API gives pg-boss 1 connection and Prisma the rest, because jobs are sent
through Prisma's transaction; the worker splits the budget in half. Every pool
names itself in `application_name`.

1. With PostgreSQL 18 set up as in Test 2, copy the simulation database and
   build the backend:

   ```sh
   createdb -T pilates_dev_sim pilates_connections && pnpm --filter @pilates/backend build
   ```

2. In two terminals under `apps/backend`, start the API and the worker on the
   copy with the production value:

   ```sh
   DATABASE_URL="postgresql://$USER@localhost:5433/pilates_connections" DATABASE_POOL_MAX=4 node dist/src/main.js
   ```

   ```sh
   DATABASE_URL="postgresql://$USER@localhost:5433/pilates_connections" DATABASE_POOL_MAX=4 node dist/src/worker-main.js
   ```

3. Load every module at once: log in as `lucia@example.com` and
   `paola.mendoza@example.com` (`POST /api/v1/authentication-sessions`), then
   send 25 parallel requests each to `/health/ready`,
   `/api/v1/notifications/unread-count`, `/api/v1/plans`,
   `/api/v1/uploads/<any UUID>`, and
   `/api/v1/administrator/expense-categories`, while this runs in a third
   terminal:

   ```sh
   psql -d postgres -c "select application_name, count(*) from pg_stat_activity where datname = 'pilates_connections' group by 1 order by 1"
   ```

   You should see at most `pilates-api-pgboss` 1, `pilates-api-prisma` 3,
   `pilates-worker-pgboss` 2, and `pilates-worker-prisma` 2: eight in all.
   Every request answers `200` (the made-up upload `404`), none `5xx`.
   Before BE-018 the API alone reached 16 at `DATABASE_POOL_MAX=2`.
4. Stop both with Ctrl+C: the count drops to 0. Then
   `dropdb pilates_connections`.

**In production**, with the Aiven URL exported from a hidden prompt (never
printed), the same query against the database `emma` (with
`datname = 'emma'`) shows the `api` service's two pools within 4.

## Test 40: release a merge to staging, then promote it to production

Since EXT-017 ([ADR-0092](./adr/0092-release-to-staging-before-promoting-to-production.md))
a push to `main` whose `CI` run passes starts the `Release Staging`
workflow; production changes only when you start `Release Production`
([runbook](./runbooks/production-release.md)). Staging must be resumed
first if it is paused (runbook, «Pause and resume staging»).

0. Staging costs money while it runs (about $0.015 an hour for `api` and
   `worker` together, Pay as you go): resume both services before this test
   and **pause them again when you are done** (Test 74 has the steps and
   the cost check).
1. After a pull request merges, find the merge's staging release:

   ```sh
   gh run list --repo DaleneyRuben/emma-pilates --workflow release-staging.yml --limit 3
   ```

   A run for the merge commit appears a few seconds after its `CI` run
   passes (none while `CI` fails).
2. When it completes, read its stages:

   ```sh
   gh run view <run id> --repo DaleneyRuben/emma-pilates --log | grep -E "migrate (build|run)|api build|worker|readiness reports|outcome|passed|vercel.app"
   ```

   In order: the `migrate` build and run, the `api` build, `readiness
   reports <full hash>`, the `worker` build and rollout,
   `{"outcome":"released"}`, the smoke JSON with `"passed":true`, and the
   staging admin web deployment's URL.
3. Check staging yourself:

   ```sh
   curl -s https://p01--api--jmys6w5p8vlk.code.run/health/ready
   gh api repos/DaleneyRuben/emma-pilates/commits/<full hash>/statuses --jq '.[0] | {context, state}'
   ```

   answer `{"status":"ready","release":"<full hash>"}` and
   `{"context":"release/staging","state":"success"}`. Open
   https://emma-pilates-admin-staging.vercel.app: the sign-in screen loads and
   a wrong password answers with the usual error (the proxy reaches the
   staging API).
4. Promote it:

   ```sh
   gh workflow run release-production.yml --repo DaleneyRuben/emma-pilates
   ```

   The run's first step prints `{"outcome":"promote","sha":"<full hash>"}`,
   then the same release stages against production, the smoke JSON, and the
   production admin web deployment. Production's `/health/ready`
   (https://p01--api--mmps25fn9k9x.code.run/health/ready) then reports the
   same hash.
5. Refusals: `gh workflow run release-production.yml -f sha=<an older main
   commit with no staging status>` ends at the first step with `did not pass
   staging (release/staging is missing)`; a commit behind production ends
   with `is behind production's …`. Nothing is deployed in either case.
6. Two merges in quick succession: only the newest pending staging release
   runs; one whose commit is no longer main's head ends `superseded`, deploys
   nothing, and records no status.
7. The production release ends with the smoke check against production
   (`SMOKE_API_DOCUMENTATION=hidden`, Test 3), so a release that serves
   Swagger on production fails there. Copying production's data into
   staging is a separate, last-resort workflow (Test 74). When a
   release fails, the runbook's «When a release fails», «Release a commit
   by hand», and «Change a setting» sections say what to read in
   Northflank and Vercel, how to release a commit without the workflow,
   and that a secret edit needs a manual restart.

## Test 41: check that the QR is the only transfer instruction

Since PAY-003 the backend no longer reads `TRANSFER_BENEFICIARY_NAME`,
`TRANSFER_BANK_NAME`, or `TRANSFER_ACCOUNT_NUMBER`; only
`TRANSFER_QR_IMAGE_PATH` remains, and production refuses to start without it.
Since WEB-038 that file is only the fallback: the route serves the QR the
Administrator uploads in **Ajustes › QR del estudio** (Test 128) and reads
the file only while nothing was uploaded.
`GET /transfer-instructions` keeps its three bank fields, always empty and
marked deprecated in the contract, so app builds from before PAY-003 keep
working until no supported release reads them. Start the API on
`pilates_dev_sim` with fixtures loaded (Test 5A).

1. Log in as Sofía and read the instructions:

   ```sh
   TOKEN=$(curl -s -X POST http://127.0.0.1:3100/api/v1/authentication-sessions -H 'content-type: application/json' -d '{"email":"sofia@example.com","password":"emma-local-2026"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['credential'])")
   curl -s -i http://127.0.0.1:3100/api/v1/transfer-instructions -H "authorization: Bearer $TOKEN"
   ```

   The answer is `200` with `Cache-Control: no-store` and
   `{"beneficiaryName":"","bankName":"","accountNumber":"","qrImageUrl":"/api/v1/transfer-instructions/qr"}`.
2. `curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://127.0.0.1:3100/api/v1/transfer-instructions/qr -H "authorization: Bearer $TOKEN"`
   prints `200 image/png`; without the header both routes answer `401`.
3. In the Client app (Test 10 B), open **Pago por transferencia**: the QR card
   holds the QR and the "Escanea el código…" line only. The app no longer
   calls `GET /transfer-instructions` (the API's request log shows
   `/purchase-intents/current` and `/transfer-instructions/qr` only).
4. Setting the three retired variables changes nothing: the API starts and
   the answer above stays empty.

## Test 42: store uploads in S3-compatible storage (Cloudflare R2)

Since EXT-002 the API and the worker keep uploaded images in one object store
chosen by `OBJECT_STORAGE` ([ADR-0088](./adr/0088-proxy-upload-bytes-through-the-api.md)):
`local` (the default: `UPLOADS_LOCAL_STORAGE_ROOT` on disk, used locally and in
CI) or `s3` (production, on Cloudflare R2). The apps still send
the bytes to `PUT /api/v1/uploads/{id}/object`; the API writes them to the
store, so no contract changed. Production refuses to start unless
`OBJECT_STORAGE=s3` and the four `OBJECT_STORAGE_*` settings are set, with an
HTTPS endpoint.

### A. Run the S3 adapter locally against MinIO

1. Install and start MinIO on ports the project does not otherwise use:

   ```sh
   brew install minio
   MINIO_ROOT_USER=pilateslocal MINIO_ROOT_PASSWORD=pilateslocalsecret minio server --address 127.0.0.1:9100 --console-address 127.0.0.1:9101 ~/minio-pilates
   ```

   Create the bucket `pilates-local` in the console at http://127.0.0.1:9101.
2. Run the integration suite with the S3 spec enabled (it is skipped without
   the endpoint; CI runs it against S3Mock):

   ```sh
   OBJECT_STORAGE_TEST_ENDPOINT=http://127.0.0.1:9100 \
   OBJECT_STORAGE_TEST_ACCESS_KEY_ID=pilateslocal \
   OBJECT_STORAGE_TEST_SECRET_ACCESS_KEY=pilateslocalsecret \
   TEST_DATABASE_URL="postgresql://$USER@localhost:5433/pilates_test_fixtures" \
   pnpm --filter @pilates/backend test:integration -- test/storage
   ```

   Three cases pass: a 1 MB object comes back byte for byte, `put` refuses an
   existing key while `replace` overwrites it, and `delete` is idempotent.
3. Start the API and the worker on `pilates_dev_sim` with the S3 settings
   (`OBJECT_STORAGE=s3`, `OBJECT_STORAGE_ENDPOINT=http://127.0.0.1:9100`,
   `OBJECT_STORAGE_BUCKET=pilates-local`, and the MinIO user and password as
   the access key and secret). Upload a receipt from the Client app (Test 10 B)
   and a profile photo (Test 19): both reach `READY`, the bucket holds
   `private/transfer_receipt/<id>/readable` and `thumbnail` (or
   `private/profile_photo/<id>/display` and `thumbnail`), the `pending/` copy is
   gone, and nothing new appears under `apps/backend/.data/uploads`.

### B. Production

1. Upload a receipt through the production API (any signed-in Account may
   upload; Test 7 lists the four calls). `GET /api/v1/uploads/{id}` answers
   `ready` within a few seconds; it stays `processing` if the worker service
   is down.
2. In Cloudflare, R2 → `emma-pilates-prod-images` → Objects shows the two
   variants under `private/transfer_receipt/<id>/`.
3. Northflank → `worker` → Logs shows the finalize job for the upload (and
   `authentication_email_disabled` once at start only while the worker has
   no `RESEND_API_KEY`, Test 56).

### C. The first Administrator without email

On an environment whose worker cannot send email yet, the first
Administrator's Activation Link is read from the queue in the `api`
service's shell, right after the bootstrap command
([runbook](./runbooks/first-administrator-bootstrap.md)); this is how
production's first Administrator was activated before EXT-001:

```sh
node dist/src/administrator-activation-link-main.js
```

It prints `activation_link_found` with a link to the admin web's
`/crear-contrasena` page, or `activation_link_not_found` (exit 1) when no
current link is queued. Locally, on a disposable database after
`admin:bootstrap`, `POST /api/v1/authentication-links/inspection` with the
printed token answers `{"status":"current","purpose":"activation"}`.

## Test 43: back up the database and restore the dump

Since EXT-009 Northflank's scheduled `backup` job runs
`node dist/src/database-backup-main.js` every day at 03:00 in La Paz: it
counts the five tables the restore drill compares, writes a custom-format
`pg_dump` (version 18, over TLS verified against Aiven's CA), uploads it once
as `daily/<database>-<UTC time>.dump`, copies it over
`monthly/<database>-<La Paz month>.dump`, and pings Better Stack («Database
backup»), or `…/fail` when a step failed or the dump is under half the size of
the one before. R2's lifecycle rules delete `daily/` after 30 days and
`monthly/` after 365; the job never deletes
([runbook](./runbooks/backups-and-restore-drills.md)).

### A. Run the job locally against MinIO

1. Start MinIO as in Test 42 A and create a bucket for the dumps (the
   console at http://127.0.0.1:9101, or
   `aws --endpoint-url http://127.0.0.1:9100 s3 mb s3://pilates-backups` with
   the MinIO user and password as `AWS_ACCESS_KEY_ID` and
   `AWS_SECRET_ACCESS_KEY`).
2. Run the job on `pilates_dev_sim` with PostgreSQL 18's `pg_dump`:

   ```sh
   cd apps/backend
   DATABASE_URL="postgresql://$USER@localhost:5433/pilates_dev_sim" \
   BACKUP_STORAGE_ENDPOINT=http://127.0.0.1:9100 \
   BACKUP_STORAGE_BUCKET=pilates-backups \
   BACKUP_STORAGE_ACCESS_KEY_ID=pilateslocal \
   BACKUP_STORAGE_SECRET_ACCESS_KEY=pilateslocalsecret \
   BACKUP_PG_DUMP_PATH=/opt/homebrew/opt/postgresql@18/bin/pg_dump \
   pnpm backup:run
   ```

   It prints one `database_backup_succeeded` line with the key, the monthly
   key, `sizeBytes` (about 300 KB for the fixtures), `sha256`, and
   `rowCounts`, and exits 0. The bucket holds the daily key and the monthly
   copy. A second run reports the first one's size as `previousSizeBytes`.
   With PostgreSQL 14's `pg_dump` the run prints `database_backup_failed`
   with `stage` `dump` and the server version mismatch, and exits 1.
3. Check the bucket against the retention rules:

   ```sh
   BACKUP_STORAGE_ENDPOINT=http://127.0.0.1:9100 \
   BACKUP_STORAGE_BUCKET=pilates-backups \
   BACKUP_STORAGE_ACCESS_KEY_ID=pilateslocal \
   BACKUP_STORAGE_SECRET_ACCESS_KEY=pilateslocalsecret \
   BACKUP_DATABASE=pilates_dev_sim pnpm backup:check
   ```

   It prints `"passed": true` with the counts and the latest dump, and lists
   `problems` otherwise (`no_daily_dump`, `latest_daily_stale`,
   `latest_daily_shrank`, `daily_missing`, `monthly_missing`,
   `daily_kept_too_long`, `monthly_kept_too_long`), exiting 1.

### B. Restore the dump into a throwaway database

Follow the drill in the
[runbook](./runbooks/backups-and-restore-drills.md#restore-drill) with the
MinIO bucket in place of R2. On 2026-10-14 the `pilates_dev_sim` dump restored
in 1.1 s with `pg_restore --no-owner --no-acl --exit-on-error`; its SHA-256
matched the object's `sha256` metadata, `prisma migrate status` said «Database
schema is up to date!», the five row counts equalled the job's `rowCounts`,
the API on port 3199 against the copy passed `pnpm smoke`, and the
fixture-free checks gave 2 audit guards, 4 ledger triggers, no negative
balance, and no Client without exactly one live Account.

### C. The automated checks

- `pnpm --filter @pilates/backend test` covers the key names, the retention
  check, the run's order and failures, the `pg_dump` arguments and settings,
  the bucket adapter, and the release's backup build stage.
- The integration suite's `test/storage/s3-backup-store` spec runs against
  MinIO (and S3Mock in CI) when `OBJECT_STORAGE_TEST_ENDPOINT` is set;
  `test/backup` counts the drill tables on a disposable database and, when
  `BACKUP_TEST_PG_DUMP_PATH=/opt/homebrew/opt/postgresql@18/bin/pg_dump` is
  set, writes a real dump (CI's runner has no `pg_dump` 18, so it skips that
  case).

### D. The job's image

`apps/backend/Dockerfile` installs `postgresql-client-18` from PostgreSQL's
repository only when built with `--build-arg POSTGRESQL_CLIENT_MAJOR=18`
(Northflank's `backup` job sets it); the API, worker, and `migrate` images
build without it and have no `pg_dump`. Checked on 2026-10-14: the backup
image is 274 MB compressed against 256 MB, `pg_dump --version` reports 18.6,
and against a TLS PostgreSQL 18 signed by a throwaway CA, with production's
`DATABASE_URL` shape, the job succeeded with the right CA mounted at
`/etc/secrets/emma-ca.pem` and both the row count (node-pg) and `pg_dump`
refused a wrong CA (`certificate verify failed`). In production the image
refuses to start without an HTTPS storage endpoint and `BACKUP_HEARTBEAT_URL`.

### E. Production

1. Northflank → job `backup` → **Run**. The run ends Success in under 30 s,
   and its log has one `database_backup_succeeded` line with the key, the
   size, the SHA-256, and the row counts (the first run, 2026-10-14: 286,411
   bytes).
2. Cloudflare → R2 → `emma-pilates-prod-backups` shows the dump under
   `daily/` and the month's copy under `monthly/`, both the logged size.
3. Better Stack «Database backup» shows the heartbeat a minute later.
4. The weekly check and the restore drill run from the Mac with the
   read-only token, as the
   [runbook](./runbooks/backups-and-restore-drills.md) shows.

## Test 44: check worker and admin-web error reporting and the progress-gated heartbeat

Since EXT-011 the worker reports to Better Stack like the API: every failed
scheduled sweep and every finalize-upload job that fails unexpectedly or is
dead-lettered, as service `worker` with a `job` tag (the sweep's name, such
as `evaluation_reminders`, or the queue `uploads.finalize.v1`) and the error
code; never the message or job data. The admin web reports uncaught errors,
unhandled rejections, and render errors (including the startup error page)
as service `admin-web`, only when `VITE_ERROR_REPORTING_DSN` is set at build
time (Vercel Production only); since WEB-032 a page that crashes inside the
shell (Test 64) and every read or write TanStack Query gave up on (a 5xx or
an unreachable backend, once per failure, after its retry) are reported too;
4xx API answers are never reported, and no message, page URL, user, or
breadcrumbs leave the browser. Stacks are
minified: no source maps are uploaded. Since EXT-012 the browser sends its
events to its own origin, `/api/monitoring/envelope`, and a Vercel Function
(the dev server locally) forwards them to the DSN's ingest, so Brave Shields
and ad blockers no longer drop them. The function forwards only envelopes
addressed to the configured DSN (403 otherwise), only POST (405), only up to
64 KB (413), and nothing at all without a DSN (404); it sends the body alone,
without cookies, browser headers, or the client's address.

The worker's 30-second heartbeat pings Better Stack «Worker heartbeat» only
while the worker makes progress (ADR-0066): the oldest ready
`uploads.finalize.v1` job (and the authentication email job, once email is
enabled) is under 5 minutes old, and every sweep succeeded within twice its
interval plus 2 minutes (4 minutes for the every-minute sweeps, 12 for
purchase-intent expiry, 2 hours 2 minutes for the hourly ones). Otherwise it
logs `worker_progress_stalled` with the reasons once per change, skips the
ping, and logs `worker_progress_resumed` when they clear.

### A. Locally, against a receiver on the Mac

1. Save this receiver as `receiver.mjs` outside the repository and start it;
   it prints each error event and each ping:

   ```js
   import { createServer } from 'node:http';
   import { createServer as createTls } from 'node:https';
   import { readFileSync } from 'node:fs';
   const handler = (req, res) => {
     const chunks = [];
     req.on('data', (chunk) => chunks.push(chunk));
     req.on('end', () => {
       const body = Buffer.concat(chunks).toString();
       if (req.url.startsWith('/ping')) console.log('ping', new Date().toISOString());
       else for (const line of body.split('\n').slice(1)) if (line.includes('"exception"')) console.log(line);
       res.writeHead(200, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' });
       res.end('{}');
     });
   };
   createServer(handler).listen(8799);
   createTls({ key: readFileSync('key.pem'), cert: readFileSync('cert.pem') }, handler).listen(8800);
   ```

   The heartbeat URL must be HTTPS, so make a throwaway certificate next to
   it first:
   `openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 2 -subj "/CN=localhost" -addext "subjectAltName=IP:127.0.0.1"`.
2. Copy the simulation database, build, and start the worker on the copy:

   ```sh
   createdb -T pilates_dev_sim pilates_test_monitoring
   cd apps/backend && pnpm build
   NODE_EXTRA_CA_CERTS=<dir>/cert.pem \
   DATABASE_URL="postgresql://$USER@localhost:5433/pilates_test_monitoring" \
   ERROR_REPORTING_DSN=http://publickey@127.0.0.1:8799/1 \
   WORKER_HEARTBEAT_URL=https://127.0.0.1:8800/ping \
   RELEASE_ID=monitoring-local \
   node --env-file=.env dist/src/worker-main.js
   ```

   The receiver prints a ping every 30 seconds.
3. **A failing sweep.** Break the every-minute reminder sweep:
   `psql -d pilates_test_monitoring -c "alter table booking.evaluations rename column hour_reminder_recorded_at to hour_reminder_recorded_at_broken"`.
   Within a minute the worker logs `evaluation_reminders_failed` and the
   receiver prints an event with type `PrismaClientKnownRequestError`, tags
   `service` `worker`, `error_code` `P2022`, `job` `evaluation_reminders`,
   and no message. About 4 minutes after the sweep's last success the worker
   logs `worker_progress_stalled` with `sweep_stale:evaluation_reminders`
   and the pings stop. Rename the column back; within a minute it logs
   `worker_progress_resumed` and the pings return.
4. **A stuck queue.** Pause the worker (`kill -STOP <node pid>`), add an
   upload job that has waited 10 minutes, and hold a lock on it so the
   worker skips it:

   ```sh
   psql -d pilates_test_monitoring -Atc "insert into pgboss.job (name, data, state, start_after) values ('uploads.finalize.v1', '{\"version\":1,\"imageAssetId\":\"0ae2701e-f8ac-4c8a-8cf0-65182ee0fc1d\"}', 'created', now() - interval '10 minutes') returning id"
   psql -d pilates_test_monitoring -c "begin; select id from pgboss.job where id = '<id>' for update; select pg_sleep(120); commit;" &
   kill -CONT <node pid>
   ```

   At the next heartbeat the worker logs `worker_progress_stalled` with
   `queue_stuck:uploads.finalize.v1` and skips the ping. When the lock ends,
   the worker completes the job, logs `worker_progress_resumed`, and pings
   again.
5. **The admin web.** Start the API on the same copy (`PORT=3100`) and the
   admin web with a local DSN:
   `VITE_ERROR_REPORTING_DSN=http://publickey@127.0.0.1:8799/2 pnpm dev:admin`.
   At 1440 and 420 px the login page and, after logging in as
   `paola.mendoza@example.com`, the schedule look exactly as before. A wrong
   password shows «El correo o la contraseña no son correctos.» and nothing
   reaches the receiver. In the browser console, run
   `setTimeout(() => { throw new TypeError('x') }); Promise.reject(new RangeError('y'))`:
   two events arrive (`TypeError` from `onerror`, `RangeError` from
   `onunhandledrejection`), tagged `service` `admin-web`, without the
   message or the page URL. The receiver logs each request with
   `user-agent` `node` and `content-type` `application/x-sentry-envelope`
   and no `origin` or `referer`: the dev server's tunnel sent it, not the
   browser, whose network panel shows only
   `POST http://localhost:5173/api/monitoring/envelope`. Stop the API and
   reload `/`: the startup error page appears and one `ApiError` event
   arrives through React's root error handler.
6. **The tunnel refuses other destinations.** With the dev server still up:
   `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5173/api/monitoring/envelope`
   prints `405`, and
   `curl -s -o /dev/null -w "%{http_code}\n" -X POST --data-binary $'{"dsn":"http://publickey@evil.example/2"}\n{}' http://localhost:5173/api/monitoring/envelope`
   prints `403`; the receiver prints nothing for either.
7. Stop everything and `dropdb pilates_test_monitoring`.

Verified on 2026-10-14 (EXT-011): every step above as described, with 7
events in all and none holding an email, a message, a URL, or request data.
Step 5 through the tunnel and step 6 verified on 2026-10-14 (EXT-012) at
1440 and 420 px: 4 events, all sent by the dev server, none holding an
email, a message, or a URL.

### B. In production

1. The worker inherits `ERROR_REPORTING_DSN` from Northflank's `production`
   group, so its events go to `emma-pilates-api` in Better Stack with the
   `service` tag `worker`.
2. The admin web reports only when Vercel Production has
   `VITE_ERROR_REPORTING_DSN`; a change to it needs a redeploy, because Vite
   inlines it at build time and the tunnel function reads it at deploy time.
   With Brave Shields **up** on https://emma-pilates-admin.vercel.app, run
   `setTimeout(() => { throw new TypeError('tunnel check') })` in the
   console: the Network tab shows `POST /api/monitoring/envelope` answered
   `200` (nothing to `betterstackdata.com`), and the error appears in
   `emma-pilates-admin` within a minute, environment `production`, Users 0,
   no message. `curl -s -o /dev/null -w "%{http_code}\n" -X POST --data-binary $'{"dsn":"https://k@evil.example/1"}\n{}' https://emma-pilates-admin.vercel.app/api/monitoring/envelope`
   prints `403`. Verified on 2026-10-14 (EXT-012, release `a5832790`): with
   Shields up («0 trackers, ads, and more blocked») the `envelope` fetch
   answered `200` and the `TypeError` reappeared in `emma-pilates-admin`,
   `production`, Users 0; `GET` answered `405` and garbage `400`.
3. «Worker heartbeat» goes Down when the worker stops making progress, not
   only when it stops; the worker's logs in Northflank show
   `worker_progress_stalled` with the reasons.

## Test 45: install and run the EAS development builds

Expo Go cannot receive remote push notifications, so push work (NOT-002) runs
on **development builds**: each app's own native binary with the Expo
development client, built by EAS from the `development` profile (REL-001,
gate 6). They load JavaScript from your Metro server like Expo Go does, so a
JavaScript change needs no new build; a native change (a new native module,
permission, or plugin) does, and each build spends one of the free plan's
monthly builds (15 iOS and 15 Android).

**Get the builds.** List them with
`cd apps/client-mobile && eas build:list --profile development --limit 4`
(the same in `apps/staff-mobile`); `eas whoami` must print `daleneyfernando`
first (the Mac also has a work Expo login). Each finished build has an
artifact URL: a `.tar.gz` holding `EmmaPilates.app` (or
`EmmaPilatesStaff.app`) for the iOS Simulator, and an `.apk` for Android.
Building again is
`eas build --platform all --profile development --non-interactive --no-wait`
from the app folder, only after a native change.

**Install.** iOS:
`curl -sL <tar.gz url> | tar -xz -C <folder>` and
`xcrun simctl install <udid> <folder>/EmmaPilates.app` on the iPhone 16 Pro
(`49C1E5FE-…`) and the iPad Pro 11 (`57B2FBC4-…`). Android: boot the
emulator (`~/Library/Android/sdk/emulator/emulator -avd Medium_Phone_API_36.1`),
then `adb install -r client.apk` and `adb reverse tcp:3100 tcp:3100` (and
`tcp:8082`, `tcp:8083`) so the emulator reaches the API and Metro at
`127.0.0.1`.

**Run.** Start the API on `pilates_dev_sim` and each Metro with
`EXPO_PUBLIC_API_URL=http://127.0.0.1:3100/api/v1 ./node_modules/.bin/expo start --dev-client --port 8083`
(client) or `--port 8082` (staff). Open the app: its launcher lists both
Metro servers; tap the app's own server, or open
`emmapilates-client://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8083`
(`xcrun simctl openurl <udid> …` or
`adb shell am start -a android.intent.action.VIEW -d … com.emmapilates.client`;
`emmapilates-staff://` and port 8082 for the Staff app). iOS asks «Open in
"Emma Pilates"?» first; the first launch shows the developer-menu intro
(«Continue»), and the floating «Tools» gear opens the menu afterwards.

**Maestro on a development build.** Maestro needs a Java runtime; the Mac has
none on its `PATH`, so use Android Studio's:
`export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`.
Then pass the installed app instead of Expo Go:

```sh
cd apps/client-mobile
maestro --udid <udid> test -e APP_ID=com.emmapilates.client \
  -e "APP_LINK=emmapilates-client://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8083" \
  -e PASSWORD=emma-local-2026 .maestro/book-and-cancel-class.yaml
```

For Android, `--device emulator-5554` instead of `--udid`. The login subflows
answer iOS's «Open» prompt and the developer-menu intro, so the flows of
Test 19 run unchanged. Since NOT-002 the apps also offer notifications
(«¿Te avisamos?») after a booking or an Evaluation and on a Staff role's first
home; the journeys answer «Ahora no» through each app's
`subflows/dismiss-push-permission.yaml`, and Test 46 tests the sheet itself.
A development build installed since NOT-002 has `expo-notifications` and the
Firebase configuration; an older one cannot receive push, so reinstall from
the latest `development` build.

## Test 46: push notifications on the development builds

Push (NOT-002) runs only on the development builds of Test 45: Expo Go cannot
receive remote push. Android receives real pushes through Firebase on the
emulator. iOS registers on the Simulators, but real delivery needs the APNs
key (gate 9), so the Simulators are checked with `xcrun simctl push`.

**Before you begin.**

- Load the fixtures on `pilates_dev_sim` (Test 19, «Before a run»). Start the
  API (port 3100) and the **worker**, both with `apps/backend/.env`:
  `DATABASE_URL="postgresql://$USER@localhost:5433/pilates_dev_sim" node --env-file=.env dist/src/worker-main.js`
  after `pnpm --filter @pilates/backend build`. The worker sends the pushes,
  and `.env` holds `EXPO_ACCESS_TOKEN`: enhanced push security is on for
  `emma-pilates`, so Expo refuses a push without the token
  ([infrastructure](./architecture/infrastructure.md), «Settings and
  secrets»). Ask the user to add the line if it is missing; never paste the
  value into a chat.
- Install the latest development builds (Test 45) on the Android emulator,
  the iPhone 16 Pro, and the iPad Pro 11, and start both Metro servers.
- On Android, `adb reverse` ports 3100, 8082, and 8083 as in Test 45.

**A. The permission sheet (all three devices).**

1. Client: sign in as `lucia@example.com`, open Reservar, book a class.
   After «Reserva confirmada» the sheet rises centred on Marfil with a bell
   disc, «No te pierdas ninguna clase» and «Te avisamos antes de cada clase y
   cuando haya novedades sobre tus reservas, tu plan o tus pagos.» (the Staff
   app keeps «¿Te avisamos?» with its own text). It does **not** show at sign-in. It also follows a Waitlist join
   and «Evaluación confirmada».
2. Tap «Activar notificaciones»: only now does the system prompt appear
   («Allow Emma Pilates to send you notifications?» on Android, «"Emma
   Pilates" Would Like to Send You Notifications» on iOS). Allow it. The API
   log shows `PUT /api/v1/notifications/devices/current` 204 once or twice,
   then no more. A steady stream of them is a token-listener loop. The
   database has an active row:
   `select platform, deactivated_at from system.account_devices;`.
3. Staff: sign in as `paola.mendoza@example.com`. The sheet shows on
   «Pagos pendientes» with the Staff text.
4. «Ahora no» hides the sheet for 30 days. A reinstall resets it (iOS) or
   clears the app's data (Android).
5. Deny on one device (iOS «Don't Allow»): the API logs
   `POST …/devices/current/deactivate` 204, and Perfil → Notificaciones shows
   «Las notificaciones están desactivadas en este dispositivo…» with «Abrir
   Ajustes», which opens the system Settings.

**B. A real push on Android, with sound.** Send the app to the background
(Home), then, as Paola, cancel a Session Lucía has booked:
`POST /api/v1/administrator/sessions/{id}/cancel` with an `idempotency-key`
(sign in with `POST /api/v1/authentication-sessions`, header
`x-client-identifier`). Within seconds the shade shows «Clase cancelada»
with the full inbox text and the bell icon on channel `actionable`
(`adb shell dumpsys notification --noredact | grep emmapilates`).
`pgboss.job` has a completed `notifications.push-dispatch.v1` job, and
`system.notification_deliveries` has a `submitted` row with a ticket.

**C. A silent push.** A silent type (`payment_confirmed`,
`subscription_expiring`, `evaluation_booked`, `evaluation_cancelled`)
arrives on channel `updates`, with no bell, in the shade's quiet section.
For example, confirm one of Lucía's transfer Payments as Paola (Test 10).
Private types show generic lock-screen copy, never names, amounts, or
reasons («Comprobante rechazado» / «Revisa tu pago en la app.»).

**D. Taps.** Tap the notification. The API logs
`POST /api/v1/notifications/{id}/read` 204, and the app opens the inbox's
destination: Mis reservas for a Session, Mi plan for a Subscription,
«Revisar pago» for an Administrator's payment. Two Android traps:

- A **force-stopped** app (`am force-stop`, or «Force stop» in Settings)
  gets no FCM pushes until it is opened again. That is Android's rule. Use
  Home, or `adb shell am kill` while it is in the background, for «closed».
- **Cold starts** need a `preview` or store build. Check two cases. First,
  the task still in Recents: Home, then `adb shell am kill com.emmapilates.client`
  until `adb shell pidof com.emmapilates.client` prints nothing (one `am kill`
  sometimes leaves the process alive). Android then reopens the old task
  (`START … result code=2` in `adb logcat`) and delivers the tap through
  `onNewIntent`, which Expo drops before the app has loaded; the
  `@pilates/mobile-core/launch-tap-plugin` config plugin forwards it, and the
  tap marks read and routes. Second, the task removed
  (`adb shell am stack remove <task id>`, the id from
  `adb shell dumpsys activity recents`): a new task (`result code=0`) routes
  too. Checked 2026-10-15 on a release build of the Client app. The
  development build's launcher relaunches the app without the notification,
  so cold taps there do not route.

**E. Receipts.** Fifteen minutes after a send, the worker's 5-minute sweep
reads Expo's receipts: `delivered`, or `failed` with
`device_not_registered` and the device deactivated. That last case is what
happens to the row left by an uninstalled app. A delivery still without a
receipt after 24 hours becomes `discarded`.

**F. iOS with `simctl push`.** Background the app and send an Expo-shaped
payload. The identifiers go under `body`. Use a real unread entry of the
signed-in Account so the read call succeeds:

```sh
cat > push.apns <<'JSON'
{
  "Simulator Target Bundle": "com.emmapilates.client",
  "aps": { "alert": { "title": "Clase cancelada", "body": "Tu clase de Reformer Pilates fue cancelada." },
           "sound": "default", "badge": 2 },
  "body": { "notificationId": "<unread notification id>", "type": "session_cancelled",
            "destinationType": "session", "destinationId": "<session id>" }
}
JSON
xcrun simctl push <udid> com.emmapilates.client push.apns
```

Tap the banner while it shows (Notification Center taps do not open the app
on the Simulator). The entry is marked read and Mis reservas opens. This
works from a cold start too (`xcrun simctl terminate` first). Leave out
`sound` for a silent push.

**G. Badge and sign-out.** The app-icon badge equals the inbox's unread
count (Perfil's count): check it on the iOS Home Screen. Stock Android
launchers show a dot, not a number, so the badge call there is best-effort.
Sign out: the badge clears, and the device row becomes
`deactivation_reason = 'logout'`.

## Test 47: check mobile error reporting

Since EXT-013 both apps report to Better Stack through `@sentry/react-native`
when the bundle was built with `EXPO_PUBLIC_ERROR_REPORTING_DSN`: uncaught
errors, unhandled promise rejections, and render errors a screen's
«Algo salió mal» boundary caught, tagged `service` `client-mobile` or
`staff-mobile`. The environment is `development` for any bundle Metro
serves, otherwise the build's update channel (`preview`, `production`). No
message, breadcrumbs, user, device context, screenshot, session, or tracing
leaves the device, and 4xx API answers are never reported. Without the DSN
nothing starts. A development build made before EXT-013 has no Sentry native
module: JavaScript errors still arrive (without a release), and native
crashes need a build that has it.

### A. Locally, against a receiver on the Mac

1. Save Test 44's receiver (the HTTP half is enough) and start it on port
   8799. For the emulator, `adb reverse tcp:8799 tcp:8799`.
2. Add a temporary probe at the end of the app's `index.ts` (never commit
   it):

   ```ts
   setTimeout(() => {
     throw new TypeError("probe lucia@example.com");
   }, 15000);
   setTimeout(() => {
     void Promise.reject(new RangeError("rejection lucia@example.com"));
   }, 16000);
   ```

3. Start Metro with a local DSN, for example
   `EXPO_PUBLIC_ERROR_REPORTING_DSN=http://publickey@127.0.0.1:8799/3 ./node_modules/.bin/expo start --dev-client --port 8091`,
   and open the development build on it (Test 45). Fifteen seconds after
   the bundle loads the red «Uncaught Error» screen shows the probe, and the
   receiver prints two events: `TypeError` (mechanism `onerror`, level
   `fatal`) and `RangeError` (`onunhandledrejection`), environment
   `development`, the app's `service` tag, frames named
   `app:///main.jsbundle` (iOS) or `app:///index.android.bundle` (Android),
   and no message, email, user, breadcrumbs, or contexts. No «Sentry»
   alert appears, and «Dismiss» shows the login screen as usual.
4. Remove the probe.

Verified on 2026-10-15 (EXT-013) on the EAS development builds from Metro:
both apps on the iPhone 16 Pro, the iPad Pro 11, and the Android emulator,
12 events in all, none holding the email, the message, or a URL.
Step C 1–2 verified the same day against `emma-pilates-mobile`: 12
exceptions in 4 groups (each error type once per bundle name), all
`development`, Users 0, no message.

### B. Source maps (release builds only)

Release builds name their source map by a debug id that Metro injects (the
apps' `metro.config.js`). Check it without a build:
`expo export --platform ios --source-maps --output-dir <dir>` in an app
folder; the `.hbc.map` has a `debugId` and the `.hbc` holds the same id as
`sentry-dbid-<id>`. An EAS `preview` or `production` build uploads the map
when its EAS environment has `SENTRY_URL`, `SENTRY_ORG`, `SENTRY_PROJECT`,
and `SENTRY_AUTH_TOKEN` (see the mobile release runbook); without them the
build log shows a failed upload and the build still succeeds. Development
builds never upload.

### C. In Better Stack

1. Start Metro with the real DSN instead of the local one
   (`EXPO_PUBLIC_ERROR_REPORTING_DSN=<emma-pilates-mobile DSN>`), add the
   probe, and open each app.
2. In Better Stack (Brave), Errors → `emma-pilates-mobile`: a `TypeError`
   and a `RangeError` appear within a minute for each app, environment
   `development`, tag `service` `client-mobile` or `staff-mobile`, Users 0,
   and no message.
3. After the next native build (Test 45), repeat with the build itself: the
   event also carries the release (`com.emmapilates.client@1.0.0+<build>`),
   and an EAS release build with the upload variables shows readable frames.

## Test 48: install from Play Internal testing and use production

Needs a phone or tablet whose Play Store is signed in with an account on the
«Equipo interno» list (mobile release runbook).

### A. Install
1. Open each app's «Join on the web» link (Play Console → the app → Test and
   release → Testing → Internal testing → Testers) in the device's browser,
   accept, and install. Expected: the listing shows
   `com.emmapilates.client (unreviewed)` or `com.emmapilates.staff
   (unreviewed)`, and the app opens without a red screen.

### B. Staff app on production
1. Log in with the production Administrator. Expected: the Administrator
   destinations, with every Branch.

### C. Client app on production
1. Register with an address you control. Expected: the «check your email»
   screen. Since EXT-001 the verification email arrives (Test 56); before
   it, none did, and step 2 stood in for it.
2. In the Northflank `api` shell run
   `node dist/src/client-email-verification-main.js <that address>`.
   Expected: `"status":"verified"`; a second run answers `not_found`.
3. Log in with that address and password. Expected: Home.

Verified locally on 2026-10-15 against `pilates_dev_sim` (API from
`dist/`, no worker): a registration answered 202, the command answered
`not_found` for another address, `verified` for the address in capitals,
`not_found` on a rerun, and `POST /api/v1/authentication-sessions` then
returned a credential.

Verified on production on 2026-10-15 by the user on an Android phone with
the Play Internal testing builds (versionCode 2): A, B, and C, then a full
booking run (Plan bought, receipt uploaded and approved in the Staff app,
class booked) with push notifications, including a tap with the app closed.

## Test 49: forms stay above the keyboard on Android

Android draws edge to edge since Expo 57, so the window no longer shrinks for
the keyboard; every form now lifts itself above it (MOB-058). Run it on the
development builds of Test 45 on the Android emulator, and on the iPhone 16
Pro and iPad Pro 11 to check that iOS still behaves as before. Type with the
on-screen keyboard: `adb shell input text` switches Gboard to its floating
hardware-keyboard toolbar, which covers nothing and proves nothing
(`adb shell pm clear com.google.android.inputmethod.latin` puts it back).

1. Client login: tap «Contraseña». Expected: the form slides up so the field
   and «Iniciar sesión» are both above the keyboard.
2. «Regístrate»: tap «Confirmar contraseña». Expected: the field stays above
   the keyboard, and a swipe up brings «Crear cuenta» into view with the
   keyboard still open.
3. Signed in as `lucia@example.com`: Perfil → Editar → tap «Nombre».
   Expected: «Guardar cambios», pinned under the form, rises above the
   keyboard. Perfil → «Cambiar contraseña» and «Cerrar mi cuenta» behave the
   same way with their own buttons.
4. Staff, signed in as `camila.rojas@example.com`: «Nuevo cliente» → tap
   «Teléfono (opcional)». Expected: the field and «Crear cuenta» stay above
   the keypad. As the Administrator, «Revisar pago» → «Rechazar» lifts its
   reason field the same way.

Verified on 2026-10-15 on the Android emulator (Medium Phone, API 36) with
the development builds: before the fix the keyboard's top edge (y 1500 of
2400) hid «Iniciar sesión» (y 1376–1512); after it the button sat at
y 1085–1221. Steps 1–4 passed in both apps on the emulator, the iPhone 16
Pro, and the iPad Pro 11 (Staff login included; iOS was never affected and
still behaves), except the Administrator's rejection reason (not run: it
needs a pending transfer). On iOS the keyboard appears a few seconds after
the tap; wait for it before judging the screen.

## Test 50: submit buttons show they are working

From the tap until the request answers, the button that sent it keeps its
colour and size, shows a spinner in place of its label, ignores further
taps, and screen readers hear it as busy (MOB-060, design follow-up 93).
Primary buttons spin white on Palo de rosa; the Error-outline destructive
buttons («Cerrar mi cuenta», «Quitar horario») spin in Error; the solid
Error buttons of `S12` and `S14` spin white; the outlined ones («Unirme a la
lista de espera», «Reenviar correo», «Reenviar enlace») spin in their label
colour. A disabled button that is not busy still turns grey.

On the local API the answer is too quick to see, so slow it down: a small
Node proxy on port 3101 that holds every non-GET request for 8 seconds and
forwards it to 3100 (any `http.createServer` that waits, then pipes to
`127.0.0.1:3100`), and start each Metro with
`EXPO_PUBLIC_API_URL=http://127.0.0.1:3101/api/v1` (add
`adb reverse tcp:3101 tcp:3101` on Android). Run it on the development
builds of Test 45 on the Android emulator, the iPhone 16 Pro, and the iPad
Pro 11, in both apps.

1. Client login as `lucia@example.com`: tap «Iniciar sesión». Expected: the
   same rose button with a white spinner and no text until Home opens.
2. Perfil → Editar → «Guardar cambios»: the same.
3. Perfil → «Cerrar mi cuenta», type a **wrong** password (a right one
   closes the Account), tap «Cerrar mi cuenta». Expected: the white button
   with its Error outline and an Error spinner, then the wrong-password
   message.
4. Staff login as `camila.rojas@example.com`: as step 1.

Maestro's `clearKeychain` (the login subflows) clears the Simulator's whole
keychain, so the other app on the same Simulator is signed out too; its
screens then fail to load until it signs in again.

Verified on 2026-10-15: steps 1 and 4 on the emulator, the iPhone 16 Pro,
and the iPad Pro 11; step 2 on the emulator; step 3 on the emulator and the
iPhone 16 Pro. Screen readers heard «Iniciar sesión, busy» and «Cerrar mi
cuenta, busy» on Android.

### The admin web (WEB-023)

The admin web follows the same rule. A 16 px ring turns once every 0.8
seconds in place of the label: white on Palo de rosa, Error on the Error
outline. The button keeps its colour, width, and height, its label stays
readable to screen readers (`aria-busy`), and a second click or Enter sends
nothing. Only the button that sent the request spins. In a panel with two
actions, such as «Ocultar en la app» beside «Guardar» on a Plan, the other
one only turns grey. The confirming button of every «¿…?» dialog spins too.

To see it, put the same kind of proxy on port 3111 in front of the API on
3110 (non-GET requests held 4 seconds) and start the admin web with
`ADMIN_API_PROXY_TARGET=http://127.0.0.1:3111 pnpm dev:admin`. At 1440 and
420 px:

1. «Tu cuenta» → «Cerrar sesión» → «Cerrar sesión»: the outlined Error
   button spins in Error until the Login page opens.
2. Log in as `paola.mendoza@example.com`: «Iniciar sesión» spins white
   until Horario opens.
3. Planes → a Plan → «Ocultar en la app»: the link spins and «Guardar» is
   grey; click «Mostrar en la app» afterwards to put it back.
4. «Nueva sesión» at an hour another Session already takes: «Guardar» spins,
   ignores a second click, then shows "Se cruza con otra sesión…".

Verified on 2026-10-16 in the built-in browser: step 1 and step 3 at 1440
px; step 2 at 1440 px; step 4 at 420 px.

## Test 51: the studio QR is drawn whole, opens full screen, and saves to the photos

`10`'s studio QR (MOB-062, design follow-up 95) keeps its own proportions
inside a 190 pt box, so a bank QR that is not square is never cropped;
tapping it or «Ampliar» opens «QR del estudio», a light full-screen view
closed by «Cerrar» (and by Android's back gesture). The app reads the QR's
size from the image's own PNG or JPEG header, because Android does not
measure an inline image.

The local QR is square, so serve a taller one: start the API with
`TRANSFER_QR_IMAGE_PATH=<a PNG about 420 × 600, for example a bank export
with a header band>` (any path; the variable overrides
`.data/transfer-qr.png`). Run it in the Client app on the Android emulator,
the iPhone 16 Pro, and the iPad Pro 11.

1. Sign in as `sofia@example.com` (expired Plan), tap «Comprar un plan» →
   «Paquete de 8 clases» → «Continuar al pago». Expected: the whole QR,
   header band and bottom edge included, about 133 × 190 pt, with «Ampliar»
   under it.
2. Tap the QR. Expected: «QR del estudio» on Superficie with a close «✕»,
   the QR whole on a white card (as wide as the phone allows, at most a
   480 pt column on the iPad), and «Guárdalo para elegirlo desde la galería
   en tu app bancaria.» under it.
3. Tap «Cerrar» (on Android also try the back gesture). Expected: back on
   «Pago». «Ampliar» opens the same view.

In a development build the Expo developer gear floats over the top-right
corner, where «Cerrar» is; drag the gear aside first.

Verified on 2026-10-15 with a 420 × 600 test QR: steps 1–3 on the emulator
(the QR drawn 350 × 499 px, the back gesture and «Cerrar» both close); steps
1–2 on the iPhone 16 Pro; steps 1–3 on the iPad Pro 11 (the card capped at
480 pt).

### Saving the QR (MOB-063)

«Guardar QR» (under the QR and as the view's button) adds the QR to the
photo library with `expo-media-library`, a native module, so it needs a
build of the Client app at version 1.0.1 or later; the 1.0.0 development
builds and Expo Go do not have it. To test without spending an EAS build,
build the Client app locally against the local API:

```sh
cd apps/client-mobile
export EXPO_PUBLIC_API_URL=http://127.0.0.1:3100/api/v1
npx expo start --dev-client --port 8081
```

and, in a second Terminal with the same `EXPO_PUBLIC_API_URL`:

```sh
cd apps/client-mobile
export ANDROID_HOME=$HOME/Library/Android/sdk
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
adb reverse tcp:3100 tcp:3100 && adb reverse tcp:8081 tcp:8081
npx expo run:android --no-bundler --device Medium_Phone_API_36.1
```

For iOS, CocoaPods needs a UTF-8 locale and Sentry's upload step needs to be
switched off locally:

```sh
cd apps/client-mobile
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
export SENTRY_DISABLE_AUTO_UPLOAD=true SENTRY_ALLOW_FAILURE=true
npx expo run:ios --no-bundler --device <iPhone 16 Pro UDID>
xcrun simctl install <iPad UDID> ~/Library/Developer/Xcode/DerivedData/EmmaPilates-*/Build/Products/Debug-iphonesimulator/EmmaPilates.app
```

The local builds land in the ignored `apps/client-mobile/android` and `ios`
folders and are signed for debugging only; they replace the EAS development
build on that device. Run `./gradlew --stop` in `android` afterwards.

On iOS, reset the app's photo access first so the prompt appears
(`xcrun simctl privacy <UDID> reset photos com.emmapilates.client` and the
same with `photos-add`); an earlier `simctl privacy grant all` hides it.

4. On «Pago», tap «Guardar QR» under the QR. Expected on iOS: «“Emma
   Pilates” Would Like to Add to Your Photos» with «Permite que Emma Pilates
   guarde el QR del estudio en tus fotos.» (add access only, never «access
   your photos»); on Android 13 or later no prompt at all. Allow it. Expected:
   the green «QR guardado en tus fotos.» strip under the two actions, gone
   after about eight seconds, and the QR whole in the device's photos (on the
   emulator, `adb shell content query --uri
   content://media/external/images/media` lists `DCIM/emma-pilates-qr.png`
   at the image's own size).
5. Tap «Ampliar», then the «Guardar QR» button. Expected: a spinner in the
   button while it saves, then the same strip under «QR del estudio».
6. Refusal (iOS): reset the photo access, tap «Guardar QR», and choose
   «Don't Allow». Expected: the Error line «No pudimos guardar el QR.
   Permite que Emma Pilates agregue fotos en Ajustes.» under the actions
   (under the button in the full-screen view) and no new photo. Android 13
   and later never refuse: adding a photo needs no permission there.

Verified on 2026-10-15 with the 420 × 600 test QR, local debug builds of
version 1.0.1: steps 4–5 on the emulator (two `DCIM/` PNGs at 420 × 600, no
prompt, the strip faded); steps 4 and 6 on the iPhone 16 Pro (the photo
landed at 420 × 600; the refusal line under the actions and under the
view's button); step 5 on the iPad Pro 11, allowing the prompt (spinner, then
the strip, the photo at 420 × 600; only the add-photos access granted).

### No camera or microphone (MOB-064)

The Client app only picks photos from the gallery, so its build asks for
neither the camera nor the microphone: the `expo-image-picker` plugin in
`app.json` sets `cameraPermission` and `microphonePermission` to `false`,
which removes the picker library's own `CAMERA` and `RECORD_AUDIO` from the
Android manifest and leaves the iOS camera and microphone usage strings
out. After `npx expo prebuild --clean --no-install` in `apps/client-mobile`:

```sh
grep -E "CAMERA|RECORD_AUDIO" android/app/src/main/AndroidManifest.xml
grep -E "NSCamera|NSMicrophone" ios/EmmaPilates/Info.plist
cd android && ./gradlew :app:processReleaseMainManifest
grep -cE "permission\.(CAMERA|RECORD_AUDIO)" app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml
```

Expected: the first lists both only with `tools:node="remove"`, the second
prints nothing, and the merged release manifest counts `0`. On a local build,
`adb shell dumpsys package com.emmapilates.client` lists neither under
«requested permissions», and the receipt picker (Test 10) and «Guardar QR»
above still work.

Verified on 2026-10-19 with a local debug build of version 1.0.1 on the
Android emulator (API 36), as Sofía: «Guardar QR» showed the strip and saved
`DCIM/emma-pilates-qr.png` with no prompt; «Sube tu comprobante de
transferencia» opened the system photo picker with no prompt, and the picked
photo uploaded to «Comprobante listo. Toca para cambiarlo.».

### No photo library read access (MOB-065)

The receipt and profile photo picks open the system photo picker
(PHPicker on iOS, the photo picker on Android), which runs outside the app
and needs no permission, so the app no longer asks iOS for read access to
the library: `pickImage()` makes no permission request, and both the
`expo-image-picker` and `expo-media-library` plugins set `photosPermission`
to `false`, which leaves `NSPhotoLibraryUsageDescription` out of the build.
«Guardar QR» keeps its add-only `NSPhotoLibraryAddUsageDescription`. After
`npx expo prebuild --clean --no-install` in `apps/client-mobile`:

```sh
grep -E "NSPhotoLibrary|NSCamera|NSMicrophone" -A1 ios/EmmaPilates/Info.plist
```

Expected: only `NSPhotoLibraryAddUsageDescription` with «Permite que Emma
Pilates guarde el QR del estudio en tus fotos.». On a local build (the
recipe above), reset the app's photo access on iOS (`photos` and
`photos-add`), then as Sofía:

1. «Pago» → «Sube tu comprobante de transferencia». Expected: the system
   picker at once, with iOS's own «Private Access to Photos» note and no
   «Allow access to your photos» alert; the pick uploads to «Comprobante
   listo. Toca para cambiarlo.».
2. Perfil → «Editar» → «Cambiar foto». Expected: the same picker with no
   alert; the photo appears in the circle.
3. «Guardar QR». Expected: only the add-photos alert of step 4 above, then
   the strip.

Verified on 2026-10-19 with local debug builds of version 1.0.1 against a
disposable database, as Sofía: steps 1–3 on the iPhone 16 Pro and the iPad
Pro 11 after resetting `photos` and `photos-add` (the simulators' TCC
databases then held only `kTCCServicePhotosAdd`, no read access); step 1 on
the Android emulator (API 36), which still opened the system photo picker
with no prompt and uploaded the receipt.

## Test 52: show the password on mobile

Every password field in both apps carries an eye inside its right end
(MOB-059, design follow-up 92): login, registration, the password link
(activation and recovery), change password, and the Client's close
account. It starts hidden; a tap shows the typed text with the eye crossed
out («Ocultar contraseña»), a second tap hides it again («Mostrar
contraseña»), and the value and cursor stay. Each field toggles on its own.
The admin web side is WEB-022 (Test 24, step 6).

Run it on the development builds of Test 45 on the Android emulator, the
iPhone 16 Pro, and the iPad Pro 11, in both apps.

1. Client login: type `lucia@example.com` and the fixture password, tap the
   eye. Expected: the password in plain text and the crossed-out eye; tap
   again for the dots, then «Iniciar sesión» signs in with it.
2. «Regístrate»: type different passwords in «Contraseña» and «Confirmar
   contraseña» and open only the second eye. Expected: only that field
   shows its text.
3. Perfil → «Cambiar contraseña»: fill two fields and open the middle eye.
   Expected: only «Contraseña nueva» shows its text.
4. Perfil → «Cerrar mi cuenta»: type a **wrong** password and open the eye.
   Expected: the text with the cursor at its end. Do not submit a right one.
5. A password link: send `POST /api/v1/password-recovery-requests` for a
   fixture, take the `token` from the newest `password_recovery` file in
   `apps/backend/.data/email-capture/` (the worker must be running), and
   open the form (see below). Both fields carry the eye.
6. Staff login as `camila.rojas@example.com`, then «Tu cuenta» → «Cambiar
   contraseña», and the Staff password link: as steps 1, 3, and 5.

Open the password link in a development build as Test 57 describes (the
https link host, approved by hand for the debug key).

The developer gear sits on the Staff «Tu cuenta» avatar on Android, and a
swipe from it opens the developer menu; drag it away with
`adb shell input swipe 970 172 200 1800 800`. The iOS Simulator does not draw
the dots of a hidden field in Maestro screenshots, so a hidden field may
look empty there.

Verified on 2026-10-16: steps 1–6 on the Android emulator (Medium Phone,
API 36), the iPhone 16 Pro, and the iPad Pro 11.

## Test 53: a receipt or profile photo uploads small

The Client app re-encodes every picked image, whatever its format, once as a
JPEG of at most 2048 px on its longest side at quality 0.8 before it declares
the upload (UPL-003): 2048 px is the studio's readable receipt (ADR-0073), so
nothing larger is worth sending over a phone network. The picker hands over
the original (`quality: 1`) so the photo is encoded only once. The worker
polls the `uploads.finalize.v1` queue every 0.5 s instead of pg-boss's
default 2 s. Receipts and the profile photo share the code; the Staff app
uploads nothing.

Run it on the development builds of Test 45 (Android emulator, iPhone 16 Pro,
iPad Pro 11) with the API **and the worker** on `pilates_dev_sim`. Seed a
large photo and a large screenshot first: `xcrun simctl addmedia <udid>
photo.jpg shot.png` on iOS; `adb push photo.jpg /sdcard/Pictures/` and a
`MEDIA_SCANNER_SCAN_FILE` broadcast on Android.

1. As Sofía, upload a receipt as in Test 10 B, picking the large photo
   (for example a 4288 × 2848 JPEG of about 3 MB). Expected: «Comprobante
   adjunto» within a couple of seconds, and the newest row of
   `system.image_assets` is `image/jpeg`, a few hundred kilobytes, with
   `verified_width` × `verified_height` at most 2048 on the longer side
   (`select declared_media_type, declared_byte_size, verified_width,
   verified_height from system.image_assets order by created_at desc limit 1`).
2. Repeat with the large PNG screenshot. Expected: `image/jpeg`, the height
   2048 for a tall screenshot, and the `readable` variant under
   `apps/backend/.data/uploads/private/transfer_receipt/<id>/` still sharp
   to read.
3. As Lucía, Perfil → «Editar» → «Cambiar foto» with the large photo.
   Expected: the photo in the circle and «Quitar foto», the row a JPEG of at
   most 1024 px: a profile photo travels at half a receipt's edge
   (walkthrough n.º 14, Test 198 F).
4. Timings: `processing_started_at - created_at` is the PUT (declare to
   finalize) and `finalized_at - processing_started_at` the queue pickup plus
   the worker; locally the second is under a second for a 2048 px JPEG.

On production the same query answers the real numbers for a phone; read it
in the database console as the timing check after a release.

Verified on 2026-10-16: steps 1, 3, and 4 on the Android emulator (Medium
Phone, API 36), steps 1, 3, and 4 on the iPhone 16 Pro, and steps 1, 2, and
4 on the iPad Pro 11.

## Test 54: a screen's first load shows the breathing logo

While a screen loads its data for the first time, both apps show only the
studio's logo, centred in the content area under the screen's header, with
the tab bar kept (MOB-061, design follow-up 94): nothing for 400 ms, a 300 ms
fade, then a slow breath every 2.8 s; 240 pt wide on phones and 300 pt from
768 pt wide (the iPad, where the Staff split shows it in the detail panel).
Screen readers hear the screen's own label («Cargando notificaciones»,
«Cargando clienta», …) as progress. The plain «Cargando…» text is gone; the
Promotions placeholder card and the receipt's «Cargando el comprobante…» stay.
The launch screen before any screen, on a cold start, is Test 65.

Run it on the development builds of Test 45 (Android emulator, iPhone 16 Pro,
iPad Pro 11). A local API answers in well under 400 ms, so slow it down with a
throwaway proxy (never committed) in front of it: a Node `http` server on
3101 that waits 6 s and forwards each request to 3100, and start each Metro
with `EXPO_PUBLIC_API_URL=http://127.0.0.1:3101/api/v1` (on Android also
`adb reverse tcp:3101 tcp:3101`). A screen whose data an earlier screen
already fetched (Perfil and Mis referidos after Inicio) shows its content at once.

1. Client, as Lucía: Perfil → Notificaciones. Expected: the logo centred
   under «Notificaciones» with the tab bar below, its opacity changing
   between two screenshots a second apart, then «No tienes notificaciones.»
   in its place.
2. Client: Perfil → Evaluación nutricional (first visit). Expected: the same.
3. Staff, as Camila (Assistant): search «Lucia», open her. Expected: the
   logo under the back arrow; on the iPad, in the detail panel beside the
   search. Then «Ver historial completo»: the logo under «Historial de
   clases» and the «Viendo historial de» banner.
4. Reduce Motion on (Settings → Accessibility → Motion): the logo appears
   still at full strength after the same delay. The component's specs cover
   this case; check it by eye when you touch the component.

Verified on 2026-10-16: steps 1 and 3 on the Android emulator (Medium Phone,
API 36), steps 1, 2, and 3 on the iPhone 16 Pro, and steps 1 and 3 on the iPad
Pro 11; step 4 by the specs only.

## Test 55: install a staging build beside the store app

The `staging` EAS profile builds each app with its own ID
(`com.emmapilates.client.staging`, `com.emmapilates.staff.staging`), the name
«Staging Emma Pilates» or «Staging Emma Pilates Staff», an icon with a red
«STAGING» band, and the staging API (EXT-017). It uses one of the 15 free
Android builds a month, so build only when testing a release.

1. Check the variant without building (from the app's folder):

   ```sh
   APP_VARIANT=staging npx expo config --type public | grep -E "name:|package:|bundleIdentifier"
   ```

   shows the `.staging` IDs and the «Staging» name; without `APP_VARIANT`
   the store values.
2. Build and install on the Android emulator (or an Android phone):

   ```sh
   npx eas-cli build --platform android --profile staging
   ```

   then install the `.apk` from the build page. Expected: it installs next to
   the store or development app instead of replacing it, with the marked
   icon and name.
3. Resume staging if paused, open the staging app, and sign in with a
   staging Account: requests go to the staging API (its Northflank logs show
   them), never production.

## Test 56: real authentication email on production

Production sends through Resend once the worker has `RESEND_API_KEY`
(ADR-0094). Use an address outside the studio's domain that you can open,
ideally one at Gmail and one at Outlook or iCloud, and never the
fixture or owner addresses.

1. In the Client app on production (Test 48), register with that address.
   Expected: the «check your email» screen, and within a minute an email
   «from» `Emma Pilates Studio <no-responder@emmapilatesstudio.com>` in the
   **inbox**, not spam or Promotions.
2. Open the message's details (Gmail: ⋮ → «Show original»). Expected: SPF,
   DKIM, and DMARC all `PASS`, the DKIM domain `emmapilatesstudio.com`, and
   the link points straight at the link host, with no tracking redirect.
3. Reply to it. Expected: the reply goes to `soporte@emmapilatesstudio.com`
   and arrives in the owner's Gmail through Email Routing.
4. Open the link and finish verification, then log in. Expected: Home.
5. In Resend → Emails, the message shows `Delivered`. Northflank's `worker`
   logs show the job completed and never print the link or its token.

Verified on staging on 2026-10-19 (release `1fd89301`): step 1 (Gmail
Inbox, 1 s), step 2 (SPF, DKIM, DMARC PASS, no tracking redirect), and the
bounce check below with `bounced@resend.dev`. Production runs on Android and
iOS together during the Apple release (REL-010): until store builds with
LNK-001's intent filters reach Play, step 4's tap opens the browser page
«Abre este enlace en la app» instead of the app.

Without `RESEND_API_KEY` the worker logs `authentication_email_disabled` at
start and the jobs stay queued, as before EXT-001.

### Bounces and complaints

1. In Resend → Webhooks → the environment's webhook → **Send test event**
   (or register with `bounced@resend.dev`, Resend's address that always hard
   bounces). Expected: the delivery attempt shows `204`; for the
   `bounced@resend.dev` registration, a row in `system.email_suppressions`
   with `reason = 'hard_bounce'` and `provider = 'resend'`, and no raw
   address in it.
2. Ask for the verification email again for that address (Swagger or the
   app's «Reenviar»). Expected: the worker completes the job with
   `suppressed` and Resend shows no new message.
3. A `curl` without Resend's signature to the same endpoint answers `401`;
   with no `RESEND_WEBHOOK_SECRET` it answers `404`.

## Test 57: an email link opens the right app (LNK-001)

Every authentication email link is
`https://links.emmapilatesstudio.com/<client|staff>/authentication/<purpose>?token=…`
(staging: `links-staging.`; locally the capture shows
`links.emmapilates.test`). The prefix is the Account's: a Client's links
open the Client app and a Staff Member's the Staff app (ADR-0095).

### Locally, on the Android emulator

1. Build a development build with the intent filters:
   `ANDROID_HOME=~/Library/Android/sdk JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" env -u CI ./node_modules/.bin/expo run:android --no-bundler`
   from `apps/client-mobile` (or `apps/staff-mobile`).
2. A debug key can't pass Android's domain check, so approve the host by
   hand: `adb shell pm set-app-links-user-selection --user cur --package com.emmapilates.client true links.emmapilatesstudio.com`.
3. With the API, the worker, and Metro running on `pilates_dev_sim`, send
   `POST /api/v1/password-recovery-requests` for `lucia@example.com` and take
   the `token` from the newest `password_recovery` file in
   `apps/backend/.data/email-capture/`.
4. `adb shell am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://links.emmapilatesstudio.com/client/authentication/recover-password?token=<token>'`.
   Expected: the Client app opens on «Crea una contraseña nueva»; saving a
   new password signs Lucía in to Home.
5. The same command with `/staff/` instead of `/client/`. Expected: Chrome
   opens, not the Client app.

### In a browser

Open `http://localhost:3100/client/authentication/verify-email?token=x`.
Expected: «Abre este enlace en la app» with «Descargar en Google Play»
(the Client package), `Cache-Control: no-store` and
`Referrer-Policy: no-referrer`; the token is not on the page. For
`/staff/authentication/recover-password?token=x` the page also offers
«Continuar en el navegador» to the admin web's `/crear-contrasena?token=x`.
`/staff/authentication/verify-email` answers `404`.

### On staging or production

1. `curl -s https://links-staging.emmapilatesstudio.com/.well-known/assetlinks.json`
   lists each package with its signing certificates.
2. Install the staging build (Test 55), then
   `adb shell pm verify-app-links --re-verify com.emmapilates.client.staging`
   and `adb shell pm get-app-links com.emmapilates.client.staging`.
   Expected: `links-staging.emmapilatesstudio.com: verified`.
3. Register with a real address, tap «Confirmar mi correo» in the email on
   the phone. Expected: the staging app opens on the verification screen,
   not a browser.

Verified on 2026-10-19: step 1, and step 2 for both staging apps (EAS
staging builds from `4b825e85`) on the Android emulator. Step 3 and the
production tap run with REL-010.

## Test 58: the public privacy, support, and account-deletion pages (WEB-021)

The stores link to three static Spanish pages in `apps/public-site/`,
published by Cloudflare Pages on every merge to `main` that touches that
folder (ADR-0096):

- `https://app.emmapilatesstudio.com/privacidad`
- `https://app.emmapilatesstudio.com/soporte`
- `https://app.emmapilatesstudio.com/eliminar-cuenta`

### Locally

1. `python3 -m http.server 4380 --directory apps/public-site`, then open
   `http://localhost:4380/privacidad/`, `/soporte/`, and `/eliminar-cuenta/`.
2. Check at 1440 px and at 420 px. Expected: no horizontal scroll, the menu
   at the top marks the current page, and the `soporte@` button opens a new
   email (with the subject «Eliminar mi cuenta» on the deletion page).
3. The local server does not apply `_headers`; check those on production.
4. Promotions (WEB-033): on `/privacidad/`, «Con quién compartimos tus datos»
   lists WhatsApp (Meta) and says the administration may export the
   promotions contacts to a spreadsheet; `/soporte/` answers «Quiero dejar de
   recibir promociones»: the studio may write by WhatsApp and email to every
   Client, she asks the studio (or `soporte@`) to stop, and a closed Account
   keeps her contact only if she ticked the box (FIX-063, after FIX-060).
   Neither page mentions a Perfil switch.

### On production

1. `curl -sI https://app.emmapilatesstudio.com/privacidad/`. Expected: `200`
   with `content-security-policy: default-src 'none'; style-src 'self'; …`,
   `referrer-policy: no-referrer`, and `x-content-type-options: nosniff`.
   `/privacidad` without the slash answers `308` to the slashed path, and an
   unknown path `404` with «No encontramos esta página».
2. Open each page in a browser. Expected: no console errors, and the support
   address shows as `soporte@emmapilatesstudio.com`, not «[email protected]».
   Any `cloudflareinsights` or `email-decode` script means a Cloudflare zone
   feature was switched back on (Speed → Real user monitoring, or the
   `email_off` markers were removed); see infrastructure.md.
3. When the policy changes, update the «Última actualización» date on
   `/privacidad` in the same pull request, and check REL-004's Data safety
   answers still match.

## Test 59: the Promotion Contacts on AW35 (BE-022)

**Since FIX-065 (Test 159)** AW35 is gone: its former Clients are Clientas ›
«Cuenta cerrada», `/promociones/contactos` opens that chip, and «Exportar
CSV» is Clientas'. Steps 4, 6, and 7 hold there; steps 3 and 5 read as Test
159 says.

A Client who closes her own Account with «Quiero seguir recibiendo
promociones de Emma Pilates» ticked leaves a Promotion Contact (Test 35,
ADR-0097). An Administrator sees, exports, and erases them on AW35.

1. Use a copy of the fixtures database, because erasing is permanent:
   `createdb pilates_test_contacts`, then `db:migrate:deploy` and
   `db:fixtures` on it, and run the API and the admin web against it (Test 23;
   `ADMIN_API_PROXY_TARGET` points the dev server at another API port).
2. Make contacts: close a fixture Client from the Client app with the box
   ticked (Test 35), or insert rows into `booking.promotion_contacts` with
   `psql`.
3. Log in as `paola.mendoza@example.com`, open Promociones, and press
   «Contactos para promociones». Expected: AW35 with «← Promociones», the
   sidebar still marking Promociones, newest first, «—» for a contact
   without a phone, and «Desde» as the Bolivia date (a consent at 23:30 in
   Bolivia keeps that day). Since FIX-060 every active Client is listed too
   (Test 155).
4. Search by a name without its accent, an email fragment, or phone digits.
   Expected: only the matching rows, and «No se encontró ningún contacto.»
   when none match (`GET /api/v1/administrator/promotion-contacts?q=…`;
   the export below is `GET …/promotion-contacts/export`, a CSV body).
5. Press «Exportar CSV». Expected: `contactos-promociones-aaaa-mm-dd.csv` with
   every contact (not only the page), columns Nombre, Tipo, Correo, Teléfono,
   Desde (Tipo since BE-023, «Desde» since FIX-060), accents intact in a spreadsheet, and a
   `promotion_contact.exported` audit record with `contactCount`.
6. Press «Dejar de enviar» on a row, then «Borrar contacto». Expected:
   «Borramos el contacto de …», the row gone, and in `psql` the row kept with
   «Contacto retirado», a `retirado-<id>@contactos-retirados.invalid` email,
   no phone, `withdrawn_at` set, and a `promotion_contact.withdrawn` audit
   record. Calling `POST
   /api/v1/administrator/promotion-contacts/{id}/withdrawal` again answers
   `404` `promotion_contact_not_found`.
7. With more than 20 contacts (insert them with `psql`), a screen reader
   names each row's button «Dejar de enviar a …» with the contact's name
   (WEB-031). Open page 2, leave it with one contact, and press «Dejar de
   enviar» on it. Expected: the list goes back to page 1 with the success line
   still shown, never an empty page with a non-zero count. Then type a search
   or change the page. Expected: the success line goes away.
8. Check at 1440 px and 420 px, then drop the copy:
   `dropdb pilates_test_contacts`.

## Test 60: a live Client's promotions consent (BE-023)

A Client with an open Account agrees to promotions, or stops, from Perfil
(follow-up 103, ADR-0098). AW35 lists her as «Activa» beside the former
Clients («Cuenta cerrada»), and closing her Account ends the consent.

**Since FIX-060 (Test 155)** the current app has no switch and AW35 lists
every active Client whatever her consent, with no «Dejar de enviar» on her
row. Steps 2, 3, and 5 below apply only to app builds before FIX-060 (the
`…/promotions-consent` endpoints still answer them, deprecated); steps 4 and 5
now read as Test 155 says. Step 6 still holds for those builds.

1. Use a copy of the fixtures as in Test 59 (`createdb pilates_test_be023`,
   `db:migrate:deploy`, `db:fixtures`), run the API on it, the Client app
   (`EXPO_PUBLIC_API_URL=http://127.0.0.1:<port>/api/v1 expo start
   --dev-client`), and the admin web (`ADMIN_API_PROXY_TARGET`; a dev server on
   another port needs that origin in `ADMIN_WEB_TRUSTED_ORIGINS`).
2. Log in to the Client app as `lucia@example.com` and open Perfil. Expected:
   a «Recibir promociones de Emma Pilates Studio» card between the menu and «Cerrar
   sesión», with its helper and the switch off. The Maestro flow
   `.maestro/promotions-consent.yaml` turns it on and off again.
3. Turn it on. Expected: the switch turns Palo de rosa, and `GET
   /api/v1/clients/current/promotions-consent` (the switch sends
   `PUT …/promotions-consent` `{ "consented": true }`) answers `consented: true` with
   the time. Each period is its own row in
   `booking.client_promotions_consents`; turning it on again while it is on
   keeps the first time, and a Staff token answers `403`
   `booking_access_denied`.
4. In the admin web, open AW35. Expected: Lucía with an «Activa» pill, the
   former Clients with «Cuenta cerrada», and the CSV's Tipo column.
5. Press «Dejar de enviar» on Lucía. Expected: «¿Dejar de enviar promociones a
   Lucía Fernández?» with «Su cuenta no cambia…», no «no se puede deshacer»
   line, the button «Dejar de enviar», then «Lucía Fernández ya no recibirá
   promociones.»; her consent row gets `withdrawn_at`, her Account and name stay,
   and a `promotions_consent.withdrawn` audit record carries her `clientId`. In
   the app her switch is off again.
6. Turn the switch on for `sofia@example.com`, then close her Account from the
   app with «Quiero seguir recibiendo promociones de Emma Pilates Studio» ticked (Test
   35). Expected: the new Promotion Contact keeps the time she turned the switch
   on, her consent row has `withdrawn_at` and `deleted_at` set to the closure
   time, and `account.closed` records `endedPromotionsConsent: true`. Without
   the box, the consent ends the same way and no contact is kept.
7. Drop the copy: `dropdb pilates_test_be023`.

## Test 61: broken booking rules answer a problem code, not 500 (BE-024)

A rule a Client or Staff Member can break answers a stable problem code. None
of these may answer `500` or reach error reporting. On a copy of the fixtures
(`createdb pilates_test_rules`, `db:migrate:deploy`, `db:fixtures`, the API on
another port), log in with `POST /api/v1/authentication-sessions`:

1. As `lucia@example.com`, book a Session more than 2 h 30 away
   (`POST /sessions/{id}/bookings` with an `idempotency-key`), then
   `POST /bookings/{id}/reschedule` to another Session that day. Expected:
   `409` `reschedule_outside_window`. A target on another day or already
   started answers `409` `reschedule_target_ineligible`, and a Booking
   rescheduled or cancelled meanwhile `409` `booking_not_reschedulable`.
2. As `emma.vargas@example.com`, `GET /bookings/history`. Expected: `403`
   `booking_access_denied` (class history is the Client's).
3. As the same Trainer, `POST /sessions/{id}/attendance` for a Session that
   has not ended, or one led by another Trainer. Expected: `403`
   `booking_access_denied`. A roster that misses or repeats a Booking answers
   `409` `attendance_roster_incomplete`.
4. Opening an activation or recovery link twice at once (two submissions
   before either finishes) answers `expired` to the second one, like any used
   link.
5. Drop the copy: `dropdb pilates_test_rules`.

## Test 62: the admin web's security headers (WEB-030)

The admin web sends a Content-Security-Policy (no framing, scripts and API
calls only from its own origin, fonts from Google Fonts) and the usual
hardening headers on every path. The list lives in
`apps/admin-web/security-headers.ts`; `vercel.json` must match it (a Jest
spec checks), and `vite preview` sends it so the Playwright journeys run under
the deployed policy.

1. Locally: `pnpm test:admin-e2e`. Expected: «serves the security headers and
   stays within its policy» passes, so no page logged «Refused to …», and
   the overlays it opens (Isabel's «Revisar pago» panel, the enlarged
   receipt, the confirmation) locked the page behind them (WEB-037).
2. After a release: `curl -sI https://emma-pilates-admin.vercel.app/` and the
   staging host. Expected: `content-security-policy` ending in
   `frame-ancestors 'none'`, `x-frame-options: DENY`,
   `x-content-type-options: nosniff`, `referrer-policy:
   strict-origin-when-cross-origin`, and `strict-transport-security`.
3. Open the admin web, sign in, and walk a few pages with the browser's
   console open. Expected: no «Content Security Policy» errors; fonts are Lora
   and Work Sans.
4. **The overlays (WEB-037).** Still with the console open, open «Nuevo gasto»
   on a Gastos list long enough to scroll, a transfer on Pagos with
   «Ver en grande», then «Confirmar pago» and «Volver»; in a window
   narrower than 1024 px, the «Abrir menú» drawer and the Branch bottom
   sheet. Expected: no «Refused to apply inline style» line (Radix's own
   scroll lock injected one until WEB-037); while any of them is open the
   page behind does not scroll with the wheel or the scrollbar, nothing
   shifts sideways when it opens or closes, and the page scrolls again
   once the last one is closed (the enlarged receipt or the confirmation
   closing over the panel keeps the lock).
5. The public site also sends `strict-transport-security` now
   (`curl -sI https://app.emmapilatesstudio.com/privacidad/`).
6. The API itself sends no policy of its own: it answers JSON to the apps
   and the proxy, so a `curl -sI` against the API shows only
   `X-Content-Type-Options: nosniff` on the image routes (receipts, photos,
   Promotion images), never a Content-Security-Policy.


## Test 63: Swagger off in production and the general request limit (BE-025)

Every request counts against its network address (1,200 a minute) and, when
it carries a credential, against that credential (600 a minute). A full lane
answers `429` with the problem code `rate_limit_exceeded` and `Retry-After` in
seconds until the minute ends (ADR-0099). `/health/*` and Resend's webhook are
never limited. Use a copy of the fixtures (`createdb pilates_test_be025`,
`db:migrate:deploy`, `db:fixtures`) and run the API on another port (3110
here):

1. Swagger locally: open http://localhost:3110/docs. Expected: Swagger loads,
   and `/openapi.json` answers 200.
2. Production mode: stop the API and start it again with `NODE_ENV=production`
   and the production settings it insists on (any test values) but no
   `ERROR_REPORTING_ENVIRONMENT`. Expected: `/docs` and `/openapi.json` answer
   `404` `resource_not_found`, `/health/live` still `200`. Add
   `ERROR_REPORTING_ENVIRONMENT=staging` and restart. Expected: both are
   served again.
3. Log in as `lucia@example.com` (`POST /api/v1/authentication-sessions`) and
   send 601 `GET /api/v1/clients/current/subscription` with her credential
   inside one minute:

   ```sh
   for i in $(seq 601); do curl -s -o /dev/null -w '%{http_code}\n' \
     -H "Authorization: Bearer $TOKEN" \
     http://localhost:3110/api/v1/clients/current/subscription; done | sort | uniq -c
   ```

   Expected: 600 answers `200` and the last `429`; `curl -i` once more shows
   `retry-after` and `"code":"rate_limit_exceeded"`. Another Account's
   credential still gets `200` from the same address, and `/health/live`
   answers `200`.
4. Anonymous requests: 1,201 `GET /api/v1/rate-limit-probe` (any unknown
   path) without a credential. Expected: 1,200 `404` and then `429`, which
   also turns away every credentialed request from that address until the
   minute ends.
5. Drop the copy: `dropdb pilates_test_be025`.

## Test 64: a page crash recovers inside the admin shell (WEB-032)

A defect that throws while a page draws no longer lands on the startup page
«No pudimos conectar con el servidor»: the sidebar and the top bar stay, and
the content area shows the recovery state of design follow-up 105. Nothing in
the fixtures crashes on purpose, so force one on `pnpm dev:admin` (Test 23),
signed in as `paola.mendoza@example.com`:

1. Open Planes. In `apps/admin-web/src/schedule/schedule-route.tsx`, add
   `throw new Error("forced");` as the first line of `ScheduleRoute` (do not
   commit it); Vite picks it up. Click **Horario** in the sidebar. Expected:
   the sidebar, the top bar with the Branch selector, and the account cell
   stay; the main area shows «Algo salió mal» (Lora), the note «No pudimos
   mostrar esta página. Inténtalo de nuevo; si vuelve a pasar, recarga la
   página.», and a 220 px-wide «Reintentar» primary button, directly on the
   cream surface with no card and no icon. The console logs the error;
   nothing covers the page.
2. Click **Reintentar**. Expected: the page is drawn again and, as the cause
   is still there, the same state returns at once. Click **Planes** in the
   sidebar. Expected: Planes shows its list; the state is gone.
3. Remove the line. Open Horario again, or click **Reintentar** if the state
   is showing. Expected: the week grid is back.
4. At 420 px (Test 23's narrow drawer), repeat steps 1 to 3 through the
   **Abrir menú** drawer. Expected: the same state, the note wrapped, the
   button at its full width, nothing scrolling sideways.
5. With a local DSN (Test 44 step 5), the crash arrives at the receiver as
   one `Error` event through React's root error handler, and a read that
   fails after the API is stopped (open a page you have not visited, such as
   Clientes, which shows «No pudimos cargar las clientas.») arrives as one
   `ApiError` event with the mechanism `tanstack_query`, even though the
   request was retried once. A 4xx answer, such as Login's wrong password,
   still sends nothing.

Verified on 2026-10-21 (WEB-032) in the in-app browser: every step above at
1440 px and 420 px, 2 events in all (one `Error`, one `ApiError`), none
with a message or a URL.

## Test 65: the launch screen on a cold start (MOB-068)

From the tap on the icon until the first screen is ready, both apps show the
Emma logo on a soft rosa 100 `#F9E7DF` halo, centred on the crema background
`#FEF6F2` (design follow-up 321, which replaces 106 and 287 §3). The halo
fades to nothing with no hard circle edge: 300 pt wide on iOS (phone and iPad
alike), 192 dp on Android, where Android 12 and newer mask it to the system's
icon circle (the halo has faded out before that edge, and no icon background
circle shows). Nothing else is on it, and it fades out over 300 ms
once Login or the saved session's first screen has drawn; the breathing logo
of Test 54 then takes over inside that screen's content area when it loads
data. The screen is native: Expo Go cannot show it, and a store build only
carries it from the builds made after MOB-068 (REL-009's next round).

Build a **Release** app locally, which embeds the JavaScript and needs no
Metro, so the cold start is the store build's (the development builds of
Test 45 show the splash too, before the development launcher):

- iOS, from the app folder:
  `export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 SENTRY_DISABLE_AUTO_UPLOAD=true EXPO_PUBLIC_API_URL=http://127.0.0.1:3100/api/v1`
  then `env -u CI npx expo run:ios --configuration Release --device 49C1E5FE-BDBD-4404-AF4F-F0AF0BB078B0 --no-bundler`
  (CocoaPods and Xcode, about ten minutes the first time). It installs and
  opens the app on the iPhone 16 Pro; install the same `.app` on the iPad
  Pro 11 with `xcrun simctl install 57B2FBC4-2D73-4063-B00D-5D882C233AA2 ios/build/Build/Products/Release-iphonesimulator/<EmmaPilates or EmmaPilatesStaff>.app`.
  If you build with `xcodebuild` directly, sign ad hoc with
  `CODE_SIGN_IDENTITY=-`, never `CODE_SIGNING_ALLOWED=NO`: an unsigned app
  shows black for 1–2 s before this screen and has no keychain entitlement,
  so signing in fails (SecureStore).
- Android, from the app folder, with
  `JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`:
  `npx expo prebuild --clean -p android --no-install`, then in `android/`
  `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a -x lintVitalAnalyzeRelease -x lintVitalRelease`
  and `./gradlew --stop`. The APK is debug-signed, so
  `adb uninstall com.emmapilates.client` (or `.staff`) first, then
  `adb install app/build/outputs/apk/release/app-release.apk`.

Then, on each device and for each app:

1. Quit the app if it is open (`xcrun simctl terminate <udid> com.emmapilates.client`
   or `adb shell am force-stop com.emmapilates.client`) and open it again
   from the home screen or the launcher (`xcrun simctl launch <udid> <id>`,
   `adb shell monkey -p <id> 1`). Expected: at once, the crema screen with
   the logo on its rosa halo and nothing else; a screenshot in the first
   second catches it. No grey or white ground, no white glow, no grey ring,
   and no square or circle edge around the halo. On Android 12+ the halo is smaller than on
   iOS and no white screen appears before it. A splash that is still rosa or
   white comes from stale native folders: rebuild after
   `npx expo prebuild --clean` (the `android/` and `ios/` folders are
   gitignored prebuild output).
2. Expected: the logo fades out as the Login screen (or the saved session's
   first screen) appears under it; no white gap between the two. Since
   MOB-069 a credential restore that fails (a keychain the build cannot
   read) lands on Login too instead of holding the logo forever.
3. Open the other app and repeat.

Verified on 2026-10-21 (MOB-068): see the backlog row's Evidence.

## Test 66: the loading states of the admin web (WEB-035)

The admin web no longer shows a blank page while it loads, nor an unchanged
page while a slow sidebar page arrives: both moments show only the Emma
logo, breathing calmly as the mobile apps' loading state does (design
follow-up 107). On a fast computer against a local backend neither lasts
long enough to see, so slow the browser down: in Chrome's developer tools,
open the **Network** panel and choose **Slow 4G** (or a custom profile) in
the throttling menu, and tick **Disable cache**. Use the development server
(`pnpm dev:admin`, Test 23) or the built app (`preview`, Test 23); the
built app also runs under the Content-Security-Policy (Test 62), which
must stay silent.

1. **First load.** Signed in or not, open
   [http://localhost:5173/ajustes/planes](http://localhost:5173/ajustes/planes)
   with the throttle on. Expected: from the first paint the whole window
   is the cream background with only the Emma logo centred in it, 300 px
   wide (240 px in a window narrower than 1024 px), fading in and then
   breathing (opacity between 0.55 and 1, about one breath every three
   seconds); no wordmark, no text, no spinner. It stays, without a blink,
   until Planes (or Login) is drawn, and that page replaces it at once.
   The browser's console shows no «Refused to» line.
2. **Page switch.** Signed in, with the throttle still on and the cache
   disabled, click a sidebar entry you have not opened since the page
   loaded, such as **Gastos**, and do not hover it first (the sidebar
   preloads a page you point at). Expected: for the first 400 ms nothing
   changes; then the content area shows only the logo on the cream surface,
   centred between the top bar and the bottom of the window, while the
   sidebar, the top bar, and the Branch selector stay usable (you may click
   another entry). The logo stays at least half a second, then Gastos
   replaces it at once. Without the throttle, or on an entry you hovered
   first, the page appears with no logo in between.
3. **Narrow window.** At 420 px (Test 23's narrow drawer) repeat steps 1
   and 2 through **Abrir menú**. Expected: the same two states with the
   logo 240 px wide, nothing scrolling sideways.
4. **Reduce Motion.** With the system's reduce-motion setting on (macOS:
   System Settings → Accessibility → Display → Reduce motion), repeat step
   1. Expected: the logo appears still, at full opacity, with no fade and no
   breath.
5. **Screen reader.** VoiceOver reads the first load as «Cargando la
   administración» and the page switch as «Cargando la página»; the image
   itself is not read.

The in-page «Cargando …» notices a page shows while its own data loads
(the white card, Tests 25 to 30) are unchanged.

## Test 67: see the Staff app as a Staff Member (FUT-001)

An Administrator signed in to the Staff app may see and act in it as one
active Trainer, Assistant, or Nutritionist for 30 minutes
([ADR-0100](./adr/0100-impersonate-a-staff-member-from-the-staff-app.md)).

### A. In the Staff app

Start the API and the Staff app as Test 1 and Test 2 describe and log in as
`paola.mendoza@example.com` on the iPhone, the iPad, or the Android emulator.

1. Tap the «Tu cuenta» avatar on Pagos pendientes. Perfil shows a third row,
   «Ver la app como…», that only an Administrator has.
2. The row opens «Ver la app como…»: the intro line, then the active Staff
   Members grouped as **Entrenadoras**, **Asistentes**, and
   **Nutricionistas**, each with their initials, name, and Branches. Paola
   herself and pending or deactivated members never appear. With nobody
   active (deactivate every other member in Personal on a copy of the
   fixtures, Test 26) the screen centres «Nadie a quien ver todavía» over
   «Cuando actives a una entrenadora, asistente o nutricionista, aparecerá
   aquí.»; with the API down it shows «No pudimos cargar al personal.» with
   **Reintentar** (Test 71), and a start the API refuses reads «No pudimos
   empezar a ver la app como esa persona. Inténtalo de nuevo.».
3. Tap Emma Vargas. A bottom sheet (S24's, UX-002) names her («¿Ver la app
   como Emma Vargas?» in Lora) and states the 30 minutes and that everything
   is recorded in your name; the quiet «Cancelar» link leaves everything as
   it is, the solid Palo de rosa «Ver como Emma» spins while the start runs.
4. The app re-draws as Emma: her tabs (**Agenda · Mis pagos · Perfil**) on
   her Agenda under a fixed Palo de rosa profundo strip reading «Viendo como
   Emma Vargas» over «Entrenadora · Quedan 29 min», with «Salir» at its
   right. The strip stays over every screen, and Perfil shows her data
   without the «Ver la app como…» row. No notification permission is offered
   and this phone is not registered as her push device.
5. Tap «Salir»: you are back on Pagos pendientes with the notice «Dejaste de
   ver la app como Emma Vargas.» for a few seconds, and the strip is gone.
   Let the 30 minutes run out instead and the app returns on its own with
   «Terminó el tiempo para ver la app como Emma Vargas.»

The committed Maestro journey `administrator-view-as.yaml` does steps 1 to 5
(Test 19 shows how to run the suite).

### B. Through the API

With Swagger or curl against the fixtures (Test 2 and Test 3 show how to
start the API and log in):

1. Log in as `paola.mendoza@example.com` and read the active Staff Members
   with `GET /api/v1/administrator/staff-members?status=active&pageSize=100`.
   Keep Emma Vargas's `id`.
2. `POST /api/v1/impersonations` with `{ "staffMemberId": "<Emma's id>" }`
   answers `201` with the Impersonation (`staffMemberName`, `role`, and
   `expiresAt` 30 minutes ahead) and `Cache-Control: no-store`. Paola's own
   id answers `409 staff_member_not_impersonable` (so does a pending or
   deactivated member), an unknown id `404 staff_member_not_found`, and a
   Trainer calling it `403 staff_access_denied`. The admin web's cookie
   session answers `403 impersonation_surface`.
3. With the **same** bearer credential, `GET /api/v1/authentication-sessions/current`
   now returns Emma's identity (`role: trainer`, her Branches) plus an
   `impersonation` object with her name and the expiry. Every other request
   behaves as Emma: `GET /api/v1/trainer/sessions?…` lists her Sessions, the
   notification inbox and unread count are hers, and an Administrator route
   such as `GET /api/v1/administrator/staff-members` answers `403`. A second
   `POST /api/v1/impersonations` answers `403 staff_access_denied` too: while
   it lasts, the session is not an Administrator's.
4. The commands kept from an impersonating session answer
   `403 impersonation_forbidden`: `PATCH /api/v1/accounts/current/password`,
   the three `/api/v1/accounts/current/email-change` commands,
   `PUT /api/v1/notifications/devices/current` and its `deactivate`, and
   `POST /api/v1/notifications/read-all` or `…/{id}/read`. Reading the inbox
   stays allowed.
5. `DELETE /api/v1/impersonations/current` answers `204`; a second call
   `404 impersonation_not_active`, and `…/current` is Paola again. Logging
   out while impersonating ends it too, and so do the 30 minutes (the next
   request after `expiresAt` resolves Paola and ends the row as `expired`).
6. In the database, `system.impersonation_sessions` holds the row with
   `end_reason` (`exited`, `expired`, `logged_out`, or `revoked`), and
   `system.audit_records` holds `impersonation.started` and
   `impersonation.ended` with Paola as actor (the system for an expiry or a
   revocation). A cash Payment, an Evaluation cancellation, or a Client
   invitation made meanwhile is audited to Paola with `actor_role =
   administrator` and `impersonation_id` set.

## Test 68: watch the worker's other housekeeping sweeps

Besides the sweeps of Tests 13 and 16, the worker runs four more
housekeeping sweeps once at start and then on their interval
(`apps/backend/src/worker.ts`; a failure logs `<job>_failed` and reports
to Better Stack, Test 44). Nothing is physically deleted
([ADR-0086](./adr/0086-soft-delete-every-database-row.md)): rows get
`deleted_at` or an end state, and only object bytes leave the store. Use a
copy of the fixtures (`createdb -T pilates_dev_sim pilates_test_sweeps`),
start the API and the worker on it, and back-date one row per sweep with
`psql -d pilates_test_sweeps`; the next run (at most an hour away, or at once
when you restart the worker) does the rest. Two things no sweep touches: pg-boss's own
`pgboss.job` rows, which keep a failed job's sanitized record for 30 days
([ADR-0065](./adr/0065-retain-failed-jobs-for-thirty-days.md)) before pg-boss
removes it, and a pg-boss runtime error, which the worker only logs as
`pg_boss_error`.

1. **`pending_account_cleanup` (hourly).** A registration nobody verified
   for 7 days, or a Staff-made invitation nobody activated for 30 days, is
   removed: register from the Client app (Test 4) and invite a Client as
   Camila (Test 11 E), then
   `update system.accounts set pending_expires_at = now() - interval '1 day' where email in ('<registered>', '<invited>')`.
   After the sweep both rows carry `deleted_at`, the Assistant's search no
   longer finds the invited Client, her invitation link answers `removed` to
   `POST /api/v1/authentication-links/inspection` (Test 6 A), and the
   registered address can register again.
2. **`image_upload_cleanup` (hourly).** Three kinds of bytes go: an upload
   declared but never finalized, 3 days later
   ([ADR-0089](./adr/0089-delete-abandoned-uploads-after-three-days.md));
   the variants of a replaced or removed profile photo and of a deleted
   Promotion, at once
   ([ADR-0076](./adr/0076-delete-detached-profile-and-promotion-images.md),
   Tests 9 A and 32 C); and a transfer receipt 45 days after it was
   finalized or 7 days after the Payment was decided, whichever is later
   ([ADR-0075](./adr/0075-delete-receipt-images-after-forty-five-days.md)).
   Confirm or reject a transfer (Test 10 C), then
   `update system.image_assets set deletion_due_at = now() - interval '1 minute' where purpose = 'transfer_receipt' and deletion_due_at is not null`.
   After the sweep the `readable` and `thumbnail` files are gone from
   `apps/backend/.data/uploads/private/transfer_receipt/<id>/` (or from the
   bucket, Test 42), `system.image_assets` keeps the row with `deleted_at`
   and its sizes, the Payment row still names the asset, and
   `GET /api/v1/administrator/payments/{id}/receipt` answers
   `409 payment_receipt_not_ready` («Receipt is no longer available»).
   A declaration sets `deletion_due_at` three days ahead, so
   `POST /api/v1/uploads` without the `PUT` and `finalize`, then the same
   `update` for `state = 'pending'`, shows the abandoned case: the
   `pending/` file disappears and the row is marked removed.
3. **`purchase_intent_expiry` (every 5 minutes).** Open an Intent as
   `mariana@example.com` (Test 7, «Buying a Plan through Swagger», steps
   1–3; attach no receipt), then
   `update booking.purchase_intents set expires_at = now() - interval '1 minute' where state = 'open'`.
   Within five minutes `GET /api/v1/purchase-intents/current` answers
   `404 purchase_intent_not_found`, the row reads `state = 'expired'`, and
   `POST …/{id}/submit` answers
   `409 purchase_intent_not_open` (before the sweep passes, the same call
   on the back-dated row answers `409 purchase_intent_expired`). A new
   Intent can be opened at once.
4. **`subscription_reminders` (hourly)** records «Plan por vencer» / «Tu
   plan vence en 3 días.» once per active Subscription that ends today or
   within three days and has not been reminded yet (Valeria's fixture ends
   in three days, Test 7; Isabel's ends in fifteen, so moving her
   `ends_on` to tomorrow and restarting the worker records it too). A
   second run adds nothing. The message stays «en 3 días» even when fewer
   days remain.

Drop the copy afterwards: `dropdb pilates_test_sweeps`.

## Test 69: the notifications a studio change sends

Three inbox types are only reached when administration changes a class
that is already booked. Each is an entry with sound on the Android
`actionable` channel (Test 46 B) that opens Mis reservas or Mi agenda from
Perfil → Notificaciones (Test 18). Start the API, the worker, both apps, and
the admin web on `pilates_dev_sim` with the fixtures (Tests 5 A and 24).

1. **A seat frees for a waitlisted Client.** Seed a one-seat class the way
   the Maestro flow does (`waitlist-join-and-leave.yaml`: tomorrow at 05:00
   in Centro, filled by Valeria), or create a Session of capacity 1 in
   Horario (Test 25, step 2) and book it as `valeria@example.com`; join its
   Waitlist as `lucia@example.com` (**Unirme a la lista de espera**, Test
   5 B). Then cancel Valeria's Booking (her **Cancelar** in Mis reservas, or
   `DELETE /api/v1/bookings/{id}`). Lucía's Waitlist Entry closes as
   `promoted`, a Booking is created for her in the same transaction, and
   her inbox reads «Cupo liberado» / «¡Tienes un cupo! Te promovimos de la
   lista de espera para tu clase de Mat Pilates.» (the Class Type varies);
   Mis reservas shows the class as a Booking and the Perfil badge counts
   one. A Client with no eligible Plan at that moment is skipped and the
   next entry is promoted.
2. **The studio moves a booked class.** In Horario, open a Session Lucía
   has booked and change its **Hora** with **Solo esta sesión** (Test 25,
   step 3; the API is `PATCH /api/v1/administrator/sessions/{id}`). Every
   booked Client receives «Tu clase cambió de horario» / «Tu clase de Mat
   Pilates cambió de horario: ahora es el sábado 26 de septiembre, 16:00.»
   (the day and time vary), and Mis reservas shows the new time. The Minimum Bookings check and the
   window-close snapshot of Test 13 start over for the moved Session.
3. **The studio reassigns a Trainer.** In the same panel change the
   **Entrenadora** to Daniela Ortiz. Daniela's inbox (Staff app, Perfil →
   Notificaciones) reads «Nueva clase asignada» / «Se te asignó una clase:
   Mat Pilates, sábado 26 de septiembre, 16:00.» and opens her Mi agenda; the previous
   Trainer is not told. A weekly schedule's replacement (Test 21, step 2)
   sends the same notice.

Each of the three is one row per change: repeating the same edit sends
nothing new (the `business_event_key` carries the change's instant), and
all three are `delivered` through push on an Android development build
(Test 46), with the full copy on the lock screen (none of them is private).

## Test 70: the rule codes a journey can answer

Every rule a Client or Staff Member can break answers a stable problem code
(RFC 9457, Test 4), never `500` (Test 61). The codes below are the ones the
earlier tests never show; call the endpoints with Swagger or curl on a copy
of the fixtures (`createdb -T pilates_dev_sim pilates_test_codes`, the API
on it) as the Account named, with an `idempotency-key` UUID on every
command.

**Bookings** (`lucia@example.com`; Test 7 names the endpoints):

| Do this | Answer |
| --- | --- |
| Book a Session, then book the same Session again | `409 active_booking_exists` |
| Book a second Session that overlaps the first in time (no two fixture classes share an hour on the same day, so add a one-off Session at Equipetrol at a Centro class's time in Horario, Test 25 step 2) | `409 booking_overlap` |
| Book a full Session (`isabel@example.com` has no classes; fill a capacity-1 Session first) | `409 session_full` |
| Join the Waitlist of a Session that still has seats | `409 session_has_capacity` |
| Join a Waitlist twice | `409 active_waitlist_entry_exists` |
| Cancel a Booking less than 2 h 30 before its start (one the flow of Test 19 seeds «10 minutes away») | `409 booking_cancellation_window` |
| Cancel the same Booking twice, or a Booking of a cancelled Session | `409 booking_not_cancellable` |
| Leave a Waitlist Entry that was already closed (promoted, left, or its Session started) | `409 waitlist_entry_not_active` |
| Book as `mariana@example.com` (no Plan) or `sofia@example.com` (expired) | `409 no_eligible_subscription` |
| Book a fourth class in the same Monday–Sunday week on a cap-3 Plan, or join that week's Waitlist, with no extra class left (Test 91) | `409 weekly_cap_reached` |
| Reschedule outside the window, to another day, or a cancelled Booking | `409 reschedule_outside_window`, `reschedule_target_ineligible`, `booking_not_reschedulable` (Test 61) |

**Payments** (`mariana@example.com`; Test 7, «Buying a Plan through
Swagger», names the endpoints):

| Do this | Answer |
| --- | --- |
| Open an Intent for a Plan hidden with **Ocultar en la app** (Test 25, step 5) | `409 plan_not_purchasable` |
| Submit an Intent without a receipt | `409 payment_receipt_required` |
| Attach an upload that is still `processing` (stop the worker first) | `409 payment_receipt_not_ready` |
| Attach a receipt that another Account uploaded (Sofía's asset id) | `403 payment_receipt_invalid_owner` |
| Attach or submit after the Intent was submitted | `409 purchase_intent_not_open` |
| Attach or submit after the Intent expired (Test 68, step 3) | `409 purchase_intent_expired` |
| Open an Intent while a transfer is under review | `409 payment_pending_exists` |
| `POST /api/v1/credit-purchases` as any Client, for any Plan (deprecated since PAY-005) | `409 credit_insufficient`, always; nothing is created |
| As Paola, confirm or reject a cash Payment's id, or a decided one again with the opposite decision | `409 payment_not_pending`, `409 payment_confirmation_conflict` (Test 7) |

**Uploads** (any Account; Test 32 A names the three calls; limits are 10 MB
for a receipt, 5 MB for a profile photo, 20 MB for a Promotion image, JPEG,
PNG, or WebP only):

| Do this | Answer |
| --- | --- |
| Declare `mediaType: image/gif` (or `application/pdf`) | `400 image_media_type_invalid` |
| Declare `byteSize: 0` or a negative size | `400 image_size_invalid` |
| Declare a checksum that is not a base64 SHA-256 | `400 image_checksum_invalid` |
| Declare a `byteSize` over the purpose's limit | `400 image_too_large` |
| `PUT` more than 25 MB of bytes | `413 payload_too_large` |
| `PUT` to an upload that was already finalized, or `finalize` one that is already `ready` or `failed` (a second `finalize` while it is `processing` is accepted and does nothing) | `409 upload_not_writable`, `409 upload_not_finalizable` |
| `PUT` or `finalize` another Account's upload | `403 upload_access_denied` |
| `GET /api/v1/uploads/{id}` with a made-up id, or another Account's | `404 upload_not_found` |

**Catalog and schedules** (`paola.mendoza@example.com`; Test 21 names the
endpoints):

| Do this | Answer |
| --- | --- |
| Create a Branch or Class Type with an empty name, or a Plan with a price or class count of 0 | `400 invalid_catalog_value` |
| Create a Class Type named «Mat Pilates» | `409 class_type_name_taken` |
| A weekly schedule or one-off Session with a capacity of 0, or a `startsAtLocal` such as `25:00` (a duration outside 5–240 minutes is refused earlier as `invalid_request`) | `400 invalid_schedule` |
| A schedule, replacement, or end whose `effectiveFrom` is in the past | `400 effective_date_invalid` |
| `PATCH` a Session that is cancelled or already started | `409 session_not_editable` |
| Send Branches for a new Administrator | `400 invalid_branch_assignment` (Test 17) |

**Identity** (Test 67 names the impersonation endpoints):

| Do this | Answer |
| --- | --- |
| `POST /api/v1/impersonations` twice in the same second from two terminals | `409 impersonation_active` for the loser of the race (the sequential case answers `403 staff_access_denied`) |
| `POST /api/v1/accounts/current/closure` with a Staff credential | `403 closure_access_denied` |
| `POST /api/v1/accounts/current/email-change` for an Account that is not active | `409 account_not_active` (only reachable through the automated tests: a pending Account cannot sign in) |
| Register with your own referral code | `400 referral_self_reference` (unreachable by hand: a code belongs to an existing Client; the unit tests cover it) |

The `*_not_found` family (`session_not_found`, `payment_not_found`,
`evaluation_not_found`, `supply_not_found`, `expense_not_found`,
`expense_category_not_found`, `salary_payment_not_found`,
`promotion_not_found`, `session_schedule_not_found`,
`availability_block_not_found`, `evaluation_slot_not_found`,
`notification_not_found`, `profile_photo_not_found`,
`promotion_image_not_found`) answers `404` to a made-up UUID on the matching
route; `profile_photo_not_ready` and `promotion_image_not_ready` answer
`409` to an asset the worker has not finished; `invalid_cursor` answers
`400` to a garbled `cursor` on `GET /api/v1/notifications`;
`expense_category_name_taken`,
`availability_block_ended`, `branch_archived`, `promotion_archived`, and
`staff_member_deactivated` answer `409` when the row named is already in
that state, and so do `evaluation_not_booked` and `evaluation_started` to
`DELETE /api/v1/administrator/evaluations/{id}` for a cancelled or started
Evaluation; `invalid_back_office_value` and `invalid_promotion_value` answer
`400` to a Back Office or Promotion body that fails a rule the DTO cannot
express (a negative quantity, an end date before the start). Drop the copy
afterwards: `dropdb pilates_test_codes`.

## Test 71: the mobile apps' load, error, offline, and link states

Every screen that reads data draws the same three states in both apps:
the breathing logo while it loads (Test 54), a load failure, and its own
content or empty state. The failure is a plain line under the header with a
**Reintentar** primary button (screen readers hear the line as an alert).
Run it on the iPhone 16 Pro, the iPad Pro 11, and the Android emulator, in
both apps, with the API on `pilates_dev_sim` and the fixtures.

1. **A load failure.** Sign in as `lucia@example.com`, then stop the API
   (Ctrl+C in its Terminal) and open a screen you have not visited: Perfil
   → **Notificaciones** reads «No pudimos cargar tus notificaciones.»,
   **Evaluación nutricional** «No pudimos cargar tus evaluaciones.», **Mis
   referidos** «No pudimos cargar tu código.», the **Reservar** tab «No
   pudimos cargar las clases.», a Plan «No pudimos cargar el plan.». A tab you
   had already opened shows the same line once its refresh fails. Start the
   API again and tap
   **Reintentar**: the screen loads. In the Staff app as
   `camila.rojas@example.com` the search result's overview reads «No
   pudimos cargar a la clienta.» (on the iPad, inside the right panel), the
   Trainer's root «No pudimos cargar tu agenda.», the roster «No pudimos
   cargar la lista de asistencia.», the Administrator's root «No pudimos
   cargar los pagos pendientes.», and the Nutritionist's **Mi
   disponibilidad** «No pudimos cargar tus horarios.». A Trainer answer of
   `403` or `500` shows the same **Reintentar** instead of «Algo salió
   mal», and a later success loads the screen (Test 81).
2. **An action failure.** With the API stopped, tap an action instead: a
   refused command shows its own line and keeps the form, in the pattern
   «No pudimos … Inténtalo de nuevo.» (Test 10 D's «No pudimos cancelar la
   sesión. Inténtalo de nuevo.», Test 67's «No pudimos empezar a ver la
   app como esa persona. Inténtalo de nuevo.»); the button spins while the
   request waits (Test 50) and nothing is sent twice.
3. **Offline.** Cut the device's network as Test 9 F describes: the banner
   «Sin conexión. Mostrando la última información guardada.» sits above
   every screen until the network is back, and the screens of step 1 that
   were already loaded keep their data. Inicio is the exception of Test 75:
   it keeps the last profile and says so in its own line.
4. **A render error.** Test 1 describes «Algo salió mal» with
   **Reintentar**; it needs a defect to appear (a temporary `throw` in a
   screen, never committed), so it is read there, not here.
5. **The link screens.** Open an authentication link on the Android
   emulator with a development build (Test 57): the app first shows
   **Comprobando enlace** under the Emma wordmark while it inspects the
   token (`POST /api/v1/authentication-links/inspection`, Test 6 A), then
   the password form («Crea una contraseña nueva» for a recovery; «Crea tu
   contraseña» under the eyebrow «Activar cuenta» for an invitation, which
   ends on «Tu cuenta está activa»; both fields carry the eye of Test 52). Open the same link a second time: **Este enlace ya no es válido**
   under the Palo de rosa clock of Test 1, with **Volver a iniciar
   sesión**. An activation link whose invitation the 30-day cleanup removed
   (Test 68, step 1) reads **Esta invitación ya no está activa**. The Staff
   app draws the same screens (S18, S19) for a Staff Member's recovery
   (`¿Olvidaste tu contraseña?` on its Login, Test 1 B) and for the
   activation link of a member invited in Test 26, whose `/staff/` link
   opens the Staff build.
6. **Empty states** are read where their screens are: Reservar and Mi
   plan (Test 5 B and Test 18), the Client's history and inbox (Tests 5 B
   and 9 B), the Assistant's reservations and history and «Sin plan
   activo» (Test 11 B), Pagos pendientes (Test 10 C), the roster (Test 12),
   Evaluación nutricional (Test 15), the referral code (Test 10 A), and «Ver
   la app como…» (Test 67 A).

## Test 72: the admin web's empty, failed, refused, and lost states

Every list page draws one of four states inside its white card: its rows,
"Cargando …" while they arrive (Test 66 covers the logo before that), an
empty line, or a load failure with **Reintentar**. Check each at 1440 px
and 420 px in a real browser (Test 23).

1. **An empty studio.** Create an empty database and its first
   Administrator (Test 14 on `pilates_test_bootstrap`, activated through
   the captured link), start the API and the admin web on it, and sign in.
   The top bar's selector reads "Todavía no hay sucursales activas."
   instead of a Branch, and each page says what to do first:
   - **Horario**: "Todavía no hay sucursales activas. Crea una en
     Sucursales para armar su horario."; **Insumos**: "… para llevar sus
     insumos."; **Gastos**: "… para registrar sus gastos."; **Evaluaciones
     nutricionales**: "Todavía no hay sucursales activas. Las evaluaciones
     se ven por sucursal."; **Movimientos de insumos**: the bare
     line.
   - **Clientes**: "Todavía no hay clientas."; **Pagos**: "Todavía no hay
     transferencias." under **Todos**, "Todavía no hay pagos confirmados."
     and "… rechazados." under those filters (Test 27); **Nómina**:
     "Todavía no hay pagos registrados." (with an **Empleado** chosen, "No
     hay pagos registrados para esta persona."); **Categorías de gasto**:
     "Todavía no hay categorías. Agrega la primera abajo."; **Referidos**:
     "Todavía no hay referidos." under the subtitle "Todavía no hay
     referidos en el estudio"; **Promociones**: "Todavía no hay
     promociones." (Test 33); **Clientas › Cuenta cerrada**: "Nadie cerró
     su cuenta pidiendo seguir recibiendo promociones." (Test 159); **Personal** lists the Administrator alone.
   - Create a Branch (Test 25, step 5): the selector and Horario wake up,
     and **Insumos** reads "Todavía no hay insumos en esta sucursal.",
     **Gastos** "Todavía no hay gastos en esta sucursal.", and **Nuevo
     gasto**'s category list "Todavía no hay categorías: crea la primera."
     until each gets its first row. Drop the database afterwards.
2. **A filter with no match.** On the fixtures, `?status=archived` on
   Sucursales says "No hay sucursales con este filtro.", the same address
   on Tipos de clase "No hay tipos de clase con este filtro.", and
   `?visibility=hidden` on Planes "No hay planes con este filtro." (archive
   or hide one to see the row instead). A searched list that finds nothing
   keeps its header and says so (Clientes, Referidos, and Contactos in Tests
   26, 29, and 59); the pagination footer of an empty table reads "Sin
   resultados" and a table with no copy of its own "No hay registros.".
3. **A load failure.** Signed in on the fixtures, stop the API and open a
   page you have not visited: its card reads "No pudimos cargar …" with
   the page's noun (Test 64 shows "No pudimos cargar las clientas.") and a
   small **Reintentar**; the sidebar, top bar, and selector stay. The
   selector itself, when its own read fails, reads "No pudimos cargar las
   sucursales. Inténtalo de nuevo."; inside a panel, a list that fails
   reads its own line ("No pudimos cargar las categorías." in Nuevo gasto,
   "No pudimos cargar al personal" in Registrar pago, "No pudimos cargar
   los insumos. Cierra el panel e inténtalo de nuevo." in Registrar
   retiro). Start the API and **Reintentar** fills the card. Each failure
   that TanStack gave up on is one `ApiError` event when a DSN is set (Test
   44, step 5).
4. **Lost at startup.** Stop the API and reload any address: the whole
   window shows "No pudimos conectar con el servidor. Revisa tu conexión e
   inténtalo de nuevo." with a large **Reintentar** on the Login layout
   (screen readers hear the heading "Sin conexión"); start the API and
   **Reintentar** continues to the page. Compare Test 64, where a page
   crash keeps the shell.
5. **Unknown address.** `/no-existe` shows "Página no encontrada" with
   **Volver al horario** inside the shell (Test 23, step 4).
6. **Refused.** The admin web maps a `403` from the API to a line of its
   own instead of a crash: "No tienes permiso para ver esta sección." in a
   list's card, and on a write "No tienes permiso para cambiar el
   horario." (Horario), "… el catálogo." (Tipos de clase), "… sucursales.",
   "… los planes.", "… al personal.", "… el Back Office.", "… las
   promociones.", and "No tienes permiso para decidir pagos." (Pagos).
   A signed-in Administrator cannot reach them by hand (the API accepts
   every one of her requests, and her own Role cannot be changed, Test 17),
   so the Jest suite covers each copy (Test 8); a tester sees them only
   after a defect.

## Test 73: CI's security jobs and the automated dependency updates

Besides the test chains of Test 8, [`ci.yml`](../.github/workflows/ci.yml)
runs four jobs that check the repository itself (EXT-019); none needs a
secret, and three of them can be run on the Mac:

1. **`audit`** runs `pnpm audit --audit-level high` on every pull request.
   Run it from the repository root: it prints the advisories and exits 0
   while none is high or critical outside the ignore list in
   `pnpm-workspace.yaml` (`auditConfig.ignoreGhsa`); a new high advisory
   fails the job until the dependency is updated or the advisory is
   ignored on purpose, with the reason beside it.
2. **`secrets`** runs gitleaks over the whole history
   (`gitleaks/gitleaks-action`, pinned version) and fails on anything that
   looks like a credential. It runs only in CI; to try it, push a branch
   with a fake token such as `AKIAIOSFODNN7EXAMPLE` in a scratch file and
   watch the job fail, then drop the commit (never merge it).
3. **`migrations`** proves that the committed migrations still produce the
   Prisma schema: `.github/scripts/check-migrations.sh` applies every
   migration to an empty database and diffs it against
   `apps/backend/prisma/models`. Run it locally against a throwaway
   database:

   ```sh
   createdb pilates_test_drift
   DATABASE_URL="postgresql://$USER@localhost:5433/pilates_test_drift" .github/scripts/check-migrations.sh
   dropdb pilates_test_drift
   ```

   It prints «the migrations produce the schema (only the known drift
   remains)»: the ten composite foreign keys that live only in migration
   SQL are listed in `apps/backend/prisma/known-drift.sql`, and any other
   statement fails the check.
4. **`public-site`** runs `node .github/scripts/check-public-site.mjs`
   when `apps/public-site/**` changes: the `_headers` file is present and
   complete, every page is whole, and every link resolves. Run the same
   command from the root; it exits 0 and prints nothing to fix.

On a pull request the `changes` job starts only the jobs whose paths
changed (Test 8), and a push to `main` is never cancelled by a later one.
[`dependabot.yml`](../.github/dependabot.yml) opens one grouped pull request
a week per ecosystem for **security** updates only (version updates stay
off); it shows up as a pull request by `dependabot[bot]` that CI checks
like any other, and the user merges it.

## Test 108: the mobile release workflows refuse to publish without the owner secret

REL-008. Dispatch each workflow from the Actions tab and confirm it stops
before Expo:

1. **Publish OTA** on a branch other than `main` fails with "OTA publishes
   only from main". On `main`, without `EXPO_TOKEN`, it fails with
   "EXPO_TOKEN is not set" and no update is published. The workflow input
   channel `preview` publishes to the `staging` update channel with the
   `preview` EAS environment (FIX-011; testers use staging builds). A
   production channel dispatch of a commit with no `preview-ota:<app>:<sha>`
   git note fails before `eas update` (notes are fetched after checkout so
   the guard can see them, and a successful preview **appends** the note so
   publishing both apps keeps both marks).
2. **Create native release** with a version that is not `x.y.z` fails before
   it opens a branch.
3. **Store deploy** from a branch that does not start with `release/` fails.
   Dispatching it with platform `ios` fails with the gate 9 refusal and
   starts no build.

No workflow runs on push or on pull request. Creating the Expo robot user
and storing `EXPO_TOKEN` is an owner action; until then every dispatch that
reaches the token check is inert.

## Test 74: the operations runbooks, the monthly reminder, and the monitors

The runbooks under [`docs/runbooks/`](./runbooks/) are the procedures a
person follows outside the code. Each has a part you can rehearse without
touching production.

1. **Pause and resume staging** ([release
   runbook](./runbooks/production-release.md#pause-and-resume-staging)).
   Staging's team is Pay as you go (about $0.015 an hour for `api` and
   `worker` together). Before Test 40 or Test 55: Northflank, team
   `emma-pilates-staging` → Services → `api` → **Resume**, then `worker`,
   and wait for `curl -s https://p01--api--jmys6w5p8vlk.code.run/health/ready`
   to answer `ready` (a merge that landed while paused failed its release
   at readiness: `gh workflow run release-staging.yml` releases main's
   head). After testing: **Pause** both, in that order, and confirm the
   services read Paused. Team → Billing → Usage shows the hours; a $3
   billing alert emails the owner.
2. **Copy production into staging** (the same runbook, «last resort»,
   [ADR-0093](./adr/0093-copy-production-into-staging-as-a-last-resort.md)).
   Rehearse only the refusal: `gh workflow run copy-production-to-staging.yml -f confirm="no"`
   leaves its only job skipped and touches nothing, because the job runs
   only when the input is exactly `copy production to staging`. The real run restores
   production's newest daily dump as `emma_staging` and releases `main` to
   staging again; while a copy is loaded, the runbook's «do not» list
   applies (no recovery, resend, invitation, email change, or closure for a
   real address; no `EXPO_ACCESS_TOKEN` on staging; no bulk email tests),
   and a fresh staging reset follows the fix.
3. **A personal data request**
   ([runbook](./runbooks/personal-data-requests.md)). Rehearse it on
   `pilates_dev_sim` for a fixture Client: verify the requester (only from
   the Account's address, or in person with an ID), add the row to the
   request log with the 15-business-day deadline, run the queries of
   [`personal-data-request.sql`](./runbooks/personal-data-request.sql) with
   `psql` to collect her data, and read the «Deletion requests» and «Stop
   promotions» sections, which point at the closure of Test 35 and the
   «Dejar de enviar» of Tests 59 and 159 (Clientas › Cuenta cerrada).
4. **An incident** ([runbook](./runbooks/incident-response.md)). Rehearse
   the first two steps without an incident: pick the severity from the
   table, open a row in the incident log, and freeze deploys with
   `gh workflow disable "Release Production" --repo DaleneyRuben/emma-pilates`
   (`gh workflow list` shows it disabled; `gh workflow enable` puts it
   back). The runbook then says what to contain, which secrets to rotate
   (its table), when to restore from a backup (Test 43 B), whom to tell,
   and to save Northflank's logs the same day, because they are kept 30
   days ([infrastructure, «Logs and
   retention»](./architecture/infrastructure.md#logs-and-retention)).
5. **Secrets rotation** ([runbook](./runbooks/secrets-rotation.md)). Read
   the inventory (which secret lives in which store, who issues it) and
   the calendar: every never-expiring credential, the Northflank deploy
   tokens included since their 2026-10-31 rotation, in one September
   sitting (2027-09-14), the restore
   drill every quarter from January 2027, and the free-plan usage check
   every month. A rotation ends with a row in the rotation log and the
   calendar line moved a year forward in the runbook **and** in the
   workflow below.
6. **The monthly reminder**
   ([`operations-reminders.yml`](../.github/workflows/operations-reminders.yml)).
   On the first of every month at 09:00 La Paz it opens one GitHub issue
   per task that falls due in the coming month (`[ops] <task> (due
   <date>)`, `[ops] Restore drill <year> Q<n>`, `[ops] Free-plan usage check
   <year>-<month>`), skipping any whose issue is still open. Run it by hand
   with `gh workflow run operations-reminders.yml`: the run's log lists
   each task as opened or «still open», and `gh issue list` (or the
   repository's Issues tab) shows the usage-check issue for the month.
   Close the issue with the month's numbers from the consoles listed under
   [«Free-plan limits that can be exceeded
   silently»](./architecture/infrastructure.md#free-plan-limits-that-can-be-exceeded-silently)
   (EAS builds, Resend, R2, Vercel, Northflank, Aiven, Better Stack,
   Actions minutes, Pages builds). GitHub disables the schedule after 60
   days without a push; its email is the cue to run it by hand and
   re-enable it.
7. **The restore drill** ([backups
   runbook](./runbooks/backups-and-restore-drills.md#restore-drill)) is
   Test 43 B; each quarter's run adds a row to the runbook's «Drill log»
   (the reminder issue asks for it), and the weekly bucket check is
   `pnpm backup:check` (Test 43 A).
8. **The three newer uptime monitors**
   ([runbook](./runbooks/uptime-monitors.md)) check
   `https://emma-pilates-admin.vercel.app/`,
   `https://app.emmapilatesstudio.com/`, and
   `https://links.emmapilatesstudio.com/.well-known/assetlinks.json` every
   3 minutes with the API monitor's settings (Test 37). To prove one
   fires without breaking anything, open **Production admin web** →
   Configure, point it at `https://emma-pilates-admin.vercel.app/api/v1/does-not-exist`
   (the proxy answers 404), save, and wait about 6 minutes for «New
   incident started»; put the URL back and «Incident resolved» follows.
   Record the two times in the infrastructure page, as the API monitor's
   were. The runbook's last table says where to look first when each one
   alerts (Vercel's deployments, Cloudflare Pages, the `links.` DNS record
   and Northflank's certificate).
9. **The mobile release** ([runbook](./runbooks/mobile-release.md)) is
   rehearsed through Tests 19, 45, 46, 48, and 55; the runbook adds the
   EAS Update path for a JavaScript-only fix and the «confirm a Client's
   email by hand» command of Test 48 C.

## Test 115: the accessibility audit, read from the code

The audit ([`docs/design/UX-013-accessibility-audit.md`](./design/UX-013-accessibility-audit.md))
is a reading of the Client app, the Staff app, `packages/mobile-core`, and
the admin web. It was not a device walk. The launch queue held the Simulator
lock, so this session did not start a Simulator, an emulator, Metro, or the
API, and did not turn on VoiceOver, TalkBack, the largest text size, or
Reduce Motion. Do not treat a green Jest run as that pass.

What the code reading checked, and what you can re-check by eye once a
device is free:

1. **Largest text.** Nothing sets `allowFontScaling={false}`. On the iPhone
   16 Pro and the Android emulator, set the largest text size and open
   Inicio, Reservar, one session detail, and the Trainer agenda. The titles
   in the top bar are one line (`numberOfLines={1}`), the unread count pill
   is 18 pt tall, and headings set a `lineHeight` only a little above the
   font size, so those are the places a glyph can clip. The Reservar day
   chips and the Trainer day strip do not fix a height and should grow.
2. **Reading order.** The sampled buttons carry a Spanish label, and the
   decorative icons are hidden. On Reservar the card's label includes the
   class type, the time, the Trainer, and the seats (UX-017), so a reader
   does not have to find the seat pill. The Trainer card's label includes
   the time, the branch, and the booked count. The unread pill hides its
   digits where the tab or the row already speaks the count (UX-020, Test 9).
3. **Reduce Motion.** The loading logo already stays still: mobile reads
   `AccessibilityInfo.isReduceMotionEnabled` and skips the breath
   (`packages/mobile-core`, asserted in `loading-state.spec.tsx`), and the
   admin web's `.carga-halo` has a `prefers-reduced-motion` rule (Test 66).
   The launch splash reads the same setting (UX-019): when Reduce Motion is
   on, `holdLaunchSplash` sets fade off and duration 0 before the first
   screen hides it. A development build that shows the native splash is the
   only place to see that fade; Expo Go has no splash (Test 65).
4. **Admin keyboard (UX-018).** Open Nueva sesión. Focus is on **Una sola
   vez**, the first field, and «Cerrar» stays in the corner. Open Detalle
   de cliente. Focus is on the Client's name, because that panel has no
   field. Escape closes either panel. Tab order follows the form.

The leftovers are UX-017 to UX-020. UX-016 is the line boxes below.
UX-002, UX-003, and UX-007 rewrite screens this reading sampled; walk those
again after they merge.

## Test 115 B: the line boxes grow with the text (UX-016)

Follow-up 208 is still pending, so the generated frames stay at the default
text size. The apps no longer pin the boxes the audit named.

1. **A screen title wraps.** As Camila, open Lucía and **Ver reservas**.
   «Reservas de la clienta» is the full title. At the largest text size it
   wraps onto a second line instead of ending in an ellipsis. The back
   chevron stays tappable.
2. **Headings and body lines.** On Inicio, «Hola, Lucía» and a Promotion
   headline and description keep their descenders. A Home tile title does
   the same. Nothing sets `allowFontScaling={false}`.
3. **The unread pill and the payment disc.** With an unread notification,
   the Perfil count stays a circle around the digits. On Estado del pago
   the disc stays a circle at least 72 pt around the hourglass, check, or
   cross.
4. **What still truncates on purpose.** The impersonation banner, the
   view-as branch line, and an Assistant search contact stay on one line
   with an ellipsis.

Credit (screen 17) is retired, so there is no amount to grow.

## Test 113: the copy and layout leftovers

These are the small leftovers of the 2026-10-22 audit (UX-012). Follow-up
114 is still pending, so the generated frames may still show the old copy.
The rollout already uses Test 75 for the studio rules.

1. **04, the Trainer line.** As Lucía, open a class from Reservar. Under the
   title, the initials sit beside the Trainer's name, and the line under the
   name reads «Entrenadora certificada».
2. **02, the no-plan card on a tablet.** As Mariana (`mariana@example.com`),
   Inicio shows «Elige tu plan y vuelve al mat» in Palo de rosa. On an iPad
   the card stops at 720 px and stays centred; on a phone it fills the
   column. The carousel, when a Promotion is published, takes the same cap.
3. **05, the cancel sheet.** As Lucía, open Mis reservas and tap Cancelar on
   a class more than 2 h 30 away. The note reads «La clase vuelve al saldo
   de tu plan y el lugar queda libre para otra clienta. Para volver a
   reservarlo tendrá que seguir habiendo cupo.» The title, the class line,
   **Sí, cancelar reserva**, and **Volver** stay. The sheet is the shared
   one (UX-014), the same white sheet as «¿Cerrar sesión?».
4. **S13, the Branch on the row.** As Paola, open Cancelar una clase. The
   pill still reads «Sucursal: Centro». Each Session row names the Branch
   alone («Centro»), with no «Sucursal » in front of it. S02 and S07 are
   unchanged.
5. **S14, the warning.** Open a Session that has Bookings. The amber note
   uses commas, not em dashes, and says «clienta»: «…a cada clienta
   afectada, incluso si ya no podían cancelar por su cuenta, y se les
   notificará.»
6. **S12, the receipt.** Open Revisar pago for a transfer whose receipt is a
   portrait photo. The thumbnail is as tall as the photo's own ratio, not a
   square with white bars, and **Ampliar** still opens the full-screen view.
   A failed download still says «No pudimos mostrar el comprobante.» with
   **Reintentar** (Test 81).
7. **AW21, the Plan column.** Clientes shows the Plan name for a current
   Plan, **Vencido** for Sofía (her Plan expired), and **Sin plan** for
   Mariana (she never bought one). The Estado column still reads **Activo**,
   **Expirado**, and the neutral **Sin plan**. Detalle de cliente is
   unchanged and still says «Sin plan activo» when there is no current Plan.

## Test 112: one money format per surface (UX-010)

Money is stored as centavos everywhere (ADR-0082). What a person reads
depends on the surface, and only on the surface. Credit is retired
(PAY-005), so no screen shows a credit line or a reduced total.

1. **Client app.** As Sofía, open **Elige tu plan**: the four prices read
   `Bs 560`, `Bs 780`, `Bs 1.050`, and `Bs 2.100`, with a dot for thousands
   and no decimals. **Detalle del plan** for Paquete de 8 clases reads
   `Bs 560`, and that is the amount to pay. Inicio's note still says
   «Paquetes desde Bs 560». A paid Evaluation names its price the same way
   (`Bs 70`).
2. **Staff app.** As Paola, **Pagos pendientes** reads `Bs 560` on a row
   and the total with no decimals. The Cash Close and a Trainer's **Mis
   pagos** (Test 95) are the exceptions: they keep centavos (`Bs 322,00`),
   as the admin web does, because they are amounts to reconcile. As the Assistant, **Elegir plan** and
   **Confirmar pago en efectivo** use the full price (`Bs 560`), with no
   credit notice.
3. **Admin web.** Planes shows `Bs 1.050,00` (Test 25). Pagos shows
   `Bs 560,00` (Test 27). The report's tiles, tables, and chart axis use
   the same centavos form (`Bs 0,00`, `Bs 1.200,00`), including a negative
   net written `−Bs 1.200,00` (Test 30). Nómina, Gastos, Caja, and Reglas
   del estudio use the same centavos form.

A leftover fraction (an amount not divisible by 100) is not in the fixtures.
The apps round it half up to a whole boliviano and never print the
centavos; the admin web keeps them. The unit tests lock that case. Nothing
about how money is stored or sent changes.

## Test 110: an empty attendance list disables Guardar asistencia (UX-009)

Load the fixtures (Test 5A) and start the backend. Open the Staff app (Test
1B) and log in as `emma.vargas@example.com` with `emma-local-2026`.

1. On **Mi agenda**, open a Session that already ended and has no bookings
   (a class nobody reserved, or one whose bookings were all cancelled). The
   roster centres the plain empty state: a quiet calendar, **Sin reservas**
   in Lora, and "No hay reservas para esta sesión." There are no names and
   no **Vino** / **No vino** choices.
2. **Guardar asistencia** is still at the bottom, and it is disabled (dusty
   rose, not the solid Palo de rosa). Tapping it does nothing and the list
   does not change to "Asistencia guardada."
3. Open a past Session that does have bookings: the names and the choices
   are back, **Sin reservas** is gone, and **Guardar asistencia** follows
   the roster as Test 12 describes (enabled only once every Client has an
   outcome).
4. Open a Session that has not started and has bookings: «Quién viene»
   lists them read-only with **Tomar asistencia**, and there is no
   **Guardar asistencia** until that is tapped (Test 187 E6).

The empty frame is design follow-up 112, still pending, so the exported
`S03` does not draw it yet. The app does.

## Test 111: type dates and times in the admin web

Start the backend and the admin web as Test 24 describes and log in as
`paola.mendoza@example.com` / `emma-local-2026`. The computer's language does
not matter: an English browser used to show `mm/dd/yyyy` and `09:00 AM` in
these fields, beside text that always reads `dd/mm/aaaa`.

1. **Nueva sesión.** Horario → **+ Nueva sesión**. **Fecha** shows the
   placeholder `dd/mm/aaaa` and **Hora** shows `hh:mm`. Type `21102026`: the
   field reads `21/10/2026` as you type, with the slashes added. Type `0900`:
   it reads `09:00`, never `09:00 AM`. `32132026` stays `32/13/2026` and
   **Guardar** does not create the Session. A real past date says "Elige una
   fecha desde hoy." under Fecha. The same two fields are on **Editar
   sesión**, on **Vigente desde**, on each row of **Días y horas**, and on
   **Deja de repetirse desde**.
2. **The other forms.** Nómina → **Registrar pago**, Gastos → **Nuevo gasto**,
   Promociones → **Nueva promoción** (**Fecha de inicio** and **Fecha de
   fin**), and Reporte (**Desde** and **Hasta**) use the same date field. A
   stored date opens as `20/09/2026`, not `2026-09-20`. What is saved is still
   a Bolivia date: the payroll row, the expense row, and the report subtitle
   keep reading `dd/mm/aaaa`. Every one of these fields also opens a
   calendar (Test 150); typing still works with it open.
3. **Narrow browser.** At 420 px the sidebar is behind **Abrir menú**. Open
   Horario from the drawer and repeat step 1: the same placeholders, the same
   `21/10/2026`, and the same `09:00`. The panel fills the screen; the fields
   do not become the phone's native pickers.

## Test 109: the Trainer agenda eyebrow and weekday chips

Load the fixtures (Test 5A) and start the backend. Open the Staff app (Test
1B) and log in as `emma.vargas@example.com` with `emma-local-2026`.

1. **Mi agenda** shows **Entrenadora** in small capitals over "Hola, Emma"
   (UX-007). Since the v2 Staff app every root carries its eyebrow:
   **Nutricionista**, «Asistente · Centro» on Buscar cliente,
   «Administración» on Pagos pendientes (Test 124).
2. The day strip names each of the same seven days it already showed, as
   "Mié 21": the short weekday with its accent, a capital first letter, then
   the day number. Saturday reads **Sáb** and Sunday **Dom**, so the two are
   not the same bare number. Today is the filled Palo de rosa chip; tapping
   another day selects it and lists that day's classes. On Android the day
   number sits fully inside the chip, including the baseline (UX-015).
3. A class card's name includes the type, the time, the branch, and the
   seats, for example "Reformer Pilates, 10:00 – 11:00, Sopocachi, 6 de 8
   reservados, Con cupos" (UX-017). A full class ends in **Completa**.

## Test 107: Inicio without a connection

Inicio needs the signed-in Client's profile, which the other screens do not.
Load the fixtures (Test 5A), start the API and the Client app (Test 5B), and
sign in as `lucia@example.com`. Open **Inicio** once while the API answers,
so the phone has a profile to keep: «Hola, Lucía» and her plan card.

1. **The last profile.** Cut the device's network as Test 9 F describes
   and open **Inicio** again (leave the app and come back, or pull to
   refresh). The greeting and the plan card stay, and a line on the screen
   reads «Sin conexión. Mostrando tus datos de la última vez.» The banner
   also appears when only one of the two refreshes fails (profile or
   subscription) while the other still has cached data on screen (FIX-011).
   Since FIX-066 (Test 160) Inicio asks the server again every 15 seconds and
   when the app returns to the foreground while the line shows.
   The banner of Test 71 still sits above the screen; this line is Inicio's
   own.
2. **Nothing saved.** Sign out, cut the network before the next sign-in,
   and open **Inicio** on a phone that has never loaded it: «No pudimos
   cargar tu inicio.» with **Reintentar**, and no «última vez» line. A
   first launch with no connection has nothing to show.
3. **The connection returns.** Restore the network (Test 9 F). The screen
   refetches on its own, the «última vez» line goes away, and the greeting
   is the profile the API answers now.

## Test 106: the Staff app's diagnosis fixes

The five Staff findings from the diagnosis (STAFF-005). The automated
specs cover them; a device walk was not part of that check, so walk them
here on the iPhone 16 Pro, the iPad Pro 11, and the Android emulator when
a person is at the simulators. Do not take `/private/tmp/pilates-sim.lock`
for an automated pass.

1. **Trainer HTTP errors (S02, S03).** As `emma.vargas@example.com`, stop
   the API and open Mi agenda: «No pudimos cargar tu agenda.» and
   **Reintentar**, not «Algo salió mal». Start the API and tap
   **Reintentar**: today's classes, or «No tienes clases este día.», load.
   Open a roster, stop the API, and pull to refresh: «No pudimos cargar la
   lista de asistencia.» and **Reintentar**, then the list once the API is
   back.
2. **A failed receipt (S12).** As `paola.mendoza@example.com`, open a
   pending transfer and stop the API before the image arrives: «No pudimos
   mostrar el comprobante.» and **Reintentar**. **Confirmar pago** stays
   disabled. **Rechazar** still unfolds. Start the API, tap **Reintentar**,
   and confirm only once **Comprobante de transferencia** is on screen.
3. **An Assistant notice (S20).** As `camila.rojas@example.com`, open
   **Notificaciones**. A notice that names a Client opens that Client's
   overview (on the iPad, the right panel). A notice that names nobody
   stays on the inbox. The backend does not send the Assistant a cash
   confirmation today, so this step needs a row whose destination is that
   Client; the automated spec plants one.
4. **The version (S23).** Perfil's footer reads «Emma Pilates Studio ·
   versión 1.0.1», the `expo.version` in `apps/staff-mobile/app.json`. The
   Client app's own «versión 1.0» is a different item.

## Test 105: the class reminders

The worker's `class_reminders` sweep runs once at start and then every
minute, beside the Evaluation reminders (`apps/backend/src/worker.ts`). A
booked Client gets one inbox entry and one push 24 hours before her
Session, and another 2 hours before. Restarting the worker in between
does not send either one twice: the key is the Booking plus the kind
(`class-reminder-day:{bookingId}`, `class-reminder-hour:{bookingId}`).

Use a copy of the fixtures, never a database you keep
(`createdb -T pilates_dev_sim pilates_test_class_reminders`), start the API
and the worker on it, and sign in as `lucia@example.com` (Test 5). No
device is required for the inbox; a real push still needs a development
build (Test 46).

1. **24 hours before.** Book a class that starts in about 26 hours (Test 5
   B). In the database, move that Session to 23 hours from now:
   `update booking.sessions set starts_at = now() + interval '23 hours', ends_at = now() + interval '23 hours 50 minutes' where id = '<session>'`.
   Within a minute her inbox (Perfil → Notificaciones, screen 19) shows
   «Recordatorio» / «Mañana tienes {clase} a las {hora}.» when the Session
   is still the next Bolivia day, or «Hoy tienes {clase} a las {hora}.»
   when it is already that day, with the Bolivia clock time. Restart the
   worker: the inbox still has one entry.
2. **2 hours before.** Move the same Session to 90 minutes from now. The
   inbox gains «Hoy tienes {clase} a las {hora}.» A second restart adds
   nothing. A Booking made inside the last 24 hours gets only this one,
   never «Mañana».
3. **Nothing after a cancellation.** Cancel the Booking before the window
   (Mis reservas → Cancelar). Moving the Session into either window leaves
   her inbox without a new reminder.
4. **The push**, when a development build is registered (Test 46), plays
   the standard sound and shows «Recordatorio» / «Tienes una clase próxima.
   Abre la app para ver el detalle.» The class name stays in the inbox.

Drop the copy afterwards: `dropdb pilates_test_class_reminders`.

## Test 98: recompute the studio facts

Studio Management keeps one fact row per Session and one per Client per
month, recomputed from what Booking already recorded. Nothing here is a
screen: the Administrator triggers it from Swagger, and the worker repeats
the current month every night. Use a disposable database, never
`pilates_dev_sim`.

1. **On demand.** Log in as `paola.mendoza@example.com` (Test 3) and
   `POST /api/v1/administrator/studio-facts/recompute` with
   `{"month":"2026-10"}`. The answer names the month and the counts of
   session and client-month rows written. Run it again: the counts stay
   the same, and the rows' `updated_at` does not move when nothing
   changed. An Assistant (`camila.rojas@example.com`) gets
   `403 studio_access_denied`. A month that is not `YYYY-MM` gets
   `400 invalid_request`.
2. **The nightly pass.** Start the worker against the same database
   (`pnpm --filter @pilates/backend start:worker`). It recomputes the
   current Bolivia month once at startup and then every 24 hours; the log
   names a failure `studio_facts_failed` and the worker keeps running.
3. **What a row holds.** `studio.session_facts` has the Session's date,
   Branch, Class Type, Trainer, capacity, bookings still booked, attended,
   and no-shows. A Session with no Bookings still has a row, with zeros.
   `studio.client_month_facts` has the Client, the month, the plan days
   overlapping that month, classes booked, classes attended, and whether
   she renewed. Cancelled Bookings are not counted. The review Branch's
   Sessions and the store-review Clients are left out (AFT-039, Test 240).

## Test 99: read accrued revenue beside cash

Reporte shows the month's cash, the revenue accrued by validity days, and
the cash not yet accrued, plus the classes still owed today. A Payment of
Bs 300 valid from 20 October 2026 to 19 November 2026 accrues Bs 120 in
October (12 of 30 days) and Bs 180 in November; the last month absorbs the
remainder, so the two months sum to Bs 300. Use a disposable database.

1. **The figures.** Log in as `paola.mendoza@example.com` (Test 3) and open
   Reporte. Under «Ingreso devengado» the month stepper starts on the
   current Bolivia month. The three figures are Caja (confirmed Payments
   decided in the month), Devengado (the part of each confirmed Payment
   that falls in the month), and Diferido (cash not yet accrued through
   today, the same number whichever month is selected). «Clases pendientes
   de dar hoy» is the remaining class allowance of Subscriptions covering
   today. Extra classes are not counted (BKM-008).
2. **The worked example.** Confirm a Payment of Bs 300 whose Subscription
   runs from 2026-10-20 to 2026-11-19. October shows Caja Bs 300,00 and
   Devengado Bs 120,00. November shows Caja Bs 0,00 and Devengado
   Bs 180,00. On 23 October, Diferido is Bs 270,00: today is exclusive, so
   3 of 30 days have accrued. A month after the Subscription ended shows
   Devengado Bs 0,00 even when half-up rounding already used the whole
   amount in the earlier months.
3. **Who may read it.** An Assistant (`camila.rojas@example.com`) and a
   Coordinator (`carolina.rivas@example.com`) get `403 studio_access_denied`
   from `GET /api/v1/administrator/reports/revenue?month=YYYY-MM`. A month
   that is not `YYYY-MM` gets `400 invalid_request`. Carolina's sidebar has
   no Reporte and no money.
   [Pull request #195](https://github.com/DaleneyRuben/emma-pilates/pull/195).

The migration `20261023240000_studio_facts` needs owner approval before it
runs on a shared database. Pull request:
https://github.com/DaleneyRuben/emma-pilates/pull/187.

## Test 100: read the month's indicators

Indicadores sits in the sidebar after Reporte. It shows the month's
occupancy, students per class, active clients, and renewal, plus a bar of
classes held for that month and the two before it. The Administrator also
sees the three money figures from Test 76. The Coordinator sees the counts
and never an amount. Use a disposable database.

1. **The counts.** Log in as `paola.mendoza@example.com` (Test 3) and open
   Indicadores. The month stepper starts on the current Bolivia month. The
   four tiles are Ocupación, Alumnas por clase, Clientas activas, and
   Renovación. The chart is «Clases dictadas». A month with no held classes
   says «Sin clases dictadas en este mes.» and draws no chart. A failed
   read says «No pudimos cargar los indicadores.» with «Reintentar».
2. **The worked example.** Two held sessions, capacities 12 and 10,
   bookings at window close 8 and 5, attended 7 and 4, no-shows 1 and 1.
   Ocupación is 59 %. Alumnas por clase is 6,5. The no-show percent, which
   the page does not tile, is 15. Two client-month rows with plan days, one
   of them renewed, give Clientas activas 2 and Renovación 50 %. A client
   is new only when no earlier month had plan days.
3. **Who may read it.**
   `GET /api/v1/administrator/reports/kpis?month=YYYY-MM` returns the counts
   and `cashCentavos`, `accruedCentavos`, `deferredCentavos`, and
   `classesStillOwed` for the Administrator. A Coordinator gets the counts
   only: the JSON has no `*Centavos` key. An Assistant and a Trainer get
   `403 studio_access_denied`. A month that is not `YYYY-MM` gets
   `400 invalid_request`. Sign in as `carolina.rivas@example.com`: the
   sidebar lists Indicadores and hides Reporte and Simulador. The page
   shows the four count tiles and never «Bs».
4. **Renewal.** The diagnosis divides by plans that expired this month. The
   fact table cannot see that, so v1 divides by active clients. That
   denominator is an open question; do not treat 50 % as the coordinator's
   bonus base.
   [Pull request #199](https://github.com/DaleneyRuben/emma-pilates/pull/199).

## Test 102: read the month's recommendations

**Since FIX-073 (Test 167)** each card names who it is about (the Client's
name opens her file; a weak schedule reads «Trainer · día»), the details
end with the number of classes («promedia 1,7 alumnas en 3 clases.»), the
section has «Recalcular», and the worker's daily facts run recomputes the
recommendations too. A finding the facts no longer support turns «Resuelta».

Recomendaciones sits in the sidebar after Indicadores. It lists the month's
findings from the studio facts. v1 has two rules, both counts: a weak
schedule and an inactive client. Neither names a Client. The page shows the
Spanish sentence and the state. Use a disposable database.

1. **The list.** Log in as `paola.mendoza@example.com` (Test 3) and open
   Recomendaciones. The month stepper starts on the current Bolivia month.
   A finding reads its sentence («Revisa el horario del martes: promedia
   1,7 alumnas.» or «Contacta a la clienta: tiene un plan vigente y no
   reservó este mes.») and its state («Nueva», «Vista», «Descartada»,
   «Resuelta»). «Descartar» sets the state to discarded. A month with no
   findings says «Nada que revisar este mes.» A failed read says «No
   pudimos cargar las recomendaciones.» with «Reintentar». While it loads,
   the page says «Cargando las recomendaciones…».
2. **How a finding is born.**
   `POST /api/v1/administrator/recommendations/recompute` with
   `{"month":"2026-10"}` reads the facts and upserts. A second run does not
   add a row. A weak schedule is one Trainer and one weekday with at least
   three held sessions whose average bookings at window close is below 3.
   The fact has no start hour, so the weekday is the whole subject. An
   inactive client is a current-month fact with plan days and no booking
   and no attendance. The 7-day window is not this rule.
3. **Who may read it.**
   `GET /api/v1/administrator/recommendations?month=YYYY-MM` returns the
   findings for the Administrator and for a Coordinator. v1 has no money
   rule, so her response omits no amount field because none exists. An
   Assistant gets `403 studio_access_denied`. Recompute and dismiss are
   Administrator only. A month that is not `YYYY-MM` gets
   `400 invalid_request`. Sign in as `carolina.rivas@example.com`: the
   sidebar lists Recomendaciones after Indicadores and hides Reporte and
   Simulador. The page shows the sentences and never «Descartar».
4. **What is not a rule yet.** Client no-shows are not on
   `client_month_facts`. A renewal gap needs an expiry the fact cannot
   show, so an unrenewed plan is not a finding. Saturated schedules, the
   distance to break-even, activation risk, classes lost at expiry, guest
   passes, cash close, budget overruns, founder discount cost, reduced
   capacity, and trainer statements wait for tables this branch does not
   have. The nightly pass waits; the recompute endpoint is the trigger.

## Test 103: read the month's narrated report

**Since FIX-073 (Test 167)** «Porque:» is the fact behind the action, not
the action again; inactive Clients make one action; the report counts every
recommendation that is not discarded; and one class or one Client reads in
the singular.

Indicadores, below the chart, shows «Informe del mes» for the Administrator.
The text comes from the month's counts and the recommendation sentences. It
names no Client. A question is matched to those counts, not answered by a
model. Use a disposable database.

1. **The report.** Log in as `paola.mendoza@example.com` (Test 3) and open
   Indicadores. Below «Clases dictadas» the card «Informe del mes» states
   the classes held, the occupancy, the active clients, and the renewal
   percent, using the same digits as the tiles. Each recommendation of the
   month is an action whose «Porque:» line is that recommendation's
   sentence. A month with no held classes says «En {mes} de {año} no se
   dictaron clases.» and lists no action. While it loads, the card says
   «Cargando el informe…». A failed read says «No pudimos cargar el
   informe.» with «Reintentar».
2. **A question.** The field is «Pregunta sobre el mes» and the button is
   «Preguntar». An empty field does not ask. «ocupación» answers with the
   occupancy percent. «clientas activas» answers with the active-client
   count. Anything else, including a person's name, answers «Solo puedo
   responder sobre los indicadores del mes. Pregunta por la ocupación o por
   las clientas activas.» A question longer than 200 characters, or a month
   that is not `YYYY-MM`, gets `400 invalid_request`.
3. **Who may read it.**
   `GET /api/v1/administrator/reports/narrative?month=YYYY-MM` and
   `POST /api/v1/administrator/reports/narrative/questions` are
   Administrator only. A Coordinator and an Assistant get
   `403 studio_access_denied`. Sign in as `carolina.rivas@example.com`:
   Indicadores shows the count tiles and never «Informe del mes».
4. **No model.** Nothing in this test calls an external model, and no API
   key is configured. The sentences are the pure function over the
   aggregates. A provider can replace that function later. The report is
   not stored.
   [Pull request #204](https://github.com/DaleneyRuben/emma-pilates/pull/204).

## Test 83: raise a Session's capacity and correct an Attendance (BE-027)

Both checks are the API only, with curl against a disposable database. No
phone or browser is involved. Use a copy of the fixtures so the rows you add
never land on a database you keep.

```sh
createdb -T pilates_dev_sim pilates_test_be027
```

Point `apps/backend/.env`'s `DATABASE_URL` at
`postgresql://$USER@localhost:5433/pilates_test_be027` and start the API on a
free port (`PORT=3133 pnpm --filter @pilates/backend start`). Log in as Test 3
describes (`POST /api/v1/authentication-sessions`, password
`emma-local-2026`) and keep each credential.

1. **A higher capacity promotes the Waitlist.** As `paola.mendoza@example.com`,
   create a one-off Session of capacity 1 more than 2.5 hours ahead
   (`POST /api/v1/administrator/sessions`, Test 21 step 3). Book it as
   `valeria@example.com` (`POST /api/v1/sessions/{id}/bookings` with an
   `idempotency-key`). Join its Waitlist as `lucia@example.com`, then as
   `isabel@example.com` (`POST …/waitlist-entries`; Isabel has no classes left,
   so she can wait but cannot be promoted). Raise the capacity to 2
   (`PATCH /api/v1/administrator/sessions/{id}` `{"capacity": 2}`). Lucía's
   Waitlist Entry closes as `promoted` and she has a Booking; Isabel's Entry
   stays open, because one new seat promotes only the first eligible entry.
   Lucía's inbox (`GET /api/v1/notifications`) reads «Cupo liberado». Lowering
   the capacity back to 1 is refused (`409 capacity_below_bookings`) and
   neither Booking changes. `dropdb pilates_test_be027` when you finish.
2. **A correction names both outcomes.** Book a Session that has already
   ended (back-date one with `psql` as Test 13 does, or pick one that ended
   today) as `lucia@example.com`. As `emma.vargas@example.com`, save the roster
   (`POST /api/v1/sessions/{id}/attendance`, `{"outcomes": [{"bookingId",
   "outcome": "attended"}]}`). That first save writes no audit record. Save
   it again with `"outcome": "no_show"`. In `psql`,
   `system.audit_records` holds one `attendance.corrected` row for that
   Booking whose `metadata` is `{"previousOutcome": "attended", "outcome":
   "no_show"}`, with Emma's Account and role `trainer`. Saving `no_show`
   again writes nothing new. Another Role still gets `403`.

## Test 75: the studio rules (BKM-004)

The rules the apps and the API follow live in one versioned Studio Settings
record ([ADR-0101](./adr/0101-keep-studio-rules-in-studio-settings.md)).
Migration `20261023104000_studio_settings` seeds version 1 with today's
values: a 2 h 30 Cancellation Window, 2 Minimum Bookings checked 3 h before,
Start Dates up to 14 days ahead, 40 Founder places at 15 % lost after 7 days
without a Plan, one Guest Pass per person, one invite a month, +1 class when
a guest buys, 16 % tax, Bs 70 per Paid Evaluation, Bs 50 to the
Nutritionist, renewal targets 80/85/90 %, and no Opening Date. Run the API
and the admin web as in Tests 2 and 24.

A. **The public rules.** `curl -i http://127.0.0.1:3100/api/v1/studio-rules`
   answers without a credential, with `Cache-Control: public, max-age=60` and
   an `ETag`:
   `{"cancellationWindowMinutes":150,"evaluationPriceCentavos":7000,"plansFromPriceCentavos":56000,"startDateLimitDays":14,"bookingWindowDays":7,"openingDate":null}`
   (`bookingWindowDays` since FIX-026, Test 123 B).
   `plansFromPriceCentavos` is the cheapest visible Plan (hidden Plans do not
   count; `null` when none is visible). Sending the `ETag` back as
   `If-None-Match` answers `304`.
B. **Reglas del estudio (AW36).** Log in as `paola.mendoza@example.com`, open
   the account menu (your name, top right) and choose **Reglas del
   estudio**. «Puedes cambiar» shows Mínimo de reservas por clase 2,
   Impuestos sobre las ventas (%) 16, the three renewal targets 80/85/90,
   an empty Fecha de apertura, and «Versión 1 · valores iniciales».
   «Reglas fijas» lists «2 h 30 antes de cada clase», «3 h antes de cada
   clase», «Hasta 14 días después de la compra», «40 lugares · 15 % de
   descuento · se pierde con más de 7 días sin plan», «1 clase de invitada
   por persona · 1 invitación al mes · +1 clase cuando la amiga compra», and
   «Bs 70,00 · Bs 50,00 para la nutricionista».
   - Type 0 in the minimum and 120 in the tax and press **Guardar
     cambios**: «Entre 1 y 20 reservas.» and «Un porcentaje entre 0 y
     100.», and nothing is saved.
   - Type 3 and pick 01/12/2026 as the opening date, then save: «Guardamos
     las reglas del estudio.», «Versión 2 · guardada el … por Paola
     Mendoza», and `GET /api/v1/studio-rules` now shows
     `"openingDate":"2026-12-01"`. The audit table has a
     `studio_settings.updated` row whose metadata holds the old and new
     values (`previousMinimumBookings: 2`, `minimumBookings: 3`, …), and
     `booking.studio_settings_versions` has a second row; neither row can be
     updated or deleted (the trigger answers «append-only»).
   - Open the page in two tabs, save a change in one, then save in the
     other: «Alguien guardó otras reglas mientras editabas…» and the second
     tab shows the newer values.
   - At 420 px every field takes the full width and each fixed rule stacks
     its value under its label; the account menu is a bottom sheet whose
     first row is **Reglas del estudio**.
   - Without a session `GET /api/v1/administrator/studio-settings` answers
     `401`; as Camila (Assistant) it answers `403
     administration_access_denied`.
C. **The apps follow the settings without a build.** The Cancellation
   Window is not editable on the web (it changes with a release), so append
   a version by hand on a development database to see the apps follow it:

   ```sql
   insert into booking.studio_settings_versions
     select gen_random_uuid(), version + 1, 360, minimum_bookings,
       minimum_bookings_check_lead_minutes, start_date_limit_days,
       founder_places, founder_discount_percent, founder_gap_days,
       guest_passes_per_client, invites_per_host_per_month,
       invite_reward_classes, tax_rate_percent, evaluation_price_centavos,
       nutritionist_fee_centavos, renewal_target_months_1_to_6_percent,
       renewal_target_months_7_to_12_percent,
       renewal_target_from_month_13_percent, opening_date,
       (select id from system.accounts where email = 'paola.mendoza@example.com'),
       now()
     from booking.studio_settings_versions order by version desc limit 1;
   ```

   Within a minute (pull to refresh), a booking 5 hours away shows **No
   cancelable** and **Reprogramar** in Mis reservas (05) and in the
   Assistant's «Reservas de la clienta» (S21); 09 Detalle del plan reads
   «Cancelación sin costo hasta 6 h antes de cada clase.»; AW03's «Cancelar
   sesión» confirmation says «aunque falten menos de 6 h»; and
   `DELETE /api/v1/bookings/{id}` for that booking answers `409
   booking_cancellation_window`. Append another version with `150` to go
   back. 02 Inicio's buy card reads «Paquetes desde Bs 560. Puedes pagar en
   el estudio o desde la app.» on the fixtures (the cheapest visible Plan);
   hide that Plan on AW04 and the price follows.
D. **When the rules cannot be read** (stop the API while an app is open on
   a screen that has not loaded them yet), 02 says only «Puedes pagar en el
   estudio o desde la app.», 09 leaves the cancellation line out, and 05 and
   S21 show no **Cancelar** or **Reprogramar** until the rules load.

The Minimum Bookings and its lead time drive the worker's check since BKM-009
(Test 13): raise the minimum here and the next check uses it. The rules that
use the other values (Start Dates, founders, invites, tax, the paid
Evaluation, the renewal bonus) arrive with their own backlog items. Founders
are Test 88.

## Test 76: the daily cash close (BKO-003)

At the end of the day the Assistant (or the Administrator) counts the drawer
and closes the Branch's cash once (S25); the Administrator reviews the closes
on AW151. The expected cash is the day's confirmed cash Payments at that
Branch, up to the moment of the close.

1. Use a copy of the fixtures database, because a close can never be undone:
   `createdb pilates_test_cash`, then `db:migrate:deploy` and `db:fixtures` on
   it, and run the API, the admin web, and the Staff app against it (Tests 19
   and 23).
2. Log in to the Staff app as `camila.rojas@example.com` and sell a Plan in
   cash at Centro to a Client without one (Mariana or Sofía, Test 19).
3. Open the **Caja** tab (S25, Test 177 C). Expected: «Viernes 23 de octubre · Centro»
   (today) over the title **Cerrar caja**, «¿Cuánto efectivo hay en la
   caja?» over one large «Bs» field, «Cuenta los billetes antes de mirar el
   total esperado.», then a Lino group «Esperado según los pagos» with the
   sale's amount in two decimals (for example «Bs 520,00») and «Diferencia —»,
   «1 venta en efectivo hoy en Centro», and **Cerrar caja** disabled until an
   amount is typed, with «Te pediremos confirmar: un cierre no se puede
   deshacer.» under it. A day without cash sales opens on «Hoy no hubo pagos
   en efectivo» instead (Test 177 C). If the profile
   or Branch list fails to load, the screen shows «No pudimos cargar la caja
   de hoy.» with **Reintentar**, not an endless «Cargando la caja de hoy»
   (FIX-011).
4. Type the expected amount, then less, then more (including centavos such as
   «525,50» against «520,00»). Expected: «Diferencia» reads «Cuadra» in
   green, «Falta Bs 10,00» in red, «Sobra Bs 5,50» in amber, as plain text
   with no disc; «12,345» is not read and keeps the button off. Cash-close amounts
   always show two decimals (es-BO); the rest of the Staff app still rounds
   to whole bolivianos.
5. With a difference, «Nota (opcional)» appears; add one and press
   **Cerrar caja**, then **Cerrar caja** again on the sheet «¿Cerrar la caja
   de hoy?» («Contaste Bs … en Centro (falta efectivo). Un cierre no se
   puede deshacer.»). Expected: «Caja
   cerrada» with «La cerró Camila Rojas a las hh:mm.», the «Efectivo
   esperado», «Efectivo contado», «Diferencia» and «Nota» rows (still with
   two decimals), and **Ir a Clientes**, and in `psql` one
   `back_office.cash_closes` row plus a `cash_close.recorded` audit record
   (actor role `ASSISTANT`, the Branch, `businessDate`, the amounts).
6. Open the **Caja** tab again. Expected: the title **Caja** and the same
   closed state, no form. A second
   `POST /api/v1/cash-closes` for that Branch today with another
   Idempotency-Key answers `409` `cash_close_already_recorded`; the same key
   replays the first answer. `GET /api/v1/cash-closes/today?branchId=<Urubó>`
   as Camila answers `403` `branch_not_assigned`; as a Trainer, `403`
   `back_office_access_denied`.
7. Log in as `paola.mendoza@example.com`: **Cerrar caja** is a row under
   «Accesos» on **Pagos** (since Test 213 L, the Mosaico tile «Caja de
   hoy»), opens with **Pagos** as its
   back button, and offers every Branch under «Sucursal». Close another Branch.
8. On the admin web, open Back Office › «Caja» (after Pagos). Expected: AW151
   «Caja» (titled «Cierres de caja» before FIX-088) for the selected Branch and the current month, one row
   per day with cash sales or a close, newest first: «Cerrada», «Sin cierre»
   (a past day with cash sales and no close, also counted in the amber notice
   above the table), or «Abierta» (today, not closed yet). A short count reads
   «−Bs …» in red, a surplus «+Bs …» in amber, on a row the same as the
   others (FIX-088). Make a past
   unclosed day by recording a cash sale with the API's clock in the past (or
   wait a day) to see the notice.
9. The «Ajuste» column shows how a closed day's cash sales moved after the
   close: a cash sale recorded later the same day raises it; a sale voided
   after the close (Test 89) lowers it. The close itself is
   never edited.
10. Check AW151 at 1440 px and 420 px (the rows become compact cards: the date,
    «Contado · Diferencia», the status), and `GET /api/v1/administrator/cash-closes?branchId=…&month=…` as
    the Assistant answers `403`. Then `dropdb pilates_test_cash`.

## Test 77: work as the Coordinator (IDN-009)

The Coordinator runs the studio's operation without seeing money
([ADR-0102](./adr/0102-coordinator-role-without-money.md), widened by
[ADR-0108](./adr/0108-widen-the-coordinator-role.md)). The fixtures
(Test 5 A) include her: `carolina.rivas@example.com`, with the fixture
password, holding every Branch.

### A. The admin web

1. Start the API and the admin web (Test 24) and sign in as
   `carolina.rivas@example.com`. The rail shows **Inicio**, **Horario**
   (Clases · Nutrición), **Clientas** (Todas · Para contactar ·
   Congelamientos), **Promociones** (Carrusel · Referidos · Contactos),
   **Comentarios**, **Estudio** (Personal · Insumos · Equipos), **Informes**
   (El mes) and **Ajustes** (Reglas del estudio), never Dinero; Estudio
   carries the selected Branch's low-stock count. The top bar and the
   account menu name her Role «Coordinación». A money page opened by address
   returns her to Horario with «Esa sección es solo para administración.».
2. In **Horario**, create a one-off Session, move one to another Trainer,
   and cancel one that has Bookings (Test 25): everything works as for the
   Administrator, at every Branch.
3. Type `/back-office/pagos` (or `/reporte`, `/back-office/nomina`,
   `/promociones/clases-de-campana`, `/informes/simulador`,
   `/ajustes/planes`) in the address bar: you land on Horario with «Esa
   sección es solo para administración.». `/clientas/fundadoras` now opens
   Clientas › Todas with the **Fundadora** chip on, and no «lugares de
   fundadora» line.
4. In **Clientes**, there is no **Dar clases de campaña**. Open a Client:
   the tabs are **Resumen · Reservas · Evaluaciones**, never **Pagos**;
   no «Crédito» row, no «Cerrar cuenta», no **Agregar clase de cortesía**,
   no **Devolver una clase**, no **¿Cómo nos conociste?**, and no «Bs»
   anywhere. Typing `/back-office/clientes/campana` lands on Horario with
   the same notice as step 3. Press **Editar perfil**, change the phone, and
   **Guardar cambios**: «Guardamos los cambios del perfil.» and the new
   phone. Empty the name to see «Escribe el nombre de la clienta.». The
   email stays read-only («La clienta cambia su correo desde su app.»).
5. In **Personal**, there is no «Nuevo miembro». Opening an active Trainer
   shows her photo with **Cambiar foto** (Test 135 B), «Puedes cambiar sus
   sedes y su foto. Invitar y cambiar roles lo hace Administración.», her
   contact as read-only rows, her Branches as chips and **Guardar**, and
   nothing that changes her name, phone or Role. Opening anyone else shows
   the photo block and otherwise stays read-only with «Solo administración
   invita y cambia roles.».
6. The pages ADR-0108 opens to her (BKO-010): in **Clientas ›
   Congelamientos** she approves or rejects a requested Freeze as Test 92
   describes. In **Promociones › Carrusel** she creates, edits, orders,
   publishes, unpublishes and deletes a Promotion (Test 33); **Referidos**
   and **Contactos** work as for the Administrator, the export and
   «Quitar contacto» included. In **Comentarios** she filters, exports and
   triages. In **Estudio › Insumos** there is no «Nuevo insumo» and a row's
   name does not open it, but **Registrar retiro** and **Registrar
   reposición** work and «Movimientos» lists the month; **Equipos**
   works as for the Administrator. **Horario › Nutrición** lists the
   Evaluations. **Ajustes › Reglas del estudio** shows «Reglas
   configurables» as text with «Solo administración las cambia.», no
   field and no **Guardar cambios**, and «Reglas fijas» without the paid
   Evaluation row: no «Bs» anywhere.
7. Sign in as `paola.mendoza@example.com`: **Editar perfil** works the same
   for the Administrator, and **Personal → Nuevo miembro** offers the Role
   **Coordinador**, which replaces the Branch chips with «Todas las
   sucursales (implícito por el rol)».

### B. The Staff app

1. Log in to the Staff app (Test 9 E) as `carolina.rivas@example.com`. Her
   tabs are **Clientes · Para contactar · Horario · Perfil**; **Clientes**
   opens on **Buscar cliente** with the «¿No está? Crear cliente nuevo» link
   under the results (FIX-040, Test 177 F), and **Horario** has the **Cancelar una clase**
   row, which opens the Administrator's cancellation screens (Test 10 D).
2. **Nuevo cliente** opens the Assistant's form (Test 11 E, with the required
   «Celular» of Test 132): create a Client with a fresh email. Her file
   shows **Cuenta pendiente de activación** · «El enlace vence el …» with
   **Reenviar enlace** and the ⋯ menu («Invitación de …»: **Cambiar
   correo**, **Cancelar invitación**, **Cerrar**), then «Sin plan activo»
   with «La clienta necesita un plan activo para reservar.» and no
   **Registrar pago**. The activation email reaches the local
   capture, and `system.audit_records` has `client_invitation.created` with
   her Account and `actor_role = coordinator`. A search with no result
   («No encontramos a nadie») offers **Nuevo cliente** too. The invitation
   endpoints (`/api/v1/assistant/client-invitations…`) answer her; the cash
   ones (`plan-quotes`, cash payments) still answer `403` (step C).
3. Search `luc` and open Lucía: **Reservar clase**, **Reservas** and
   **Historial de clases** work as for the Assistant (Test 11 B and C) at
   any Branch, but there is no **Registrar pago**.
4. Perfil reads «Coordinación» and «Todas las sucursales».
5. As the Administrator, Perfil → «Ver la app como…» lists her under
   «Coordinación»; seeing the app as her shows the same stack under the
   banner (Test 67).

### C. The API

Every endpoint has an explicit decision for the Administrator and the
Coordinator in `apps/backend/test/database/authorization-matrix.ts`; the
integration spec `authorization-matrix.integration-spec.ts` boots the API on
a disposable database and checks each one (Test 8, integration tests). By
hand, with her bearer token from Swagger (Test 3): `GET
/api/v1/administrator/payments`, `GET /api/v1/administrator/reports/income`,
and `GET /api/v1/assistant/clients/{id}/plan-quotes` answer `403`;
`GET /api/v1/administrator/studio-settings` answers with
`evaluationPriceCentavos` and `nutritionistFeeCentavos` at `null`, and
`POST /api/v1/administrator/supplies` answers `403`;
with the Administrator's token, `POST /api/v1/sessions/{id}/bookings` with
`{"clientId": "…"}` books that Client at any Branch, and `DELETE
/api/v1/bookings/{id}` cancels it (ADR-0108: the owner books from Horario);
`PATCH /api/v1/administrator/clients/{id}` with `{"name": "…", "phone":
null}` answers the refreshed detail with `creditAvailableCentavos` at 0
(Credit is retired, PAY-005), and `system.audit_records` gains
`client.profile_corrected` with `actor_role = coordinator` and only the
changed field names.

## Test 78: tester access (Courtesy Access, REL-011)

**Since 2026-11-27 (owner decision) courtesy is no longer granted.** The
Client detail offers neither «Acceso de prueba» nor «Dar clase de cortesía»,
`POST /api/v1/administrator/clients/{clientId}/courtesy-access` no longer
exists (404), and `POST …/allowance-adjustments` with `reason: courtesy`
answers 400; «Devolver una clase» still works. Past courtesy Plans, Payments
and adjustments stay in the history and still read correctly. The steps
below describe the retired flow and are kept only as history.

The closed-test testers and the stores' review Accounts book without paying
through «Acceso de prueba»: a hidden Bs 0 Plan of 16 classes named «Plan de
cortesía» (never «prueba», which App Review reads as a trial) that only the
Administrator grants (booking ADR-0012). Run it against `pilates_dev_sim` (or
a copy) with the API and the admin web, at 1440 px and 420 px.

1. **Grant.** Sign in to the admin web as `paola.mendoza@example.com`, open
   **Clientes**, and open a Client with no active Plan (Valeria Quiroga or
   Sofía Guzmán in the fixtures). The panel footer shows **Acceso de prueba**
   left of **Cerrar cuenta**; a Client with an active Plan (Lucía) shows only
   **Cerrar cuenta**. Click it: the dialog «¿Dar acceso de prueba a …?»
   explains the grant and proposes «Válido hasta» 30 days from today (the
   field accepts today up to one year ahead; an empty date greys out **Dar
   acceso**). Confirm: the dialog closes, the Plan block reads «Plan de
   cortesía · Activo», «Vigencia» from today to that date, «Clases
   disponibles 16 de 16», and the footer says «Acceso de prueba activo hasta
   el dd/mm/aaaa.» without the button. In the database the Payment has
   method `courtesy`, Bs 0, `confirmed`; the audit log holds
   `payment.courtesy_granted`; the Client's inbox (and phone, with push) has
   «Pago confirmado».
2. **Refusals.** Grant again through Swagger
   (`POST /api/v1/administrator/clients/{clientId}/courtesy-access` with an
   `Idempotency-Key` UUID and `{"endsOn":"YYYY-MM-DD"}`): `409
   subscription_not_expired`. A past date or one more than a year ahead
   answers `400 courtesy_end_date_invalid`; a Client with a transfer in
   review answers `409 payment_pending_exists` and the dialog points to
   **Pagos**. As `camila.rojas@example.com` (Assistant) or a Client the
   endpoint answers `403 administration_access_denied`.
3. **Hidden everywhere else.** The Plan appears in **Planes** only under
   the hidden filter, with Bs 0; **Mostrar** on it is refused. It never
   appears in the Client app's Planes, in the Staff app's cash sale, or in
   `GET /api/v1/plans`, and buying it by id answers `409
   plan_not_purchasable`. The income report (Test 30) does not change.
4. **Booking with it.** Log in to the Client app as the granted Client and
   book a Session, cancel it (the class returns), book one starting within
   2 h 30 and reschedule it the same day, and join a full Session's
   waitlist: Mi plan counts down from 16. The test schedule is ordinary
   Sessions built in **Horario**; production is reset after Google's
   approval (ADR-0104), so nothing marks them.

## Test 79: how a Client found the studio, and referral codes (BKM-011)

«¿Cómo nos conociste?» is asked at registration (Client app `01`) and by the
Assistant (`S05`), with eight answers: Instagram, TikTok, Facebook, Google,
Recomendación de una amiga, Una instructora, Pasé por el estudio, Otro. An
optional Referral Code, a Client's (`REF-…`) or a Trainer's personal code,
wins over the answer: a Client's code makes her `friend`, a Trainer's
`trainer`, and the Trainer is the one BKO-006 pays for. The Administrator sets
a Trainer's code on `AW24` and corrects a Client's attribution on `AW22`
(the Coordinator joins once IDN-009 adds that Role). Use the fixtures
(Test 5 A) and the admin web (Test 23).

### A. Give a Trainer her code (AW24)

1. In the admin web open **Personal** and click **Emma Vargas** (a Trainer).
   Under the Branches the panel shows **Código personal** (since FIX-091 in
   its own section «Código de invitación», saved by the panel's single
   **Guardar cambios**; there is no **Guardar código** any more, Test 185 W14).
2. Type `emma` and click **Guardar código** (since FIX-091 **Guardar cambios**) (or press Enter): the field reads
   `EMMA` and «Código guardado: EMMA.» appears. The panel's **Guardar** still
   saves only Role and Branches.
3. Open **Andrea Suárez** (another Trainer), type `EMMA`, and save: «Ese
   código ya lo tiene otra clienta o instructora.». Type `REF-ANDREA`: «Usa
   de 3 a 20 letras, números o guiones, sin empezar con REF-.».
4. Open **Camila Rojas** (Assistant): no **Código personal**.

The API is `GET`/`PUT /api/v1/administrator/staff-members/{id}/referral-code`
(`{"referralCode": "EMMA"}`, `null` removes it); each change writes the audit
record `staff_member.referral_code_changed`.

### B. Register with the question and a code (Client app `01`)

1. In the Client app tap **Regístrate**. Under **Confirmar contraseña** the
   form asks **¿Cómo nos conociste?** with the eight chips; one can be
   chosen at a time.
2. Fill the form and tap **Crear cuenta** without choosing: the summary
   reads «Revisa 1 dato antes de seguir» over «¿Cómo nos conociste?», the chips
   say «! Elige una opción», and nothing is sent.
3. Choose **Instagram**, open **¿Tienes un código de referido?** (the field
   says «De una amiga o de tu instructora.»), type `emma`, and create the
   account. «Revisa tu correo» follows.
4. A code nobody holds answers «! Revisa el código de referido» under the
   field and creates nothing.

Through Swagger, `POST /api/v1/client-registrations` with
`"acquisitionChannel": "instagram", "referralCode": "emma"` does the same; the
same request without `acquisitionChannel` (an older store build) still answers
`202` and records `unknown`; an unknown code answers `400`
`referral_code_invalid`.

### C. The Assistant's new Client (`S05`)

Log in to the Staff app as `camila.rojas@example.com`, tap **+ Nuevo
cliente**, fill the name and email, and tap **Crear cuenta** without an
answer: «Elige cómo nos conociste.». Choose **Pasé por el estudio**, type
`EMMA` in **Código de referido (opcional)**, and create: her overview opens as
before. A code nobody holds answers «No encontramos ese código. Revísalo o
déjalo vacío.» under the code and creates nothing.

### D. Read and correct it on the Client detail (`AW22`)

1. In **Clientes** open the Client from B or C. The block **¿Cómo nos
   conociste?** reads **Canal** «Una instructora» with «Ella respondió:
   Instagram» (or «Pasé por el estudio») under it, **Código** `EMMA`, and
   **La trajo la instructora** «Emma Vargas». A Client from before the
   question reads «Sin dato».
2. Click **Corregir**, choose **TikTok**, empty **Código (opcional)**, and
   click **Guardar**: the block reads «TikTok» alone. An unknown code keeps
   the form open with «No encontramos ese código. Revísalo o déjalo vacío.»;
   no answer chosen says «Elige cómo nos conoció.».

The API is `GET`/`PUT /api/v1/administrator/clients/{id}/acquisition`
(`{"channel": "tiktok", "referralCode": null}`), Administrator only for now;
each correction writes `client_acquisition.corrected` with the previous and
new channel and code. Check the rows with
`select declared_channel, channel, referral_code, referrer_client_id,
referrer_staff_member_id from booking.client_acquisitions;` on your database:
Clients that existed before the migration got `unknown`, or `friend` with the
referrer when a Referral named one.

## Test 80: send feedback from the apps and triage it on the admin web (REL-012)

«Envíanos tu opinión» is the first row of Perfil's «Ayuda» in both apps
(Prompt 25, `S27`, follow-up 293); the Administrator has none. The admin web lists what arrives under
**Comentarios** (`AW38`), the last entry of the sidebar.

### A. Send one from each app

1. With the backend, the worker, and Metro running (Test 2), log in to the
   Client app as `isabel@example.com` on the iPhone, the iPad, or the Android
   emulator and open **Perfil → Envíanos tu opinión** (the screen has the
   same title).
2. The button «Enviar comentario» stays disabled until you pick a type
   (Problema, Sugerencia, Otro) and write at least 10 characters; the counter
   reads «n / 2000» and the field stops at 2,000. The card under the field
   names what travels with the text: «la versión de la app (1.0.1,
   compilación 3), el sistema (Android 14) y tu rol. No enviamos capturas de
   pantalla.» (Expo Go reports its own version and build; a store or
   development build reports the app's.)
3. Send it: «¡Gracias por tu comentario!» replaces the form, and «Volver al
   perfil» returns to Perfil.
4. In the Staff app, log in as `emma.vargas@example.com` (or any Staff
   fixture but Paola), open **Perfil → Envíanos tu opinión**, and send one.
   While an Administrator sees the app as someone (Test 67) the send answers
   «Mientras ves la app como otra persona no puedes enviar comentarios.»
5. Each Administrator except the sender gets the inbox entry «Comentario
   nuevo» («Llegó un problema desde la app de clientas.», item 8) and, on a development build, its push.

The Maestro journeys `send-feedback.yaml` in both apps' `.maestro` run steps
1–4 (Test 19).

### B. Triage it on the admin web

1. Log in to the admin web as `paola.mendoza@example.com` and open
   **Comentarios**. The subtitle counts the «Nuevo» ones; the table shows
   Fecha, Enviado por (a Client's name links to her file; a Staff Member's
   is plain, FIX-063), Tipo, Comentario, App, Versión («1.0.1 (3) · Android
   14»), and the Estado pill. Filter by Estado (Todos, Nuevo, Revisado, Resuelto) and App
   (Las dos, App de clientas, App del personal); the filters live in the
   address.
2. Open a row: the panel shows the whole text, Fecha, App, Enviado por, Rol,
   Correo, Versión, and Sistema. Choose **Resuelto**, write «Qué cambiamos», and
   **Guardar**: «Guardamos el comentario.» and the pill turns Resuelto.
3. **Exportar CSV** downloads `comentarios-aaaa-mm-dd.csv` with every comment:
   Fecha, App, Tipo, Comentario, Versión, Estado, Qué cambiamos (what Google's
   production questionnaire asks for). The export and every triage write an
   audit record (`feedback.exported`, `feedback.triaged`).

### C. Through the API

- `POST /api/v1/feedback` with a Bearer credential, an `Idempotency-Key`
  UUID, and `{type, text, appVersion, appBuild, platform, osVersion}` answers
  `201 {id, createdAt}`; the same key replays the answer, another body with it
  answers `409 idempotency_key_reused`, a text under 10 or over 2,000
  characters or an unknown field (such as `role`) answers `400`. The eleventh
  in 24 hours from one Account answers `429 feedback_limit_reached`.
- `GET /api/v1/administrator/feedback?status=&app=&page=&pageSize=`,
  `GET /api/v1/administrator/feedback/export`, and
  `POST /api/v1/administrator/feedback/{id}/triage` with
  `{status, changeNote}` are the Administrator's; any other Role answers
  `403 feedback_access_denied`.

## Test 81: Plans by days and the Weekly Cap (BKM-005)

A Plan now lasts **30, 60, or 90 days** and the 60- and 90-day Plans may
carry a **Weekly Cap** of 3 or 4 classes
([booking ADR-0005](../booking/docs/adr/0005-validity-in-days-with-a-chosen-start-date.md),
[ADR-0006](../booking/docs/adr/0006-weekly-cap-and-extra-classes.md)). A
Subscription ends on its start plus the days minus one. Run the API, the
fixtures, and the admin web as in Tests 2 and 24, and the apps as in Tests 9
and 11.

A. **The migration.** On a copy of a database made before BKM-005, apply
   `20261023120000_plans_by_days`: every Plan gets `duration_days` (1 month →
   30, 3 months → 90, 6 and 12 months → 90) and is **hidden** (`hidden_at`
   set, never deleted); Purchase Intents, Payments, and Subscriptions get the
   same `duration_days_snapshot`, and Subscriptions keep their dates. Running
   the fixtures afterwards shows the four fixture Plans again, in days.
B. **Planes (AW04) and the Plan form (AW05).** As
   `paola.mendoza@example.com` open **Catálogo › Planes**: the columns read
   **Vigencia** («30 días», «90 días») and **Tope semanal** («4 por semana»
   for Trimestral 36 clases, a grey «Sin tope» for the others). **Nuevo
   plan**: **Vigencia** offers 30, 60, and 90 días; **Tope semanal** is
   disabled on «Sin tope» while Vigencia is 30 días and offers «3 clases por
   semana» and «4 clases por semana» at 60 or 90. Create «Bimestral 16
   clases», 60 días, 3 clases por semana, 16 clases, `1.120,00`: the row
   reads «60 días · 3 por semana». Edit it back to 30 días: the cap returns to
   «Sin tope». At 420 px each row is a card with Vigencia and Tope semanal
   lines and the form is a full-screen sheet. Through the API
   `POST /api/v1/administrator/plans` with `durationDays: 30` and
   `weeklyClassCap: 3`, or with `durationDays: 45`, answers `400`; as Camila
   it answers `403 administration_access_denied`.
C. **The contract.** `GET /api/v1/plans` (as any Client) returns
   `durationDays`, `weeklyClassCap` (`null` without a cap), and the
   deprecated `durationMonths` that store builds still read (30 → 1, 60 → 2,
   90 → 3). The Payment, Purchase Intent, and Assistant quote responses
   carry `durationDays` too.
D. **Elige tu plan (08) and Detalle del plan (09).** As Sofía, **Comprar un
   plan**: each card reads «8 clases · válido por 30 días»; a capped Plan
   adds « · hasta 3 por semana». VoiceOver reads the Plan and its price as
   one label («Paquete de 8 clases, Bs 560»; a founder hears «Paquete de 8
   clases, Bs 476, antes Bs 560»). The Assistant's **Elige un plan** (S09)
   reads the same labels. Its detail
   shows «Válido por 60 días», «60
   días de vigencia desde que se confirma tu pago.», and «Hasta 3 clases por
   semana.». No Plan line says «mes» or «meses».
E. **The end date.** As Camila register cash for a Client on the 60-day Plan
   (Test 11): **Elige un plan** (S09) and **Confirmar pago en efectivo** (S10)
   show «16 clases · válido por 60 días · hasta 3 por semana», and «¡Pago
   registrado!» reads «Vence el …» 59 days after today (bought on 23 October,
   it ends on 21 December; bought on 1 December, on 29 January). That
   Client's Home (02) reads «Vence el …» and **Mi plan** (12) shows the
   **Inicio** and **Vence el** dates; the Assistant's overview (S06) reads
   «Vence el …» too.

Booking more than the cap in one week is refused (Test 91).

## Test 87: the Start Date and early renewal (BKM-006)

A Plan starts on the date chosen at purchase, from today up to 14 days later,
and a Client with a Plan in force can buy the next one
([booking ADR-0005](../booking/docs/adr/0005-validity-in-days-with-a-chosen-start-date.md)).
Run the API and the fixtures as in Tests 2 and 5, and the apps as in Tests 9
and 11.

A. **The chip row (09 and S10).** As Lucía, open **Mi plan** (12) and tap
   **Renovar plan**. **Elige tu plan** (08) still reads «válido por 30 días».
   Open **Paquete de 8 clases**: under **Qué incluye** a row labelled
   **Fecha de inicio** offers chips from **Hoy** through 14 days, and **Hoy**
   starts selected. The row scrolls sideways. As Camila, search Sofía, tap
   **Registrar pago**, and open the same Plan: **Confirmar pago
   en efectivo** (S10) shows the same row above **Confirmar pago recibido**.
B. **The chosen date.** As Sofía, `POST /api/v1/purchase-intents` with the
   Plan id and `startsOn` inside the window answers `201` and echoes
   `startsOn`. A date past today + 14 answers `409`.
C. **The next Plan (12).** Give a Client a second active Subscription that
   starts after the current one ends (a disposable database only). **Mi
   plan** adds a line **Siguiente plan** whose value reads «Siguiente plan
   desde {fecha}», and the date wraps inside the card on a phone. The
   **Renovar plan** button stays.
D. **A booking before the Start Date (04).** End the current Subscription
   before the next one starts, then open a Session dated in the gap and tap
   **Reservar**. The screen answers «Podrás reservar a partir del {fecha}.»
   and the API answers `409` `booking_before_start_date`. A Session the
   current Plan still covers books as before.

The reminder that names the renewal arrives with the worker's Plan reminder
(Test 7). An Evaluation booked before the Start Date still answers the
existing ineligible-subscription refusal.

## Test 88: founder membership (BKM-010)

The first 40 Clients whose first real Plan is priced hold a Founder
Membership: 15 % from that first Plan, except the single class, lost for good
after more than 7 uncovered days
([booking ADR-0008](../booking/docs/adr/0008-founder-membership.md)).
Run the API and the fixtures as in Tests 2 and 5. The Client app and the
Staff app were not walked on a device for this item; the prices and the
banner are covered by their unit tests. The admin list is the browser check.

A. **The place.** Price a real Plan (cash, an in-app transfer, or a
   front-desk QR) for a Client who has never paid, while a place remains.
   She receives the next number. The 41st distinct Client receives none. A
   Courtesy Access (Bs 0), a hidden Plan, and a Bs 0 Plan take no place. A
   rejected or expired transfer releases the reservation. A second real
   Payment for a founder does not take a second number.
B. **The price (08, 09, S09).** As a founder, **Elige tu plan** shows the
   discounted price, with the list price struck through under it. The
   single class (1 class, Bs 80) shows only its list price. A Client who is
   not a founder sees only the list price. The Assistant's quote shows the
   same pair, and the cash to collect is the discounted price minus any
   credit. The first real Plan is already discounted. A front-desk QR for a
   founder is pending at the discounted amount.
C. **The banner (12).** As a founder with a current Subscription, **Mi
   plan** shows «Renueva antes del {fecha}.» The date is the day after 7
   uncovered days: the real end plus 8 days. No banner when she has no current
   Subscription, or when the membership is lost.
D. **The gap.** A nightly job ends a membership when more than 7 days are
   uncovered after the stored end. A gap of exactly 7 uncovered days keeps it.
   A lost membership does not return on a later Payment. Running the job
   twice ends nothing the second time. The Client receives a push and an
   inbox notification titled «Membresía fundadora».
E. **The income report.** A founder's later sale shows the list price, the
   discount (`discountReason` `founder`), and the amount paid.
F. **Fundadoras (AW40, a chip since WEB-040).** As Paola, open **Clientas ›
   Todas** and press **Fundadora**: the table keeps the Clients holding a
   live place, each with «Fundadora n.º N» under her name, and the line
   «n de 40 lugares de fundadora otorgados» appears under the chips. A lost
   place leaves the list. The old `/clientas/fundadoras` address opens this
   view. The lost places and the day each was granted are no longer listed
   in the admin web.

## Test 92: the freeze (BKM-012)

A Plan of 90 days or more may be frozen once, for up to 15 days, never
starting in the past
([booking ADR-0010](../booking/docs/adr/0010-freeze-quarterly-subscriptions.md)).
The Client asks; Paola approves or refuses. Run the API and the fixtures as
in Tests 2 and 5. The Client app and the Staff app were not walked on a
device for this item. The admin approval is the browser check.

A. **The request (12).** As a Client with **Trimestral 36 clases**, open
   **Mi plan**. The form asks for a start, an end, and a reason. A 10-day
   request inside the current term is accepted and the screen says it is in
   review. A 30-day or 60-day Plan, a second request, or more than 15 days
   answers `409` `freeze_not_allowed` and «Este plan no se puede congelar.»
   A start already in the past, a window outside the current term, and an
   extension that would reach a queued renewal answer the same code and the
   same sentence. A date that is not a calendar day, such as `2026-02-31`,
   answers `400` `invalid_civil_date` and the same sentence.
B. **The decision.** Paola opens **Back Office → Congelamientos**. The card
   names the Client, the Plan, the dates, and the reason, with **Aprobar**
   and **Rechazar**. Approving on or before the start moves the Subscription
   end by exactly the frozen days, cancels Bookings whose Session falls
   inside the window in La Paz, and closes Waitlist entries for those
   Sessions. The class returns the same way a cancellation does. The Payment
   amount does not change. The Client receives a push and an inbox
   notification. Approving on the start day keeps a class whose Session
   already started and cancels the ones that have not. Approving after the
   start has passed answers `409` `freeze_start_in_past` and changes nothing:
   «El congelamiento ya empezó. Recházalo y pide uno desde mañana.» A refused
   Freeze does not spend the one Freeze, so she can ask again with dates from
   tomorrow, and that request can be approved. A second request while one is requested or approved still
   answers `409` `freeze_not_allowed`. A second approval answers `409`
   `freeze_already_decided` and does not move the end again. A refusal may
   carry `refusalReason` (up to 300 characters): it is stored on the Freeze
   (FIX-091's column), the Client's notification reads «Tu solicitud de
   congelamiento fue rechazada. Motivo: …», and the refused Freeze's review
   in the Staff app shows it as «Motivo del rechazo». `refusalReason` with
   `approved` answers `400`. The Staff app sends it from its refusal step
   (Test 187 E9); deploy the backend before the app.
C. **The booking.** A Session inside an approved Freeze answers `409`
   `booking_during_freeze` and «Tu plan está congelado hasta el {fecha}.»
   Joining its Waitlist, being promoted from it, and rescheduling into it
   answer the same code. A Reschedule before the Start Date answers `409`
   `booking_before_start_date`. A Session outside the Freeze books as before.
D. **The founder.** A founder whose Subscription was frozen is not ended by
   the nightly job: the stored end already includes the frozen days.
E. **Who decides.** The Administrator and the Coordinator decide
   (ADR-0108). An Assistant, a Trainer, a Nutritionist, and a Client get
   `403` on the decision.

## Test 82: equipment, its faults, and the capacity flags (BKO-004)

**Since FIX-067 (Test 161)** the kinds are studio-defined types: «Nuevo
equipo» is each type's «Agregar», and quantity types sit beside them.

The studio registers each reformer, cadillac, and mat per Branch; a Trainer
reports a fault from a Session of her agenda; an Administrator resolves it;
and Horario flags the future Sessions with more places than working machines
of their kind (ADR-0106, back-office glossary «Equipment», «Equipment Issue»,
and «Equipment Kind of a Class Type»). The kind of a Session comes from its
Class Type's name: «Reformer Pilates» uses reformers, «Mat Pilates» mats, and
«Pilates Prenatal» nothing, so it is never flagged. The system never changes
a capacity.

1. Run the API and the admin web against a migrated copy of the fixtures
   database (Test 23), and log in to the admin web as
   `paola.mendoza@example.com`. Open **Back Office → Equipos** (AW37).
   Expected: «Todavía no hay equipos en esta sucursal.» with «Nuevo equipo».
2. Register Centro's machines with «Nuevo equipo»: Tipo Reformer, Número 1,
   «Guardar», and so on up to Reformer 12 (the fixture Reformer Sessions hold
   12 places), plus a few cadillacs and mats. Expected: «Agregamos
   Reformer 1.», each kind in its own section in number order, every piece
   «Funciona», and the subtitle «Sucursal Centro · N equipos · 0 fuera de
   servicio». Registering Reformer 3 again shows «Ya hay un Reformer 3 en esta
   sucursal.» under Número (`409 equipment_number_taken`). To register many at
   once, `POST /api/v1/administrator/equipment` with
   `{"branchId", "kind": "reformer", "number": n}` in Swagger.
3. Open **Horario** on next week. Expected: no warning yet, because 12
   working reformers cover 12 places.
4. Press «Registrar falla» on Reformer 5, write what happened, tick «No se
   puede usar», and press «Registrar». Expected: «Registramos la falla de
   Reformer 5.», the fault in **Fallas · Abiertas** with «Reportó Paola
   Mendoza · dd/mm/aaaa · hh:mm» and the «Fuera de servicio» pill, Reformer 5
   «Fuera de servicio» in its section, and «1 fuera de servicio» in the
   subtitle. A fault without the tick shows «Se puede usar» and the piece
   «Con falla»; it changes no flag.
5. Open **Horario** on next week again. Expected (as FIX-084 draws it, Test 178):
   every future Reformer Pilates Session with 12 places carries a small amber
   dot before its name on a white block, its accessible name ends «faltan
   equipos: 11 equipos Reformer funcionando para 12 lugares», and beside the
   week one quiet line «N clases con más lugares que equipos · Revisar»
   links to AW37. Opening the class shows «Faltan equipos: 11 equipos
   Reformer funcionando para 12 lugares. Baja su capacidad o revisa Equipos.»
   in its panel. Mat and Prenatal
   Sessions, cancelled Sessions, and Sessions already started are never
   flagged. Lower one Session's capacity to 11 in AW03: its flag goes away.
   (`GET /api/v1/administrator/equipment-flags?branchId&from&until`, at most
   92 days apart.)
6. Staff app as `emma.vargas@example.com` (Test 12): open a Reformer Pilates
   Session of hers at Centro from Mi agenda. Expected: the link «Reportar
   una falla de equipo» at the bottom of S03, before and after the class.
   Press it.
   Expected: S26 «Reportar una falla» with the Session line, «¿Qué equipo?»,
   the Branch's pieces as chips grouped «Reformers» first (the Session's
   kind), Reformer 5 with «· fuera de servicio», «¿Qué pasó?», «No se puede
   usar», and «Enviar reporte» disabled until a chip is chosen and the text
   holds something. Choose Reformer 3, write a description, tick the box,
   and send. Expected: «Gracias por avisar» and «Administración ya puede ver
   la falla de Reformer 3.»; «Volver a la lista» returns to S03. On AW37 the
   fault shows «Reportó Emma Vargas». A Branch with no Equipment shows «Sin
   equipos registrados». On the iPad the form sits in a 560 pt column.
7. Only the Trainer who leads the Session can use it: as Daniela, `GET
   /api/v1/trainer/sessions/{Emma's session}/equipment` answers `403
   back_office_access_denied`, and so does every
   `/api/v1/administrator/equipment…` path for an Assistant, a Trainer, or a
   Nutritionist.
8. Back on AW37, press «Marcar resuelta» on Reformer 5's fault and confirm.
   Expected: «Marcamos resuelta la falla de Reformer 5.», the fault under
   **Resueltas** with «Resuelta por Paola Mendoza · …», no button there,
   Reformer 5 «Funciona» again (or «Con falla» while another open fault
   remains), and Horario's flags gone. Resolving it again through Swagger
   answers `409 equipment_issue_resolved`.
9. Press «Dar de baja» on a piece and confirm. Expected: «Dimos de baja
   Reformer 12.», the piece gone from the list and from the counts (so
   12-place Reformer Sessions are flagged again with «11 de 12»), its faults
   kept; the number can be registered again. In `psql` the row keeps
   `archived_at`; nothing is ever deleted (`back_office.equipment`,
   `back_office.equipment_issues`).
10. Check AW37 and Horario at 1440 px and 420 px (stacked cards, the fault
    rows stacked, the day list's cards with the amber dot), and S26 on the
    iPhone, the iPad, and the Android emulator.


## Test 84: the first 90 days (BKM-013)

A new Client gets a message on day 2, at the end of week 1, on day 30, and
on day 90, and she appears on **Para contactar** when she stops booking.

### A. The admin web

1. Sign in as `paola.mendoza@example.com` (Test 24). The sidebar shows
   **Para contactar** after **Clientes**, with a count.
2. Open it. Each row names the Client, her phone, the reason («7 días sin
   reservar», «Menos de 2 clases a los 15 días», «Menos de 4 clases en su
   primer mes»), and the day she started. **Abrir WhatsApp** opens
   `wa.me` with her number, and **Contactada** removes her with «Marcaste a
   {nombre} como contactada.».
3. At 420 px the same rows become cards behind **Abrir menú**.
4. Sign in as `carolina.rivas@example.com`: she sees the same page and no
   «Bs» anywhere. A Trainer does not see the entry.

### B. The Staff app

Log in as `carolina.rivas@example.com` (Test 9 E). **Para contactar** is
her second tab, with the count of Clients waiting on it. It opens the same
list as quiet rows (Test 172 since FIX-079): the Client with her photo
or initials, her reasons as one line, a WhatsApp ring when her phone works;
the row opens a sheet with **Escribir por WhatsApp** and **Marcar
contactada**; marking one shows the toast «…, contactada · Sale de la lista y queda registrado a tu
nombre». With nobody to write to it reads «Nadie para contactar» with
**Buscar una clienta** (Test 124 G).

### C. The Client app

The messages arrive in **Notificaciones** (Perfil) from 09:00 La Paz, never
at midnight. The four titles are «Tu segunda clase», «Tu primera semana»,
«Tu primer mes», and «Tres meses con nosotras». A catch-up records every
missed milestone and pushes only the latest, so a Client does not get a
burst of old messages. The 90 days run from her first real Plan: a
renewal never restarts them. The day-15 and day-30 alerts count classes
that start inside those days of her first Plan, on the La Paz calendar
(a class at 23:30 on day 15 counts). The inbox card draws the
message body and not the title (noted on the BKM-013 row; the title is
what the push shows).

## Test 85: extra classes (BKM-008)

An extra class is an `AllowanceAdjustment` on the Subscription: a signed
number of classes, a reason, an author, and a time
([booking ADR-0006](../booking/docs/adr/0006-weekly-cap-and-extra-classes.md)).
The line a person sees names the first grant: «Clases extra: 1 · Cortesía»,
«Clases extra: 1 · Regalo de bienvenida», «Clases extra: 1 · Invitación»,
«Clases extra: 1 · Campaña», or «Clases extra: 1 · Clase devuelta». Run the
API and the fixtures as in Tests 2 and 5.

A. **The Administrator records one.** As Paola,
   `POST /api/v1/administrator/clients/{clientId}/allowance-adjustments`
   with `{ "classes": 1, "reason": "courtesy" }` answers `201`. The same call
   as Camila answers `403`. `class_return` is the other reason the endpoint
   accepts; any other reason answers `400`.
B. **The three surfaces.** Open that Client's **Mi plan** (12), her summary
   as Camila (S06), and her detail in the admin web (AW22, at 1440 px and at
   420 px). Each reads «Clases extra: 1 · Cortesía». A Client with no extra
   class shows no line.
C. **The gift.** The first approved Payment in a Client's life adds one
   class with reason `gift_new_client`, and the line then reads «Clases extra:
   1 · Regalo de bienvenida». A founder and a courtesy Plan do not get it,
   and a second Payment does not add it again. The automated suites cover
   that grant; no screen records the first cash Payment's gift yet (Test 89
   adds the form).

Spending an extra class waits for the base allowance to run out, and for the
Weekly Cap (Test 91). Cancelling a Booking funded by an extra class restores
the class to the base pool.

## Test 89: payment controls (PAY-006)

A sale stays as it was recorded. The Assistant cannot edit or delete a
Payment. Only the Administrator voids one, and only with a reason
([decisions §4.3](./decisiones-emma-pilates.md),
[booking ADR-0012](../booking/docs/adr/0012-sales-controls-and-invoice-data.md)).
A void corrects a mistake: no money is returned. Run the API and the
fixtures as in Tests 2 and 5. Paola is the Administrator and Camila the
Assistant.

A. **Front-desk receipt.** As Camila, open a Client and **Confirmar pago en
   efectivo** (S10). **Fotografiar comprobante** sends the receipt. The
   Payment stays pending. As Paola, the same receipt appears on **Revisar
   pago** (S12) and on **Pagos** (AW28). Approving it uses that existing
   review. Cash still confirms on the spot with **Confirmar pago recibido**,
   and an older build that omits the new fields still confirms cash.
B. **Invoice card.** On that same S10 screen, **Datos para la factura**
   starts on **Sin factura**. **Con factura** asks for **NIT o CI** and
   **Nombre o razón social**. Both can stay empty. This branch does not
   store them; PAY-007 owns the columns and the «Factura emitida» mark.
C. **Anular venta.** As Paola, on **Pagos**, filter **Confirmado** (since
   FIX-091 the chip **Confirmados**) and press **Anular venta** (since FIX-091
   in the row's **⋯** menu). The button stays disabled until **Motivo** has text.
   After the void the row is **Anulado** and shows the reason. The income
   report drops that amount from the totals and lists the sale under
   **Ventas anuladas** with the same reason. The Subscription no longer
   covers today, future Bookings are cancelled, and Attendance already
   taken stays. A second void is refused.
D. **Courtesy.** On the Client detail (AW22), with an active Plan,
   **Agregar clase de cortesía** and **Devolver una clase** record one
   class. Camila, a Trainer, and a Nutritionist get `403` on that endpoint
   and on the void. The Coordinator Role is not on this branch; the denial
   covers a cast principal the use case rejects.

The migrations `20261023190000_void_payment_values` and
`20261023190100_void_payment` need owner approval before they run on a
shared database.

## Test 93: nutritionist rules (NUT-003)

A Plan of 90 days or longer includes one Evaluation, used inside its
dates. Every other active Plan pays the Studio Settings price, Bs 70 in
the fixtures. A Client with no active Plan cannot book. A paid Evaluation
is its own Payment, with no Subscription
([decisions §6](./decisiones-emma-pilates.md),
[booking ADR-0011](../booking/docs/adr/0011-paid-evaluations.md)).
Paola is the Administrator, Gabriela the Nutritionist, Lucía holds
Paquete de 8 clases.

A. **Included once.** Give a Client a 90-day Plan and book an Evaluation.
   The confirmation says it is free and it does not consume a class. A
   second Evaluation in the same Plan is offered at Bs 70. An early
   cancellation frees the included one. A cancellation inside 3 hours, or
   a no-show recorded by Gabriela or Paola after the start, counts it as
   used and refunds nothing.
B. **QR.** As Lucía, the slot shows Bs 70 and confirming starts a
   transfer. The slot stays held for 24 hours. Paola approves it on the
   existing payment review; the Evaluation is then held and no Subscription
   is created. If the transfer is still pending after 24 hours, the worker
   releases the slot and rejects the Payment. Cash at the front desk is
   not on this branch.
C. **Cost and income.** Three held Evaluations in a month record Bs 150
   owed to the Nutritionist. On **Reporte** (AW16), under the method line,
   Plan income and Evaluation income are separate. «Anteriores» on
   Evaluación nutricional labels a past row «Incluida», «Pagada», «No asistió», or «Cancelada».

The migrations `20261023210000_evaluation_payments` and
`20261023210100_evaluation_payment_constraints` need owner approval before
they run on a shared database. Follow-ups 206 and 207 stay pending.

## Test 94: the month result and the break-even (BKO-005)

**Reporte** (AW16) now has two tabs. **Reporte** is the income and expense
report of Test 30. **Finanzas** is one Bolivia month: cash income, the tax
from the studio rules, the fixed-cost budget against what was spent, the
Nutritionist's cost, the result, and the break-even
([decisions §11](./decisiones-emma-pilates.md)). Paola is the Administrator.
Camila, the Assistant, gets `403` on both endpoints. Log in as Test 24
describes.

1. **Tabs.** **Reporte** opens on the **Reporte** tab, with Desde, Hasta,
   and Sucursal as before. **Finanzas** replaces those controls with a month
   stepper that cannot go past the current month. The address keeps the tab
   (`?vista=finanzas&month=2026-10`). The top bar still says "El reporte usa
   su propio filtro de sucursal" on a wide window and leaves that line out
   at a phone width.
2. **Empty budget.** With no budget loaded, the four figures read Bs 0,00
   and the page says "Aún no hay presupuesto." with one button, **Cargar
   presupuesto de apertura**. Press it once. The ten opening lines appear
   (Alquiler Bs 8.500,00 through Insumos Bs 400,00), **Imprevistos (10 %)**
   reads Bs 1.925,00 with "—" under Gastado, and **Total** reads
   Bs 21.175,00. Pressing it again does not add lines.
3. **The month.** **Ingresos en caja** is the confirmed Payments of that
   month. **Impuesto** is 16 % of them ("16 % de los ingresos en caja").
   **Resultado** is cash income less the tax, the spent lines, and the
   Nutritionist's cost, with a minus sign when it is a loss. **Punto de
   equilibrio** is the cash income that covers the budget and that cost
   after tax. With no Nutritionist cost it reads Bs 25.208,33. The line
   under the figures names the cost ("Costo de la nutricionista Bs 0,00").
   Money is written `Bs 1.925,00`, never in centavos.
4. **One expense.** Record a Gasto whose category is named exactly like a
   budget line (Alquiler) in the month on screen. Gastado on that row grows
   by the amount, and Resultado falls by it. A category with another name
   does not move a budget row.
5. **Narrow browser.** At 420 px the figures stack and the budget table
   becomes labelled cards (Línea, Presupuesto, Gastado). The sidebar opens
   from **Abrir menú**.

The migration `20261023230000_cost_budget_lines` needs owner approval before
it runs on a shared database. The accrued-revenue view (decisions §11) is
not on this page. Follow-up 208 stays pending.

## Test 97: simulate a month (STU-004)

**Simulador** (AW42; AW37 is Equipos) is a calculator. It sits in the sidebar
after **Reporte**. The Coordinator's sidebar has no money (ADR-0102), so she
does not see it, and typing `/simulador` returns to Horario. Nothing is
saved: changing a number recalculates in the browser, and leaving the page
forgets the change. Paola is the Administrator. Log in as Test 24 describes.

1. **The opening month.** The five fields read 33, 4, 65, 21175, and 16.
   **Resultado** reads Bs 761,20, with the line "143 clases · ingreso
   Bs 37.180,00". **Punto de equilibrio** reads Bs 36.273,81. Under the
   figures the derivation reads `(21175 + 9295) / 0.84 = 36273.81`. Open the
   Branch selector: it says "Esta página no se filtra por sucursal — el
   simulador no lee una sede."
2. **A change.** Set **Impuestos (%)** to 20. **Punto de equilibrio** rises
   to Bs 38.087,50 and the derivation becomes
   `(21175 + 9295) / 0.8 = 38087.50`. **Resultado** becomes a loss,
   −Bs 726,00. Set **Clases por semana** to 20 and both figures move again.
   Reload the page: the five fields are back to the opening values.
3. **Nothing is saved.** The browser's network panel shows no request while
   you edit. There is no save button.
4. **Narrow browser.** At 420 px the fields and the two figures stack. The
   sidebar opens from **Abrir menú** and lists **Simulador**.

The package's own check uses variable costs of Bs 9.290 and derives
`(21175 + 9290) / 0.84 = 36267.86`. The page's 143 classes at Bs 65 come to
Bs 9.295, so its derivation differs by those Bs 5. The break-even in
students per class, occupancy, and clients is not on this page. Follow-up
210 stays pending. Pull request:
https://github.com/DaleneyRuben/emma-pilates/pull/192.

## Test 101: project the month (STU-005)

**Proyección** is a section of **Simulador** (AW42), under the derivation.
It is the same calculator: the month on screen repeats for 3, 6, and 12
months, in three scenarios. Nothing is saved, and editing makes no request,
so there is no spinner and no network error of its own. An empty or invalid
field is the alert Test 82 already shows, and the table hides with the
figures. Paola is the Administrator. Log in as Test 24 describes.

1. **The three horizons.** With the opening values, the table has nine rows.
   **3 / Base** reads ingreso Bs 111.540,00, costos Bs 91.410,00, impuesto
   Bs 17.846,40, resultado Bs 2.283,60, three times the month's Bs 761,20.
   **6 / Bajo** and **12 / Alto** are on the same table. Bajo is below Base
   and Alto is above it. The note says the month above repeats, Bajo is 80 %
   of the students, and Alto is 120 % with a cap of 12 per class.
2. **A higher tax.** Set **Impuestos (%)** to 20. The **3 / Base** result
   becomes −Bs 2.178,00, lower than Bs 2.283,60. The ingreso of that row
   does not move.
3. **Nothing is saved.** The network panel shows no request while you edit.
   Reload: the table is back to the opening rows.
4. **Narrow browser.** At 420 px each row is a labelled card (Meses,
   Escenario, Ingreso, Costos, Impuesto, Resultado). The sidebar opens from
   **Abrir menú** and lists **Simulador**.

The page still multiplies a week by its own 4.33. The package holds the same
constant. The break-even in students per class, occupancy, and clients is
still not on this page.

## Test 95: trainer pay and «Mis pagos» (BKO-006)

A Trainer is paid from the rates in force: Bs 65 per class with up to 4
students, plus Bs 8 from the fifth, counted on the Bookings the Session held
when the cancellation window closed (a no-show counts), Bs 25 when a Session
was cancelled because the minimum was not met, and 10 % of what a Client she
brought actually paid for her first Plan, in the month that Payment was
approved. Paola is the Administrator. Camila, the Assistant, cannot approve
and lists only her own statements (ADR-0111). Log in as Test 24 describes.

1. **Calculate the month.** In the admin web open **Dinero › Sueldos ›
   Personal**. The picker opens on **Mes**; its stepper cannot go past
   the current month. Press **Volver a calcular**. Each Trainer with a line
   appears as a card: her name, the period («Octubre de 2026») and
   the total (`Bs 322,00`, never centavos), and one row per concept with its
   subtotal (Test 178 has the layout). Otro período is Test 127.
2. **Approve once.** Press **Aprobar Bs …** on one card and confirm. The
   row moves to Pagado in Personal and Nómina gains one Salary Payment for that total.
   Calculating the month again does not add a second payment.
3. **The figures.** A class of 3 students is Bs 65,00. A class of 6 is
   Bs 81,00. A no-show counts in the snapshot. A Session cancelled for the
   minimum is Bs 25,00. A first Plan of Bs 780,00 pays Bs 78,00, once, even
   if she buys again.
4. **Narrow browser.** At 420 px the cards stack and each concept keeps its
   rate under its name. The sidebar opens from **Abrir menú**.
5. **Her own only.** `GET /api/v1/trainer/pay-statements` as Emma returns
   only Emma's statements. As Daniela it does not include Emma's. As Camila
   it answers `[]` (ADR-0111); as Paola `403` `back_office_access_denied`,
   and approval stays Paola's.

6. **«Mis pagos» in the Staff app (MOB-073, finding 111).** Log in as Emma
   (Test 12); **Mis pagos** is her second tab. Carolina and Gabriela have a
   **Mis pagos** tab too (**Clientas · Para contactar · Horario · Mis pagos ·
   Perfil** / **Agenda · Disponibilidad · Mis pagos · Perfil**), ending in
   **Mi QR de cobro**; Camila opens **Historial de pagos** («Último: Bs N»)
   from Perfil's «Tus pagos», above **Tu QR de cobro**; Paola has none (Test 187 E8). With no
   statements the payments list is «Pagos». On top sits one Rosa profundo summary, the first
   that applies: **Por cobrar** with the sum of every approved statement not
   yet paid («Liquidación de octubre 2026, ya aprobada. Falta el pago.», or
   «2 liquidaciones aprobadas. Falta el pago.»); else **En curso · Noviembre
   2026** with the open draft's total and «1 clase dictada hasta hoy · puede
   cambiar hasta que administración lo apruebe.»; else **Último pago · 18 de
   noviembre** with that payment's amount, the statement it paid («Liquidación
   del 1 – 17 de noviembre de 2026.») and «Sin comprobante adjunto.», or a
   **Ver comprobante** button when it has a receipt. Under **Historial** each
   statement is one row, newest first: its period («Octubre 2026» for a whole
   month, «20 de octubre de 2026» for a day, «26 de octubre – 1 de noviembre
   de 2026» for a week or a range), a status line («Pagado el 18 de
   noviembre» in green with a check, «Aprobado · por pagar» in amber with a
   clock, «En curso · puede cambiar» with an hourglass), the total with
   centavos (`Bs 1.534,90`) and a chevron. There is no «Pagos recibidos» list
   any more: a payment shows on the statement it paid. A Salary Payment with
   no statement (recorded by hand) appears under **Otros pagos** with its
   amount, date («15 de octubre de 2026 · sin comprobante») and a payment icon
   or its receipt thumbnail.
   Tapping a row opens the statement's screen: «‹ Mis pagos», «Liquidación»
   (or «Periodo en curso»), the period as title, then a Palo de rosa block
   «TOTAL» with the total in large Lora and its state («En curso · se
   aprueba desde el mié 18 nov», «Aprobada · por pagar», «Aprobada · pagada
   el dom 1 nov»; Test 187 E2); the payment strip: «Pagado el 18 de
   noviembre · Sin comprobante adjunto», or the receipt thumbnail with «Ver
   comprobante» (it opens the photo full screen under «Pago del 18 de
   noviembre de 2026», closed with the X), «Aprobado · falta el pago», or
   «Todavía sin aprobar · Puede cambiar hasta que administración lo
   apruebe.»; the proportions bar; one Crema row per concept («Clases
   dictadas · 1 × Bs 65 · Bs 65», «Canceladas por mínimo · 54 × Bs 25 · Bs
   1.350», «Comisiones de primer plan · 2 clientas nuevas · Bs 119,90») and
   «Toca un grupo para ver cada clase con su fecha.». A row opens the
   concept by day: «54 clases × Bs 25 = Bs 1.350. Se te pagan aunque no se
   llegue al mínimo.», day headers «LUNES 2 NOV · 3 · Bs 75», rows with the
   hour, type, branch and amount; commissions list the Client and plan. If a receipt cannot load, the
   screen says «No pudimos mostrar el comprobante.» With nothing calculated
   or paid the screen says «Todavía no tienes pagos.» Pull down to reload on
   either screen. On the iPad both screens sit in one centred column.
   Daniela (`daniela@example.com` on `emma_vacia`) shows «Último pago · 18 de
   noviembre», Bs 1.534,90, and one «1 – 17 de noviembre de 2026» row.
7. **Her own payments only.** `GET /api/v1/trainer/salary-payments` as Emma
   returns only Emma's Salary Payments, newest first, as
   `{ id, amountCentavos, paidOn, receiptUrl }`. As Camila or Carolina it
   returns their own (ADR-0111); as Paola it answers `403`
   `back_office_access_denied`. Her
   `…/trainer/salary-payments/{id}/receipt` serves her own photo
   (`?variant=thumbnail` or `readable`); another Trainer's payment answers
   `404` `salary_payment_not_found`, and a payment with no photo `404`
   `salary_receipt_not_found`. Only Paola reads
   `…/administrator/salary-payments/{id}/receipt`.
   `GET /api/v1/staff-members/current/salary-payments` (and
   `/pay-statements`, `…/salary-payments/{id}/receipt`) answer the same for
   any paid role (ADR-0111); Carolina, Camila and Gabriela read their own,
   Paola gets `403`.

The Coordinator sees no money except her own pay (ADR-0111): she cannot
list anyone else's statements or approve one. The migration `20261023230100_trainer_pay_statements` needs owner
approval before it runs on a shared database. Pull request:
https://github.com/DaleneyRuben/emma-pilates/pull/186.

## Test 96: coordinator pay (BKO-007)

The Coordinator is paid her base (Bs 3.500,00 in the fixtures; since
2026-11-28 it is the amount set in Estudio › Personal › «Sueldo», Test 213 L),
plus Bs 50,00 for each new
Client on a 30-day Plan and Bs 80,00 on a 60- or 90-day Plan, and a bonus of
Bs 400,00 when the month's renewal rate reaches the target in Reglas del
estudio: 80 % in months 1 to 6 from the Opening Date, 85 % in months 7 to
12, and 90 % from month 13. A Client renewed when she bought another Plan
before hers ended or within 7 days after. A single class, a gift class, an
invited friend, and a Client a Trainer brought pay nothing. Only Paola sees
it on the admin web. Carolina, the Coordinator, reads only her own, in the
Staff app's **Mis pagos** (ADR-0111, Test 187 E8). Log in as Test 24
describes.

1. **Open the page.** In the admin web as Paola open **Pago a la
   coordinadora** (under Pagos a instructoras). The month stepper cannot go
   past the current month. The card names Carolina, «Borrador» or
   «Aprobado», the total (`Bs 4.030,00`, never centavos), and a table of
   Concepto, Detalle, and Monto. An empty month says «Este mes no tiene un
   pago calculado.» There is no Calcular mes: the worker drafts it.
2. **Approve once.** Press **Aprobar Bs …** (from the 8th of the next
   month) and confirm. The row moves to Pagado in Personal and Nómina gains one
   Salary Payment for that total. It is not offered again.
3. **The figures.** A new Client on a 30-day Plan is Bs 50,00. One on a
   60- or 90-day Plan is Bs 80,00. A single class, a gift class, and a
   Client a Trainer brought do not appear. The bonus of Bs 400,00 appears
   when the rate reaches the target and not one point below.
4. **She cannot see it.** Sign in as `carolina.rivas@example.com`. The
   sidebar has no **Pago a la coordinadora**. Typing
   `/back-office/pago-coordinadora` returns to Horario with «Esa sección es
   solo para administración.» `GET /api/v1/coordinator/pay-statements`
   returns only her own statements; `GET
   /api/v1/administrator/pay-statements?month=2026-12` answers `403`
   `back_office_access_denied`, and so does approval.
5. **Narrow browser.** At 420 px the card stacks and the line table becomes
   labelled cards. The sidebar opens from **Abrir menú**.

Pull request: https://github.com/DaleneyRuben/emma-pilates/pull/188.

Follow-up 203 stays pending. The migration
`20261023230200_coordinator_pay_line_kinds` needs owner approval before it
runs on a shared database.

## Test 86: invite a friend (BKM-014)

A friend who registers with a Client's code gets one free class in her life,
in a Session that has a free place that is not the last one. The host invites
one friend a calendar month, in America/La_Paz. When the friend buys her
first real Plan, the host gets one extra class («Clases extra: 1 ·
Invitación») on her current Subscription, or on her next one if she has none.
Credit is retired (PAY-005); this screen never shows it. Use the fixtures (Test 5 A) and the API (Test 2).

### A. The screen (Client app `16`)

1. Log in as `lucia@example.com` and open **Invita a una amiga** from Home
   or from Perfil. The top bar reads «Invita a una amiga», the card shows
   her code `REF-LUCIA` with **Compartir**, and the note reads «Comparte tu
   código. Tu amiga recibe una clase gratis, una sola vez. Cuando compre su
   primer plan, tú ganas una clase.». There is no **Tu crédito** row.
2. The list names each friend with her status: «Registrada», «Clase
   reservada», or «Compró su plan». With nobody invited it reads «Aún no
   has invitado a nadie. ¡Comparte tu código!».

`GET /api/v1/clients/current/referrals` returns the code and each friend's
`invitationStatus` (`registered`, `class_booked`, `bought`). The credit fields stay as deprecated zeros; screen `17` is retired.

### B. The rules, through the API

Register a friend with the host's code (Test 79 B, or the Assistant's S05).
The answer is `202`, and `booking.guest_passes` stays empty until she
verifies the email (or, for the Assistant's invitation, until she activates
the account). Then the pass opens. An unverified registration does not spend
the host's month. A second friend of the same host in the same calendar
month still answers `202`: she is registered, and no pass opens. The same
invitation in the next month opens a pass. A second registration of the same
friend is already refused by the one-Referral rule. The monthly limit never
answers `409` on registration.

The friend books a Session with exactly one place left: `409`
`guest_pass_last_place`. A Client with a Plan takes that place as usual.
Her second booking answers `409` `guest_pass_already_used`.

If she cancels that free class in time, the pass is restored. She can book
another Session, and the last-place rule applies again. A cancellation
inside the window is still refused, and the class stays spent.

When her first real Payment is approved, the host's current real
Subscription gains one `invite_converted` adjustment, and a second approval
adds nothing. A host whose only Subscription is her own guest pass, or who
has none, gets it on the next real Plan she buys. The friend's own first
real Payment still gets the gift class: the free class never counted as a
first Plan.

## Test 90: campaign extra classes (BKM-015)

A campaign grants extra classes with reason `campaign` to every active
Client, founders included (FIX-064, Test 158): on the Subscription that covers
today in Bolivia, or, without one, with her next Plan. It never changes a
price. It composes with the gift class
(Test 85); it does not replace it.

A. **The page (AW21).** Log in as `paola.mendoza@example.com` /
   `emma-local-2026`. On **Clientes**, at 1440 px and at 420 px (open the
   menu with «Abrir menú»), press **Dar clases de campaña**. The page says
   how many clientas will receive it and names who has no live Plan («N sin
   plan: se les suma en su próximo plan (…)»). Write «Inicio de año», leave
   **Clases extra** at 1, press **Dar las clases** (since FIX-091: **Nueva
   campaña**, **Clases para cada clienta**, **Regalar N clases**), then **Confirmar
   campaña**. The result names how many received a class and who gets it
   with her next Plan. Open one recipient's detail: «Clases extra: 1 ·
   Campaña» when the campaign is her first grant.
B. **The denial.** The same `POST /api/v1/administrator/campaigns` as Camila
   answers `403` and writes nothing. The header `Idempotency-Key` is a UUID;
   sending the same call again grants nothing more.

## Test 91: the weekly cap (BKM-007)

> Retired on 2026-12-05 by [booking ADR-0016](../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md): nothing below refuses a booking any more. Test 234 walks the replacement.

A capped Plan limits the classes a Client books from her base allowance in
one Monday–Sunday week in America/La_Paz
([booking ADR-0006](../booking/docs/adr/0006-weekly-cap-and-extra-classes.md)).
Bimestral 16 and Trimestral 24 cap at 3; Bimestral 24 and Trimestral 36 cap
at 4. A 30-day Plan has no cap. The count uses the cap snapshotted on the
Subscription, and it leaves out a Booking an extra class paid for. Run the
API and the fixtures as in Tests 2 and 5. The mobile surfaces of this test
were not walked on a device in the BKM-007 session (another item owned the
simulators); the API journey below was.

A. **Three, then a refusal.** As a Client on a cap-3 Plan, book three
   Sessions in the same week. `GET /api/v1/sessions` for that week returns
   `classesLeftThisWeek` counting down (3, then 2, then 1, then 0). The
   fourth `POST /api/v1/sessions/{sessionId}/bookings` answers
   `409 weekly_cap_reached` with «Ya usaste tus clases de esta semana.»
   Joining that week's Waitlist answers the same code.
B. **An extra class.** As Paola, grant one courtesy class (Test 89). The
   fourth Booking now answers `201`, and a fifth in the same week is refused
   again. The extra-funded Booking does not itself use a place in the cap.
C. **No cap.** A Client on a 30-day Plan books a fourth class in the same
   week and it answers `201`. Her Session list omits `classesLeftThisWeek`.
D. **The week boundary.** A Booking at Sunday 23:00 La Paz and one at Monday
   00:30 La Paz fall in different weeks. A same-week Reschedule at the cap
   answers `200`. A Reschedule into another week is still
   `409 reschedule_target_ineligible` (the destination must stay in the same
   Bolivia week).
E. **The screens.** Reservar (03) and the Session detail (04) show «Te quedan
   N clases esta semana» from the field, «Te queda 1 clase esta semana» for
   one, and nothing when the field is absent. At zero the line stays «Te
   quedan 0 clases esta semana»; the extra-class line is the one on Mi plan.
   Follow-up 203 draws that line and is still pending. The Assistant's
   refusal uses the same problem code.

## Test 104: the Client app's diagnosis fixes (MOB-070)

Load the fixtures (Test 5A) and start the API and the Client app (Test 5B).
These are the Client findings of the diagnosis's section 1.8. Devices were
not walked for this item; the automated tests cover each one.

A. **Reprogramar sends one key.** As `lucia@example.com`, open a Booking
   inside the window (**No cancelable**, **Reprogramar**) and confirm a
   same-day class. The `POST /api/v1/bookings/{id}/reschedule` carries an
   `Idempotency-Key` UUID, and a second tap of **Confirmar cambio** sends
   the same key, so the API replays the first answer instead of moving the
   Booking twice.
B. **The Waitlist closes with the window.** Open a full Session more than
   2 h 30 away: **Unirme a la lista de espera** is there. Open one inside
   the window: the button is gone and the note reads «Falta poco para la
   clase, así que la lista de espera ya cerró.» The same note appears while
   the studio rules have not loaded yet.
C. **A refusal names the rule.** Cancel a Booking the API refuses with
   `409 booking_cancellation_window`: Mis reservas reads «Ya no se puede
   cancelar: falta menos que la ventana de cancelación.», not «Inténtalo de
   nuevo». A refused reschedule reads, by code:
   `reschedule_outside_window` «Solo puedes reprogramar dentro de la ventana
   de cancelación.», `reschedule_target_ineligible` «Esa clase no está
   disponible para reprogramar.», `session_full` «La clase ya no tiene
   cupos.», `weekly_cap_reached` «Ya usaste tus clases de esta semana.»
   (BKM-007), and `booking_before_start_date` «Tu plan todavía no empieza:
   podrás reservar desde su fecha de inicio.» (BKM-006). Any other failure
   keeps «Inténtalo de nuevo».
D. **The phone is a Bolivian mobile.** Perfil → **Editar**. Type
   `+54 9 11 1234 5678` or `71234567` and tap **Guardar cambios**: nothing
   is saved, and the field reads «Escribe un celular de Bolivia, por ejemplo
   +591 71234567.» `+591 71234567` saves, and clearing the field still saves
   a null phone.
E. **The version and the price.** Perfil's footer reads «Emma Pilates Studio
   · versión 1.0.1», the version in `apps/client-mobile/app.json`, not a
   fixed «versión 1.0». Inicio's buy card still prices «Paquetes desde» from
   the cheapest visible Plan (Test 75 C).

## Test 116: the Staff app opens without the receipt modules (MOB-072)

Load the fixtures (Test 5A) and start the API and the Staff app (Test 5B)
against a development build from before PAY-006. That binary does not contain
`expo-image-manipulator`.

A. **Every role reaches its home.** Log in as `emma.vargas@example.com`,
   `camila.rojas@example.com`, `carolina.rivas@example.com`,
   `gabriela.flores@example.com`, and `paola.mendoza@example.com`. Each lands
   on her home. None of them sees the red «Cannot find native module
   ExpoImageManipulator» screen.
B. **Photographing a receipt still needs a new build.** As Camila, open a
   Client and start a front-desk transfer. Photographing the receipt loads
   the native modules only then, so on the old binary that one action fails.
   A binary built from this branch includes the modules and that action works.

## Test 117: a paid Evaluation's payment (FIX-003)

A paid Evaluation is its own transfer. It holds no Purchase Intent and it
does not activate a Plan (booking ADR-0011). Run the API and the fixtures as
in Tests 2 and 5. The Client needs an effective Plan: classes left, or a
future class already booked, and an end date that still covers the slot.

A. **The receipt.** On Confirmar evaluación for a paid slot, **Confirmar**
   stays disabled until **Sube tu comprobante de transferencia** attaches
   the same receipt a Plan transfer uses. An included Evaluation shows no
   receipt control. `POST /api/v1/evaluations/{id}/receipt` stores it on the
   Payment.
B. **Review.** As Paola, Pagos shows **Tipo** **Evaluación**, the receipt,
   and the submission date while the transfer is pending. Confirming writes
   the audit `payment.transfer_confirmed` and tells the Client «Tu pago fue
   confirmado. Tu evaluación quedó reservada.» It does not create a
   Subscription. Rejecting writes `payment.transfer_rejected` and, since
   2026-11-27 (board C13h), keeps the Evaluation booked: the Client reads
   «El estudio no aprobó tu comprobante de Bs …» with **Sube tu comprobante
   de transferencia**, and the notice says «Sube uno nuevo para mantener tu
   cita». A new receipt goes on a new pending evaluation Payment (the
   rejected one stays in Pagos) while the slot is still bookable (more than
   3 hours ahead); a rejection inside 3 hours, or on a slot the studio
   released, still cancels the Evaluation with «Puedes reservar la
   evaluación de nuevo». With no new receipt within 24 hours, or once the slot is
   inside 3 hours, the worker cancels the Evaluation with cause
   `payment_expired` and frees the slot. The CSV gains **Tipo** and dates a
   decided sale by the decision date.
C. **Cancel and confirm.** Cancelling the pending Evaluation rejects its
   Payment with «La evaluación fue cancelada». Confirming after that answers
   `409` `payment_confirmation_conflict` and leaves the Payment rejected, with
   no Nutritionist cost. A cancelled Evaluation does not add the Bs 50. A
   no-show, or a booked Evaluation whose slot has already started, keeps the
   Payment pending so it can still be confirmed. The next-evaluation card
   on Evaluación nutricional offers **Sube tu comprobante** only while that Payment is still pending. Revisar
   pago says **Todavía no hay comprobante.** when none was attached, and
   **El comprobante ya no está disponible.** once it was dropped.
D. **The Plan stays buyable.** `GET /api/v1/payments/current` does not return
   the pending Evaluation Payment. Starting a Plan purchase while that
   Payment is pending succeeds. A Client whose Plan has no classes left and
   no future booking cannot book the paid Evaluation
   (`no_eligible_subscription`).
E. **Move a confirmed paid Evaluation (FIX-014, FIX-016, design follow-up
   218).** Once its Payment is confirmed, the appointment block reads «Bs 70 ·
   Pagada · llega 10 min antes», and under it «Puedes reprogramarla hasta 3
   horas antes. El pago sigue con ella.»; it offers **Cambiar fecha**,
   not **Cancelar** (C5, Test 186 G); `DELETE /api/v1/evaluations/{id}` answers `409`
   `evaluation_paid_not_cancellable`. **Cambiar fecha** turns the same
   screen's turnos into «Elige el nuevo horario» with the band «Cambias tu
   cita del …. Elige el nuevo horario.» and **Volver** (FIX-057, Test 151):
   no «gratuita», no price or receipt, and her current turno is not listed. Tapping a time opens **¿Mover tu evaluación?** with «Antes:»
   and «Ahora:», «El pago se mantiene: no pagas de nuevo.» and «El horario
   anterior queda libre para otras clientas.». **Volver** sends nothing;
   **Sí, mover evaluación** sends `POST /api/v1/evaluations/{id}/reschedule`
   (`200`, the same Evaluation and Payment on the new slot) and stays on
   Evaluación nutricional with **Evaluación reprogramada** and the new time
   on top. A refused move (the
   slot was just taken) closes the sheet, says why, and refreshes the
   slots; picking another time sends a new idempotency key. A Client whose
   Plan ended can still move her paid Evaluation (no «Necesitas un plan
   activo»), and with no other turno open the picker says «No hay horarios
   disponibles por ahora.» instead of the used-month state, keeping the
   refusal on screen when the last open turno was just taken.

## Test 118: buying and renewing (FIX-002)

Run the API and the fixtures as in Tests 2 and 5. Each step needs a Client in
the state it names; the integration spec
`apps/backend/test/database/purchase-renewal-fixes.integration-spec.ts` builds
every one of them.

A. **Front-desk QR keeps the Plan (H5).** A Client whose Plan is still in its
   term but has no classes left buys at the desk by QR (Staff S10, the
   receipt step) with a later Start Date. While the receipt waits, Mi plan
   still shows her current Plan with its end date. Rejecting the receipt
   leaves it exactly as it was. Confirming it ends the current Plan the day
   before the new Start Date.
B. **A transfer reviewed the next day (H6).** A Client buys at 21:00 with
   «Hoy» and uploads the receipt. Paola confirms it the next morning: the
   confirmation succeeds (no `400` `start_date_out_of_window`), the new Plan
   starts that morning's date, and the audit `payment.start_date_moved`
   records `soldStartsOn` and `startsOn`. The sale keeps the date it was sold
   with.
C. **Extra classes count (H14).** A Client with no base classes left but a
   campaign or gift class still unused renews: the new Plan starts the day
   after the current one ends, and the current Plan keeps its end date and
   its extra class.
D. **A guest pass is not a Plan (H17).** A friend with a Guest Pass and no
   class booked buys a Plan with «Hoy»: the Plan starts today and the pass
   ends yesterday. It is never pushed to the day after the pass. With her
   free class booked, see Test 122 C.
E. **Renewing on the first day.** A Client whose Plan started today and has
   no classes left buys another with «Hoy»: the sale succeeds, the old Plan
   is expired, and `subscription.ended_early` carries `expired: true`.
F. **Courtesy Access dates.** Granting Courtesy Access whose end date falls
   before its start answers `400` `courtesy_end_date_invalid`, never `500`.
G. **The renewal reminder.** The «Tu plan vence en 3 días» reminder reaches
   a real Plan ending within 3 days. It does not reach a Client whose next
   Plan is already queued, nor a Guest Pass or Courtesy Access.
H. **Detalle del plan (Client 09, design follow-up 219).** From Mi plan,
   **Renovar plan** with classes left: the plan detail shows «Tu nuevo plan
   empieza el {date}, al terminar el actual.» and no «Fecha de inicio» chips;
   **Continuar al pago** sends no `startsOn`. With no classes left, the chips
   show and «Hoy» is selected. `GET /api/v1/clients/current/subscription`
   carries `renewalStartsOn` only in the first case.
I. **Confirmar pago en efectivo (Staff S10, design follow-up 223).** As
   Camila, open a Client whose Plan still has classes and tap **Registrar
   pago en efectivo**, then a Plan. S10 shows «El nuevo plan empieza el
   {date}, al terminar el actual.» and no «Fecha de inicio» chips, and the
   footnote reads «Confirma solo cuando tengas el efectivo en mano. El plan
   queda programado para esa fecha.»; confirming sends no `startsOn`. A
   Client with nothing left still sees the chips and «… El plan se activa al
   instante.». **Elige un plan** shows «Cargando planes» until the Client's
   overview has loaded too, and «No pudimos cargar los planes.» with
   **Reintentar** when it fails, so a renewal never falls back to the chips.
   `GET /api/v1/assistant/clients/{clientId}` carries the same optional
   `renewalStartsOn`. Older builds that ignore the field keep working.

## Test 119: what a void undoes, and account closure after a void (FIX-004)

Run the API, the worker and the fixtures as in Tests 2 and 5. Void a sale as
Paola from the admin web's Pagos («Anular venta»). The integration specs
`apps/backend/test/database/void-reversals.integration-spec.ts` and
`account-closure-voided-invoice.integration-spec.ts` build every state.

A. **Founder place.** Void the sale that granted a founder place: the place
   is free again (`founder_membership.released`), so the next buyer can take
   it. A place granted by an earlier sale stays.
B. **Gift and invite reward.** Void a friend's first real Plan: her unused
   gift class and the host's unused «Invitación convertida» class are
   removed (`allowance_adjustment.removed`). The guest pass may reward the
   host again on the friend's next real Plan. A class already used stays.
C. **Included Evaluation.** The Evaluation the voided Plan included and that
   is still ahead is cancelled with cause `payment_voided`
   (`evaluation.cancelled_by_void`). It no longer counts the Bs 50. One
   already held keeps its cost.
D. **Waitlist.** Her open waitlist entries for days the voided Plan covered
   close with reason `payment_voided` (`waitlist_entry.closed_by_void`),
   unless another Plan in force covers that day.
E. **Cash close.** Void a cash sale of today. In Staff S25 «Cerrar caja»,
   «Efectivo esperado» still counts it, and a line under it reads «Ventas
   anuladas (efectivo en caja): Bs N». In the admin web's Cierres de caja
   (AW151), the day's «Esperado» shows the same line. A void after the
   close does not change «Ajuste».
F. **Account closure (H9).** A Client with a voided sale that carried
   invoice data closes her Account: the closure succeeds and the sale keeps
   its void, with no NIT or CI and no name. Any other change to a voided
   sale is still refused.
G. **Audit actor.** `payment.voided` and every reversal name the
   Administrator who voided, her role, and the `impersonationId` while one
   is open.

## Test 120: analytics review fixes (FIX-008)

The analytics findings of the 2026-10-28 review. Use `pilates_dev_sim` with the
API and the admin web (`pnpm dev:admin`) signed in as Paola (Administrator).
The reports read the studio facts: after changing data, recompute the month
first (`POST /api/v1/administrator/studio-facts/recompute` with
`{"month": "YYYY-MM"}`).

A. **Accrued revenue (H12).** In Indicadores (and Reporte) for a month with a
   30-day Plan of Bs 300 starting on the 20th: once each month is over,
   «Devengado» shows Bs 120 for the first month (12 of 30 days, the end date
   counts) and Bs 180 for the next. A month still running counts only up to
   today (Test 122 F). A Payment approved on the 1st counts in «Caja» of that month only.
   «Diferido» shrinks every day and reads Bs 0 the day after the Plan ends;
   for a past month it is measured at that month's end. A paid Evaluation
   shows in «Caja» and «Devengado» of the month it was approved, as in the
   income report, and never in «Diferido». A one-day Plan never shows NaN.
B. **Only Sessions taught.** A Session cancelled this month, or one later
   today or later in the month, is not counted in «Clases dictadas»,
   occupancy, the averages, the weak-schedule recommendations, or the
   narrative («se dictaron N clases»). Students per class come from the
   Bookings when the Cancellation Window closed (what Trainer pay counts),
   not from today's Bookings. A Client with only a future Booking this month
   is not listed as «no reservó este mes».
C. **Who counts as a Client.** A friend with only a Guest Pass, a Client with
   only Courtesy Access, and a Client whose only sale was voided are not
   counted in «Clientas activas», «Nuevas», or the inactive-client
   recommendations.
D. **The previous month is finalized.** Through day 8 of a month (La Paz
   time) the worker's daily studio-facts run recomputes the previous month as
   well, so a late attendance or a void shows in it. From day 9 the previous
   month no longer changes.
E. **Simulador (AW37).** The form now has «Precio por clase para la clienta
   (Bs)» (70), «Pago por clase a la instructora (Bs)» (65), «Alumnas
   incluidas en el pago» (4), and «Pago por alumna extra (Bs)» (8) instead of
   the single «Precio por clase (Bs)». With the opening values «Resultado» (since FIX-091 «Quedaría al mes»)
   reads «Bs 3.163,60» (ingreso Bs 40.040,00), «Punto de equilibrio»
   «Bs 36.273,81», and the derivation «(21175 + 9295) / 0.84 = 36273.81».
   With 6 students per class, Trainer pay is Bs 81 a class: the derivation
   reads «(21175 + 11583) / 0.84 = 38997.62». The Proyección's «3 meses
   Base» income is «Bs 120.120,00»; «Alto» pays the extra student.
F. **No float noise.** A tax of 7 % shows the divisor as «0.93», never
   «0.9299999999999999».

## Test 121: payroll and finance (FIX-007)

Run the API, the worker and the fixtures as in Tests 2 and 5. The
integration spec
`apps/backend/test/database/payroll-finance-fixes.integration-spec.ts` builds
every state below.

A. **Salaries in «Resultado» (H10).** Record Salary Payments for the
   Coordinator, reception and a Trainer in one month. In Reporte ›
   Finanzas, «Coordinadora» and «Recepción» show those payments as their
   actual. «Sueldos pagados Bs N» shows the month's total. «Resultado»
   subtracts it: «Ingresos en caja menos impuesto, gastos, sueldos y
   nutricionista».
B. **One Salary Payment per statement (H11).** Approving a statement twice
   at once, or while the hourly re-draft runs, leaves one Salary Payment.
   An approved statement is never re-drafted.
C. **«Renovó» (H18, owner decision 5).** A real Plan ending in the month
   renewed when another real Plan was bought (approval date, Bolivia) before
   its end or up to 7 days after it, whatever its Start Date. A Guest Pass,
   Courtesy Access, a single class and a voided sale are never counted. The
   Coordinator's bonus and Indicadores use the same definition.
D. **Months in Bolivia.** A sale approved at 23:30 on the last day of the
   month (La Paz) counts in that month, in Finanzas and in pay.
E. **Approval waits for the month.** Approving before the month is over
   answers `409` `pay_statement_month_open`. The Coordinator's statement
   waits 7 more days for the renewal week.
F. **Commissions.** A Trainer's commission is paid on the first real Plan of
   a Client she brought. A single class is not a Plan. After a voided first
   Plan, a later Plan opens no commission.
G. **Coordinators.** Every active Coordinator gets her statement. A
   deactivated one gets none.
H. **Re-draft and seed.** The hourly re-draft writes nothing when the lines
   did not change. Two «Cargar presupuesto inicial» requests at once seed the
   ten lines once.
I. **Month and settings.** `?month=2026-13` answers `400`. A month reads the
   tax and the renewal targets of the Studio Settings version in force
   then, not a later one.

## Test 122: the owner's decisions of 2026-10-30 (FIX-013, FIX-019, FIX-021, FIX-022)

Run the API, the worker and the fixtures as in Tests 2 and 5. The
integration specs named in each step build every state.

A. **An unreviewed transfer frees its founder place (FIX-013).** A first
   real Plan bought by transfer at the founder price reserves a place. While
   nobody reviews it, the worker's purchase-intent pass (every 5 minutes)
   keeps the place for 3 days, then frees it (`founder_membership.released`
   with `reason: payment_unreviewed`, correlated to the Payment). The Payment
   stays pending and keeps its founder price; nothing changes for the Client
   or the desk. Spec: `founder-unreviewed-transfer.integration-spec.ts`.
B. **A late confirmation over the cap (FIX-013).** Paola confirms that
   transfer after the 40 places are gone: the sale is confirmed at the
   founder price it charged and the Client becomes a founder with number 41
   or above. It no longer answers `409` `payment_confirmation_conflict`.
   Hiding the Plan in AW04 before the review changes nothing: she keeps the
   place, and a buyer who is not a founder keeps her gift class. Specs:
   `founder-place-release.integration-spec.ts`,
   `founder-unreviewed-transfer.integration-spec.ts`.
C. **A booked guest class comes first (FIX-019).** A friend whose Guest Pass
   class is booked opens **Elige tu plan**: since FIX-054 the start strip
   preselects the day after the class and shows «Tienes una clase reservada
   con tu acceso actual. Elige un inicio después de esa clase.» as grey help
   text; picking the class day or earlier turns it into the red error, and
   so does the API answer if she pays anyway (Client 09, Test 147 D). Staff
   S10 shows «La clienta tiene una clase
   reservada con su acceso actual. Elige un inicio después de esa clase.»
   (`409` `start_date_before_booked_class`). The same applies to Courtesy
   Access. Starting the day after the class works: the pass ends on the
   class day and the class stays booked. If she books the class after
   buying by transfer, Paola's confirmation (AW29) says «No se puede
   confirmar: la clienta tiene una clase reservada con su acceso actual el
   día de inicio o después. Cancela esa clase o espera a que pase, y vuelve
   a confirmar.» Spec: `purchase-renewal-fixes.integration-spec.ts`.
D. **No Evaluation on a Guest Pass (FIX-019).** A friend holding only a
   Guest Pass cannot book a nutrition Evaluation (`409`
   `no_eligible_subscription`; since Test 208 the app shows «Necesitas un plan
   activo» before any turno). Courtesy Access books a paid one since
   2026-11-27 (Test 208). Spec:
   `evaluation-courtesy-plans.integration-spec.ts`.
E. **Courtesy Access replaces an unused Guest Pass (FIX-019).** In the admin
   web's client detail, **Acceso de prueba** → **Dar acceso** for a friend
   whose Guest Pass has no class booked succeeds: the pass expires (`subscription.ended_early`) and the
   access starts today. With her guest class booked it is still refused
   («Ya tiene un plan en uso…»). Spec:
   `courtesy-over-guest-pass.integration-spec.ts`.
F. **«Devengado» up to today (FIX-022).** In Indicadores or Reporte, for the
   running month, a 30-day Plan of Bs 300 that started on the 20th shows on
   the 25th «Devengado» Bs 50 and «Diferido» Bs 250: the two add up to what
   was paid. A month that has not started shows Bs 0. A past month is as in
   Test 120 A. Spec: `accrue-revenue.spec.ts`,
   `revenue-report.integration-spec.ts`.
G. **A hidden first Plan still counts (FIX-021).** Hide, in AW04, the Plan a
   Client bought first. Her renewal does not restart the first 90 days (no
   «Tu segunda clase» or «Tu primera semana» again, no new Coordinator
   alerts), gives no second gift class, and is not priced as a founder
   first Plan. Specs:
   `first-90-days-job.integration-spec.ts`,
   `hidden-first-plan.integration-spec.ts`.

## Test 123: the owner's decisions of 2026-11-02, the API (FIX-025, FIX-026, FIX-027, FIX-028)

The backend half of the [hand walkthrough of 2026-11-02](./reviews/2026-11-02-hand-walkthrough.md),
notes 21 to 24 ([decisions §18](./decisiones-emma-pilates.md)). Run the API on a
copy of `pilates_dev_sim` with the worker, as in Test 2, and migrate it first:
migration `20261102180000_studio_settings_booking_window` adds the Booking
Window. The app and web screens for these items are checked with their own
part of each item; this test is the API.

A. **The founder price is a whole boliviano (FIX-025, note 22).** As Camila
   (Assistant), quote and record a cash sale of **Mensual 16 clases** (Bs 1050)
   for a Client who has never paid while a founder place remains:
   `GET /api/v1/assistant/clients/{clientId}/plan-quotes` shows
   `priceCentavos: 89300` beside `listPriceCentavos: 105000` (Bs 1050 − 15 % = 892,50 → **Bs 893**), and the
   sale answers `amountDueCentavos: 89300` and `discountCentavos: 15700`.
   The 8-class plan of the walkthrough (Bs 590) is Bs 502, the 4-class one
   (Bs 290) Bs 247; Bs 560 stays Bs 476 and Bs 820 stays Bs 697. The day's
   **Cerrar caja** expects the same Bs 893, and a front-desk QR or an in-app
   transfer for the same Plan is pending at Bs 893. Sales stored before
   FIX-025 keep their centavos. The quote and the sale read one rule
   (`founder-plan-quote.ts`, `readFounderPrice`): an active founder's second
   plan-quotes call shows Bs 476 for the Bs 560 plan and the renewal records
   Bs 476; a founder who lost the place, or whose last Plan ended more than 7
   days ago, is quoted and charged Bs 560. Specs: `founder-membership.spec.ts`,
   `founder-plan-price.integration-spec.ts`.
B. **Días para reservar por adelantado (FIX-026, note 23).**
   `GET /api/v1/studio-rules` and, as Paola,
   `GET /api/v1/administrator/studio-settings` carry `"bookingWindowDays":7`.
   With 7, a Session is bookable from today through the sixth day after it,
   in La Paz dates. As Lucía, `POST /api/v1/sessions/{id}/bookings` for a
   Session on the seventh day answers `409 booking_window_exceeded`; the same
   for `POST /api/v1/sessions/{id}/waitlist-entries` on a full one and for
   `POST /api/v1/bookings/{id}/reschedule` to a target past the window, and
   the same when Camila acts for Lucía. Paola's
   `PUT /api/v1/administrator/studio-settings` with `"bookingWindowDays":14`
   (1 to 30; 0, 31, or 7.5 answer `400 invalid_studio_setting`) saves version
   N + 1 with a `studio_settings.updated` audit row
   (`previousBookingWindowDays: 7`, `bookingWindowDays: 14`), and the same
   booking now goes through. A `PUT` without the field, as the admin web
   sends it today, keeps the value in force. Cancelling a Session (C) is not
   limited by the window. Specs: `booking-window.spec.ts`,
   `booking-window.integration-spec.ts`, `studio-settings.spec.ts`,
   `studio-settings.e2e-spec.ts`. The apps' strips are Test 126.
C. **An empty Session can be cancelled (FIX-027, note 24).** As Paola or
   Carolina (Coordinator), `POST /api/v1/administrator/sessions/{id}/cancel`
   for a future Session nobody booked answers `200 {"affectedBookings":0}`,
   the Session is `CANCELLED` with her Account, and one `session.cancelled`
   audit row is written. `session_has_no_bookings` no longer exists. A started
   or cancelled Session still answers `409 session_not_cancellable`. Specs:
   `cancel-session.spec.ts`, `session-cancellation.integration-spec.ts`.
D. **No cash sale over a pending front-desk QR (FIX-028, note 21).** As
   Camila, send a front-desk QR receipt for a Client
   (`POST /api/v1/assistant/clients/{clientId}/transfer-payments`), then try
   `POST /api/v1/assistant/clients/{clientId}/cash-payments` for her, for the same Plan or another: `409
   payment_pending_exists`, and no cash Payment is written. The backend
   already refused this before FIX-028; the item adds the test. Spec:
   `front-desk-receipt.integration-spec.ts`.

## Test 124: the v2 Staff app (MOB-074)

The staff app follows the approved boards in `design/staff/phone` (follow-ups
225 and 226). Use the development fixtures (Test 3) and log in as each Staff
Member in turn. Check on the iPhone 16 Pro and iPad Simulators and the Android
emulator.

A. **One tab bar per role.** The bar is Lino; the current tab is Rosa
   profundo, the others Texto tenue, each with a line icon over its label.
   No root shows the round avatar any more: Perfil is always the last tab.
   - Entrenadora (`emma.vargas@example.com`): **Agenda · Mis pagos · Perfil**.
   - Asistente (`camila.rojas@example.com`): **Hoy · Clientas · Horario · Caja ·
     Perfil**; she opens on **Hoy** (Test 187 E7) and reaches **Mis pagos**
     from Perfil.
   - Nutricionista: **Agenda · Disponibilidad · Mis pagos · Perfil** (Test 187 E8).
   - Administración (`paola.mendoza@example.com`): **Pagos · Clientes · Horario · Perfil**.
   - Coordinación (`carolina.rivas@example.com`): **Clientas · Para contactar ·
     Horario · Mis pagos · Perfil**; **Para contactar** carries the count of
     Clients waiting.
   Every screen with a back arrow hides the tab bar; it returns on the tab's
   first screen. Mi agenda, Buscar cliente, Pagos pendientes and the
   Nutritionist's agenda carry a Lino bell with the unread count; it opens
   **Notificaciones**. An empty inbox offers **Volver a mi agenda** (Trainer
   and Nutritionist) or **Volver**. The first home asks for notifications with
   «Entérate al momento» and «Te avisamos apenas cambie una clase, llegue una
   reserva o haya un pago por revisar.» **Ver la app como…** (Paola, from
   Perfil) still opens the strip and the person's own tabs.
B. **Perfil (S23).** The photo or initials with **Cambiar foto** (Test 135
   A), name, email and «Tu nombre y tu correo los actualiza administración.»
   (no note for Paola, item 8);
   the Role and Branches under the name; the groups of Test 209 («Tus
   pagos» or Paola's «Administración», «Ajustes», «Ayuda»), then the brick-red
   **Cerrar sesión** card, which opens «¿Cerrar sesión?» (Test 208), and the
   footer «Emma Pilates Studio · versión …» / «Política de privacidad».
C. **Entrenadora.** Mi agenda (S02) opens on today, with «Entrenadora · Lunes
   2 de noviembre» over the greeting. «Esta semana · clases por día» shows today
   («Hoy») and the next six days, never a past day, each with its number of
   classes («—» for none), and a **Hoy** button. Today's next class is the Palo
   de rosa «Próxima» block with «Branch · 60 min» and who is coming by initials
   (Test 187 E1). Each other class is a Lino
   row: the start in Lora with «60 min» under it, the class over «Branch · N de
   M reservados», a **Con cupos** or **Completa** pill and a chevron. A day
   without classes reads «El sábado 7 no tienes clases» with **Ver mis clases
   de hoy**. The attendance list (S03) opens on a Palo de rosa block; before
   the class «Quién viene · N clientas» with each one's class number and
   **Tomar asistencia**, and once it starts (or on that tap) «Asistencia» with
   **Vino** and **No vino** per Client and «Falta marcar a N clienta(s).»;
   **Guardar asistencia** goes back to the Agenda with the toast «Asistencia
   guardada» (Test 187 E6, Test 213 J); the link **Reportar una falla de
   equipo** sits at the bottom. **Reportar una falla** (S26)
   shows one tab per kind (Reformers, Cadillacs, Mats), numbered tiles, «¿Qué
   pasó?» and a «No se puede usar» switch; sending shows «Gracias por avisar».
   **Mis pagos** (S29) is Test 95 step 6: the summary on top, «Historial», and
   each statement as a Palo de rosa «TOTAL» block over one row per concept
   that opens by day (Test 187 E2); empty, «Todavía no tienes pagos» with
   **Ver mi agenda**.
D. **Asistente.** Buscar cliente (S04): «Asistente · Centro», the search field
   with a clear ×, results as person
   rows (a **Pendiente** pill for a pending Account). No result reads «No
   encontramos a nadie» with **Nuevo cliente**; otherwise the quiet link
   «¿No está? Crear cliente nuevo» sits under the results (Test 177 F).
   Nuevo cliente (S05): «Datos»
   as one Lino group, «¿Cómo nos conoció?» as a two-column grid, the referral
   field only for «Una instructora» («Código de la instructora») or
   «Recomendación de una amiga» («Código de la amiga»), and **Crear cuenta**
   fixed at the bottom under «Le enviaremos un enlace de activación al correo.
   Vence en 7 días.» The Client file (S06): initials, name, contact; the Plan
   as one Lino card (Test 177 B: the plan name and a small «● Activo», the
   classes she can book in Lora 40, «N de M del plan · vence el …», and
   «Próximo plan ya pagado: <plan>, desde el <día>. Podrás registrar otro
   pago cuando empiece.» when one is queued); one primary **Reservar clase**;
   plain rows **Reservas**, **Historial de clases** and, only when she can
   buy, **Registrar pago**. Without a Plan, a Lino
   card «Sin plan activo» with **Registrar pago** and no
   **Reservar clase**. A pending Account (Sofía) shows one Lino line «Cuenta
   pendiente de activación · El enlace vence el …», a ⋯ menu («Invitación de
   Sofía»: **Cambiar correo**, **Cancelar invitación**, **Cerrar**) and
   **Reenviar enlace**. Since E4 (Test 187) the Plan is a Palo de rosa block,
   the Freeze has its own row, and **Reservar clase** and **Registrar pago**
   sit side by side on top. Reservar una clase (S07): the banner «Reservando para
   **Lucía Fernández**», the Branch as a fixed line with one Branch (a chevron
   and chips from two), seven day tiles that share the width and never clip,
   type chips, Lino rows with «N cupos», **Completa** or **Ya reservada**. A
   type with no class reads «Hoy no hay Mat Pilates» with **Ver todas las
   clases**; an empty day «Este día no hay clases» with **Ver mañana**. The
   detail (S08) is a Rosa profundo card with the free seats in large Lora,
   then Entrenadora, Sucursal and time rows, «Se descuenta 1 clase de su plan.
   Le avisamos por notificación.» and **Reservar para Lucía** (full:
   **Anotarla en la lista de espera**). Elige un plan (S09) lists «Planes
   disponibles». **Registrar pago** (S10) is Test 11 D since E3 (Test 187):
   the Palo de rosa «A cobrar» block, «Cómo paga» as two large options
   (**Efectivo** «Entra a la caja de hoy», **QR** «Subes el comprobante»),
   «Empieza» as a strip of days, the **Pide factura** switch and **Confirmar
   Bs N en efectivo**; the result is the centred «¡Pago
   registrado!» with Plan («8 clases» once), Cobrado en efectivo, Vence and
   **Volver a Clientes**. QR shows «Monto exacto a transferir» and the studio
   QR, **Fotografiar comprobante** and **Elegir de la galería** (then
   «Comprobante listo · Todavía no se envió» and **Cambiar**, Test 143), and
   the one button **Confirmar Bs N por QR**, off with «Primero fotografía el
   comprobante» until there is a photo; the result is «Comprobante enviado»
   with an **En revisión** pill. When a QR receipt is already pending, the
   cash way is off and reads «Hay un pago en revisión», and the app says «La
   clienta tiene un pago en revisión.» Reservas de Lucía
   (S21/S22): **Próximas | Historial** under the title; booking cards with a
   day tile and the action as a right-aligned text button under a hairline
   (**Cancelar reserva** in Error, **Reprogramar** inside the window, **Salir
   de la lista**); the sheet asks «¿Cancelar esta reserva de …?» with **Sí,
   cancelar la reserva** and **No, volver**. Horario (HOR, Test 177 D): the
   week for her Branch, «N clases hoy», one plain card per class («08:00»,
   «4 de 6 lugares» in grey, «Reformer · Daniela», «50 min»), the cancelled
   classes folded at the end («2 canceladas por mínimo · Ver»), and
   **Reservar para una clienta** (opens Clientes). Caja (S25, Test 177 C):
   «¿Cuánto efectivo hay en la caja?» first, the expected cash and
   «Cuadra»/«Falta Bs …» quietly under it, a confirmation before closing;
   once closed, «Caja
   cerrada · La cerró … a las …» with the four rows and **Ir a Clientes**.
E. **Administración.** (Since Test 213 L the home is the Mosaico, E-D01;
   this step describes the 1.3.0 list.) Pagos pendientes (S11): «Por confirmar · N» with the
   total, person rows with the amount in Lora, and «Accesos» as plain rows
   without icons: **Facturas por subir** (count), **Cancelar una clase**,
   **Congelamientos** («N por revisar») and **Cerrar caja**. With no
   payments, one small card «Todo al día · No hay pagos por confirmar»
   (Test 177 E). Revisar pago (S12): the
   amount on the Rosa profundo card, Transferencia and «Enviado el …» rows,
   the receipt with **Ampliar**, **Confirmar pago** and **Rechazar** in Error;
   rejecting shows the person row, «Motivo del rechazo», the warning row «El
   plan no se activa hasta que envíe un comprobante válido.» and the solid
   Error **Confirmar rechazo**. Congelamientos (CON): «Por revisar · N» with
   «9 al 22 de noviembre · 14 días · viaje»; the review (Test 187 E9) shows
   her initials, «Pide congelar del … (N días)», the rows Plan, Vencería and
   Motivo, **Aprobar** and **Rechazar con un motivo**, which opens «Rechazar
   congelamiento» with the reason chips «Faltan días de aviso», «Ya usó su
   congelamiento» and «Otro motivo», «Mensaje para <clienta>» (optional
   except with «Otro motivo»), the «Esto no se puede deshacer» notice,
   **Rechazar y avisar a <clienta>** and **Volver**. Cancelar una clase
   (S13): a fixed Branch line with one Branch (from two, **Todas las
   sucursales** too), six day tiles and **Otra**, which opens the following
   days up to 30 ahead; rows show «N reservas» or «Sin reservas». Cancelar
   sesión (S14): «Qué va a pasar» rows and the warning row «Esto no se puede
   deshacer.» (no amber block); a class without bookings shows only «Esto no
   se puede deshacer. La clase no tiene reservas.» and can be cancelled. A
   refusal names its reason («Esta clase ya empezó o ya está cancelada.»,
   «Tu cuenta no puede cancelar clases.», …) instead of «Inténtalo de nuevo».
   The result reads «Sesión cancelada» with **Volver a las clases**. Ver la
   app como (S24): one «El equipo» list (role and Branches per person), «Nunca
   aparece otra persona de administración.», and the sheet's two rows.
F. **Nutricionista.** Mi agenda (S15): «Nutricionista · …», the next
   Evaluation in a Palo de rosa block with **Escribirle por WhatsApp** and
   **Cancelar evaluación**, the rest under «Después», each with its own
   **Cancelar evaluación** (none once it started; Test 187 E5); empty, «No tienes evaluaciones» with
   **Ver mi disponibilidad**. Mi disponibilidad (S16) is a tab: weekday discs,
   «N cupos · M reservados», and **Nuevo horario** fixed at the bottom; empty,
   «Aún no publicaste horarios». Nuevo/Editar horario (S17): a fixed Branch
   with one Branch, the turnos as a row, **Guardar** fixed with **Eliminar
   horario** as an Error text button.
G. **Coordinación.** Buscar cliente has «¿No está? Crear cliente nuevo» like the Assistant's
   (FIX-040), with no cash sale on the Client's file; Horario has a
   **Cancelar una clase** row and «Solo lectura. Para reservar, abre la ficha
   de una clienta.»; Para contactar (S28) shows each Client with her reasons
   as pills and **Abrir WhatsApp** / **Marcar contactada** as text actions,
   then the toast «Valeria, contactada · Sale de la lista y queda registrado a
   tu nombre»; empty, «Nadie para contactar» with **Buscar una clienta**.

Specs: `apps/staff-mobile/src/**/*.spec.tsx`. Maestro: `apps/staff-mobile/.maestro`.

## Test 125: readable referral codes, launch places, Copiar, and the walkthrough leftovers (BKM-017, BKM-019, FIX-029, FIX-030)

The rest of the [hand walkthrough of 2026-11-02](./reviews/2026-11-02-hand-walkthrough.md)
(notes 4, 13, 20 and the guide notes; [decisions §18](./decisiones-emma-pilates.md)
items 13 and 14). Migrate a copy of `pilates_dev_sim` first: migration
`20261103090000_readable_referral_codes` adds the `booking.referral_codes`
registry and converts every `REF-…` code. Both apps need a new native build
for **Copiar** (`expo-clipboard`).

A. **The backfill.** Before migrating, note two Clients with `REF-…` codes and
   a Trainer without one. After it: `select code, client_id, staff_member_id
   from booking.referral_codes where retired_at is null` shows each of them
   with a code from the name (Lucía Fernández → `LUCIA`, a second Lucía
   Fernández → `FERNANDEZ`, a third → `LUCIA2`; «Emma de la Rosa» → `ROSA`,
   because EMMA is reserved). No `REF-` code is left. Specs:
   `readable-referral-codes.integration-spec.ts`.
B. **New people.** Register a Client from the app, invite one from Nuevo
   cliente, and invite a Trainer from the web: each gets a readable code at
   once (`GET /api/v1/referral-codes/current` as each). Changing an
   Assistant's role to Trainer gives her one. Spec:
   `readable-referral-codes-creation.integration-spec.ts`.
C. **Editing her own code, client app.** As Lucía, **Perfil** → **Invita a
   una amiga**: the Lino card shows `LUCIA` with the copy icon (Test 176 D).
   «Copiar código»
   shows the toast «Código copiado» and the code pastes elsewhere. **Editar
   código** opens the sheet; typing `sofia` turns `SOFIA` and, after a
   moment, «Ya está en uso» (Sofía's code) with **Guardar código** off;
   `emma` says «Ese código no está permitido»; `lu` says «Usa de 3 a 20
   letras, números o guiones»; `lu-pilates` says «Disponible». **Guardar
   código** → the confirmation «Tu código anterior LUCIA dejará de funcionar.
   Las amigas que ya se registraron con él siguen contando para ti.» →
   **Cambiar código** → the toast «Código actualizado», the card shows
   `LU-PILATES`, and «Podrás cambiarlo de nuevo el …» (30 days later) replaces
   **Editar código**. Registering a new Client with `LUCIA` now answers
   `referral_code_invalid`; one with `LU-PILATES` is attributed to Lucía.
   Lucía's earlier referred friends still list under «Tus invitadas».
D. **The Trainer's page, staff app.** As Daniela, **Perfil** shows the row
   «Tu código de referido · DANIELA»; other roles have no such row. It opens
   S30 with the same card, **Copiar**, **Editar código**, «Cómo funciona» and
   the 30-day note; the sheet and confirmation behave as in C and return to
   S30. The web's **Personal** → Daniela → **Código personal** shows the new
   code and still edits it; a blocked word there says «Ese código no está
   permitido.», and the old «sin empezar con REF-» line is gone.
E. **API.** `GET /api/v1/referral-codes/availability?code=SOFIA` answers
   `in_use`, `EMMA` `blocked`, her own code `current`, a free one
   `available`. `PUT /api/v1/referral-codes/current` a second time inside 30
   days answers 409 `referral_code_change_too_soon`; the audit trail has
   `client.referral_code_changed` / `staff_member.referral_code_changed` with
   the previous and new codes. Specs: `own-referral-code.e2e-spec.ts`,
   `own-referral-code.spec.ts`.
F. **Launch places (BKM-019).** With 40 places and few founders, **Elige tu
   plan** shows «Oferta por tiempo limitado · 15 % en tu plan» on Rosa tinte,
   and `GET /api/v1/plans` has no `launchPlacesLeft`. Fill founder places
   until 6 remain: the banner turns Rosa profundo with «¡Quedan solo 6
   lugares con 15 % de descuento!» and the plans carry `launchPlacesLeft: 6`;
   with one left, «¡Queda solo 1 lugar…!». No screen says «fundadora» or 40.
   Specs: `launch-places-left.integration-spec.ts`, `plans-screen.spec.tsx`.
G. **The tagline is gone.** The six authentication emails and the browser
   page of a link end with «Emma Pilates Studio» alone; so do the web's
   sign-in card and the public site.
H. **Phones (FIX-030, FIX-036).** The +591 is implicit (owner, 2026-11-04):
   on the web, invite a staff member with `70000001`, `6000 0002` or
   `+591 70000001`, and each is saved as `+591 …` with one space. `7000004`
   and `80000001` say «Escribe un celular de Bolivia de 8 dígitos, por ejemplo
   71234567.» and nothing is sent. Invite the same pending address again with
   a phone: the reopened invitation keeps the phone typed (the cause of
   Camila's missing phone). Nuevo cliente in the staff app and **Editar
   perfil** in the client app take and refuse the same numbers. The client
   app's registration has no phone field (FIX-037 adds one, Test 132). Test
   130 E has the rest.
I. **The guide (FIX-029).** `docs/guia-de-recorrido.md` says to run
   `prisma:generate` after a pull, gives the
   `POST /api/v1/client-email-verifications` command for the iPhone
   Simulator, describes Steps 7 and 11 with the automatic founder and no
   gift, and Step 3 with the Trainer's automatic code.

## Test 126: the booking window in the apps and the founder price on a device (FIX-026, FIX-025)

The apps' half of the [hand walkthrough of 2026-11-02](./reviews/2026-11-02-hand-walkthrough.md)
notes 22 and 23 ([decisions §18](./decisiones-emma-pilates.md) items 9 and 10);
Test 123 is the API. Run the API and the worker on a copy of the fixtures
(Test 3) and both apps on the development builds. Check on the iPhone 16 Pro
and iPad Simulators and the Android emulator. To see the founder case of the
walkthrough exactly, add a Plan of Bs 590 as Paola first (AW04, or
`POST /api/v1/administrator/plans` with `priceCentavos: 59000`).

A. **Días para reservar por adelantado in the strips (FIX-026).** As Lucía,
   **Reservar** shows seven days, Hoy through the sixth day after it. As
   Camila, open Lucía, **Reservar clase**: the same seven days. Set the
   window to 3 in the admin web's **Ajustes › Reglas del estudio** («Días
   adelante que una clienta puede reservar», Test 129 A), log in again, and
   both strips show three days, wider chips sharing the same width. Set it
   back to 7. A window above 7 keeps today and five days on the strip and
   adds **Otra** (FIX-031, Test 129 D). A day chosen before the rules arrived that falls
   past a shorter window goes back to Hoy. **Cancelar una clase** (S13) keeps
   its 30 days, and Horario and Mi agenda keep their week: they do not book.
B. **The refusal.** A booking, Waitlist join or reschedule the window refuses
   (an app still holding an older, wider window) says «Esa clase todavía no
   abre para reservar.» in the Client app (04, 06) and on S08 in the Staff
   app, instead of the generic line.
C. **The founder price is the same whole boliviano everywhere (FIX-025).** As
   Mariana (never paid, founder places left), **Comprar un plan**: «Elige tu
   plan» shows the Bs 590 Plan at **Bs 502** with Bs 590 struck through
   (and Bs 560 → Bs 476, Bs 780 → Bs 663, Bs 1.050 → Bs 893, Bs 2.100 →
   Bs 1.785). Its detail shows Bs 502 and **Pagar Bs 502**, and «Pago por
   transferencia» asks for exactly **Bs 502**. As Camila, a Client with no
   purchase in progress (Isabel), **Registrar pago** → the Bs 590 Plan: «A
   cobrar» reads Bs 590, Descuento −Bs 88, Total en efectivo **Bs 502**;
   confirming shows «Cobrado en efectivo Bs 502». **Caja** → «Cerrar caja»
   expects **Bs 502,00**; counting 502 says «Cuadra Bs 0,00», and the closed
   day shows esperado Bs 502,00, contado Bs 502,00, diferencia Bs 0,00.
   Mariana herself cannot pay cash while her in-app purchase is open: S10
   says «La clienta tiene una compra en curso desde la app.» (FIX-028).

## Test 127: trainer pay for any period (BKO-009)

A Trainer's Pay Statement covers a day, a week (Monday to Sunday), a date
range, or a month ([ADR-0109](./adr/0109-pay-statements-for-any-period.md)).
The Coordinator's stays a whole month. Two live statements of one person
never overlap, so a class or a commission is never paid twice; the database
refuses it. The migration `20261104090000_pay_statement_periods` must be
applied (owner approval 2026-11-04). Use a copy of `pilates_dev_sim`, never
the database itself, since approving creates Salary Payments. Log in as Paola
(Test 24) and open **Dinero › Sueldos › Personal**.

1. **The picker.** Since FIX-084 (Test 178) one control sits above the
   cards: «‹ Noviembre de 2026 ›» and **Otro período**. The address stays
   `/dinero/sueldos?month=AAAA-MM`. **Otro período** shows **Desde** and
   **Hasta** as `dd/mm/aaaa`, both days included, and **Volver al mes**; a
   Hasta before Desde says «La fecha final no puede ser anterior a la
   inicial.» and disables **Volver a calcular**. Reloading keeps the period.
   A day or a week still opens by its address (`period=day&date=…` reads
   «Martes 3 de noviembre de 2026» and **Día siguiente** stops at today;
   `period=week` reads «Semana del 2 – 8 de noviembre de 2026»).
2. **A day.** With **Otro período**, set Desde and Hasta to a past day Emma
   taught and press **Volver a calcular**. Her card names that day (`03/11/2026`) with only that day's
   classes. Carolina's card is not there: she shows only on **Mes**.
3. **Approve the day.** Press **Aprobar Bs …** and confirm; it is offered
   only once the day is over in Bolivia (the card says «Se aprueba desde el
   …» until then, and the API answers `409` `pay_statement_month_open`). Nómina
   gains one Salary Payment.
4. **The month leaves it alone.** Go to **Mes** for that month and press
   **Volver a calcular**. Emma's approved day is listed and no month draft for Emma
   appears; Daniela and the rest get their month. The hourly worker skips
   Emma for that month too. Pay her other days with **Rango**.
5. **A draft is replaced.** For a month where Emma has only the worker's
   month draft, calculate one **Semana**: on **Mes** the month draft is gone
   and the week draft shows. **Volver a calcular** on **Mes** again turns it back
   into one month draft.
6. **The API.** `GET /api/v1/administrator/pay-statements?from=2026-11-03&until=2026-11-04`
   lists every statement that touches the day, each with `periodStart` and
   `periodEnd` (`until` and `periodEnd` are the day after the last one);
   `?month=2026-11` still works. `POST …/draft` takes the same queries. A
   mixed query, an empty or reversed period, or one longer than 366 days
   answers `400` `invalid_request`. Two drafts racing for overlapping
   periods leave one; the loser answers `409`
   `pay_statement_period_overlaps`.
7. **«Mis pagos».** As Emma (Test 95 step 6) the day's card reads «3 de
   noviembre de 2026» and a week «2 – 8 de noviembre de 2026»; a whole
   month still reads «Noviembre 2026».
8. **Narrow browser.** At 420 px the chips take the full width above the
   stepper, and the range fields wrap.

## Test 128: upload the studio's transfer QR from the admin web (WEB-038)

The Administrator replaces the QR the Client app shows at checkout from
**Ajustes › QR del estudio**, with no restart. The API keeps it in object
storage under `studio/transfer-qr` as a PNG (any JPEG, PNG or WebP up to
5 MB and 4096 px a side is re-encoded) and audits each upload as
`studio_transfer_qr.replaced`. `GET /api/v1/transfer-instructions/qr` serves
the uploaded QR and falls back on the `TRANSFER_QR_IMAGE_PATH` file only
while nothing was uploaded; a storage outage answers `500` instead of the old
QR, and with neither the route answers `404` `transfer_qr_not_found`. Use a
copy of `pilates_golden` (each upload replaces the QR for every app on that
storage), and log in as Paola (Test 24).

1. **The tab.** **Ajustes** shows **Tipos de clase · Planes · Sucursales ·
   Reglas del estudio · QR del estudio**. Open **QR del estudio**: a Lino
   card with the current QR in a 220 px square, «QR de transferencia», the
   note «Es el QR que ven las clientas al pagar desde la app. Al subir uno
   nuevo, la app lo usa al instante.», **Subir un QR nuevo**, and «Es el QR
   de prueba del servidor» while the server file is in use.
2. **Too large.** Choose a PNG wider than 4096 px (or heavier than 5 MB):
   «La imagen es muy grande. Elige una de hasta 5 MB y 4096 píxeles por
   lado.» and the QR stays as it was. A file that is not an image reads «Ese
   archivo no es una imagen que podamos usar. Elige un JPG, PNG o WEBP.»
3. **Upload.** Choose a real QR (JPEG, PNG or WebP). The notice «Subimos el
   QR nuevo. La app ya lo muestra.» appears, the square shows the new QR,
   and the line reads «Actualizado el dd/mm/aaaa» with today's date.
4. **The apps read it.** Open **Pago por transferencia** in the Client app
   (Test 10 B), or
   `curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://127.0.0.1:3100/api/v1/transfer-instructions/qr -H "authorization: Bearer $TOKEN"`
   (Test 41): `200 image/png` and the new QR, without restarting the API.
5. **The record.** `select action_code, target_type, metadata from
   system.audit_records where action_code = 'studio_transfer_qr.replaced'`
   shows Paola's upload with `byteSize`, `width`, `height` and `sha256`.
6. **The API.** `GET /api/v1/administrator/transfer-qr` answers
   `{"updatedAt": …}` (null before the first upload) with `no-store`.
   `PUT` takes the raw bytes with `Content-Type: image/jpeg`, `image/png` or
   `image/webp`; another type or bytes that do not decode answer `400`
   `transfer_qr_invalid_image`, more than 5 MB `413` and more than 4096 px
   `400`, both `transfer_qr_too_large`.
7. **The Coordinator.** As Carolina the Ajustes tabs stop at **Reglas del
   estudio**; `/ajustes/qr-del-estudio` returns her to Horario with «Esa
   sección es solo para administración.», and both API routes answer `403`
   `administration_access_denied` (Test 77's matrix).
8. **Narrow browser.** At 420 px open it from the menu drawer: the QR sits
   above the text and the button, with no sideways scroll.

## Test 129: the booking window, empty classes, and weekly series on the admin web; «Otra» in the apps (FIX-026, FIX-027, BKM-018, FIX-031)

The admin-web halves of FIX-026 and FIX-027, the weekly series' end date and
pause (BKM-018, design follow-up 234), and the booking strips past seven days
(FIX-031). The pause needs the migrations
`20261104120000_schedule_paused_cause` and
`20261104120100_session_schedule_pauses` (owner approval 2026-11-04). Use a
copy of `pilates_golden` with them applied, never `pilates_dev_sim`, log in as
Paola (Test 24), and keep the API at hand for the checks below.

A. **The booking window (FIX-026).** **Ajustes › Reglas del estudio** shows
   «Días adelante que una clienta puede reservar» (7) beside «Mínimo de
   reservas por clase», with «Contando hoy. Las apps solo dejan reservar dentro
   de esos días.». Set 14 and **Guardar cambios**: «Guardamos las reglas del
   estudio.», the version goes up, and `GET /api/v1/studio-rules` answers
   `"bookingWindowDays":14`. 0 or 31 says «Entre 1 y 30 días.» and sends
   nothing. As Carolina the same row reads «14 días», read-only.
B. **Cancel an empty class (FIX-027).** In **Horario** open a future class
   with no Bookings: the panel ends with «Si no llega a 2 reservas, el
   sistema la cancela sola 3 h antes de empezar.» and **Cancelar sesión**.
   Confirm «No tiene reservas. Se cancela y desaparece de la app.»: the page
   says «Sesión cancelada.» and the class leaves the week.
C. **Vigente hasta (BKM-018).** **Nueva sesión › Cada semana** shows
   **Vigente hasta (opcional)** under **Vigente desde**, «Sin fecha de fin» as
   its placeholder and «Sin fecha de fin, la serie sigue cada semana hasta que
   la pauses o la termines.». A last date before **Vigente desde** says «Elige
   una fecha desde «Vigente desde» en adelante.». With Sábado 10:00 from
   21/11/2026 until 05/12/2026 the series' last class is on 5 December
   (`effective_until` is 2026-12-06, the day after). **Esta y las futuras** (since FIX-091 the **Serie semanal** tab)
   shows the series' last date and can clear it (no end) or set one.
D. **Pausar la serie (BKM-018).** Open a class of a weekly series: **Pausar
   la serie** opens «Pausar la serie» with «En esas fechas no se publican
   clases de la serie. Las que ya tienen reservas se mantienen; cancélalas una
   por una si hace falta.», **Pausar desde** and **Vuelve el (opcional)**
   («Hasta que la reanudes»). Pause from a Friday until the next Friday: the
   page says «Serie en pausa · vuelve el viernes …», that Friday's class
   leaves the week (`cancellation_cause = 'schedule_paused'`), and a booked
   one would stay. Any class of the series now shows «Serie en pausa», «En
   pausa del … al …» (the last paused day) and **Reanudar la serie**, which
   brings the withdrawn classes back («Serie reanudada · sus clases vuelven a
   la app»). Without a return date the notice reads «En pausa desde el …,
   hasta que la reanudes.» and the worker publishes nothing for the series
   until it is resumed. The API: `POST
   /api/v1/administrator/session-schedules/{id}/pause` with `pausedFrom` (and
   `pausedUntil`, exclusive, or null), `POST …/resume`; a second pause
   answers `409 session_schedule_paused`, resuming an unpaused series `409
   session_schedule_not_paused`, a past start `400 effective_date_invalid`.
E. **«Otra» on the booking strips (FIX-031).** With the window at 14, as
   Lucía **Reservar** shows Hoy and the next five days, then **Otra**
   («Elegir otra fecha, hasta 14 días»). It opens «Elige otra fecha» with the
   eighth to the fourteenth day; pick one and the chip shows its number in
   Palo de rosa with that day's classes. As Camila, Lucía's **Reservar
   clase** (S07) does the same. With 7 days or fewer there is no **Otra**.
   Check on the iPhone 16 Pro, the iPad Pro 11 and the Android emulator.
F. **Narrow browser.** At 420 px Reglas del estudio stacks the fields, the
   «Pausar la serie» dialog stacks its two dates, and **Nueva sesión › Cada
   semana** shows **Vigente hasta** full width.

## Test 130: the second walkthrough's fixes (FIX-032 to FIX-036)

Findings 1 to 5 of the second hand walkthrough (2026-11-04). The phones need
the migration `20261104180000_normalize_bolivian_mobiles` (data only;
approved by the user 2026-11-05). Use a copy of `pilates_golden` or of
the walkthrough's backup with it applied, never `pilates_dev_sim`.

A. **The rail (FIX-032).** At 1440 px and in a wide window (1900 px), every
   label of the rail on the left, «Promociones» and «Comentarios» included,
   sits whole inside the 96 px rail at 12 px. The status pills and the table
   headers, which share that size, draw at 12 px too. Spec:
   `e2e/icon-rail.spec.ts`, `cn.spec.tsx`.
B. **A missed Minimum Bookings check (FIX-033).** Stop the worker and let
   two classes start: one with nobody booked and one with a single Booking
   (create them with `POST /api/v1/administrator/sessions` a few minutes
   ahead, and book the second for Lucía). Start the worker again. Within a
   minute the empty class is `cancelled` with `minimum_not_met` and nobody
   gets a notice; the booked one stays scheduled, Lucía keeps her Booking,
   and its check is recorded. Inicio no longer shows the empty class as
   today's class. A class that has not started yet is cancelled with the
   usual notices. On the walkthrough's backup the five past empty classes of
   3 and 4 November go this way. Specs:
   `session-start-checks-overdue.integration-spec.ts`,
   `session-start-checks.spec.ts`.
C. **No pay for an unchecked class (FIX-033).** In **Dinero › Sueldos**, the
   Trainer's draft has no «0 alumnas» line for a class whose check never ran:
   after B the five classes read «Mínimo no alcanzado» at Bs 25, as if the
   worker had been up. Spec: `trainer-pay.integration-spec.ts`.
D. **Reglas del estudio (FIX-034, FIX-035).** «Días adelante que una
   clienta puede reservar» is there (Test 129 A). «Fecha de apertura» shows
   «dd/mm/aaaa» as its placeholder in a browser set to English; typing
   `01122026` shows «01/12/2026», a stored date shows the same way, a cleared
   field saves no date, and «31/02/2027» says «Elige una fecha válida.».
   Specs: `studio-rules-page.spec.tsx`, `e2e/date-fields.spec.ts`.
E. **Phones (FIX-036).** Test 125 H for the forms. After the migration,
   **Estudio › Personal** shows Daniela and Gabriela as `+591 70000002` and
   `+591 70000003`, like Paula; a stored phone that is not a Bolivian mobile
   (Sofía's `7000004`) stays as it was; promotion contacts get the same
   treatment. `PATCH /api/v1/clients/current` with
   `"phone":"71234567"` answers `"phone":"+591 71234567"`; a foreign number is
   saved as typed, so an older app keeps working. Specs:
   `contact-phone.spec.ts` (backend, renamed from `bolivian-mobile.spec.ts`;
   the rule is libphonenumber's since Test 197),
   `normalize-bolivian-mobiles.integration-spec.ts`,
   `new-client-phone.spec.tsx`, `email-change.spec.tsx`,
   `staff-create.spec.tsx`.

## Test 131: the web's sign-in with the logo panel (WEB-044)

The owner chose proposal A of DES-007 on 2026-11-05 (board `P10`, design
follow-ups 237 to 239). Any database copy works; the worker is needed only
for step D's link.

A. **Login at 1440 px.** Open
   [http://localhost:5173/iniciar-sesion](http://localhost:5173/iniciar-sesion).
   The left half is a pale rose (Rosa tinte) panel with the studio's logo in
   colour, the «Emma» script with «PILATES STUDIO» and the drawing; the right
   half is the page's cream (Marfil) with the form directly on it, no card.
   The form reads **Inicia sesión** in Lora, «Para Administración y
   Coordinación.», **Correo electrónico**, **Contraseña** with the eye,
   **Iniciar sesión** (the only filled button) and **¿Olvidaste tu
   contraseña?** as a rose text button without an underline. Nothing reads
   «Emma» alone as a wordmark and there is no tagline.
B. **Notices and errors.** `?notice=session-ended` adds a Lino row with a
   clock in a rose disc: «Tu sesión terminó. Vuelve a iniciar sesión.»;
   `?notice=activated` and `?notice=password-updated` show their lines with a
   check. A wrong password (`camila.rojas@example.com`, any password) adds a
   Lino row with a red alert icon, «El correo o la contraseña no son
   correctos.», between the fields and the button; the text itself is not
   red. Throttling (Test 24 step 8) shows the clock box with the countdown.
C. **Recovery.** **¿Olvidaste tu contraseña?** opens the same frame titled
   **Recupera tu contraseña** with «Te enviaremos un enlace para restablecer
   tu contraseña.». **Enviar enlace** shows **Revisa tu correo** under a rose
   disc with an envelope, «El enlace vence en 30 minutos.» and **Volver a
   iniciar sesión**.
D. **Create password.** With the worker running, a captured recovery or
   activation link (Test 34) opened on port 5173 shows **Crea una contraseña
   nueva** or **Crea tu contraseña** in the same frame, both fields with the
   eye and **Guardar contraseña** disabled until they match.
   `?token=not-a-real-link-secret` shows **Este enlace no es válido** under a
   rose disc with a broken link.
E. **At 420 px.** Narrow the window (or the device toolbar) to 420 px: the
   logo moves to a 200 px band at the top and the form follows below, with no
   sideways scroll, on all three screens.

Specs: `login-page.spec.tsx`, `recover-password-page.spec.tsx`,
`create-password-page.spec.tsx`, `session-guard.spec.tsx`.

## Test 132: phones with a country code (FIX-037)

Proposal A of DES-006 (follow-up 236): one «Celular» field whose left end is
a tappable flag and code, «🇧🇴 +591 ⌄», and the digits after it. Any country
is stored as `+<code> <digits>`. Since Test 197 every country, Bolivia
included, is checked with Google's libphonenumber. No migration.
Use a copy of `pilates_golden`.

A. **Registration (C01b).** In the Client app tap **Regístrate**. «Celular»
   sits after the email with **🇧🇴 +591** and the placeholder «8 dígitos»,
   with no helper line under it (follow-up 322: no «Te escribimos por
   WhatsApp si hace falta.»). **Crear cuenta** with
   it empty shows «Escribe tu número» (board `C01b2`); `5123456` shows «Ese número no parece un celular de
   Bolivia.»; nothing is sent. `7123 4567` registers, and after the
   email link **Perfil** shows `🇧🇴 +591 71234567`.
B. **The country list.** Tap **🇧🇴 +591**. On the iPhone and iPad a sheet
   opens with a grabber, «Elige el país», **Cancelar** and «Buscar país o
   código»; on Android a full-screen list with a back arrow and the search in
   the top bar. Bolivia comes first, ticked, then «Frecuentes» (Argentina,
   Brasil, Chile, Perú, Paraguay) and «Todos los países» A–Z (every
   country libphonenumber knows, from Afganistán). `peru` and
   `+51` both find Perú. Picking it closes the list, the prefix reads
   **🇵🇪 +51**, the placeholder «9 dígitos», and the digits already typed stay.
   `81234` says «Ese número no parece un celular de Perú.».
C. **Editar perfil (C22).** The field shows the stored number split into its
   country and digits. Emptying it refuses the save with the same «Escribe tu
   celular…» line. Pick Perú, type `912 345 678`, save: the API receives
   `+51 912345678` and Perfil shows `🇵🇪 +51 912345678`.
D. **Nuevo cliente (S05), Staff app.** The phone row of the grouped card is
   the prefix, a hairline, and «Celular» over the digits, without
   «(opcional)». It is required and sends `+<code> <digits>`. The client's
   overview, the search rows and «Para contactar» show the number with its
   flag; **Abrir WhatsApp** opens `wa.me/51912345678` for a Peruvian number,
   not `wa.me/59151…`.
E. **Admin web.** At 1440 px and at 420 px: **Estudio › Personal › Nuevo
   miembro** asks for «Celular» (required, helper «La recepción lo usa para
   escribirle por WhatsApp.»); the prefix opens a popover with the search,
   the ticked country, «Frecuentes» and «Todos los países», usable with the
   arrow keys and closed with Escape. The staff table, the member panel, the
   client table, the client's Contacto card, «Para contactar» and the
   promotion contacts show the flag. A client's **Editar perfil** uses the
   same field.
F. **The API.** `POST /api/v1/client-registrations` takes an optional
   `phone`: `+591 71234567` and `+54 91123456789` are stored as sent;
   `+591 5123456`, an empty string or text answer `400`; leaving it out (a
   store build older than FIX-037) registers without a phone. Profile edits,
   invitations and staff creation store a typed `+51 912-345-678` as
   `+51 912345678`.

Specs: `phone-number.spec.ts` (mobile-core and admin web),
`phone-field.spec.tsx` (both), `registration-phone.spec.tsx`,
`register-client-phone.spec.ts`, `contact-phone.spec.ts` (backend),
`new-client-phone.spec.tsx`, `contact-phone.spec.ts`,
`profile-screen.spec.tsx`, `email-change.spec.tsx`, `staff-create.spec.tsx`,
`contact-alerts-page.spec.tsx`.
## Test 133: the client's payment in review and rejected receipt (FIX-043)

The owner approved follow-up 246 (DES-010) on 2026-11-05: a payment in review
or a rejected receipt is a state of its own, never another «Comprar un plan».
Use a fresh fixtures copy with the API and the worker running (Test 5A,
Test 46). Seed through the API, as the Staff suite's `seed.mjs` does:
Mariana buys «Paquete de 8 clases» by transfer and sends a receipt (in
review); Sofía does the same and Paola rejects it with the reason «El monto
del comprobante no coincide con el plan.» (`POST
/administrator/payments/{id}/reject`). Isabel's Plan has 0 classes left.

A. **In review (C02c, C8 since Test 186 B).** Log in as Mariana. One Palo
   de rosa block sits at the top of **Inicio**: «TU PAGO ESTÁ EN REVISIÓN»,
   «Paquete de 8 clases» in Lora, the amount she transferred top right
   («Bs 502»), «Te avisamos apenas el estudio lo confirme.» and the Crema
   underlined link **Ver estado del pago**; no pill and no «Plan · Bs N»
   line, and there is no **Comprar un plan**. **Reservar una clase** under
   **Accesos rápidos** is locked with «Tu pago está en revisión». Tapping
   the block or its link opens the payment status (11 Estado del pago),
   titled «Tu pago está en revisión».
B. **The class detail (C04c–C04f).** In **Reservar**, open any class.
   Mariana: **Reservar esta clase** is off with «Tu pago está en revisión. Podrás
   reservar cuando el estudio lo confirme.» and **Ver estado del pago**.
   Isabel: «No te quedan clases en tu plan.» with **Comprar un plan**. A new
   Client without a Plan: «Necesitas un plan activo» with a lock and the
   primary **Ver planes** (C04c, follow-up 294; Test 213 B). Lucía (classes
   left) still books.
C. **Elegir plan.** As Mariana, go to **Perfil › Mi plan › Comprar un plan**
   (or **Evaluación nutricional › Ver planes**): the payment status
   («Tu pago está en revisión») opens instead of the Plans.
D. **Rejected (C02d, C8).** Log in as Sofía. **Inicio**'s Palo de rosa block
   reads «NO PUDIMOS CONFIRMAR TU PAGO», «Paquete de 8 clases», the amount
   top right, the reason, «Sube uno nuevo para activar tu plan.» and the
   full-width Crema button **Subir otro comprobante** («Preparando…» while
   busy); no «Pago rechazado» pill. The booking shortcut says «Tu pago no se
   confirmó». **Subir otro comprobante** opens the payment of the same Plan
   (a payment she already started opens again instead of failing). A class
   detail says «No pudimos confirmar tu pago.» with **Subir otro
   comprobante**. Elegir plan opens the rejected payment. A Client whose
   renewal was rejected while her Plan is still active sees the same block
   on top with «Sube uno nuevo para activar tu renovación. Mientras, sigues
   usando tu plan actual.», her Plan row below and **Reservar una clase** as
   the outlined button.
E. **The invoice sheet's reason (C10z).** On that payment, attach a receipt
   and turn **Factura** on with nothing saved: in «Datos de facturación»,
   **Usar en este pago** is off with «Completa el NIT o CI.» under it. Type a
   NIT: «Completa el nombre o razón social.» (a NIT without a digit, such as
   `ABC`, reads «Revisa el NIT o CI.»). Type the name: the button turns on.
   **Volver** leaves the invoice off.
F. **After the decision.** Paola confirms Mariana's payment: the block goes,
   Inicio shows her plan row and she books. Once Sofía sends another
   receipt, her block changes to «TU PAGO ESTÁ EN REVISIÓN».
G. **The deadline's day (walkthrough n.º 27).** As Lucía, open a class: the
   row reads «Cancelas gratis hasta» with the day and time, «jue 19 nov ·
   05:30», in La Paz time (C4, Test 186 E).
H. **Tabs reopen on their root (walkthrough n.º 28).** As Lucía, book a
   class: the app lands on **Mis reservas**. Tap **Reservar**: the day strip
   and its classes show (the day chosen before stays chosen), not the class
   detail. Tapping any tab of either app opens it on its root screen
   (`popTabToRootOnPress`): in the Staff app, open a Client's file under
   **Clientes**, tap **Horario**, then **Clientes**, and the search shows. Only
   the tap does it: a notification that opens another tab still comes back
   to Notificaciones with **Volver**. A notification that opened a tab not
   yet visited (Mi plan in Perfil) also returns to the root on tap (Test 147
   A).
I. **A cancellation is confirmed (walkthrough n.º 29).** As Lucía, cancel a
   booking outside the window: the row goes and the toast reads «Reserva
   cancelada · La clase volvió a tu plan · Te quedan N clases». As Camila,
   cancel one of Lucía's bookings from her file: «Reserva cancelada · La
   clase volvió a su plan». A cancellation inside the window is refused, so
   no toast says the class was lost.

Specs: `home-payment-standing.spec.tsx`, `session-detail-reasons.spec.tsx`,
`plans-payment-gate.spec.tsx`, `payment-invoice-data.spec.tsx`,
`purchase-flow.spec.tsx`, `payment-status-back.spec.tsx`,
`invoice-data-card.spec.tsx`, `session-format.spec.ts` (the deadline's
day, near midnight included), `tab-root.spec.tsx`, `booking-toast-cancel.spec.tsx`,
the Staff app's `role-tabs.spec.tsx` and `client-bookings-toast.spec.tsx`. Maestro: `purchase-plan-transfer.yaml` now
checks Inicio and the class detail after the receipt.

## Test 134: cancelled classes in the Horario and the agenda, Editar sesión on proposal A, the rail without «E» (FIX-042)

The owner's decisions of 2026-11-05 (decisiones §20.24, design follow-ups
243 to 245, DES-009). Use a fixtures copy with the API **and the worker**
running: the worker's 3-hour check cancels today's classes that have fewer
than 2 bookings, which gives real «mínimo no alcanzado» cancellations.

A. **Seed through the API** as Paola (`paola.mendoza@example.com`): cancel a
   class two or more days ahead (`POST /administrator/sessions/:id/cancel`)
   and pause another weekly series from two days ahead for two weeks
   (`POST /administrator/session-schedules/:id/pause` with `pausedFrom` and
   `pausedUntil`).
B. **The week at 1440 px.** **Horario › Clases**: the rail starts at
   **Inicio** with no «E» above it. Today's cancelled classes stay in their
   slot as a faint grey dashed outline with no fill (FIX-084): the class,
   then its time with **cancelada · mínimo**. The subtitle reads «N sesiones esta semana · M
   canceladas». Next week shows **cancelada · estudio** and **serie en
   pausa** on the class you cancelled and the paused series. A series you
   changed or ended leaves nothing behind.
C. **Read-only panel.** Click a cancelled class: the panel is titled **Clase
   cancelada**, with the cause pill, «Se canceló sola el jueves 5 de
   noviembre a las HH:MM: no llegó al mínimo de reservas.» (adding «Las
   clientas que reservaron recuperaron su clase.» only when it had bookings),
   or «La canceló el estudio el …», or «Esta clase no se publica: su serie
   está en pausa.», and the Entrenadora and Lugares rows («N de M al
   cancelarse»). No booking button, no fields, no Guardar.
D. **Editar sesión (proposal A).** Open a standing class of a weekly series:
   (Since FIX-091 the panel is three tabs, Reservas / Editar / Serie
   semanal, Test 185 W1; the description below is the earlier layout.)
   **Reservaron (n)** with a small **Reservar** button beside it (on a full
   class, **Lista de espera**), the bookings as a plain list, then **Aplicar
   cambios a** over **Solo esta sesión / Esta y las futuras** and the fields,
   **Guardar** and **Cancelar esta clase** (its confirmation is «¿Cancelar
   esta clase?» with **Sí, cancelar la clase**), and last a row «Serie semanal
   · cada miércoles 07:00» with **Pausar la serie** (or **Reanudar la
   serie**) and **Terminar la serie** in both scopes. Every button stays
   inside the panel's margins.
E. **At 420 px.** The day list shows the cancelled classes the same way; the
   panel opens full screen with the same order and no sideways scroll.
F. **Agenda (Staff app).** Log in as the trainer of today's cancelled
   classes on the iPhone 16 Pro, the iPad and Android: the cancelled classes
   keep a muted card with a dashed edge, the class and the cause pill under
   it, and no chevron; tapping does nothing. The title counts only the classes
   that run («Hoy · 2 clases», or «Hoy · sin clases» when none does; Test 213
   I), the fold below counts the cancelled ones, and «Hoy
   no tienes clases» shows only for a day with nothing at all. An older app
   build, which does not ask for `includeCancelled`, keeps showing only the
   standing classes.

Specs: `cancelled-sessions.spec.tsx`, `session-cancellation.spec.ts`,
`session-edit.spec.tsx`, `admin-shell.spec.tsx` (admin web);
`agenda-cancelled.spec.tsx` (Staff app); `administrator-sessions` and
`trainer-schedule` integration specs, `booking.controller.spec.ts` and
`administrator.e2e-spec.ts` (backend).

## Test 135: the staff profile photo (FIX-041)

The owner chose proposal A of DES-008 on 2026-11-05 (decisiones §20.23;
design follow-ups 240 to 242 and 247). Use a database copy with the fixtures
(Test 5A) and run the API **with the worker**: an upload stays processing
without it. Keep a JPEG of a face in the Simulator's library
(`xcrun simctl addmedia <udid> photo.jpg`) or `adb push` it on Android.

A. **Her own photo, Staff app.** Log in as Emma Vargas (Trainer) and open
   **Perfil**. Her 72 px circle shows «EV» on a pale rose disc, and under her
   name and email sits **Cambiar foto**. Tap it, pick the photo: it shows at
   once under a light veil with a ring and «Subiendo foto…», then stays.
   **Quitar foto** now sits beside **Cambiar foto**. The note reads «Tu
   nombre y tu correo los actualiza administración.»; there is no line about
   cropping (follow-up 247). **Quitar foto** brings «EV» back at once with
   «Quitando foto…». With the API stopped, both actions end in a Lino row
   with a red alert icon: «No pudimos subir la foto. Inténtalo de nuevo.» /
   «No pudimos quitar la foto. Inténtalo de nuevo.»
B. **Anyone's photo, admin web.** As Paola (Administrator) open **Estudio ›
   Personal**: every member shows her photo or her initials in a 40 px
   circle. **Abrir** on Daniela Ortiz opens the panel with a 96 px circle,
   **Cambiar foto**, **Quitar foto** when there is one, and «JPG, PNG o WebP,
   hasta 5 MB.» (ADR-0072). A PDF or a 6 MB image shows «Elige una foto JPG, PNG o
   WebP de hasta 5 MB.» before anything uploads. The photo saves without
   **Guardar**. As Carolina (Coordinator) the same panel lets her change the
   photo too, and her notice reads «Puedes cambiar sus sedes y su foto.
   Invitar y cambiar roles lo hace Administración.»
C. **The top bar.** Paola's own photo (set in step A from her Staff app
   Perfil) replaces «PM» in the account chip at the top right of every page.
D. **Where the Trainer appears.** With Emma's photo set: the admin web's
   **Horario** blocks show a 20 px photo before «Emma Vargas»; an
   Assistant's class detail («Entrenadora» row, 36 px) and a client's
   (Lucía) class detail Instructora row show it too, or her initials without
   one. Class rows name her without any face (owner's pick C, 2026-11-20):
   «Emma Vargas · 50 min» in the client's **Reservar**, her name in **Mis
   reservas** cards and **Historial**, and in the Staff app's **Horario**,
   **Hoy**, the Assistant's class list and the reschedule options.
E. **The API.** `PUT /api/v1/staff-members/current/photo`, `PUT` and
   `DELETE /api/v1/administrator/staff-members/{id}/photo` (Administrator and
   Coordinator; anyone else `403 staff_access_denied`, a deactivated member
   `409 staff_member_deactivated`), and `GET /api/v1/staff-photos/{imageAssetId}?variant=thumbnail`
   for any signed-in Account: `Cache-Control: private, no-cache`, an `ETag`,
   and `304` with `If-None-Match`; an asset no Staff Member shows answers
   `404 profile_photo_not_found`. Each change writes
   `staff_member.photo_changed` / `staff_member.photo_removed` on the
   member's Account with the actor who made it.
F. **At 420 px** the admin web's member panel fills the width and the
   controls wrap without sideways scroll.
G. **Clients' photos where the staff see them** (walkthrough n.º 30). Give
   Mariana a photo from the client app's **Editar perfil**. Her initials
   «MQ» become her photo in the Trainer's class roster, **Clientes** (Buscar cliente) and
   her file, Pagos pendientes and Revisar pago, Para contactar and
   Congelamientos in the Staff app, and in Clientas, her file, Dinero ›
   Pagos, the class panel's «Reservaron» and Inicio's pending list on the
   admin web. `GET /api/v1/client-photos/{imageAssetId}` answers any Staff
   Role (`private, no-cache`, `ETag`, `304`) and `403 booking_access_denied`
   to a Client.

Specs: `staff-photo.spec.ts`, `staff-photo.e2e-spec.ts`,
`staff-photo.integration-spec.ts`, `staff-photo.spec.tsx` (mobile-core), and
the apps' Perfil, Personal, Horario, Reservar and Mis reservas specs.

## Test 140: the Emma logo on every loading page of the admin web (WEB-045)

The owner asked on 2026-11-05 for the logo wherever the web is loading
something, centred (follow-ups 94, 107 and 250). Any database copy works.
To see each state long enough, slow the network: in Chrome DevTools open
Network and pick **Slow 3G**, or put a small delaying proxy between the web
and the API (`ADMIN_API_PROXY_TARGET` pointing at it).

A. **First load.** Open [http://localhost:5173](http://localhost:5173)
   signed in. The whole window is cream (Crema) with only the logo in the
   middle, from the first instant; then the shell appears.
B. **Pages at 1440 px.** With the network slowed, open each page from the
   rail: Inicio, Horario (Clases, Nutrición), Clientas (the list, Para
   contactar, Congelamientos), Promociones (Carrusel, Clases de campaña,
   Referidos, Contactos), Comentarios, Dinero (Pagos, Caja, Sueldos and
   Pagados, Gastos), Estudio (Personal, Insumos and Retiros, Equipos),
   Informes (El mes, Dinero, Simulador) and Ajustes (every tab). Each keeps
   its title, tabs, filters and buttons, and after a short moment shows
   **only the logo**, breathing, centred in the space under them (not at the
   top, not in a box, no «Cargando …» text). A fast answer never flashes it.
   Inicio shows the logo under the greeting and never says «Todo al día»
   before its counts arrive. Informes › Dinero shows one logo, not two.
C. **Side panels.** Open a client from Clientas: the file shows the logo in
   the middle of the panel while it loads, and again on Reservas, Pagos and
   Evaluaciones the first time each tab opens. Open a class on Horario and a
   payment on Dinero › Pagos: same. On Estudio › Equipos, switch the
   «Fallas» chips: the logo shows in the card's place while they load.
D. **At 420 px.** Narrow the window to 420 px and repeat a few pages and a
   panel: the logo is 240 px wide and centred under the page's header, with
   no sideways scroll.
E. **Reduce Motion.** With the system's Reduce Motion on, the logo appears
   still (no fade, no breathing), after the same short moment.
F. **What keeps its own pattern.** A busy button keeps its spinner; a
   select reading its options («Cargando sucursales…») keeps that text; the
   Dinero card on Inicio keeps its own short line when it switches Hoy / Mes;
   «No pudimos cargar …» keeps its card with **Reintentar**.

Specs: `branded-loading.spec.tsx`, `page-pending.spec.tsx`,
`home-page.spec.tsx`, `campaign-page.spec.tsx`, `studio-rules-page.spec.tsx`,
and every page spec that asserts its loading state through
`src/test/branded-loading.ts`.

## Test 141: review notices that settle, and cancellation notices that name the day (FIX-045, FIX-046)

Second walkthrough findings n.º 11 and 13 (2026-11-04), with no design
change. Use a fixtures copy (Test 5 A) with the API and the worker running,
and two Administrators signed in: Paola in the Staff app and another
Administrator through Swagger (or a second Simulator).

A. **A decided receipt stops asking (n.º 13).** As Mariana in the Client app,
   send a transfer receipt (Test 10). Both Administrators get «Comprobante
   por revisar», and **Pagos pendientes**' bell counts it. Paola confirms it
   (or rejects it) from **Revisar pago**: the other Administrator's copy is
   read at once (`readAt` set to the decision's time), her bell no longer
   counts it, and the inbox draws it as read. A receipt the Assistant sends
   from the Staff app's QR way (Test 124 D) settles the same way. A notice
   created after the decision is never marked by it.
B. **A decided Freeze stops asking.** As Lucía request a Freeze (Test 92):
   the Administrators get «Congelamiento por revisar». Approving or
   refusing it from **Pagos › Congelamientos** (Staff app) or **Clientas ›
   Congelamientos** (admin web) marks every unread copy read in the same
   transaction. A decision refused as a conflict (someone decided it first)
   leaves the notices as they were. Notices that were already stale before
   FIX-046 stay unread: nothing back-fills them.
C. **A minimum cancellation names the day (n.º 11).** Let the worker cancel a
   class for the Minimum Bookings (Test 13). Lucía's notice reads «Tu clase de
   Mat Pilates del miércoles 4 de noviembre, 18:00 se canceló porque no llegó
   al mínimo de reservas. Te devolvimos la clase a tu plan.», then «Ese día
   hay lugar en Reformer 19:00 y Mat Pilates 20:00.» or «Ese día ya no quedan
   otras clases con lugar.»; the Trainer's reads «Tu clase de Mat Pilates del
   miércoles 4 de noviembre, 18:00 se canceló: no llegó al mínimo de 2
   reservas.». Never «de hoy», so the line still reads right the next day
   beside «Ayer, HH:MM».
D. **The root lint.** `pnpm lint` at the repository root exits 0;
   `packages/studio-economics` lints with its own flat config.

Specs: `payment-lifecycle.integration-spec.ts`, `freeze.integration-spec.ts`,
`session-start-checks.spec.ts`.

## Test 136: the issued invoice, uploaded and handed to the Client (FIX-044)

Design follow-up 248 (DES-011). The Administrator, the Coordinator and the
Assistant upload the issued invoice on a confirmed payment that has invoice
data; that marks it «Factura emitida» and the Client gets it in «Mis
facturas». Two migrations (`20261105200000_payment_invoices`,
`20261105200100_pdf_invoice_dimensions`). Use a copy of `pilates_golden`
with the API **and the worker** running (uploads stay «processing» without
it). Sell Mariana a plan with NIT `123456` and the name «Mariana Quiroga»
(Paso 7 of the walkthrough).

A. **Revisar pago (S12).** Before confirming, the Staff app shows the row
   **Factura** «NIT 123456 · Mariana Quiroga» and «Podrás subir la factura
   cuando confirmes el pago.». A sale without invoice data shows **Sin
   factura** «No la pidió». The admin web's review panel shows the same data.
B. **Web upload (W1/W2).** In **Dinero › Pagos** at 1440 and 420 px the
   confirmed row shows **Por emitir** and **Subir factura** (since FIX-091 in
   the row's **⋯** menu). The panel
   **Factura** lists the payment, the NIT or CI, the name and the state, and a
   dashed box «Arrastra aquí la factura o elige un archivo» · «PDF, JPG o PNG,
   hasta 10 MB». Drop a PDF: a progress bar, then the file card «PDF · n KB ·
   subida por Paola Mendoza · fecha», **Descargar** (saves it under its own
   name), **Reemplazar** and **Quitar factura**. A `.docx` or a file over
   10 MB says «Este archivo no sirve. Sube un PDF, JPG o PNG de hasta 10 MB.»
   and sends nothing. With the API stopped mid-upload: «No pudimos subir la
   factura. Revisa tu conexión e inténtalo de nuevo.» and **Reintentar**.
C. **Replace and remove.** **Reemplazar** uploads another file; the row keeps
   «Emitida» with the new uploader. **Quitar factura** asks «¿Quitar la
   factura?» and returns the payment to **Por emitir**. In the database both
   earlier rows of `booking.payment_invoices` stay, with `removed_at`, who,
   and `replaced` or `removed`; `system.audit_records` holds
   `payment.invoice_uploaded` and `payment.invoice_removed`.
D. **Staff app (E2–E5).** As Paola: **Pagos › Facturas por subir**
   with the count. As Camila (Assistant) and Carolina (Coordinator):
   **Clientes › Facturas por subir**. The list has **Por subir · n** and
   **Subidas**. Open Mariana: the hero, «Datos de la factura», the dashed
   «Sube la factura emitida». **Subir factura** offers **Elegir una imagen**
   and **Elegir un PDF** (Test 175, FIX-049; no camera since walkthrough
   n.º 25, Test 198 C); after
   the upload the toast «Factura subida» and the file card with **Ver
   factura**. **Quitar factura** asks in a sheet. A PDF shows a small
   first-page thumbnail beside the file name that opens the full-screen viewer
   (Test 144, FIX-051).
E. **Mis facturas (K1–K3).** As Mariana, the notification «Tu factura está
   lista · La factura de tu Paquete de 8 clases ya está en Mis facturas.»
   opens **Mis facturas** (also **Perfil › Facturas**). Rows read
   «Paquete de 8 clases · 5 nov 2026 · Bs 502» with **Lista**, **En
   preparación** (asked, not uploaded) or **Pago anulado** (voided after the
   upload; the invoice stays). An empty list says «Aún no tienes facturas».
   Open a ready one: the preview (the photo, or the PDF's first page with
   «Ver · N páginas» opening the viewer, Test 144),
   compra, NIT o CI, a nombre de, emitida, and **Descargar**: on the iPhone and
   iPad the share sheet (**Guardar en Archivos**); on Android straight to
   Descargas with «Guardada en Descargas» (Test 175, FIX-049). An «En preparación» one says «El estudio
   está preparando tu factura» and has no **Descargar**.
F. **Refusals (API).** `PUT /api/v1/staff/payments/{id}/invoice` answers 409
   `payment_without_invoice_data` on a «Sin factura» sale, `payment_voided` on
   a voided one, `payment_not_confirmed` on a pending one, and
   `invoice_file_not_attachable` for an upload that is not a ready `invoice`
   of the caller; a Trainer or Nutritionist gets 403. `DELETE` on a voided
   payment answers 409 `payment_voided` (its invoice stays with the Client),
   and the web panel shows neither **Reemplazar** nor **Quitar factura**
   there. `POST …/invoice-issued`
   is gone (404). The Client's
   `GET /api/v1/clients/current/invoices/{id}/file` of someone else's payment
   is 404 `invoice_not_found`.

## Test 142: «Revisa tu correo» with less text, «Emma Staff», and the studio changing a staff email (FIX-047, FIX-039)

The owner's choices from DES-012 (follow-ups 251 and 252, 2026-11-06). Any
database copy with an active Staff Member works; the emails land under
`apps/backend/.data/email-capture/` (Test 34).

A. **«Revisa tu correo» (client app, iPhone, iPad, Android).** Register a
   new Client. The screen shows only the envelope, «Revisa tu correo», «Te
   enviamos un enlace a» with the address, «Ábrelo para activar tu cuenta y
   después inicia sesión.», **Iniciar sesión**, **Reenviar correo** and
   **¿Correo equivocado? Ver opciones**. The options sheet holds **Cambiar
   correo** («Si lo escribiste mal»), **Cancelar registro** (asks «¿Cancelar
   tu registro?» first) and «El enlace vence en 24 horas. Si no lo abres en 7
   días, borramos el registro.». **Cambiar correo** reads «Escribe el correo
   correcto y te enviamos un enlace nuevo.» with **Enviar enlace**. A resend
   says «Te enviamos otro correo. Usa el enlace más reciente.»; a fast second
   one shows «Ya te enviamos uno hace poco. El enlace que tienes sigue
   sirviendo.», «Podrás reenviarlo en 0:…» and the button «Reenviar en 0:…».
B. **«Emma Staff» (staff app build).** Install a development build of the
   Staff app (Expo Go keeps its own name): the home screen label reads
   «Emma Staff» on the iPhone and Android, uncut. The permission prompts
   still say «Emma Pilates Staff».
C. **Editar miembro at 1440 and 420 px (Administrator).** Open an active
   member: «Correo electrónico» is a field. Type a new address: «Al guardar,
   le enviamos un enlace a este correo. Cambia cuando … lo abra.». **Guardar**
   asks «¿Cambiar el correo de …?»; **Volver** sends nothing. **Enviar
   enlace** keeps the panel open with «Esperando que … confirme», the new
   address, «El enlace vence el vie 6 de noviembre a las 11:40.» (La Paz),
   **Reenviar enlace** («Enviamos otro enlace. Solo sirve el más reciente.»)
   and **Cancelar cambio** («Cancelamos el cambio. … sigue entrando con …»).
   Personal shows «Por confirmar: …» under her email. An address another
   account uses says «Este correo ya pertenece a otra cuenta.» under the
   field; a second resend within a minute shows the wait notice at the top of
   the panel. A pending invitation keeps **Cambiar correo**; your own row
   stays read-only; the Coordinator cannot change it.
D. **The two emails.** The new address gets «Confirma tu correo nuevo» («El
   estudio cambió el correo con el que entras a la app del equipo de Emma
   Pilates Studio por este…») with a `/staff/authentication/confirm-email-change`
   link; the current one gets «El estudio está cambiando tu correo», no
   link.
E. **Confirming.** On a phone the link opens the Staff app: «Correo
   confirmado · Desde ahora entras con tu correo nuevo. Tu contraseña no
   cambió.», signed in or not. On a computer, paste the token into
   `http://localhost:5173/confirmar-correo?token=…`: the same outcome. An old
   or cancelled link says «El enlace ya no sirve»; an address taken in the
   meantime says «No pudimos cambiar el correo». After confirming, she signs
   in with the new address and her sessions stayed open.
F. **Audit.** `system.audit_records` has `staff_member.email_change_requested`
   (actor the Administrator, metadata `previousEmail` and `email`), and
   `account.email_changed` when the link is opened.

Specs: `pending-registration-screens.spec.tsx`, `release-config.spec.ts`
(staff), `staff-email-change.spec.ts`, `staff-email-change.e2e-spec.ts`,
`spanish-authentication-email-renderer.spec.ts`, `link-fallback-page.spec.ts`,
`email-change-link-screen.spec.tsx`, `navigation.spec.tsx` (staff),
`staff-email-change.spec.tsx` and `confirm-email-page.spec.tsx` (admin web).

## Test 143: second walkthrough Paso 9 — next Plan date, phone prompt, receipt from the gallery, tab bars (FIX-050, DES-013)

Booking ADR-0013 and design follow-ups 253–254. Run the API on a fresh copy
of the walkthrough database (`createdb -T pilates_dev_sim pilates_<you>`) and
both apps on the iPhone 16 Pro, the iPad and Android.

A. **Copy (n.º 32, 40).** As Camila, a client file shows **Reservar clase**
   and **Registrar pago** (never «Registrar pago en efectivo»); the
   Coordinator's file shows neither payment button. The eyebrow reads
   «Asistente · Centro» on **Clientes** and on **Horario** alike.
B. **Next Plan start date (n.º 35).** Give Rocío a cash Plan, then
   **Registrar pago** again. **Fecha de inicio** offers 28 days, from the day
   after the current end (selected) to 28 days after it; the line reads «El
   plan actual de Rocío vence el … El nuevo empieza el …; se puede elegir
   hasta el …». Pick a day ten days after the end and confirm cash: the new
   Subscription starts that day and the current one keeps its end. By API,
   `startsOn` 29 days after the end answers 409 `start_date_out_of_window`;
   no `startsOn` still queues the day after (older builds).
C. **Founder place kept.** With a founder (`booking.founder_memberships`
   ACTIVE), buy the next Plan 20 days after the end: the sale keeps the 15 %
   (`discount_reason = founder`) and the membership stays ACTIVE, also after
   running the founder job on a day more than 7 days after the end (the
   integration spec `advance-plan-start` covers the cash sale, the front-desk
   transfer confirmed later, a receipt sent the day after the intent, an
   advance transfer confirmed after the current Plan spent its classes, the
   nightly job, and a Freeze refused while a next-Plan transfer is pending).
D. **«Comprobante enviado» (n.º 37).** Same client, **QR**, pick a day, send a
   receipt: «Administración lo revisa y programa el plan siguiente de Rocío,
   que empieza el …. No entra en la caja de hoy.» with an **Empieza** row. A
   first Plan still says «… y activa el plan de …».
E. **Client renewal.** As a Client with classes left, **Mi plan** says
   «Eliges cuándo empieza el nuevo: entre el …, al día siguiente de que venza
   este, y el ….» (28 days after the end); **Renovar mi plan** › a Plan shows the
   same 28-day strip with «Tu plan actual vence el …»; **Pagar** creates the
   purchase intent with the chosen `startsOn`.
F. **Receipt from the gallery (n.º 38).** **Registrar pago › QR**: the
   **Comprobante** card with **Fotografiar comprobante** and **Elegir de la
   galería**. On the iOS Simulator the camera does not fire, so drop an
   image into the Simulator's Photos first (drag a PNG onto it) and use the
   gallery. After either: «Comprobante listo · Todavía no se envió» and
   **Cambiar**, which shows the two buttons again.
G. **Phone prompt (n.º 34).** Set a Client's phone to null, and another's to
   `7000004`, in `booking.clients`. Opening the Client app shows over
   **Inicio** «Agrega tu celular» (or «Revisa tu celular» with the number and
   «Ese número no parece un celular de Bolivia.»). A valid
   number and **Guardar** store `+591 7xxxxxxx` and show «Celular
   guardado»; **Ahora no** closes it until the app is opened again. A Client
   with a valid number never sees it.
H. **Tab bars (follow-up 254 § 3).** Staff: the bar stays on the client
   file, Reservas de …, Notificaciones, Facturas por subir and the trainer's
   attendance list; it hides inside Registrar pago (Elige un plan included),
   Reservar para… (class list and detail), Reprogramar, Nuevo cliente,
   Cancelar una clase, Revisar pago, Revisar congelamiento, Factura del
   pago, Cambiar contraseña, Envíanos tu opinión, Reportar una falla, Mi
   código and Ver la app como. The Assistant's **Caja** keeps its bar (a
   tab root); the Administrator's Cerrar caja, opened from Pagos, hides it.
   Client: the bar stays on the class detail, Mi plan, Notificaciones, Mis
   evaluaciones, Invita a una amiga and Mis facturas; it hides while buying
   a plan (Elige tu plan, Detalle del plan, Pago, Estado del pago), booking
   an evaluation, Reprogramar, Editar perfil, Cambiar contraseña, Enviar
   comentarios and Cerrar mi cuenta. A screen with the bar puts its last
   content above the bar, not under it.


## Test 144: verification findings 41–46 — third-person phone prompt, month on the start strip, sign out, PDF invoice, centred short screens (FIX-051, DES-014)

Design follow-ups 255–256 and ADR-0110. Run the API on a fresh copy of the
walkthrough database and both apps on the iPhone 16 Pro, the iPad and
Android.

A. **Phone prompt for someone else (n.º 41).** Staff app, **Clientes ›
   Nuevo cliente**, leave **Celular** empty and tap **Crear cuenta**: «Escribe
   su celular. Lo necesitamos para escribirle por WhatsApp.» The admin web's
   client and staff forms say the same. The Client's own forms (Regístrate,
   Editar perfil, the phone sheet) keep «Escribe tu celular… escribirte…».
B. **Month on every day (n.º 42).** As Rocío with a Plan ending 5 December,
   **Registrar pago** (staff) and **Mi plan › Renovar mi plan** (client): every
   day of **Fecha de inicio** shows the weekday, the number and «dic» or
   «ene»; VoiceOver reads «vie 1 de enero». A first Plan's strip shows the
   month too; «Hoy» and «Día de apertura» keep their labels.
C. **Sign out and close account (n.º 43, 44).** Client app **Perfil**:
   **Cerrar sesión** is the last row of **Cuenta**, in red with the exit
   icon, no chevron; it asks «¿Cerrar sesión?». **Cerrar mi cuenta** is a
   small grey underlined link after «Emma Pilates Studio · versión …» and
   still opens the screen that asks for the password. Staff app **Perfil**:
   **Cerrar sesión** is the same red row with the same exit icon (no ✕).
D. **PDF invoice (n.º 45).** As staff, upload a PDF invoice for a confirmed
   payment, then as the Client open **Perfil › Facturas › Factura**: the
   first page shows like a photo with «Ver · N páginas»; tapping opens a dark
   full-screen viewer «Factura · 1 de N» with every page (pinch to zoom),
   **Descargar** under it, and ✕. In the Staff app the uploaded PDF shows a
   small first-page thumbnail that opens the same viewer. By API,
   `GET …/file/pages/1` answers `image/png` with `X-Page-Count`; a photo
   invoice answers 409 `invoice_not_pdf`, a page past the end 404
   `invoice_page_not_found`. The admin web still opens the PDF in the
   browser.
E. **Short screens centred (n.º 46).** **Crear cuenta** until **Revisa tu
   correo**, **¿Olvidaste tu contraseña?** until its «Revisa tu correo», an
   expired activation or password link, and «Tu cuenta está activa»: the
   badge, title, text and buttons sit together in the middle of the screen,
   in both apps, on the phone and the iPad.

## Test 145: second walkthrough Paso 10 — Revisar pago names the next Plan, the Staff Horario keeps cancelled classes (FIX-052)

Walkthrough findings n.º 47 and 48. Run the API on a fresh copy of the
walkthrough database, the Staff app on the iPhone 16 Pro, the iPad and
Android, and the admin web at 1440 and 420 px.

A. **Revisar pago, next Plan (n.º 47).** As Camila, sell Rocío (Plan ending
   5 December, classes left) her next Plan by QR from **Registrar pago**, so
   it starts on 2 January. As Ana, **Pagos › Revisar pago** on it: under
   «Enviado el …» a calendar row reads **Plan siguiente** · «Empieza el 2 de
   enero». **Confirmar pago** returns to the list with «Plan siguiente
   programado desde el 2 de enero». A first Plan bought for a later Start
   Date shows **Empieza** · «2 de enero» and confirms with «Plan programado
   desde el …»; a Plan that starts today shows no start row and still says
   «Pago confirmado».
B. **The web review (n.º 47).** On the admin web, **Dinero › Pagos**, open
   the same pending transfer: **Resumen** has **Plan siguiente** · «Empieza
   el sábado 2 de enero» (a first Plan for a later date: **Empieza** · the
   day). **Confirmar pago** asks «… Al confirmar, su plan siguiente … empieza
   el sábado 2 de enero y le avisamos.», and the notice reads «Pago de Rocío
   … confirmado: plan siguiente programado desde el sábado 2 de enero.». By
   API, `GET /api/v1/administrator/payments/{id}` returns `nextPlan: true`
   with `startsOn`.
C. **Cancelled classes on the Staff Horario (n.º 48).** As Ana, **Accesos ›
   Cancelar una clase** and cancel a class with no bookings. Open
   **Horario** on that day: the class keeps its place with a dashed edge, its
   time and length muted, and «Cancelada por el estudio» («Cancelada ·
   mínimo no alcanzado» or «Serie en pausa» for the others). The heading
   counts only the classes that run («Martes 10 de noviembre · 5 clases»). It
   opens nothing and shows no «cupos» for Camila; **Cancelar una clase**
   does not offer it again. The Coordinator sees the same. By API,
   `GET /api/v1/sessions?…&includeCancelled=true` as staff returns it with
   `cancellation`; a Client asking the same gets only standing classes.


## Test 146: walkthrough findings 49–54 — founder deadline, one branch, Mi plan and Congelar plan, freeze review and history (FIX-053, DES-015)

Design follow-ups 257–259 (option A). Run the API and the worker on a fresh
copy of the walkthrough database, the client and staff apps on the iPhone 16
Pro, the iPad and Android, and the admin web at 1440 and 420 px. Carla needs
a current quarterly Plan (90 days).

A. **Founder deadline says why (n.º 49).** As Lucía (founder), **Mi plan**:
   the first notice reads «Renueva antes del 9 de diciembre para mantener tu
   15 % de descuento.», with no coloured box and no word «fundadora».
B. **One branch (n.º 50).** With only Achumani active, **Comprar un plan ›
   Trimestral 24 clases**: «Qué incluye» says «24 clases presenciales»
   (Test 194). Activate a second branch in the admin web and reopen: «24
   clases presenciales en cualquier sucursal».
C. **Mi plan, one focus (n.º 54).** As Carla, **Mi plan**: the light plan
   card, then **Renovar mi plan** with the founder discount line under it
   (Test 176 E); the next plan, when there is one, is a row with an icon and
   no fill; **Tu plan** holds **Congelar plan** as a row; there is no **Reservar una clase** button at
   the bottom (Reservar is on the tab bar).
D. **Congelar plan (n.º 51).** **Mi plan › Congelar plan** opens a task
   screen: «Puedes congelar hasta 15 días», a month calendar (Monday
   first, ‹ › within the plan). Days before today and after the plan's end
   are struck through; tap one: it explains why. Tap a first day, then a
   16th day: «Puedes congelar hasta 15 días: el último día posible es el …».
   Pick 7 days: the summary shows the range, «7 días» and «Tu plan vencerá
   el …» with «antes, el …». **Enviar solicitud** stays off until **Motivo**
   has text. Send: back on Mi plan, the **En revisión** card shows the dates,
   the days and «Tu plan vencería el …».
E. **Withdraw.** Under the **En revisión** card, the small grey underlined
   link **Retirar solicitud** opens «¿Retirar tu solicitud?» with «Tu plan
   sigue igual y vence el …. Puedes pedir otro congelamiento después.»,
   **Retirar solicitud** and **Volver**. Confirm: the card goes, **Congelar
   plan** is back and the toast says «Retiramos tu solicitud». The request
   leaves **Por revisar**; in the staff app's **Decididas** it reads
   «Retirada» («Retirada por la clienta el …»), in the admin web's **Vista ›
   Decididas** «Retirado» and «Retirado por la clienta · …»; Ana's bell
   notice is read. If Ana decided it first, the withdrawal says «La
   administración ya decidió tu solicitud. Mira cómo quedó.» and shows the
   decided card.
F. **A next plan caps the freeze.** Buy a renewal for Carla starting 10
   days after her end: the calendar stops at «puedes congelar hasta 9 días».
   With a renewal starting the day after her end, the **Congelar plan** row
   is off and says «… ya no se puede congelar.». If the renewal is bought
   while Congelar plan is open, **Enviar solicitud** answers with that
   sentence instead of a generic refusal.
G. **Review in the staff app (n.º 52).** As Ana, **Pagos ›
   Congelamientos**: the header matches the other staff lists; each row
   shows «9 al 15 nov · 7 días» uncut. **Revisar congelamiento** (Test 187
   E9): her initials, «Pide congelar del lun 9 al dom 15 nov (7 días)», the
   Plan, a Vencería row «vie 12 feb (antes vie 5 feb)» and the reason, then
   **Aprobar**. Approve: the list moves it to **Decididas**
   («Aprobada · ahora vence el 12 feb»); opening it says «Aprobada por Ana
   … el 8 de noviembre a las …» and «Ahora vence el 12 de febrero (antes,
   el 5 de febrero)».
H. **Admin web (n.º 52, 53d).** **Clientas › Congelamientos**: **Vista ›
   Por revisar** has **Días** and **Vence** («5 feb → 12 feb»); **Vista ›
   Decididas** lists approved and refused requests with the result, the end
   and «Decidido por … · 8 nov 10:15». Check 1440 and 420 px.
I. **After approval, the Client (n.º 53).** Carla's notification reads
   «Aprobamos tu congelamiento del 9 al 15 de noviembre. Tu plan ahora vence
   el 12 de febrero.» (no ISO date). **Mi plan** shows the Freeze as one row
   that opens its detail on tap (Test 176 E). Before the start: «Congelado
   del lun 9 al dom 15 de noviembre» over «Aprobado · esos días no puedes
   reservar», and on tap «Ahora vence el …»; while it runs: «Congelado hasta
   el …» over «Congelado · vuelves a reservar el …». A refused request reads
   «No aprobado · puedes pedir otro» and the row **Pedir otro
   congelamiento**.
J. **No booking on a frozen day (n.º 53c).** Since C1 (Test 186 C) a frozen
   day on Reservar shows the «Viernes 20: plan congelado» card instead of
   its classes; the footer below shows only on a class opened before the
   Freeze was approved. There the button itself reads **No disponible durante el
   congelamiento**, off, over «Tu plan está congelado del vie 20 al dom 22
   de noviembre.» and «Podrás reservar desde el lunes 23 de noviembre.», with
   **Elegir otro día** under it (Test 176, FIX-082); no «Usarás 1 de tus N
   clases.»; a full class on that day offers no waitlist. A class
   outside the freeze books as usual.

## Test 147: walkthrough findings 55–79 — Perfil after a notification, the Guest Pass and extra classes, the offline banner, evaluations, staff payments, account screens (FIX-054)

Run the API and the worker on a copy of the walkthrough database, the client
app on the iPhone 16 Pro, the iPad and Android. For the Guest Pass, register
a new Client with a host's referral code (one invitation per host a month,
and since walkthrough n.º 22 only from a host with a paid Plan in force,
Test 198 D) and confirm the email from `apps/backend/.data/email-capture/` (Test 34).

A. **Perfil after a notification (n.º 55).** As Carla, without opening
   Perfil first, tap the Inicio bell and a «Tu pago fue confirmado» notice:
   **Mi plan** opens. Tap **Perfil**: Perfil shows, with **Cerrar sesión**.
   Back on Inicio, open another Mi plan notice, tap **Inicio** and then
   **Perfil**: Perfil again. **Volver** from a notice's screen still returns
   to Notificaciones. A push notification behaves the same.
B. **The unused Guest Pass (n.º 56).** As the new friend, Inicio's card
   reads «Tu clase gratis de invitada» and «Úsala antes del …» with
   **Mi plan**; no «0 clases restantes» and no bar. **Mi plan** shows the
   same card, **Detalles** (Empezó, Vence), no «Clases extra», no **Renovar
   mi plan**, and «Elige tu próximo plan» with **Comprar un plan**.
C. **The guest class (n.º 57).** Open a class: the footer reads «Es tu clase
   gratis de invitada» under **Reservar esta clase** (not «Usarás 1 de tus N
   clases.»). Book it: Inicio's card reads «Clase de invitada usada» with the
   class's day and time («Lun 16, 16:00») and **Comprar un plan**; Mi plan
   says the same. Another class now shows «No te quedan clases en tu plan.»,
   **Reservar esta clase** off and **Comprar un plan**. Cancel the guest class: the
   pass is free again and the cards go back to B. By API,
   `GET /api/v1/clients/current/subscription` carries
   `subscription.guestPass.usedClassStartsAt` (null while unused); a Plan
   has no `guestPass`.
D. **The plan start after the guest class (n.º 58).** With the guest class
   booked, **Comprar un plan › 12 clases**: «Fecha de inicio» has the day
   after the class selected and the rule in grey under the strip. Tap the
   class day: the same sentence turns red. Pay with the preselected day:
   the transfer screen opens.
E. **The Plan after a spent Guest Pass (n.º 60).** Once the friend's guest
   class is booked and Ana confirms her first Plan (it starts the day after
   the class), Inicio's card reads «Tu plan · 12 clases», «Empieza el 17 de
   noviembre» with **Mi plan**; nothing offers **Comprar un plan**. Mi plan
   shows «Tu plan siguiente empieza el 17 de noviembre.» and no ending
   notice for the pass. In the admin web, **Clientas** lists her with
   «12 clases», «Empieza el 17/11/2026» and «12 de 12»; her file shows
   **Plan siguiente** «12 clases · empieza el 17/11/2026». By API, the
   Clientas row carries `planStartsOn`.
F. **Extra classes count (n.º 61).** As Lucía, after a friend she invited
   pays her first Plan: Inicio reads «13 clases restantes» and «12 del plan
   + 1 de regalo»; Mi plan the same. **Clientas** shows «12 de 12 + 1» under
   **Le quedan**, and her file's **Clases disponibles** the same. By API,
   the subscription summary and the Clientas row carry `extraClasses`.
G. **One offline banner (n.º 71).** Turn the Mac's network off with the app
   open: one ochre «Sin conexión. Mostrando la última información
   guardada.» strip shows, below the clock and the island, never two. On
   **Pago por transferencia** without network, the QR box reads «No
   pudimos cargar el QR del estudio.» with **Reintentar**; turn the network
   back on and tap it: the QR appears. Stop the API for a minute with the
   app open: when it answers again, the app leaves «Sin conexión» on its
   own (it asks again every 10 seconds and on returning to the
   foreground) and refreshes, with no relaunch.
H. **Cerrar mi cuenta (n.º 78, 79).** As Lucía with a renewal already paid,
   **Perfil › Cerrar mi cuenta**: «Tu plan 12 clases termina hoy, y también
   tu Trimestral 24 clases, que empezaba el 2 de diciembre. No se devuelve
   dinero y pierdes las 12 clases que te quedan.» (11 + 1 extra). Closing
   ends both Plans. The box reads «Quiero seguir recibiendo promociones de
   Emma Pilates Studio». Texts that name the installed app (the photo-library
   hint, the link fallback page, a lock-screen push) keep «Emma Pilates»,
   which is the app's name on the phone.
I. **A Plan bought after a spent Guest Pass covers its classes.** As the
   friend in E, open a class on or after the Plan's first day: «Se
   descuenta 1 clase de tu plan» over **Reservar**, and it books.
## Test 148: verification findings 62 and 63 — the availability time wheel, the studio QR on a paid evaluation (FIX-055, DES-016)

Design follow-ups 260–262 (option A for both). Run the API on a copy of the
walkthrough database, the staff app on the iPhone 16 Pro, the iPad and
Android as Gabriela, and the client app on the same devices as Lucía (a
30-day Plan, so her evaluation is paid). The admin web types `hh:mm` and is
not part of this test.

A. **The wheel (n.º 62).** **Disponibilidad › Nuevo horario › Hora de
   inicio**: a white sheet, not a grid. It reads «Hora de inicio», «9:00»
   large, «Cada 15 minutos, de 6:00 a 22:00», two wheels (hours 6–21;
   minutes 00, 15, 30, 45) with the chosen row on a beige band, **Listo**
   and **Volver**. Scroll the hours or tap a row: it snaps and the large
   time follows. Pick 14:30 and **Listo**: the field reads 14:30.
B. **Only valid ends.** **Hora de fin** opens one hour after the start
   («15:30», «1 h · 1 turno de 45 min»). Hours before 15 are faint and do
   nothing; at 15, «:00» is faint (14:30 + 45 min = 15:15). Pick 17:30: the
   line says «3 h · 4 turnos de 45 min»; **Listo**, the form shows «4 turnos
   de 45 min». With a 21:00 start, 22 is the last hour and only «:00» works.
C. **A later start clears the end.** With 10:00 – 11:30, change the start to
   11:00: the end goes back to «Elegir»; **Guardar** stays off until a new
   end. **Volver** and tapping above the sheet close it without changing.
D. **Editar horario** opens the wheel on the block's own times.
E. **Paid Confirma tu cita (n.º 63).** As Lucía, **Perfil › Evaluación
   nutricional**, pick a turno. Under the hero: «Cuesta Bs 70 · se paga por
   transferencia», the reminder and cancellation rows, then **1 · Paga con
   el QR del estudio** (the studio QR, «Escanéalo con tu app bancaria y
   transfiere Bs 70.», **Ampliar**, **Guardar QR**) and **2 · Sube tu
   comprobante**. Above the button: «Adjunta tu comprobante para
   continuar»; attach a receipt: «El estudio revisa tu pago y te avisa por
   la app» and **Confirmar evaluación** turns on. A free evaluation (a
   quarterly Plan's first) shows no QR and no receipt.
F. **Receipt later, from the next evaluation's card.** Book a paid evaluation whose
   receipt failed to attach (or seed one with a pending payment and no
   receipt). **Subir comprobante** under its card opens
   «Sube tu comprobante» with the same two steps. **Volver** closes it;
   choosing a receipt uploads it, the sheet closes and the line under the
   card reads «El estudio revisa tu comprobante de Bs 70 y te avisa por la
   app.».

## Test 149: walkthrough findings 66–69, 72, 80 and 81 — the next evaluation on the web, a released paid evaluation, the plan's evaluation offer, worker errors in the local log, the session panel count (FIX-056)

Run the API and the worker on a fresh database copy, the client and staff
apps on the iPhone 16 Pro, the iPad and Android, and the admin web at 1440
and 420 px. Gabriela publishes a block; Lucía (30-day plan) books a turno
next week, pays Bs 70 and Ana confirms the transfer.

A. **The plan's offer (n.º 69).** As Lucía, **Perfil › Evaluación
   nutricional** says «Cuesta Bs 70 con tu plan.». A client with a confirmed
   trimestral sees «Tu primera evaluación del trimestre es gratis.»; once she
   booked it, «Ya usaste la gratis de este trimestre · Bs 70.».
B. **The web names the next one (n.º 66).** As Ana, **Horario › Nutrición**
   on a week without evaluations: the subtitle reads «Sucursal … · ninguna
   en la semana · próxima: lun 16/11 · 09:00». With nothing ahead it still
   reads «ninguna evaluación agendada». **Horario › Clases** already counts
   «N sesiones esta semana» and needs no change.
C. **Gabriela cancels the paid one (n.º 67, 72).** In the staff app,
   **Agenda › Cancelar evaluación**: the sheet adds «El pago de Lucía sigue
   vigente; ella elige otro turno.» under «Le avisamos y el horario queda
   libre» (an included or unpaid one shows only the latter). **Sí, cancelar
   evaluación**: the toast «Evaluación
   cancelada» shows and the card leaves the Agenda; **Disponibilidad** no
   longer counts it as reserved. The web's **Horario › Nutrición** drops it
   too. Lucía's client file still lists it. No reminder arrives for that time.
D. **Lucía picks another turno (n.º 68).** The notice «El estudio canceló el
   turno de tu evaluación del …. El pago sigue vigente. Elige otro turno.»
   opens **Evaluación nutricional**, where the card's chip says «El estudio
   liberó tu turno», the line «Tu pago de Bs 70 sigue vigente: elige otro
   turno y no pagas de nuevo.», with **Elegir turno** (no «Ya no se puede
   cancelar»; FIX-057, Test 151). It stays there even after the old time
   passes. **Elegir turno** turns the turnos into «Elige el nuevo horario»; pick one and confirm **Sí, mover
   evaluación**: «Evaluación reprogramada», and the appointment block shows
   the new time with **Cambiar fecha**. Gabriela's Agenda and the web list it again at the
   new time.
E. **No reminder for a released slot; failures say why (n.º 80).** With
   Lucía's released evaluation inside the next 24 hours, the worker sends
   her no «Recordatorio» for it. Without `ERROR_REPORTING_DSN`, a failing
   sweep now writes a `{"level":50,"event":"error_report","job":…,"error":…,
   "stack":…}` line to the worker's stderr next to its `…_failed` event.
F. **The class panel counts the new booking (n.º 81).** In the admin web,
   **Horario › a class › Reservar a una clienta**, book someone: back on
   **Editar sesión** the header reads «… · 1 de 8 lugares reservados» (one
   more than before) at once, matching «Reservaron (1)» and the grid.

## Test 150: a calendar on every admin web date and a promotion draft without dates (FIX-059, DES-018)

Walkthrough findings 82 and 83, follow-ups 265 and 266 (the owner chose
option A, «Calendario bajo el campo»). Start the backend and the admin web as
Test 24 describes and log in as `paola.mendoza@example.com` /
`emma-local-2026`. The backend needs the migration
`20261115163710_promotion_draft_without_dates`.

1. **The calendar opens under the field.** Promociones › **Nueva
   promoción**. Click **Fecha de inicio**: a small month calendar opens right
   under it, Monday first, with «‹ Noviembre 2026 ›», today ringed, and
   **Hoy** / **Borrar** at its foot. The cursor stays in the field: type
   `20112026` and the calendar marks the 20th. Click a day: the field reads
   it as `dd/mm/aaaa` and the calendar closes. The calendar button at the
   right of the field («Elegir en el calendario») opens and closes it too;
   opened from the button, the arrow keys move between days (into the next
   month when you pass its end), **Enter** picks one and **Esc** closes
   without a change.
2. **A range.** With **Fecha de inicio** on 20/11/2026, click **Fecha de
   fin**: its calendar sits under the right field, opens on November, and
   draws the 20th as the start; the 19th and earlier are struck through.
   Click the 19th: «La fecha de fin no puede ser anterior a la de inicio.»
   under the grid, and the field does not change. Pick 06/12/2026 and open it
   again: the band runs from the 20th to the 6th. Reporte (**Desde** /
   **Hasta**) and Nómina › periodo **Rango** draw the same band.
3. **Past-only dates.** Nómina › **Registrar pago** and Gastos › **Nuevo
   gasto**: in **Fecha**'s calendar every day after today is struck through,
   and clicking one says «La fecha no puede ser posterior a hoy.».
4. **Invalid text.** Type `31022026`: the field keeps `31/02/2026`, saving
   says «Elige una fecha válida.» (or the field's own required message), and
   the calendar opens on today's month with nothing marked.
5. **A draft without dates (n.º 82).** **Nueva promoción**, write only
   **Título** and **Descripción**, **Guardar borrador**: «Promoción «…»
   guardada como borrador.», and its card reads **Borrador** with «Sin
   fechas todavía». Open it: both dates are empty and **Publicar** is off
   until the image and both dates are there. `POST
   /api/v1/administrator/promotions/{id}/publish` on it answers **409**
   `promotion_dates_required`. On a published Promotion, clearing
   **Fecha de fin** and **Guardar cambios** marks «Elige la fecha de fin.»
   and sends nothing.
6. **Narrow browser.** At 420 px open the same panels from **Abrir menú**:
   the dates stack, each calendar opens under its field at the panel's width
   and never covers the footer buttons.

## Test 151: walkthrough finding 70 — one Evaluación nutricional with the next evaluation, the turnos and the history (FIX-057, DES-017)

Run the API and the worker on a fresh database copy and the client app on the
iPhone 16 Pro, the iPad and Android. Lucía (8-class Plan) pays Bs 70 for an
evaluation; the studio QR is set (Test 148) and the device has one photo. The
Maestro flow `evaluation-book-and-cancel` walks A–E.

A. **One row (n.º 70).** **Perfil › Tu plan** lists **Plan actual**,
   **Evaluación nutricional**, **Invita a una amiga** and **Facturas** (Test 209);
   there is no **Mis evaluaciones**. The Inicio tile and the evaluation
   notices open the same screen.
B. **Nothing booked.** **Evaluación nutricional** says what her Plan gives
   («Cuesta Bs 70 con tu plan.»), then «Reserva tu evaluación» with the
   Nutritionist, «Días disponibles», the turnos and «Puedes reservar hasta 3
   horas antes.», and «Anteriores» at the foot when she has past ones. The
   tab bar stays (as on every browsing screen) and hides on **Confirma tu
   cita**.
C. **Book and come back.** Tap a turno, pay with the QR, attach the receipt
   and **Confirmar evaluación**: the app returns to the same screen with the
   toast «Comprobante enviado» (an included one says «Evaluación
   confirmada»). On top, the Palo de rosa appointment block (C5, Test 186
   G): «TU CITA · EN N DÍAS», «Lun 23 nov · 09:45» in Lora, the
   Nutritionist's initials with «Name · Branch · 45 min», «Bs 70 · Pago en
   revisión · llega 10 min antes», and inside it **Cambiar fecha** and
   **Cancelar** (finding 64: both while the transfer is in review); under
   the block «El estudio revisa tu comprobante de Bs 70 y te avisa por la
   app.». Below: «¿OTRA EVALUACIÓN?» with the next three turnos and the plan
   line. Once Ana confirms the transfer the block reads «Bs 70 · Pagada», the
   line «Puedes reprogramarla hasta 3 horas antes. El pago sigue con ella.»
   and only **Cambiar fecha** remains. An included one reads «Gratis ·
   primera del trimestre», «Puedes cancelarla hasta 3 horas antes.» and
   **Cancelar**.
D. **Reschedule in place.** **Cambiar fecha** hides the block's buttons and
   turns the section into «Elige el nuevo horario» with the band «Cambias tu
   cita del …. Elige el nuevo horario.» and **Volver** (back to the booking
   section, nothing sent). Her current turno is not listed. A turno opens
   «¿Mover tu evaluación?»; **Sí, mover evaluación** stays on the screen with
   «Evaluación reprogramada» and the new time on top.
E. **Cancel.** **Cancelar** asks «¿Cancelar esta evaluación?»;
   confirming brings back «Reserva tu evaluación».
F. **Released slot (n.º 68).** When Gabriela cancels a paid one (Test 149
   C), the hero turns Lino with the time struck through, the chip «El
   estudio liberó tu turno», «Tu pago de Bs 70 sigue vigente: elige otro
   turno y no pagas de nuevo.» and **Elegir turno**, which opens the same
   «Elige el nuevo horario».

## Test 155: every active Client is a promotions contact (FIX-060)

**Since FIX-065 (Test 159)** steps 2 to 4 read in Clientas: the active
Clients are its rows, the closed accounts its «Cuenta cerrada» chip, and the
Contactos page is gone.

Walkthrough finding 85: the owner decided that **Promociones › Contactos**
(AW35) lists every active Client, whether or not she agreed, and that Perfil
no longer asks. The «Quiero seguir recibiendo promociones…» box of «Cerrar mi
cuenta» stays: it is the only way a closed Account's contact is kept. No
migration; no data is dropped (`booking.client_promotions_consents` keeps its
rows, now unread by AW35).

1. Use a copy of the fixtures (`createdb -T pilates_golden
   pilates_fix060_dev`), and run the API, the worker, the Client app, and the
   admin web on your own ports (surface-verification skill).
2. Log in to the admin web as Paola, open **Promociones**, press **Contactos
   para promociones**. Expected: the subtitle «N contactos · todas tus
   clientas activas y las que pidieron seguir recibiendo promociones al cerrar
   su cuenta», every fixture Client (Lucía, Valeria, Isabel, Sofía, Mariana,
   …) as «Activa» with her email, phone, and **Desde** as the day she
   registered, newest first, and no «Dejar de enviar» on those rows. `GET
   /api/v1/administrator/promotion-contacts` answers each with the Client's
   id, `since`, and the deprecated `consentedAt` (the same instant).
3. Close an Account from the Client app with the box ticked (Test 35).
   Expected: she leaves the «Activa» rows and comes back as «Cuenta cerrada»
   with the closure day, the only kind of row with **Dejar de enviar**, which
   erases her as in Test 59 step 6. `POST …/promotion-contacts/{clientId}/
   withdrawal` with a live Client's id answers `404`
   `promotion_contact_not_found`.
4. **Exportar CSV** downloads every row with the columns Nombre, Tipo, Correo,
   Teléfono, Desde. On an empty database the empty state reads «Todavía no hay
   contactos.» and «Aparecen aquí todas tus clientas activas y las que, al
   cerrar su cuenta, pidieron seguir recibiendo promociones.»
5. In the Client app, as Lucía, open **Perfil**. Expected: **Preferencias**
   holds only **Notificaciones**; no «Recibir promociones» switch and no «Usamos
   tu nombre, correo y teléfono…» note. **Cerrar mi cuenta** still shows the
   box. `.maestro/profile-without-promotions.yaml` walks this on the iPhone,
   the iPad, and Android.
6. Check the admin web at 1440 px and 420 px, then drop the copy.

### Referidos and Clases de campaña (FIX-060, walkthrough findings 86 and 87)

7. **Promociones › Referidos** (AW26). Expected: after **Fecha de registro**,
   **Compró** shows the Bolivia day of the referred Client's first confirmed
   Plan purchase (a guest pass's courtesy is none) or «Aún no», and **Clase de
   premio** shows «Sumada el …» once the host got her extra class, «Se suma
   con su próximo plan» while it is owed, or «—». `GET
   /api/v1/administrator/referrals` adds `firstPurchaseAt`, `inviteReward`
   (`none`, `owed`, `granted`), and `inviteRewardGrantedAt`. On the fixtures,
   Sofía → Valeria has a purchase date and Sofía → Mariana «Aún no».
8. **Promociones › Clases de campaña** (AW21). Superseded by Test 158
   (FIX-064): founders are no longer left out, and nobody is skipped. There
   is no picker: the grant goes to every active Client.
9. Check both pages at 1440 px and 420 px.

## Test 156: a released evaluation's old slot can be booked by another client, and ending its block withdraws it (FIX-062)

Migration `20261117090000_released_slot_withdrawable`. Run the API on a fresh
database copy with the migration applied.

1. As Lucía, book a paid evaluation on Gabriela's block and have Ana confirm
   the transfer. As Gabriela, **Agenda › Cancelar evaluación › Sí, cancelar
   evaluación**: the slot is released and Lucía keeps her payment.
2. As another client with an active plan (Valeria), **Evaluación
   nutricional** offers the released time; booking it works like any other
   turno. A second client who picks the same time afterwards gets «turno no
   disponible», not an error. Lucía's card is unchanged.
3. With a released time still free, as Gabriela, **Disponibilidad**, open that block and **Eliminar horario**
   from a date on or before the released slot. The block ends without the
   error «evaluation slot has a booked evaluation», and the released time is
   withdrawn with the other free slots; a slot another client still holds is
   kept.
4. As Lucía (or another client), **Evaluación nutricional** no longer offers
   the released time after the block's end. Lucía's card still reads «El
   estudio liberó este turno · el pago sigue vigente» with **Elegir turno**.

## Test 157: «Hace un momento», «Celular incompleto» and who sent a comment (FIX-063, walkthrough 59, 74, 88)

No migration. Run the API, the worker and the admin web on a fresh fixtures
copy.

### A. «Hace un momento» (n.º 59)

1. As the Administrator in the Staff app, have a Client send a transfer
   receipt (Test 19's `seed.mjs` sends two). Within a minute **Pagos
   pendientes** reads «Paquete de 8 clases · hace un momento», never «hace 0
   minutos». After a minute it reads «hace 1 minuto».
2. Have a Client send «Envíanos tu opinión»: the Administrator's
   **Notificaciones** shows «Llegó una sugerencia…» with «Hace un momento».
3. In the Client app, cancel a class she booked from the admin web or the
   Staff app: her **Perfil › Notificaciones** shows «Tu clase de … fue
   cancelada» with «Hace un momento». On the iPhone width Pagos pendientes
   cuts the line («hac…»), as it already did for «hace 20 minutos»; the
   iPad and Android show it whole.

### B. «Celular incompleto» (n.º 74)

Every development fixture Client is stored with `+591 7001100x`, and the apps
and the API refuse a new number that is not a full mobile. A phone saved
before the rule (none, or `7000004` without a country code) stays as it was.
To see one, on your own copy only:

```sql
update booking.clients set phone = '7000004' where name = 'Sofía Guzmán';
update booking.clients set phone = null where name = 'Mariana Peña';
```

1. Admin web **Clientas › Todas**: both rows show «Celular incompleto» in
   amber under the email, instead of the raw number; every other row keeps
   «🇧🇴 +591 …» (a foreign number such as `+51 912345678` shows its flag).
2. Open each: **Contacto › Teléfono** reads «Celular incompleto» (it used to
   say «Sin teléfono» for none). «Editar perfil» still opens with what is
   stored, and a valid number saved there replaces it.

### C. Who sent a comment (n.º 88)

1. Send «Envíanos tu opinión» from the Client app (Lucía) and from the Staff
   app (Camila).
2. Admin web **Comentarios**: the new column **Enviado por** shows «Lucía
   Fernández» as a link and «Camila Rojas» as plain text. At 420 px the
   cards show the same «Enviado por» row.
3. Open Lucía's comment: the panel has **Enviado por** with the link, above
   Rol and Correo. Follow the link: **Clientas** opens filtered by her email
   with her file open; closing it leaves the filtered list.
4. API: `GET /api/v1/administrator/feedback` items carry `senderName` and
   `senderClientId` (null for Staff).

## Test 158: a campaign reaches every active Client, founders included (FIX-064)

Walkthrough finding 90: the owner decided «TODAS las clientas no matter what»
(booking ADR-0014). **Promociones › Clases de campaña** gives the classes to
every active Client: on her current Plan, whatever it is (a founder's, Courtesy
Access, a hidden or Bs 0 Plan), or, without one, owed to her next Plan. A Guest
Pass never receives them, and a closed Account receives nothing. One migration,
`20261117120000_owed_campaign_classes`, adds `booking.owed_campaign_classes`.

1. Use a copy of the fixtures (`createdb -T pilates_golden pilates_fix064_dev`,
   then `prisma migrate deploy` on it), and run the API, the worker, the Client
   app, and the admin web on your own ports (surface-verification skill). As
   Camila, sell Mariana (never paid) a cash Plan (Test 27): she becomes a
   founder with a current Plan (Test 88). Sofía's Plan has ended, so she has
   none.
2. Log in to the admin web as Paola and open **Promociones › Clases de
   campaña**. Expected: «N clientas la recibirán.» counts every active Client,
   with or without a Plan, and a quieter line «M sin plan: se les suma en su
   próximo plan (Sofía Guzmán)» names the ones without a current Plan. No line
   mentions founders. `GET /api/v1/administrator/campaigns/preview` answers
   `recipientCount`, `owed` (id and name), an empty, deprecated `skipped`,
   and since FIX-066 `pastCampaigns` (Test 160).
3. Write «Inicio de año», **Clases extra** 1, **Dar las clases** (since
   FIX-091 **Nueva campaña** › **Clases para cada clienta** › **Regalar 1
   clase** per Clienta, Test 185 W13). The dialog
   reads «Cada clienta activa recibe las clases: en su plan vigente o, si no
   tiene uno, en su próximo plan. Ningún precio cambia.» **Confirmar
   campaña**. Expected: «N clientas recibieron 1 clase extra. M sin plan: se
   les suma en su próximo plan (…).» No price or Payment changes.
4. In the Client app, as Mariana (a founder with a Plan), **Mi plan**'s card
   reads «N del plan + 1 de regalo (campaña) · vence el …» (FIX-082). On the iPhone, the iPad, and Android;
   `.maestro/campaign-extra-class.yaml` seeds a campaign and checks Lucía's
   line the same way.
5. As Camila, sell Sofía (no Plan) a cash Plan. Expected: as Sofía, **Mi
   plan** shows «Clases extra: … · …» with the owed campaign
   class added to her new Plan («Clases extra: 1 · Campaña»); in the
   database, her
   `booking.owed_campaign_classes` row has `collected_at` and the
   `allowance_adjustment_id` of a `CAMPAIGN` adjustment whose audit names
   «Inicio de año». A second Plan does not collect it again. Voiding that
   sale (Test 89) while the class is unspent owes it again, and a Courtesy
   Access collects it too. A Client whose only Plan starts later gets the
   class on that Plan straight away.
6. Close an Account from the Client app (Test 35) and open the page again:
   she is no longer counted. With more than ten Clients without a Plan, the
   line names ten and ends «y N más». On an empty database **Dar las clases** (since FIX-091 **Regalar las clases**) is
   disabled («0 clientas la recibirán.»).
7. Check the admin web at 1440 px and 420 px, then drop the copy.

## Test 159: Promociones › Contactos lives in Clientas (FIX-065)

Walkthrough finding 91: since FIX-060 the Contactos page repeated Clientas.
The owner chose «Filtro + CSV en Clientas» and design option A (follow-ups
267 and 268). No migration; the API changes are additive.

1. Use a copy of the fixtures (`createdb -T pilates_golden
   pilates_fix065_dev`), and run the API and the admin web on your own ports
   (surface-verification skill). Close Valeria's Account with «Quiero seguir
   recibiendo promociones…» ticked (Test 35, or `POST
   /api/v1/accounts/current/closure` as Valeria with `keepPromotions: true`).
2. Log in as Paola and open **Promociones**. Expected: tabs Carrusel, Clases
   de campaña, Referidos (no Contactos) and no «Contactos para promociones»
   button. Open `/promociones/contactos?q=val`. Expected: Clientas with the
   «Cuenta cerrada» chip pressed and the search kept.
3. **Clientas › Todas**. Expected: six chips, Todas, Con plan, Sin plan,
   Expirado, Fundadora, **Cuenta cerrada**; Valeria under none of the first
   five, and the subtitle counting live Clients only.
4. Press **Cuenta cerrada**. Expected: «Exclientas que cerraron su cuenta y
   pidieron seguir recibiendo promociones. No tienen ficha.», a table with
   Nombre, Contacto, Recibe promociones desde (the Bolivia day she closed),
   Estado «Cuenta cerrada» and **Dejar de enviar**; the row opens nothing;
   «Mostrando 1 de 1 exclienta». `GET
   /api/v1/administrator/promotion-contacts?kind=former_client` is what it
   reads.
5. Press **Exportar CSV** on each chip, with and without a search. Expected:
   `clientas-<chip>-aaaa-mm-dd.csv` (`todas`, `con-plan`, `sin-plan`,
   `expirado`, `fundadora`, `cuenta-cerrada`) with Nombre, Estado, Correo,
   Teléfono, Desde, only the rows that chip and search show (every page), and
   «Descargamos … con N clientas.» (or «exclientas»). Each export writes an
   audit record: `client.exported` with `clientCount` and `filter` (`GET
   /api/v1/administrator/clients/export`), or `promotion_contact.exported`
   with `kind: former_client`. The button is disabled on an empty list.
6. **Dejar de enviar** on Valeria → **Borrar contacto**. Expected: «Borramos
   el contacto de Valeria Quiroga.» and the empty line «Nadie cerró su cuenta
   pidiendo seguir recibiendo promociones.».
7. As Carolina (Coordinación) the chip, the export and **Dejar de enviar**
   work the same.
8. Check at 1440 px and 420 px (the chips wrap onto two lines at 420), then
   drop the copy.

## Test 160: walkthrough findings 92–100 (FIX-066)

Nine small fixes from the 2026-11-17 verification walk. No migration; the
API change is additive (`pastCampaigns` on the campaign preview). Use a copy
of the fixtures (`createdb -T pilates_golden pilates_fix066_dev`) and run the
API, the worker, both apps and the admin web on your own ports
(surface-verification skill).

1. **Campaña twice (n.º 92).** As Paola, **Promociones › Clases de campaña**,
   give «Fin de año» with 1 class (Test 158 step 3). Expected: after «N
   clientas recibieron 1 clase extra.» the name is empty, **Clases extra**
   reads 1, and «Dar las clases» needs a name again. Type «fin de año» (any
   case or spacing): an amber line under the name reads «Ya diste la campaña
   «Fin de año» el {día de mes}. Si la das otra vez, cada clienta recibe las
   clases de nuevo.» (with the year when it was another year); a new name
   clears it. A campaign only owed (every Client without a Plan) counts too;
   a later Plan collecting an owed class does not move its day. Giving the
   same campaign again on purpose sends a new Idempotency-Key, so it really
   gives the classes again.
   `GET /api/v1/administrator/campaigns/preview` lists `pastCampaigns` (name
   and its latest `grantedAt`, latest first). Check at 1440 and 420 px.
2. **Every origin named (n.º 93).** Give Lucía an invitation class (a friend
   she invited buys her first Plan, Test 86) and the campaign above.
   Expected: her file on the admin web and **Mi plan** in the Client app read «Clases extra: 2 · 1 de invitación · 1 de
   campaña»; a single origin keeps «Clases extra: N · Campaña»; once one is
   spent the line names the origins without counts («Clases extra: 1 ·
   Invitación · Campaña»). The campaign's name is not in the line: it lives
   only in the audit.
3. **Congelamientos (n.º 94).** In the Staff app as Paola, **Pagos ›
   Congelamientos**: «Pausan el plan de la clienta. Los días congelados se
   suman a su vencimiento.» sits under the title, above «No hay solicitudes
   por revisar» or «Por revisar · N», never between the sections.
4. **Staff client file (n.º 95).** Open a Client whose stored phone fits no
   mobile (`7000004`, or none; on a copy set `booking.clients.phone` with
   `psql`). Expected: under her name, «Celular incompleto» in amber · her
   email, as on the admin web (Test 157). A pending Client whose activation
   link lapsed reads «El enlace venció el …» (a live one «El enlace vence el
   …»), with **Reenviar enlace**. Since FIX-075 (walkthrough 109) the
   **Clientes** search results read «Celular incompleto · her email» too,
   instead of the raw digits (a Client with no phone shows only her email),
   and the coordinator's **Para contactar** card reads «Celular incompleto ·
   empezó el …» with no **Abrir WhatsApp** button («Sin teléfono» when there
   is none).
5. **Envíanos tu opinión (n.º 96).** In the Client app, **Perfil › Envíanos tu
   opinión**, tap the field: with the keyboard up the form scrolls so
   «Mínimo 10 caracteres.» and «n / 2000» show whole under the field. A long
   comment scrolls inside the field once it is 240 pt tall.
6. **Released Evaluation (n.º 97).** As Valeria with a paid Evaluation whose
   slot the Nutritionist released (Test 149): **Evaluación nutricional**
   shows «El estudio liberó tu turno» with **Elegir turno** and no «Reserva
   otra evaluación» section, so no turno there charges Bs 70 again.
   **Elegir turno** still lists the turnos to move it.
7. **Mi plan with the next Plan paid (n.º 98).** As a founder with a next
   Plan already bought (Test 88), **Mi plan** shows «Tu plan siguiente
   empieza el … · ya está pagado.» and no «Renueva antes del …» notice.
8. **Back from a server outage (n.º 99).** As Lucía open **Inicio**, stop the
   API (keep the phone's network), pull to refresh: «Sin conexión. Mostrando
   tus datos de la última vez.» Start the API again and wait: within about
   15 seconds the line goes without a pull. Sending the app to the
   background and back retries at once.
9. **Free only from a later Plan (n.º 100).** As Isabel, sell her (as Camila)
   a cash «Trimestral» starting the day after her current Plan ends, then
   open **Evaluación nutricional**. Expected: «Desde el {día}, tu primera
   evaluación del trimestre es gratis. Antes cuesta Bs 70.», and each turno
   shows «Bs 70» or «Gratis» under its time (VoiceOver/TalkBack read «Turno
   15:00 · Bs 70»). With only free or only paid turnos, no price shows on
   the turnos and the line is the old one.

## Test 161: studio-defined equipment types, by unit or by quantity (FIX-067)

Walkthrough findings 101 and 103. The owner chose «tipos propios» and design
option A (follow-ups 269–271). Migration `20261118120000_equipment_types`
(approved by the owner on 2026-11-18): `back_office.equipment_types` (Reformer,
Cadillac and Mat seeded as per-unit types with every existing machine),
`equipment.type_id`, `back_office.equipment_stocks`, and quantity damage on
`equipment_issues`. Nothing is ever deleted.

1. Use a copy of the fixtures (`createdb -T pilates_dev_sim
   pilates_fix067_dev`), run `prisma migrate deploy` on it, and run the API
   and the admin web on your own ports (export `ADMIN_WEB_TRUSTED_ORIGINS` in
   the shell for your Vite port). Log in as Paola and open **Estudio ›
   Equipos**. Expected: «Sucursal Centro · 3 tipos de equipo · N fallas
   abiertas», **Fallas abiertas** on top, then one section per type
   (Reformer, Cadillac, Mat) with «· N unidades», the «Con número» pill,
   **Agregar** and **Editar tipo**; an empty one reads «Sin unidades en esta
   sucursal.». Existing machines keep their faults.
2. **Nuevo tipo** → Nombre «Balones», «Por cantidad», «Cantidad en Sucursal
   Centro» 12 → **Crear tipo**. Expected: «Creamos el tipo Balones.» and a
   «Balones · 12 en total» section with the «Por cantidad» pill, «12 en esta
   sucursal», «12 se pueden usar», **Registrar daño** and **Cambiar
   cantidad**. Creating «balones» again shows «Ya hay un tipo con ese
   nombre.» (`409 equipment_type_name_taken`). The type shows in every
   Branch, with «0 en esta sucursal» elsewhere.
3. **Registrar daño** → «¿Cuántos?» 1 (the stepper stops at the usable
   count, «De 12 que se pueden usar.»), «¿Qué pasó?» → register. Expected:
   «1 dañado» on the card, «11 se pueden usar», and «Balones · 1 dañado» in
   Fallas abiertas with **Dar de baja** and **Marcar resuelta**. **Dar de
   baja** and confirm: «Dimos de baja 1 dañado de Balones.», the total 11,
   the damage under Resueltas («Dada de baja por …»). **Marcar resuelta** on
   another damage returns it to usable without changing the total.
4. **Cambiar cantidad** to 14. Expected: «14 en esta sucursal»; a number
   below the open damage is refused with «No puede ser menor que los dañados
   (N).». Each change writes an audit record `equipment.quantity_changed`
   (`previousQuantity`, `quantity`, `cause` `set` or `write_off`).
5. **Nuevo tipo** «Sillas», «Por unidad, con número». Its section offers
   **Agregar**: «Agregar Sillas» with only «Número», prefilled with the first
   free number. Finding 103: on **Agregar Reformer** type a number already
   used. Expected, as you type: «Ya hay un Reformer 1 en esta sucursal. El
   primer número libre es el N.» in red, no «Se mostrará como…» line, and
   **Agregar** disabled; a free number reads «Se mostrará como Reformer N.».
6. **Editar tipo** renames a type. **Quitar tipo** is disabled with «Primero
   da de baja sus unidades en todas las sucursales.» while this Branch has
   units or a quantity; units in another Branch answer `409
   equipment_type_in_use` with the same text (for a quantity type «Primero
   deja su cantidad en 0 en todas las sucursales.»). A type nobody uses goes
   away after «¿Quitar el tipo X?» → **Quitar tipo** with «Quitamos el tipo
   X.» (its row keeps `archived_at`). As Carolina
   (Coordinación) the sections, Agregar, damage and quantities work, without
   Nuevo tipo or Editar tipo.
7. **Horario**: a class still matches the per-unit type whose name is a word
   of its class type («Reformer Pilates» → Reformer); the flag's accessible
   name says «… equipos Reformer funcionando para N lugares».
8. Staff app as `emma.vargas@example.com`: from a Reformer Pilates Session,
   **Reportar una falla**. Expected: the types as chips that scroll
   sideways, Reformer first and chosen; only types the Branch has. A unit
   type shows its numbered tiles and «No se puede usar». **Balones** shows
   «Hay N que se pueden usar», «¿Cuántos se dañaron?» with − and + (1 to the
   usable count) and no switch; sending it shows «Gracias por avisar» and the
   damage appears in the admin web's Fallas abiertas. With 0 usable it says
   «No hay ninguno que se pueda usar: ya están todos reportados.». Check on
   the iPhone, the iPad and the Android emulator. Older app builds keep
   working: `items` and `kind` still list only Reformer, Cadillac and Mat.
9. Check Equipos at 1440 px and 420 px (stacked unit rows at 420), then drop
   the copy.

## Test 162: Movimientos de insumos names who recorded each one and shows the Restocks (FIX-068)

Walkthrough finding 102: the Withdrawals history did not say who took the
units, and Restocks showed nowhere but in the stock. AW31 is now
**Movimientos de insumos**. No migration; the API change is additive:
`GET /api/v1/administrator/withdrawals` takes `kind` (`withdrawal`, the
default older admin builds get, `restock` or `all`) and every row carries
`kind` and `recordedByName`.

1. Use a copy of the fixtures (`createdb -T pilates_golden
   pilates_fix068_dev`), and run the API and the admin web on your own ports
   (surface-verification skill).
2. Log in as Paola, open **Insumos** (Sucursal Centro), **+ Nuevo insumo**
   «Toallas» with 20 and threshold 5. **Registrar retiro** 16 Toallas
   (Expected: **Stock bajo**), then log in as Carolina (Coordinación) in a
   private window and **Registrar reposición** 20 Toallas (24 now).
3. As Paola, **Ver historial de movimientos** (or the **Movimientos** view
   beside **Stock**). Expected: the title «Movimientos de insumos», filters **Insumo** and **Movimiento** (Todos,
   Retiros, Reposiciones), and two rows newest first: Toallas · Reposición ·
   20 · Carolina Rivas, then Toallas · Retiro · 16 · Paola Mendoza, with
   «2 movimientos en <mes>.», «Mostrando 1–2 de 2 movimientos» and
   **Consumo del mes** «Toallas: 16 unid.».
4. **Movimiento › Reposiciones**. Expected: only Carolina's row, «1
   reposición en <mes>.», `kind=restock` in the address; Consumo del mes
   unchanged. **Retiros** shows only Paola's; choosing **Insumo › Toallas**
   too keeps both filters in the address.
5. Step back a month without movements. Expected: «Sin retiros en este
   rango.» under Retiros, «Sin movimientos en este rango.» under Todos.
6. Check at 1440 px and 420 px (at 420 each movement is a card with
   Movimiento, Cantidad, Registró and Fecha labelled), then drop the copy.

## Test 163: eliminate an Expense, and the row's «Editar» (FIX-069)

Walkthrough finding 104: the owner wants to «eliminar» an Expense without it
ever leaving the database, and the Gastos row did not look clickable.
Migration `20261118043255_expense_void` adds `voided_at`,
`voided_by_account_id`, and `void_reason` to `back_office.expenses`.

1. Use a copy of the fixtures, run the API and the admin web on your own
   ports (surface-verification skill), and log in as Paola. In **Dinero ›
   Gastos** record «Luz» Bs 350,00 dated yesterday. Expected: the row shows
   **Editar** with a pencil on its right; the pointer turns into a hand over
   the row, and Tab reaches the category name and **Editar**. Enter on
   **Editar** opens «Editar gasto».
2. In «Editar gasto» press **Eliminar gasto** (under **Guardar**).
   Expected: «¿Eliminar este gasto?», «Deja de contar en los totales y en
   Informes › Dinero. Sigue en la lista de Gastos, marcado como eliminado,
   con quién y cuándo, y ya no se puede editar.», an optional **Motivo
   (opcional)**, **Volver** and **Eliminar**. **Volver** changes nothing.
3. Write «Cargado dos veces» and press **Eliminar**. Expected: the panel
   closes with «Eliminamos el gasto de Bs 350,00 en Luz.»; the row stays,
   muted, with the pill **Eliminado**, the amount struck through, the line
   «Eliminado por Paola Mendoza · dd/mm/aaaa · hh:mm · Cargado dos veces»,
   no **Editar**, and clicking it opens nothing. Without a reason the line
   ends at the time. An audit record `expense.voided` keeps the amount and
   the reason.
4. **Informes › Dinero** for that month and Branch (and Todas las
   sucursales). Expected: Gastos, Neto, Gastos por categoría, and Totales
   por mes leave the eliminated Expense out; **Finanzas** does not count it
   in that category's actual cost.
6. **Editar categorías.** A category only eliminated Expenses use is no
   longer «En uso» and can be deleted; the eliminated rows keep its name.
5. At 420 px the active card ends with **Editar**, and the eliminated card
   shows the pill and the who-and-when line right-aligned like the other
   values; the confirmation fits the screen.

## Test 164: Sueldos you can check before paying (FIX-070)

Walkthrough finding 105: Dinero › Sueldos showed a full-width «Aprobar» that
approved on one click, offered it in a month still open (409
`pay_statement_month_open`), and listed 54 identical «Mínimo no alcanzado»
rows. The owner chose design option A (follow-ups 273 and 274). No
migration: each new line stores its own detail, and the statement gains
`approvableOn` (additive).

1. Use a copy of the database (surface-verification skill) and run the API
   and the admin web on your own ports. Log in as Paola and open **Dinero ›
   Sueldos** on the current month.
2. **The month is open.** Expected (FIX-084, Test 178): one line
   «Noviembre cierra el 30. Para pagarle antes a una instructora, elige
   «Otro período».». No card offers **Aprobar**; each shows a grey «Se
   aprueba desde el 1 de diciembre» (a Trainer) or «… el 8 de diciembre»
   with «Su bono espera las renovaciones» (the Coordinator). `GET /api/v1/administrator/pay-statements` returns
   `approvableOn` for each.
3. **Otro período.** Expected: a range from the 1st to yesterday, still
   showing the month draft (it touches the range) until **Volver a
   calcular**, which replaces it with the range's own draft; a Trainer with
   work in it then shows **Aprobar Bs …**; the Coordinator is not listed.
4. **Concepts.** Each card lists, in this order and only when present,
   «Clases dictadas», «Canceladas por mínimo», «Comisiones de primer plan»,
   «Base mensual», «Clientas nuevas», «Bono de renovación», each with its
   rate in brackets («(54 × Bs 25,00)», «(2)», «(4 × Bs 50,00 · 1 × Bs
   80,00)») and subtotal; the total sits large at the top (FIX-084). **Ver
   las N líneas** opens every line under them, in a box that scrolls: «lun 2
   nov · 07:00 · Sopocachi · Reformer» for a class cancelled for the minimum,
   «… · Reformer · 1 alumna» for a class (never «1 alumnas»), «Lucía Mendoza
   · Paquete de 8 clases · 10 % de Bs 480» for a commission, «Camila Rojas ·
   Mensual 8 clases · 30 días» for a new Client of the Coordinator. **Ocultar
   las líneas** folds it. A statement approved before FIX-070 shows its old
   lines («Mínimo no alcanzado») grouped the same way.
5. **Approve.** **Aprobar Bs …** (since FIX-084 the card's solid button) opens
   «¿Aprobar Bs 1.534,90 a Daniela Ortiz del 01/11/2026 al 17/11/2026?» with
   the period, the number of lines and «Pago de sueldo con fecha de hoy».
   **Volver** approves nothing; **Aprobar Bs 1.534,90** approves once and
   says «Aprobamos Bs 1.534,90 a Daniela Ortiz. Quedó en Pagados; ahí puedes
   subir el comprobante.» The card reads «Aprobado». If the API still
   refuses with 409 the dialog explains it instead of «No pudimos aprobar
   el pago.».
6. **Volver a calcular.** It shows it is busy, then «Recalculamos noviembre
   de 2026 a las hh:mm. Ningún sueldo cambió.» or «Cambió 1 sueldo: Paula
   Vargas pasó de Bs 3.780,00 a Bs 3.830,00.».
7. Check at 1440 px and 420 px (at 420 the rate sits under the concept and
   the header wraps; nothing scrolls sideways), then drop the copy.

## Test 166: the staff payout QR and its expiry (FIX-072)

Walkthrough finding 106: each member of the team uploads the QR of her bank;
Administration pays by it (since 2026-11-28 there is no last valid day, and
Administration reports a problem instead, Test 213 H). Design option A (follow-ups 275 and 276). The migration
`20261118120000_staff_payout_qrs` adds `back_office.staff_payout_qrs` and the
`payout_qr` upload purpose; nothing existing changes.

1. Use a copy of the fixtures (`createdb -T pilates_golden
   pilates_fix072_dev`, then `prisma migrate deploy`), and run the API, the
   **worker** (uploads stay processing without it), the admin web and Staff
   Metro on your own ports (surface-verification skill).
2. **Staff app, Perfil.** Log in as Emma (Test 12). Expected: «Tus pagos»
   (Paola: «Administración») has **Tu QR de cobro** with «Sin subir» at the
   right (Test 209). Every role
   has the row (try Camila and Carolina too).
3. Open it. Expected: «Mi QR de cobro», the note «Administración lo usa para
   pagarte tu sueldo. Si tu QR tiene algún problema, te avisaremos para que
   subas uno nuevo.», the dashed box «Todavía no subiste tu QR de cobro» /
   «Toca aquí para elegir la imagen del QR de tu banco desde tu galería.»
   and **Subir mi QR** (E-M10). Since the owner's change of 2026-11-28
   (Test 213 H) there is no «Tomar foto» and no «¿Hasta cuándo vale?».
4. Tap the dashed box (or **Subir mi QR**): the gallery opens at once. Pick
   any QR image (JPG, PNG or WebP up to 10 MB). Expected: «Subiendo tu QR»
   with the picture and its percentage, **Subir mi QR** off with «Espera a
   que termine de subir» (E-M11); then «Guardamos tu QR.», the QR whole in a
   white card, ✓ «Subido el …» (the upload day) and **Cambiar QR** (E-M09);
   tapping the QR opens it full screen. Back in Perfil the row shows nothing
   at the right, only the chevron.
5. **Cambiar QR** opens the gallery too. Expected: the new QR;
   `back_office.staff_payout_qrs` keeps the old row with `replaced_at` set
   and one row with `replaced_at` null (its `valid_until` null); the audit
   record `staff_member.payout_qr_changed` names the QR.
6. **Admin web, Pagados › Registrar pago.** Log in as Paola, open Dinero ›
   Sueldos › Pagados › **Registrar pago** and choose Emma. Expected: under
   Empleado, her QR (190 px, whole) with **Ampliar** (full screen on a light
   background with **Guardar QR**), **Guardar QR** (downloads
   `qr-cobro-emma-vargas.jpg`), «QR de cobro de Emma Vargas» and the link
   **Avisar que el QR tiene un problema**; no «Vale hasta» anywhere. Choose
   someone without a QR. Expected: «Sin QR de cobro» / «Camila todavía no
   subió su QR de cobro. Pídele que lo suba en la app, en Perfil › Mi QR de
   cobro.». Save the payment with a receipt as before (Test 95): Emma sees
   it in «Mis pagos».
7. **A reported problem.** Choose Emma again and tap **Avisar que el QR
   tiene un problema**. Expected (RW-sueldos-qr-avisar): «Avisar a Emma que
   su QR tiene un problema», «¿Qué problema tiene? · Opcional» with «Ej.: no
   se puede leer, la cuenta ya no existe.» and the counter «N / 140», the
   note «Le llega una notificación y lo ve en Mi QR de cobro. Hasta que suba
   uno nuevo, no mostramos este QR.», **Avisar a Emma** and **Cancelar**.
   Type a reason and send. Expected: the QR is gone, replaced by «Le avisaste
   que su QR tiene un problema» / «Se lo avisaste a Emma el …: «…» No
   mostramos este QR hasta que suba uno nuevo; cuando lo suba, aparece
   aquí.»; `GET /api/v1/administrator/payout-qrs/<id>/image` answers 409
   `payout_qr_problem_reported`; the audit record
   `staff_member.payout_qr_problem_reported` holds the reason.
8. **Emma hears it.** With the worker running: one push and inbox entry «Tu
   QR de cobro tiene un problema» / «Administración avisó: «…» Sube uno nuevo
   para que puedan pagarte.» (without a reason: «Administración avisó que tu
   QR de cobro tiene un problema. Sube uno nuevo para que puedan
   pagarte.»); tapping it opens «Mi QR de cobro» with «Tu QR tiene un
   problema», the QR dimmed with «Administración no lo está usando» and
   **Subir un QR nuevo** (E-M08). Perfil's row says «Tiene un problema».
   Uploading a new QR ends the problem: the web shows the new one again.
9. **API.** `GET /api/v1/staff-members/current/payout-qr` (any Staff Role)
   answers `{ payoutQr: null }` or the QR with `uploadedAt` and `problem`
   (and, for 1.3.0 builds, `validUntil` and `standing`, «expired» while a
   problem is reported); `PUT` takes `{ imageAssetId }` (a 1.3.0 build's
   `validUntil` is still accepted); `POST
   /api/v1/administrator/staff-members/{id}/payout-qr/problem` with an
   optional `reason` (over 140 answers 400
   `payout_qr_problem_reason_invalid`) is the Administrator's only (the
   Coordinator gets 403), and `imageUrl` is null while a problem stands.
10. **Sueldos › Personal.** In a period that can be approved (Rango up to
    yesterday, or a closed month), press **Aprobar Bs …** on Emma's card.
    Expected: the confirmation, wider, with her QR (or «Sin QR de cobro», or
    «Le avisaste que su QR tiene un problema») on the left at 1440 and above
    the details at 420. Approve. Expected: «Aprobamos Bs … a Emma Vargas.
    Quedó en Pagados. ¿Ya le transferiste? Sube el comprobante y Emma lo verá
    en su app.» and **Subir comprobante**, which opens Pagados on Emma, where
    the row's panel takes the receipt (Test 95).
11. Check the admin web at 1440 px and 420 px and the Staff app on the
    iPhone 16 Pro, the iPad and the Android emulator, then drop the copy.

## Test 167: Informes recommendations and figures that add up (FIX-073)

Walkthrough finding 107. The API changes are additive (`clientId`,
`clientName`, `trainerName`, `weekday` on each recommendation;
`minimumCancellations` on the month KPIs). Steps 8 to 10 need the migration
`20261118120000_cancelled_session_facts` (the owner approved option A on
2026-11-18): the table `studio.cancelled_session_facts` keeps every class the
worker cancelled for low demand (`minimum_not_met` or `zero_bookings`) with
the Bookings it held, written by the same recompute as the session facts.

1. Use a copy of the fixtures (`createdb -T pilates_golden
   pilates_fix073_dev`; the fixtures' November classes have ended, so the
   month has taught classes) and run the API and the admin web on your own
   ports (surface-verification skill). Log in as Paola and open **Informes ›
   El mes**.
2. **Recalcular.** Under «Recomendaciones del mes», press **Recalcular**.
   Expected: the facts and the findings are recomputed (`POST
   /api/v1/administrator/recommendations/recompute` now refreshes the studio
   facts first), the tiles, «Informe del mes» and the list read again. A
   failure says «No pudimos recalcular las recomendaciones.». Carolina
   (read only) has no «Recalcular». The worker's daily studio run also
   recomputes the current month's recommendations (and the previous month's
   until it is final), so the list no longer waits for a recompute by hand.
3. **Who each one is about.** An inactive Client's card starts with her name
   as a link («Valeria Quiroga»); it opens Clientes with her file. A weak
   schedule starts with «Daniela Ortiz · martes». The sentence follows:
   «Contacta a la clienta: tiene un plan vigente y no reservó este mes.» or
   «Revisa el horario del martes: promedia 0 alumnas en 6 clases.».
4. **Resolved.** Book a class for a listed Client and press **Recalcular**.
   Expected: her card reads «Resuelta». If she cancels and you recalculate
   again, it reads «Nueva». A discarded card stays «Descartada».
5. **Informe del mes.** With 3 inactive Clients and 3 weak schedules it
   reads «Hay 6 recomendaciones para revisar. Estas son las principales,
   cada una con el dato que la sostiene.», then «Contacta a las 3 clientas
   que no reservaron este mes.» with «Porque: Tienen un plan vigente y no
   reservaron ninguna clase este mes.» and «Revisa el horario del martes.»
   with «Porque: Promedia 0 alumnas en 3 clases.» (three actions at most).
   One held class reads «se dictó 1 clase»; one active Client «Había 1
   clienta activa.».
6. **Dinero with one Branch.** Choose «Centro» in Sucursal. Expected: under
   «Ingreso devengado», «Todo el estudio, no solo Centro: no se separa por
   sucursal.» With «Todas las sucursales» the line is absent.
7. **Finanzas without a budget.** On a month with no budget, «Punto de
   equilibrio» reads «—» and «Carga tu presupuesto para calcularlo». After
   «Cargar presupuesto de apertura» it shows the amount again.
8. **Minimum cancellations in the facts.** Let the worker cancel a class for
   the minimum (or use a database where it did), then press **Recalcular**.
   Expected: one live row per such class in `studio.cancelled_session_facts`
   (cause and `bookings_held`, the window-close snapshot or the Bookings the
   cancellation released); a class cancelled by hand («Sin reemplazo»,
   «Cambio de horario») is not there, and a class that is reopened leaves it.
9. **Weak schedule.** A Trainer and weekday with at least three classes,
   taught or cancelled for the minimum, averaging below 3 Bookings reads
   «Revisa el horario del martes: de 15 clases, 14 se cancelaron por mínimo;
   promedia 0,1 alumnas.» (one cancellation: «1 se canceló»). Without
   cancellations the sentence stays «… promedia N alumnas en N clases.».
10. **Pregunta sobre el mes.** «¿Por qué hubo tantas clases canceladas?»
    answers «Se cancelaron 54 clases por no llegar al mínimo de reservas, y
    se dictaron 35.»; a month without them «Ninguna clase se canceló por no
    llegar al mínimo de reservas.». The refusal now reads «… Pregunta por la
    ocupación, las clientas activas o las clases canceladas.». «Informe del
    mes» adds «Se cancelaron N clases por no llegar al mínimo de reservas.»
    when there were any. `GET administrator/reports/kpis` returns
    `minimumCancellations` (a count, also for the Coordinator).
11. Check at 1440 px and 420 px, then drop the copy.

## Test 168: a Client whose classes the studio cancelled is not inactive (FIX-074)

Walkthrough finding 108. No migration; no API change. A Client's month now
counts, besides her live Bookings, the Bookings the studio released by
cancelling the class (cause `session_cancelled`: minimum not met, a
cancellation by the studio, a paused series). Only the inactive-client
recommendation reads that count.

1. Use a database where the worker cancelled a class for the minimum with a
   Client booked in it (the walkthrough database has Lucía Fernández and
   Elena Prueba), and a Client with a Plan who booked nothing this month.
2. Open **Informes › El mes** and press **Recalcular**. Expected: no
   «Contacta a la clienta: tiene un plan vigente y no reservó este mes.» card
   for the Client whose Bookings the studio cancelled (an earlier card for
   her reads «Resuelta»); the Client who booked nothing keeps hers.
3. A Booking she cancelled herself still does not count: a Client whose only
   Booking she cancelled keeps the card.


## Test 169: «Reportar una falla» says which unit and what is missing (FIX-076)

Walkthrough finding 110, option A of follow-ups 278/279. Staff app only; no
migration, no API change.

1. Log in to the staff app as a Trainer (Daniela Ortiz, `daniela@example.com`)
   and open **Agenda › a class › Reportar una falla de equipo** at a Branch with a
   single Reformer (Achumani in the walkthrough database). Expected: under
   the chips, the label «NÚMERO DEL EQUIPO» and one small tile «N.º 1»
   already selected (with «fuera de servicio» under it if it is), the line
   «Es el único de esta sucursal.», and above the disabled **Enviar
   reporte** «Para enviarlo, cuenta qué pasó.».
2. Type in **¿Qué pasó?**. Expected: the line goes away and the button is
   enabled; sending reports that unit.
3. At a Branch with several units of a type, open the screen again.
   Expected: no tile selected and «Para enviarlo, elige el número y cuenta
   qué pasó.»; after typing, «Para enviarlo, elige el número del Reformer.»;
   after choosing a tile the line goes away.
4. Choose a quantity type (Balones). Expected: the stepper card as before,
   and «Para enviarlo, cuenta qué pasó.» above the button; when none is
   usable, «No hay ninguno que se pueda usar.».

## Test 171: every staff payment carries its receipt (FIX-078)

Walkthrough finding 112. No migration. The API refuses a Salary Payment
without the photo of its transfer: `POST administrator/salary-payments`
without `receiptImageAssetId`, `POST administrator/pay-statements/{id}/approve`
without `{ "receiptImageAssetId": … }` (the body is new), and
`PUT administrator/salary-payments/{id}` on a payment that has none unless the
call attaches one all answer 400 `salary_receipt_required`. A correction of a
payment that already has a receipt keeps it without sending it again. Payments
recorded before (Daniela's Bs 1.534,90 of 18/11) are kept as they are.

1. Sign in to the admin web as the Administrator (`ana@example.com`).
2. **Registrar pago.** Open **Dinero › Sueldos › Pagados** and press
   **Registrar pago**. Expected: «Comprobante» is marked «Obligatorio», the
   hint reads «Sin comprobante no se puede guardar el pago. JPG, PNG o WebP,
   hasta 10 MB.», and **Guardar** stays grey even with Empleado, Monto and
   Fecha filled. Upload a photo: «Comprobante adjunto», the hint becomes «La
   entrenadora lo ve en su app.» and **Guardar** records the payment.
3. **Aprobar.** In **Sueldos › Personal**, press **Aprobar Bs …** on a
   statement that can be paid. Expected: under the details, the same
   «Comprobante» field with «Sin comprobante no se puede aprobar el pago. JPG,
   PNG o WebP, hasta 10 MB.»; **Aprobar Bs …** stays grey until the photo is
   uploaded. After approving, the notice reads «Aprobamos Bs … a … con su
   comprobante. Quedó en Pagados y … lo verá en su app.», with no «Subir
   comprobante» button, and the payment in Pagados shows **Ver**.
4. **A payment without a receipt.** In Pagados, a payment recorded before
   (Daniela's Bs 1.534,90 of 18/11) shows **Adjuntar** in the Comprobante
   column. Press it: «Editar pago» opens with **Guardar** grey until a photo is
   uploaded; saving attaches it, the row shows **Ver**, and the staff app's
   «Mis pagos › Pagos recibidos» shows the receipt instead of «sin
   comprobante».
5. **API.** With the Administrator's token, `POST
   /api/v1/administrator/salary-payments` with only `staffMemberId`,
   `amountCentavos` and `paidOn` answers 400 with code
   `salary_receipt_required`, and no payment is recorded.
6. Check at 1440 px and 420 px.

## Test 172: a calm «Para contactar» in the Staff app (FIX-079)

Walkthrough finding 113, proposal A of the «Para contactar» canvas. No
migration; no API change. Log in to the Staff app as the Coordinator
(`paula@example.com` on the walkthrough database, `carolina.rivas@example.com`
on the fixtures) and open **Para contactar**.

1. **One quiet list.** Under the title and «Clientas nuevas que conviene
   escribir. Salen solas de la lista cuando reservan.» comes «N clientas»
   and one Lino group with a row per Client: her photo or her initials on a
   neutral (not pink) circle, her name, her reasons as one line («7 días sin
   reservar · menos de 2 clases a los 15 días») and her start («Empezó el 2
   de noviembre»). No pink chips, no tinted cards, no coloured links.
2. **Order.** Clients with more reasons come first, then whoever started
   earliest, then by name.
3. **Phone.** A Client whose phone works has a ringed WhatsApp icon on her
   row; it opens WhatsApp to her number. A short phone reads «Celular
   incompleto · empezó el …» and no phone «Sin teléfono · empezó el …», with
   no WhatsApp icon.
4. **Sheet.** Tapping a row opens a sheet: her name, her phone with its flag
   (or what is wrong with it) and start, «Por qué está aquí» with each
   reason, then **Escribir por WhatsApp**, **Marcar contactada** and
   **Volver**. Without a usable phone the sheet says «Su celular está
   incompleto (7000004), así que no se puede abrir WhatsApp. Háblale en el
   estudio o revisa su ficha.» (or «No tiene teléfono registrado, …») and
   the main button is **Abrir su ficha**, which opens her file in
   **Clientes** (back returns to the search).
5. **Marcar contactada.** The sheet closes, the toast «Rocío, contactada ·
   Sale de la lista y queda registrado a tu nombre» shows, her row leaves
   and the count drops. If the request fails the sheet stays open with «No
   pudimos marcar a … Inténtalo de nuevo.» (before, a failed request showed
   the success toast).
6. **Empty.** With nobody left it reads «Nadie para contactar» with
   **Buscar una clienta**, as before.
7. Check on the iPhone 16 Pro, then the iPad and the Android emulator.

## Test 173: phones, «Ver la app como…», and copy from walkthrough findings 114, 115, 117 (FIX-080)

No migration; no API change.

1. Admin web, **Clientas › Para contactar** (`/clientas/para-contactar`), with
   a Client in the list whose stored phone fits no mobile (Sofía, «7000004»).
   Expected: her **Teléfono** reads «Celular incompleto» (amber), not the
   digits, and **Abrir WhatsApp** is a disabled button whose tooltip says
   «Celular incompleto». A Client without a phone reads «Sin teléfono» with
   the tooltip «Sin teléfono»; a complete phone keeps its flag and its
   `wa.me` link.
2. **Clientas › Todas**: a Client with no phone stored (Mariana) reads «Sin
   teléfono» (muted) in the list and in her file; an unusable one (Sofía)
   still reads «Celular incompleto».
3. Staff app, as an Administrator, **Perfil › Ver la app como…**, pick a
   Staff Member. Expected: every screen starts right under the «Viendo como …»
   banner, with no blank band between them (the status bar counts once), on
   iPhone, iPad, and Android.
4. While viewing, **Perfil**: no **Cambiar foto** / **Quitar foto**, **Cambiar
   contraseña**, **Envíanos tu opinión**, or **Cerrar sesión**; the note under
   her name reads «Mientras ves la app como <nombre>, su foto, su contraseña,
   sus comentarios y su sesión son solo suyos.», and the last row **Dejar de
   ver como <nombre>** ends the viewing like the banner's **Salir** («Dejaste
   de ver la app como …» on Pagos pendientes), without logging out.
5. Staff app, a Client file with a next Plan already paid (Lucía): instead of
   **Registrar pago**, «Su próximo plan ya está pagado (<plan>, desde el
   <día>). Podrás registrar otro pago cuando empiece.»
6. A pending Client's ⋯ sheet: **Cancelar invitación** reads «Libera el
   correo y anula la cuenta pendiente».

## Test 174: each Role reads in the person's gender (FIX-081)

Walkthrough finding 118. Migration `20261118161542_staff_gender` adds
`booking.staff_members.gender` (`female` or `male`, default `female`), so every
existing member keeps the feminine labels. One helper,
`staffRoleLabel(role, gender)` in `@pilates/api-contracts`, names a Role
everywhere: Entrenadora/Entrenador, Coordinadora/Coordinador,
Administradora/Administrador, Asistente, Nutricionista. By the owner's choice
(2026-11-18) eyebrows and the account cell show the person's Role, not the
area («Coordinadora · Achumani», not «Coordinación · Achumani»). Texts about
the team as an area («Administración lo revisa…», «Para Administración y
Coordinación») do not change.

1. Sign in to the admin web as the Administrator (Ana Méndez). Under your
   name the account cell reads «Administradora».
2. **Personal.** Open **Estudio › Personal**. Expected: Paula Vargas reads
   «Coordinadora», Daniela Ortiz «Entrenadora», Ana Méndez «Administradora».
   The **Rol** filter lists Entrenadora, Asistente, Administradora,
   Nutricionista, Coordinadora.
3. **Nuevo miembro.** Press **Nuevo miembro**. Expected: a «Género» field
   with Femenino and Masculino, neither chosen, and **Guardar** says «Elige el
   género.» until one is. Choose **Masculino**: the Role chips read
   Entrenador, Asistente, Administrador, Nutricionista, Coordinador. Invite a
   male Coordinator; his row reads «Coordinador».
4. **Editar.** Open Daniela Ortiz and switch «Género» to Masculino: the chip
   reads «Entrenador». Save: the row reads «Entrenador». Switch back to
   Femenino and save. Only `PUT …/contact` is sent, with `gender`.
5. **Staff app.** Sign in as the male Coordinator (or switch Paula to
   Masculino). Expected: Horario's eyebrow reads «COORDINADOR · …», Perfil's
   «Rol» reads «Coordinador». As the Administrator, «Ver la app como…» lists
   each member as «Entrenador · Centro» or «Entrenadora · Centro», and the
   banner while acting reads «Entrenador · Quedan 29 min» for a man.
6. **Class detail.** For a class led by a man, the trainer row reads
   «Entrenador» in the client app's class detail and in the Assistant's S08.
7. **Comentarios.** A comment sent by a male Trainer shows «Rol Entrenador».
8. **API.** `POST /api/v1/administrator/staff-members` without `gender`
   creates a `female` member; `gender: "x"` answers 400. `PUT
   …/staff-members/{id}/contact` without `gender` keeps it; with it, it
   changes and the audit `staff_member.contact_changed` records
   `previousGender` and `gender`.
9. Check at 1440 px and 420 px.

## Test 175: PDF invoices on the phones (FIX-049)

**Needs a build made after FIX-049.** The Staff app's file picker
(`expo-document-picker`) and the Client app's Descargas module
(`apps/client-mobile/modules/emma-downloads`) are native. An older build
still uploads photos and says «Para subir un PDF, actualiza la app. Mientras
tanto puedes subir una foto.», and on Android still saves through the folder
picker («Factura guardada»).

A. **Staff app, Elegir un PDF.** As Camila (Assistant) or Ana: **Clientes ›
   Facturas por subir** (Paola: **Pagos**, the Mosaico row) → a payment waiting for
   its invoice → **Subir factura** → **Elegir un PDF**. iOS opens Archivos,
   Android the system file picker, both showing PDFs only. Pick a PDF under
   10 MB: «Factura subida», the file card shows the PDF's own name (a name
   without `.pdf` gets it added) and its first-page thumbnail (Test 144).
   **Reemplazar** › **Elegir un PDF** swaps it. To put a PDF on a Simulator,
   drag it onto the window (it lands in Archivos); on the emulator,
   `adb push factura.pdf /sdcard/Download/`.
B. **Refused before sending.** A PDF over 10 MB: «Este archivo no sirve. Sube
   un PDF, JPG o PNG de hasta 10 MB.» and nothing reaches the API (no
   `system.image_assets` row). Leaving the picker changes nothing.
C. **Client app, Android.** As Mariana: **Perfil › Facturas** → a ready
   invoice → **Descargar**. No folder picker opens; the toast says «Guardada
   en Descargas» and the file is in **Files › Downloads** under its name (a
   second download of the same name gets Android's « (1)» suffix). Android 9
   and older still open the folder picker. On iPhone and iPad **Descargar**
   still opens the share sheet.

## Test 176: a calmer Inicio, Reservar, frozen class, Invita and Mi plan in the Client app (FIX-082)

The owner's picks from the 2026-11-18 design audit: Inicio option A,
Reservar option A, option B for a class on a frozen day, and from round 2
Invita a una amiga option A and Mi plan option A, plus small fixes to Elige
tu plan, Notificaciones and the icon discs. One accent per
screen, no tinted disc behind an icon, a pill only for an exception. JavaScript
only: a Metro reload is enough, no new build. Use a copy of the walkthrough
database as Carla (Trimestral 24 clases, a weekly cap of 3, and a freeze
from Friday 20 to Sunday 22 November), on the iPhone 16 Pro, the iPad and
Android.

A. **Inicio.** The promotion leads, with no «Novedades del estudio» label
   and its headline in Lora 20; dots under it with two or more. Under it the
   solid **Reservar una clase** button, the only strong element; it opens
   the Reservar tab. Then the plan as a light Lino row with a «›»:
   «Trimestral 24 clases · **25 restantes**» over «Esta semana te quedan 3 ·
   24 del plan + 1 de regalo · vence el 8 de febrero». Tap anywhere on the
   row: **Mi plan** opens. There is no **Mi plan** pill, no **Activo** pill,
   and no Rosa profundo card; near the end **Por vencer** shows in amber
   text on the row. «Accesos rápidos» keeps **Evaluación nutricional** and
   **Invita a una amiga** with plain grey icons. A plan without a weekly
   cap leaves the week out; a used-up week reads «Ya usaste tus clases de
   esta semana». On the iPad the button and the row line up with the
   promotion at the left, 720 pt wide. Without a plan, a payment in review
   or a Guest Pass, Inicio keeps its Rosa profundo card (also at the left),
   and a Guest Pass shows no extra **Reservar una clase** button. Since the
   2026-11-19 picks (Test 186), a booked class's «TU PRÓXIMA CLASE» block
   leads before the promotion (the button then reads **Reservar otra
   clase**), and a payment in review or rejected or a coming Freeze sits in a
   Palo de rosa block at the top.
B. **Reservar.** One quiet notice above the days, «Te quedan 3 clases esta
   semana» («Ya usaste tus clases de esta semana» at 0; a day in a later
   week says «Esa semana te quedan N clases»), and no repeat under each
   class. A day without classes keeps the week's last count, so the strip
   does not jump. The chosen day is the only filled Palo de rosa; the
   Class Types are tabs with a Palo de rosa underline; «Otra» (a booking
   window over seven days) is a plain Lino day. The classes share one Lino
   card split by hairlines, the seats in grey («8 cupos», **Lleno**) and in
   amber only when two or fewer are left («Quedan 2 cupos»). No seat pill, no
   chevron.
C. **A class on a frozen day.** Since C1 (Test 186 C) Reservar shows the
   frozen-day card instead of classes on **vie 20**, so this detail is reached
   only when the Freeze is approved while she is already on a class of that
   day (open the class first, then have the Freeze approved on the admin
   web): the block is a Crema card (day, «HH:MM · class», minutes)
   instead of the Palo de rosa one; the table's Lugares reads «N de M
   libres» and has no «Cancelas gratis hasta» row, and there is no «Te
   quedan N clases esta semana». At the bottom, «Tu plan está congelado del
   vie 20 al dom 22 de noviembre.» in bold, «Podrás reservar desde el lunes
   23 de noviembre.», the grey button **No disponible durante el
   congelamiento**, and **Elegir otro día**, which goes back to the list. A
   class on Thursday 19 books as usual.
D. **Invita a una amiga.** **Perfil › Invita a una amiga**: one Lino card
   with «TU CÓDIGO», `CARLA` in large Lora and a 44 pt outlined copy icon
   (VoiceOver «Copiar código»; the toast «Código copiado»), the solid
   **Compartir tu código** right under it, and **Editar código** centred
   below. No Rosa profundo block, no second share button. «Cómo funciona»
   is three plain lines and «Una amiga por mes…»; «Tus invitadas» with none
   is one line of plain text.
E. **Mi plan.** Tap Inicio's plan row: a Lino card with «Trimestral 24
   clases» and a green «Activo» dot («Por vencer» amber, «Vencido» grey),
   «25 clases restantes» in large Lora, and one line «24 del plan + 1 de
   regalo (campaña) · vence el 8 de febrero»; no loose «Clases extra» line
   and no bar. Right under it the solid **Renovar mi plan** with «Renueva
   antes del … y mantienes tu 15 % de descuento.» (without a founder
   deadline, «Eliges cuándo empieza el nuevo: entre el … y el …»). The
   freeze is one row, «Congelado del vie 20 al dom 22 de noviembre» over
   «Aprobado · esos días no puedes reservar» with «›»; a tap opens its days,
   the new end and the note. Then **Detalles** (Empezó, Vence). The end is
   said nowhere else: no «Tu plan vence el …» notice, no **Renovar mi plan**
   row with a pink disc.
F. **Elige tu plan.** From **Renovar mi plan**: a Palo de rosa block on top,
   «RENUEVA TU PLAN» («· 15 % MENOS» with the offer), «Trimestral 24
   clases», «90 días · hasta 3 por semana», the price with the struck
   original, and the Crema **Renovar este plan**, which opens the plan's
   detail (C3, Test 186 D). The rest sit under «Otros planes», each reading
   «Válido por N días» (a capped one «Válido por 90 días · hasta 3 por
   semana»); none says «Válida». A Client whose plan expired sees the same
   block from **Comprar un plan**. A first purchase, or a plan no longer
   sold, shows only the list. The offer banner moves below the list when the
   block shows.
G. **Notificaciones.** An old notice stored as «Tu plan está congelado hasta
   el 2026-11-15.» reads «… hasta el 15 de noviembre.»; a hairline splits
   the notices of «Nuevas · N» (was «Sin leer» until C2) and of
   «Anteriores».
H. **No discs behind icons.** **Perfil**'s rows, **Mis facturas** (its rows
   and «Aún no tienes facturas»), and the class detail's «La clase» rows draw
   their icon alone, in grey. The Staff app keeps its rows for now.

## Test 177: a calmer Staff app (FIX-083)

The 2026-11-18 design audit's picks for the Staff app
(`DECISIONES-DISENO-2026-11-18.md`, «App del equipo»): Notificaciones A,
Ficha A, Cerrar caja A + C, Horario A. JavaScript only: no migration, no API
change, no new build. Every screen keeps one accent (the solid button or the
unread dot), no tinted discs behind icons, and pills only for exceptions.
Use the walkthrough database (`emma_vacia`, password «Password»): `ana@`
(Administrator), `camila@` (Assistant, Achumani), `daniela@` (Trainer).

A. **Notificaciones (pick A, grouped).** As Ana, Perfil → **Notificaciones**.
   One Lino list, no «Sin leer»/«Anteriores» headings and no pink rows.
   Notices of the same kind collapse into one row: «20 comentarios»,
   «9 comprobantes por revisar», «2 congelamientos por revisar», each with
   «N sin leer · » and the newest one's time, and a Palo de rosa dot while any
   is unread (a screen reader hears «…, N sin leer»; a lone unread notice
   «…, sin leer»). Tapping a
   group opens it in place (the chevron turns up) and lists each notice,
   indented; tapping one marks it read and opens its destination as before
   (a comprobante opens **Revisar pago**). A lone notice is its own row.
   **Marcar todo leído** sits at the end of the bar while anything is unread.
   As Daniela, «N clases canceladas» groups her cancellations the same way.
B. **Ficha de la clienta (pick A, clear card).** As Camila, **Clientes** →
   Lucía: her photo or initials, her name, «phone · email»; one Lino card
   with the plan name and «● Activo» («● Vencido» in grey once it ends), the
   classes she can book in Lora 40 over «clases disponibles» (the plan's
   classes plus any extra ones), «5 de 8 del plan · vence el 12 de octubre»
   («5 del plan + 2 extra · …» with extra classes), the extra classes' origin
   when there is one, and under a hairline «Próximo plan ya pagado: …» when
   one is queued. Then one solid **Reservar clase** (or **Registrar pago**
   when she cannot book but can buy), then plain rows without icons:
   **Reservas** (her next class on the right), **Historial de clases**, and
   **Registrar pago** when she can buy. With only extra classes left
   («0 del plan + 2 extra») **Reservar clase** is still offered, and the
   class she picks reads «Reservando para … · 2 clases disponibles» with
   **Reservar para …** enabled; an expired
   plan's leftovers read «clases sin usar», never «disponibles». The design's «Pagos» and
   «Evaluaciones» rows need Staff endpoints that do not exist yet (see the
   backlog). Since E4 (Test 187) the Plan is a Palo de rosa block: the plan
   name in small capitals with «Activa» or «Plan vencido», the classes in
   Lora 40, «5 de 8 del plan · vence el …», the extra classes' origin and
   «Próximo plan ya pagado: …»; a Freeze sits on its own Crema row with an
   Arcilla border («Congelado del … al …» over «Aprobado · no puede reservar
   esos días», or «Pidió congelar del … al …» over «Está por revisar»);
   **Reservar clase** and **Registrar pago** sit side by side on top, and
   the rows are **Reservas** and **Historial de clases**. As
   `carolina.rivas@example.com` (Coordinator, Test 5A fixtures) the top of
   the file is **Escribir por WhatsApp** and **Llamar** (or «No tiene
   teléfono registrado, así que no se puede escribirle ni llamarla. Háblale
   en el estudio.» / «Su celular está incompleto (…)…»), an «Último
   contacto» card («Todavía no hay contactos anotados.», «La contactaste el
   …» or «Contactada el …», plus «Está en Para contactar.» while she is on
   the list) with **Anotar contacto** while she is on **Para contactar**
   (after the tap, «La contactaste el …» and the link goes away), then an
   outlined **Reservar clase** and no **Registrar pago**. The API adds
   `ClientOverviewDto.contact` `{ onContactList, lastContactedAt,
   lastContactedByYou }` for the Coordinator and the Administrator only.
C. **Cerrar caja (picks A and C).** As Camila, **Caja**:
   1. On a day without cash Payments: one Lino card «Hoy no hubo pagos en
      efectivo» / «Puedes cerrar la caja en cero.», a solid **Cerrar caja sin
      efectivo** and a quiet **Sí hay efectivo en la caja**. The first asks
      «¿Cerrar la caja de hoy?» («Cerrarás la caja de Achumani en Bs 0,00. Un
      cierre no se puede deshacer.») and records a close of Bs 0,00. The
      second opens the count below.
   2. With cash Payments (sell a Plan in cash first, Test 11): «¿Cuánto
      efectivo hay en la caja?» over a large «Bs» field (its border turns
      Palo de rosa while typing), «Cuenta los billetes antes de mirar el total
      esperado.», then «Esperado según los pagos», «Ventas anuladas (efectivo
      en caja)» when any, and «Diferencia» («—», then «Cuadra» in green,
      «Falta Bs …» in red, «Sobra Bs …» in amber). «Nota (opcional)» appears
      only when the count differs. **Cerrar caja** says «Te pediremos
      confirmar: un cierre no se puede deshacer.» and opens the same sheet
      before recording. The design's link to the day's cash Payments is a
      plain line («N ventas en efectivo hoy en …»): the Staff app has no list
      of them yet.
   3. As Ana from **Pagos** → **Cerrar caja**, switch to a Branch without cash
      today: the same calm empty state.
D. **Horario (pick A, cancellations at the end).** As Camila (and as Ana),
   **Horario** on today: «1 clase hoy» (another day reads «Jueves 19 de
   noviembre · 6 clases»), one plain Lino card per class for every role: the
   start in Lora, «N de M lugares» or «M de M · lleno» in grey, «class ·
   Trainer» (no face, pick C), «50 min» (plus «· N en espera» when any). The
   cancelled classes fold into one line at the end, «3 canceladas por
   mínimo» with **Ver ▾**; it opens the dashed cancelled rows with their
   cause. Mixed causes read «3 canceladas». A day where every class was
   cancelled reads «Hoy todas las clases están canceladas» over the fold.
E. **Pagos (Ronda 2 pick A, one line a day).** As Ana with nothing to
   review: one small Lino card with a green check, «Todo al día» and «No hay
   pagos por confirmar» (no big disc, no «Ver el horario»). With pending
   payments the list shows there as before. «Accesos» is a plain list with no
   icon discs: **Facturas por subir** (count), **Cancelar una clase**,
   **Congelamientos**, **Cerrar caja**, each with ›.
F. **Buscar cliente (Ronda 2 pick A, new as a link).** As Camila (or the
   Coordinator), **Clientes**: no big «Nuevo cliente» button. Since Test 192
   the field sits in the band, there is no hint, and under the results the
   outlined **Crear clienta nueva** button opens **Nueva clienta** (it stays under «No pudimos
   buscar clientes.» when the search fails). No match still reads «No
   encontramos a nadie» with **Nuevo cliente** as the next step.
G. Check on the iPhone 16 Pro and the Android emulator.

## Test 178: calmer Horario, Inicio and Sueldos on the admin web (FIX-084)

The owner's picks from the 2026-11-18 design audit: Horario A (neutral blocks
with one dot), Inicio A (pendientes primero) and Sueldos B (one card per
person with Aprobar). Nothing changed in the API. Use a copy of the database
(surface-verification skill), run the API with the worker and the admin web
on your own ports, and log in as Paola. Check each step at 1440 px and at
420 px (the drawer opens from **Abrir menú**).

A. **Horario, standing classes.** **Horario** on a week with classes. Every
   class is a white block with a thin border: the class type, «07:00 –
   08:00», the trainer's full name on her own line (with her photo when she
   has one), then «4/10» or «Llena · 3 en espera» (a class shorter than an
   hour puts it on the time line, «16:00 – 16:45 · Llena · 3 en espera»). No pink fill, no amber
   border, nothing cut off at 1440 px.
B. **Short of Equipment.** Mark a Reformer as out of service (Test 82) so
   the week's 12-place Reformer classes have more places than working
   machines. Expected: a small amber dot before «Reformer Pilates» on each,
   and beside the week arrows one quiet line «N clases con más lugares que
   equipos · Revisar» (singular «1 clase …»); **Revisar** opens Estudio ›
   Equipos. Click a flagged class: its panel says «Faltan equipos: 11
   equipos Reformer funcionando para 12 lugares. Baja su capacidad o revisa
   Equipos.». At 420 px the day list's cards carry the same dot.
C. **Cancelled classes.** A class cancelled for the minimum stays in its
   place as a faint grey dashed outline: the class type, then «16:00 ·
   cancelada · mínimo» («cancelada · estudio», «serie en pausa»). Clicking it
   still opens «Clase cancelada» (Test 134).
D. **Inicio.** No brown «N pendientes» block. **Por resolver** is one white
   list: «1 sueldo por aprobar» first with the only solid **Revisar**, then
   transfers, freezes, clients to contact, comments and low stock with
   outline **Revisar**. With nothing waiting: «Todo al día: nada espera tu
   respuesta.». Below, two quiet cards: **Hoy** («2 clases · 1 reserva · 6 %
   ocupación» and each class, «18:00 Reformer Pilates · Daniela Ortiz (1 de
   8)», **Ver horario**) and **Cobrado hoy** («Bs 0», «Efectivo Bs 0 · QR Bs 0
   · ninguno por revisar», or «2 QR por revisar, aún no cuentan», **Ver
   pagos**). Carolina sees **Clientas** instead
   of Cobrado hoy and no Descartar.
E. **Recomendaciones.** In **Informes**, press **Recalcular** so the month
   has findings. Back on Inicio: one row per trainer, «Revisa el horario de
   Daniela Ortiz» with «6 días de la semana: lunes, martes, …», and one row
   for every client, «Contacta a 3 clientas con plan vigente que no
   reservaron» with their names. Resolved and discarded findings are not
   shown, at most three rows, and **Ver las N** (N the open findings) opens
   Informes (with nothing to show, «Ir a Informes»). **Descartar** on a
   trainer's row discards every weekday of hers at once; Informes then lists
   them as «Descartada». If some fail: «No pudimos descartar 1 de las 2
   recomendaciones.».
F. **Sueldos.** **Dinero › Sueldos › Personal** on the current month.
   One control «‹ Noviembre de 2026 ›» with **Otro período**, and one line
   «Noviembre cierra el 30. Para pagarle antes a una instructora, elige
   «Otro período».» (on the 1st only «Noviembre cierra el 30.»; **Otro
   período** then opens the whole month). Each person still to approve has a white card: name,
   «Entrenadora · Noviembre de 2026» (her Role in her gender), the total
   large, one line per concept, **Ver las N líneas**, and a solid **Aprobar
   Bs …**. Until it can be approved the button is grey: «Se aprueba desde el
   1 de diciembre», and the Coordinator's card («Coordinadora · …») adds
   «Su bono espera las renovaciones» with «… el 8 de diciembre». At 1440 px the cards sit two
   per row, at 420 px one.
G. **Approved people move to Pagado (Personal).** Approve one person (with the
   receipt photo, Test 171). Her card goes away, the notice says
   «Aprobamos …», and she is in **Pagados**. When everyone in the period is
   approved the page says «Noviembre de 2026: todos los sueldos están
   aprobados. Están en Pagados.»; no card ever reads «Aprobado» here.

## Test 182: admin web round 2, row actions, compact phone cards and small fixes (FIX-088)

The owner's round-2 picks (`DECISIONES-DISENO-2026-11-18.md`, «Ronda 2»):
Insumos y Equipos B and Tablas en celular A, plus the audit's small fixes.
Nothing changed in the API. Use a copy of the database, run the API, the
worker and the admin web on your own ports, log in as the Administrator, and
check each step at 1440 px and at 420 px.

A. **Insumos.** **Estudio › Insumos › Stock**: the header has only **+ Nuevo
   insumo**. Each row reads «Toallas · 24 · Suficiente» (or the amber «Stock
   bajo» pill) with **Retiro** and **Reposición** on the right. **Retiro**
   opens «Registrar retiro» with Toallas already chosen; register 2 and the
   row reads 22. The history is the **Movimientos** view only. The
   Coordinator has the same row links and no **+ Nuevo insumo**.
B. **Equipos.** One primary **+ Nuevo tipo** in the header. **Agregar**,
   **Editar**, **Registrar falla**, **Dar de baja**, **Registrar daño** and
   **Cambiar cantidad** are text links on their rows; «Por unidad» is plain
   text, and «Fuera de servicio» and «N dañados» keep their pills.
C. **Compact cards at 420 px.** **Comentarios**: each card is the comment in
   bold, «Valeria Prueba · Otro · 17/11/2026 · 17:24» under it, and on the
   right «• Nuevo» (a dot and the word) or a plain grey «Revisado». The
   same for **Clientas** (name, «8 clases · 7 de 8 + 1 · 04/12/2026»,
   «Activo»), **Pagos**, **Personal**, **Congelamientos** (dates, reason and «Vence 5 feb → 12 feb» in the
   line; **Aprobar** and **Rechazar**, or «Decidido por …», under the card), **Caja**, **Gastos**, **Movimientos**, **Sueldos
   pagados**, **Planes**, **Tipos de clase**, **Sucursales**, **Evaluaciones**
   and **Referidos**. No card shows uppercase column labels. At 1440 px the
   tables are unchanged.
D. **Pills only for exceptions.** Normal states read as grey text
   («Confirmado», «Activo», «Visible», «Cerrada», «Revisado»); only waiting or
   wrong states keep a pill («Pendiente», «Nuevo», «Stock bajo», «Rechazado»,
   «Fuera de servicio»).
E. **Titles match the menu.** **Clientas › Todas** is titled «Clientas»,
   **Dinero › Caja** «Caja», **Dinero › Sueldos › Pagados** «Sueldos
   pagados», **Informes › El mes** «Informes» (was «Indicadores»),
   **Informes › Dinero** «Dinero» (was «Reporte de ingresos y gastos»),
   **Horario › Nutrición** «Nutrición» (was «Evaluaciones nutricionales») and
   **Promociones › Clases de campaña** «Clases de campaña» (was «Campaña»).
   Every other page's title is its menu or tab name; the boards' names
   (AW16, AW25, AW39) in older tests are the design references.
F. **Caja.** Every row has the same ground; a short day's «−Bs …» is red and
   a surplus amber, in the Diferencia figure only. At 420 px the card reads
   «Contado Bs 240,00 · Diferencia −Bs 7,00». An empty Insumo's **Retiro** is
   disabled.
G. **Informes.** At 420 px **El mes** with classes draws «Clases dictadas»
   inside the screen (nothing scrolls sideways). **Dinero** has one date
   filter, **Desde · Hasta**: «Ingreso devengado · noviembre de 2026» follows
   the month **Hasta** falls in, with no month arrows of its own.
H. **Simulador.** Under the two figures: «(costos fijos Bs 21.175,00 + pago a
   instructoras Bs 9.295,00) ÷ (1 − 16 % de impuesto) = Bs 36.273,81».
I. **Para contactar.** A Client without a usable phone shows a grey, flat
   **Abrir WhatsApp** (no filled block) that says «Sin teléfono» or «Celular
   incompleto» on hover; an enabled one keeps its Lino button.

## Test 183: the common base, palette B and the shared pieces (FIX-089)

The owner's round-1 picks after the 2026-11-19 design audit
(`DECISIONES-AUDITORIA-2026-11-19.md`; canvas
https://claude.ai/artifact/8v5yrLF8zXf2yzci8SF8WH; design follow-up 280).
JavaScript and CSS only: no migration, no API change, no native build; a Metro
reload or an OTA is enough for the phones. Use a copy of `emma_vacia`
(password «Password»), run the API, the worker, both Metro servers and the
admin web on your own ports, and walk the iPhone 16 Pro, the Android emulator
and a browser at 1440 and 420 px.

A. **Only five colours.** Every screen of both apps, the admin web and the
   public site uses Crema `#F9F4F2` for the page and the cards, Rosa arcilla
   `#CDA697` for 1px borders, Rubor `#E7CCBF` for soft backgrounds, Palo de
   rosa `#B78380` for the hero block and the initials circles, and Rosa
   profundo `#93615D` for all text, icons, the primary button and the selected
   chip. No grey, no white, no green, amber or red anywhere: a cancelled class,
   a pending payment or an error is said in words and weight.
B. **Buttons.** One solid Rosa profundo button with a Crema label per screen
   («Reservar una clase» on Inicio, «Reservar» on a class). Secondary actions
   are Crema with a Rosa profundo outline. «Cerrar sesión» and every
   destructive confirmation (leave the waitlist, refuse a freeze in the staff
   app and on the web) are outlined, never red, and always ask first. A
   disabled button is Crema with an Arcilla outline and a reason under it (a
   frozen day reads «Podrás reservar desde el …»).
C. **Chips.** The chosen day, class type, branch, filter or segment is Rosa
   profundo with a Crema label; the others are Crema with an Arcilla outline.
D. **No discs, pills only for exceptions.** Perfil, the class facts, empty
   states and notices draw their icons alone. Normal states («Activo», «Lista»,
   «Pagado», places) are plain text; only an exception («Por vencer»,
   «Completa», «Pendiente») is a Rubor pill with bold text. Unread
   notifications are bold, not tinted.
E. **Header (Encabezado A).** Every pushed screen in both apps has the back
   arrow on its own row and the screen's own large Lora title under it: a class
   opened from Reservar is titled with the class («Reformer Pilates»), a plan
   with its name, the evaluation booking «Confirma tu cita». «Recuperar
   contraseña» keeps a 16 pt inset on Android.
F. **Class card (Clase E).** As daniela@, **Mi agenda** opens on the next class
   as a Palo de rosa block («PRÓXIMA», «0 de 8», «16:00 · Reformer Pilates»,
   «Achumani»); the other classes are rows with the time in a Rubor box and
   «N de M» at the end; cancelled classes fold into «1 cancelada por mínimo ·
   Ver», which opens them. Horario, Cancelar una clase and Reservar para una
   clienta use the same rows. As carla@, Reservar uses the same rows with the
   trainer line on one line.
G. **Forms (Form B).** On recovery the email example reads «Ej.:
   tu@correo.com» under the field (the staff app «Ej.: tu@emmapilates.bo»);
   Login shows no example since follow-up 288 (Test 193). No password field
   shows dots. On **Editar perfil**, clear Nombre and tap **Guardar
   cambios**: a Rubor box reads «Falta 1 dato para guardar · Nombre», the field
   has a 2 pt Rosa profundo border and «Escribe tu nombre.» in bold. On
   Registro, **Crear cuenta** with nothing filled lists all six fields
   (under «Revisa 6 datos antes de seguir» since C6, Test 186 H). On the
   web, save **Nueva sesión** empty: «Faltan 5 datos para guardar» and the
   labels.
H. **Phone-width web lists (Lista C).** At 420 px, Clientas and Personal show
   a Palo de rosa circle with Crema initials, the name, a short line and a
   chevron, under a row of filter chips.
I. **Fonts.** Every text in both apps (tab labels and buttons included) is Work
   Sans, with Lora for titles and big figures; nothing is under 12 pt. The
   public site loads Lora and Work Sans from Google Fonts.

## Test 184: one set of words, one format, and the audit's direct fixes (FIX-090)

The owner's words and formats (`DECISIONES-AUDITORIA-2026-11-19.md`) and the
direct fixes of the 2026-11-19 audit (report sections 5 and 6). Stacked on
FIX-089. No migration. Use a copy of `emma_vacia` (password «Password»), the
API, the worker, both Metro servers and the admin web on your own ports.

A. **Words.** Every surface says «Clientas» (the staff tab too), «Clase» for a
   class («Nueva clase», «Cancelar clase», «Clase cancelada»; «Cerrar sesión»
   stays for logging out), «Instructora» for the trainer Role (Perfil, class
   facts, Personal, the eyebrows) and «Asistente». Clientas and staff read in
   the feminine («Activa», «Clienta desde», «Clienta referida», «Aprobada»);
   an ended plan reads «Plan vencido».
B. **Formats.** Places read «4 de 8 lugares» (the tight class rows keep
   «4 de 8»); never «cupos». Dates in lists read «jue 19 nov», titles
   «Jueves 19 de noviembre», with a time «jue 19 nov · 08:00»; no dd/mm/aaaa
   or ISO on any screen (date inputs and CSV exports keep theirs). Money reads
   «Bs 1.534,90», and «Bs 450» when the decimals are ,00, on every surface.
C. **Web fixes.** The 404 page has the logo layout. Comentarios with
   `?page=2` and one page goes back to page 1. Clientas › Sin plan with none
   says «Ninguna clienta sin plan.». Editar plan › **Ocultar en la app** asks
   first. Cerrar cuenta for a clienta with a prepaid next plan names it. Nueva
   clase from a past empty cell proposes today. The Coordinator sees the
   «Evaluación nutricional pagada» row in Reglas, and her «sin acceso» notice
   names the section. Page titles match the menu. Retiro and Reposición are 44
   px apart at 420 px. The public site says «Cerrar mi cuenta».
D. **Client fixes.** The tab reads «Mis reservas». A rejected payment's
   message ends its sentence before «Sube uno nuevo». Rescheduling says «Clase
   cambiada». Leaving the waitlist asks first and then says «Saliste de la
   lista de espera». A used activation link is reported before any password
   is typed. With the API unreachable the one offline banner shows on every
   screen. «Volver al inicio» from a payment notification logs no warning.
   «Recuperar contraseña» says its title once. The invoice notice reads «La
   factura de tu plan 8 clases ya está en Mis facturas.».
E. **Staff fixes.** Cerrar caja asks for the count first; the expected cash
   and the difference show only after a count. Lucía's ficha shows her
   approved freeze («Congelado del … al …»). A day whose classes were all
   cancelled says «Todas las clases de hoy se cancelaron» on Horario, Cancelar
   clase and Reservar una clase. Notification groups read «N comprobantes
   recibidos» and «N pedidos de congelamiento». A new payout QR, or its expiry,
   marks the older QR notices read, so Daniela no longer sees two that
   contradict each other.

## Test 185: the sixteen admin web screen picks (FIX-091)

The owner's picks per screen (`DECISIONES-AUDITORIA-2026-11-19.md`,
«Elecciones del usuario por pantalla», W1–W16; boards in
`propuestas/web-boards/`). Two migrations, both a nullable column the
owner approved on 2026-11-19: `expenses.detail` (W11 A) and
`freezes.refusal_reason` (W16 B/C); run `prisma migrate deploy` on your
copy first. Use a copy of `emma_vacia`
(password «Password»), the API and the admin web on your own ports, log in
as ana@, and check every step at 1440 px and at 420 px (open the menu with
**Abrir menú**). Only the five colours appear anywhere.

1. **W2 Horario.** Today's column is Rubor. A cancelled class is one thin
   line «cancelada · mínimo» (in the day list «08:00 · Reformer Pilates ·
   cancelada · mínimo»); it still opens «Clase cancelada», and the hour under
   it stays free for **Nueva clase**.
2. **W1 Editar clase.** Click a live class. The title is the class itself
   («Vie 20 nov · 10:00 · Reformer Pilates») with «N de 8 lugares · <Instructora>»
   under it; notices and the missing-equipment line sit above three tabs:
   **Reservas · N** (opens first: «Reservaron» and «Lista de espera» with
   initials circles, attendance and waitlist position, a full-width
   **Reservar a una clienta**, or **Agregar a la lista de espera** when full),
   **Editar** (this class only, with **Cancelar esta clase** under the save)
   and **Serie semanal** (this and the following classes, **Pausar la serie**,
   **Terminar la serie**). A one-off class has no Serie semanal tab; a past
   class shows only the read-only list.
3. **W3 Comentarios.** Three counters on top: **Sin leer**, **Revisados**,
   **Resueltos** (studio-wide, whatever the filters). Estado and App are
   chips. Each row shows the sender's initials circle, the comment with
   «App de clientas · 1.1.0 (1) · iOS 26.2» under it, Tipo, Estado as a plain
   word and Fecha. **Exportar CSV** and the panel are unchanged.
4. **W4 Pagos.** Estado chips **Todos / Por revisar · N / Confirmados /
   Rechazados / Anulados** and the toggle chip **Factura por subir**. Tipo and
   Método are a line under the Plan («Plan · QR»). The row's **⋯** («Acciones
   de <clienta>») offers **Revisar comprobante**, **Subir factura** or **Ver
   factura**, and **Anular venta** (same confirmation, reason required). The
   pill «Pendiente» now reads «Por revisar», also in the review panel and the
   ficha's Pagos tab; the CSV still says «Pendiente». Clicking inside the
   «Anular venta» dialog does not open the row's panel behind it.
5. **W5 Informes › Dinero.** A **Período** chip row (**Este mes** by
   default, **Últimos 3 meses**, **Últimos 6 meses**, **Elegir fechas** for
   the Desde/Hasta fields). Three figures **Entró / Salió / Quedó**; Quedó
   adds «Punto de equilibrio de <mes>: Bs X» for Todas las sucursales (or
   «carga el presupuesto en Finanzas» without a budget); Entró adds «+N % que
   <mes>» on the month so far. **Mes contra mes** compares the month with the
   previous one (at 420 px each concept is a card titled by its name). The
   chart, Gastos por categoría, Totales por mes, voided sales and Ingreso
   devengado (now last) are all still there.
6. **W6 Informes › El mes.** Four figures (Ocupación, Clientas por clase,
   Clientas activas, Renovación), then **Recomendaciones del mes** with chips
   **Horario · N / Clientas · N / Resueltas** and **Descartar** per row (also
   on resolved ones; only discarded ones lack it). Cobrado / Devengado /
   Diferido, «Clases dictadas» and «Informe del mes» follow.
7. **W7 Ficha de la clienta.** Tabs Resumen / Reservas / Pagos / Evaluaciones.
   Resumen keeps Contacto, Plan, Referidos with the code, «¿Cómo nos
   conociste?», and ends with **Acciones** rows (Dar clase de cortesía,
   Devolver una clase, Acceso de prueba, Cerrar cuenta); **Editar perfil** is
   in the footer.
8. **W8 Clientas.** Chips **Todas / Por vencer · N / Sin reservar · N / Con
   plan / Sin plan / Plan vencido / Fundadoras / Cuenta cerrada**. «Por
   vencer» is an active plan ending within 3 days (its Vence date is a Rubor
   pill); «Sin reservar» has an active plan and nothing booked ahead. A new
   column **Última clase** («mar 10 nov», «—» without one) also lands in the
   CSV (dd/mm/aaaa). Search, Para contactar, Congelamientos and Exportar CSV
   are unchanged. API: `filter=expiring|unbooked`, `expiringClientCount`,
   `unbookedClientCount`, `lastClassOn`.
9. **W9 Buscar una clienta.** Type `lu` in the top bar: after a moment up to
   five Clientas appear (circle, name, «phone · Plan · N restantes») and
   «Ver todas las clientas con «lu»». Enter or a click opens her ficha;
   Enter pressed before the matches for the typed words arrive opens
   Clientas filtered by them instead.
   Pages, classes and payments are no longer offered (open Ajustes pages from
   the rail). Ctrl K, the arrows and Escape still work; at 420 px use the
   **Buscar** button.
10. **W10 Equipos.** «Fallas abiertas · N» on top with **Marcar resuelta**
    and **Dar de baja** (both confirm), then one table of equipment types
    with **Ver**.
11. **W11 Gastos.** Month arrows next to Categoría (`?month=2026-11`); the
    table is Fecha, Categoría, Detalle, Monto, Editar (an expense without a
    detail shows «—»); **Nuevo gasto** and **Editar gasto** have **Detalle
    (opcional)** under Categoría («Ej.: Productos de limpieza», at most 120
    characters; emptying it clears the detail); beside it (under it at 420 px)
    the month's total and one line per category. Eliminated expenses leave
    the list: **Ver gastos borrados** shows them, **Volver a los gastos**
    returns. **Editar categorías** and **Nuevo gasto** are unchanged; a new
    or corrected expense dated in another month moves the page to that month.
12. **W12 Simulador.** «Tus supuestos» (all eight fields) on the left;
    on the right **Quedaría al mes** (was «Resultado»), Entraría / Saldría,
    Punto de equilibrio and its formula; Proyección below.
13. **W13 Clases de campaña.** «Campañas dadas» lists past campaigns;
    **Nueva campaña** opens a panel: Nombre («Ej.: Navidad 2026»), **Clases
    para cada clienta** (1 to 4), **Clientas activas · N**, a Rubor summary
    «Vas a regalar N clases en total», and **Regalar N clases**, which still
    asks to confirm.
14. **W14 Editar miembro.** Open Daniela in Personal: sections **Datos**
    (photo, name, email or the pending invitation, phone), **Rol y
    sucursales** (gender, the five roles, branches) and, for an Instructora,
    **Código de invitación**. One **Guardar cambios** saves everything,
    the code first (a refused code saves nothing and shows under the field).
    **Desactivar cuenta** is an outlined button left of it.
15. **W15 Página pública.** Every page has «Emma Pilates Studio» and
    Soporte · Privacidad · Cerrar mi cuenta. The home is the title, «Desde aquí
    puedes pedir ayuda, leer nuestra política de privacidad o cerrar tu
    cuenta.» and three cards. No store buttons yet.
16. **W16 Congelamientos.** Chips **Por decidir · N / Decididos**. A pending
    request shows Pide («jue 10 al jue 17 dic»), Días, Vencería and
    **Revisar**, which opens «<Clienta> · congelamiento» with Pide, Plan
    («· N restantes»), Vencería («mar 9 mar (antes lun 1 mar)»), Motivo and
    **Rechazar** (asks first) / **Aprobar**; the panel closes with
    «Congelamiento aprobado». Seed a request as a clienta with a 90-day plan.
    Under Motivo, **Motivo si rechazas (opcional)** says «Se lo enviamos a
    <nombre>». Type «Esas fechas el estudio está cerrado», **Rechazar** and
    **Sí, rechazar**: the clienta's notification reads «Tu solicitud de
    congelamiento fue rechazada. Motivo: Esas fechas el estudio está
    cerrado», and **Decididos** shows the reason under «Rechazada». Refusing
    with the field empty sends the earlier «Tu solicitud de congelamiento fue
    rechazada.»; text in the field never travels with **Aprobar**. The Staff
    app refuses with a reason too since E9 (Test 187).

## Test 186: client app redesign picks C1–C8

The owner's picks for the Client app after the 2026-11-19 design audit
(`DECISIONES-AUDITORIA-2026-11-19.md`, «App de clientas»; canvas
https://claude.ai/artifact/J989X9HLwHbnyAHwC7dHVx; design follow-up 282).
No migration. `GET /api/v1/bookings` gains `capacity`, `bookedCount` and
`attendeeInitials`, so restart the API; the phones need only a Metro reload
or an OTA. Load the fixtures of Test 5A on a copy of your local database
(every Account uses the password `emma-local-2026`) and run the API, the
worker, the Client Metro server and the admin web on your own ports. The
fixtures hold no quarterly Plan and a Freeze needs one (Test 92), so step C
uses Carla on a copy of the walkthrough database (`emma_vacia`, password
«Password»), as Test 176 does.

A. **C7 · Inicio leads with the next class.** As `valeria@example.com` book
   a class at Centro for tomorrow; as `lucia@example.com` book the same
   class. Lucía's **Inicio** now starts, under the greeting, with the Palo
   de rosa «TU PRÓXIMA CLASE · MAÑANA» block (« · HOY» for today, « · JUE
   19» further out): «08:00 · Reformer Pilates» in Lora, «Centro · Trainer»,
   «N de M libres» top right («Último lugar» with one left, «Clase llena»
   when full), and a Crema circle «VQ» for Valeria: only initials, never a
   name, five circles at most and then «+N». A screen reader hears «Viene 1
   más». The block opens **Mis reservas**, whose «PRÓXIMA» block shows the
   same places and circles. Below come the promotion with its photo, the
   solid **Reservar otra clase**, the plan row and «Accesos rápidos»; the
   bell with its counter and the avatar are unchanged. Cancel the booking:
   the block goes and the button reads **Reservar una clase**. Through
   Swagger, `GET /api/v1/bookings` as Lucía shows `capacity`, `bookedCount`
   (hers included) and `attendeeInitials: ["VQ"]` on that item.
B. **C8 · A payment in review or rejected on Inicio.** As Lucía, **Perfil ›
   Mi plan › Renovar mi plan**, buy **Paquete de 8 clases** by transfer and
   attach a receipt. **Inicio** shows one Palo de rosa block at the top:
   «TU PAGO ESTÁ EN REVISIÓN», «Paquete de 8 clases» in Lora, the amount top
   right (for example «Bs 502»), «Te avisamos apenas el estudio lo confirme.
   Mientras, sigues usando tu plan actual.», and the Crema underlined link
   **Ver estado del pago**; the link and the whole block open the payment
   status. No «En revisión» pill and no «Paquete de 8 clases · Bs …» line;
   her plan row and **Reservar una clase** stay. As `paola.mendoza@`, reject
   it on the admin web's **Pagos** with a reason. Lucía's block now reads
   «NO PUDIMOS CONFIRMAR TU PAGO», the plan, the amount, the reason, «Sube
   uno nuevo para activar tu plan.» and the full-width Crema button **Subir
   otro comprobante** («Preparando…» while it works), which opens the
   payment of the same Plan; **Reservar una clase** turns into the outlined
   secondary button. Mariana and Sofía (Test 133 A and D) see the same blocks
   without the «Mientras…» sentence, and their locked booking row keeps
   «Tu pago está en revisión» or «Tu pago no se confirmó».
C. **C1 · A frozen plan on Inicio and Reservar.** As Carla, ask for a Freeze
   from Friday 20 to Sunday 22 November in **Mi plan › Congelar plan** (if
   the walkthrough copy does not already hold one) and approve it as Ana.
   From up to 7 days before it starts until it ends, **Inicio** shows a Palo
   de rosa «PLAN CONGELADO» block: «Del vie 20 al dom 22 nov», «No puedes
   reservar esos días. Vuelves el lunes 23.» and the link **Ver mi
   congelamiento**, which (like the block) opens **Mi plan**. On
   **Reservar**, the chips of vie 20, sáb 21 and dom 22 carry a small lock
   (VoiceOver reads «vie 20, congelado») and a line under the days reads
   «Plan congelado del vie 20 al dom 22 nov». Tap **vie 20**: no class rows,
   but a Crema card «Viernes 20: plan congelado», «Pediste congelar tu plan
   del vie 20 al dom 22 nov. Tu plan ahora vence el …», the button **Ver
   clases del lunes 23**, which selects that day and lists its classes, and
   the link **Ver mi congelamiento**. The class detail's frozen footer
   (Tests 146 J, 176 C) now shows only on a class opened before the Freeze
   was approved.
D. **C3 · Elige tu plan with her plan to renew on top.** As Lucía, **Mi plan
   › Renovar mi plan**: a Palo de rosa block on top, «RENUEVA TU PLAN»
   (« · 15 % MENOS» with the founder price), «Paquete de 8 clases», «30
   días», the price with the struck original, and the Crema **Renovar este
   plan**, which opens the plan's detail. The other Plans sit under «Otros
   planes», each reading «Válido por N días» (the quarterly one «Válido por
   90 días · hasta 4 por semana»); the offer banner moves below the list.
   As `sofia@example.com` (expired), **Comprar un plan** shows the same
   block for her last Plan; as `mariana@example.com` (first purchase) only
   the list, with the offer banner (when there is one) above it.
E. **C4 · The class detail as a block over a table.** As Lucía open a class
   from **Reservar**. The header is only the back arrow. A Palo de rosa block
   reads the day («JUEVES 19 DE NOVIEMBRE»), «08:00 · Reformer Pilates» in
   Lora and «50 minutos · termina 08:50». Under it a Crema table:
   Instructora (photo or initials and name), Sucursal, Lugares («3 de 12
   libres», «Último lugar» or «Clase llena») and «Cancelas gratis hasta ·
   jue 19 nov · 07:30»; «Sobre la clase» follows. At the bottom **Reservar
   esta clase** over «Usarás 1 de tus 5 clases.» («Usarás tu última clase.»
   with one left). A full class reads «Te avisamos si se libera un lugar» as
   the last row and offers **Unirme a la lista de espera** under «La lista
   de espera no usa clases de tu plan». Isabel (no classes left) sees
   **Reservar esta clase** off with **Comprar un plan**.
F. **C2 · Notificaciones with topics and direct links.** Create Sofía's
   «Clase cancelada» notice with the SQL of Test 9 B, or let Paola confirm a
   receipt. **Notificaciones** groups the new ones under «Nuevas · N» and
   the rest under «Anteriores». Each notice shows its title, a topic icon
   (in a Palo de rosa circle while new, Rubor once read), the message, the
   relative time with a dot next to it while new, and, where it applies, a
   link under it: «Reservar otra clase» for a cancelled class, «Reservar una
   clase» after a confirmed plan payment, «Ver factura» for a ready invoice,
   «Ver mi plan» for a freeze decision. The link opens that screen and marks
   the notice read. A refused Freeze's notice carries the reason chosen in
   the Staff app or on the admin web («Tu solicitud de congelamiento fue
   rechazada. Motivo: …», Test 187 E9). **Marcar leídas** still moves everything to
   «Anteriores». The Staff app's Notificaciones are unchanged (Test 177 A).
G. **C5 · The evaluation appointment block.** As Lucía, **Perfil ›
   Evaluación nutricional**, book a turno with Gabriela and attach the
   receipt. On top, a Palo de rosa block: «TU CITA · EN N DÍAS» («HOY»,
   «MAÑANA»), «Lun 23 nov · 09:45» in Lora, a Crema circle with Gabriela's
   initials and «Gabriela Flores · Centro · 45 min», «Bs 70 · Pago en
   revisión · llega 10 min antes», and inside it **Cambiar fecha** and
   **Cancelar** as Crema-outlined buttons; under the block «El estudio
   revisa tu comprobante de Bs 70 y te avisa por la app.». Below,
   «¿OTRA EVALUACIÓN?» with **Ver más días**, «Próximos horarios con
   Gabriela · Bs 70», the next three turnos as Crema boxes with an Arcilla
   border (weekday, day, time; each opens **Confirma tu cita**), the plan
   line and «Puedes reservar hasta 3 horas antes.». **Ver más días** opens
   the day chips and the grid in place. Once Paola confirms it the block
   reads «Bs 70 · Pagada» and only **Cambiar fecha** remains. An included
   evaluation (a quarterly Plan, such as Carla's) reads «Gratis · primera
   del trimestre · llega 10 min antes» with **Cancelar** only.
H. **C6 · Registration in one form.** Log out and tap **Regístrate**: the
   screen has a back arrow and «Crea tu cuenta», no studio header. Hints
   sit under the fields: «Ej.: Lucía Mendoza», «Ej.: tu@correo.com» and
   «Mínimo 8 caracteres» for the password; only Celular keeps «8 dígitos»
   inside the field. **¿Cómo nos conociste?** is a row of
   chips. Tap **Crear cuenta** with nothing filled: the Rubor box reads
   «Revisa 6 datos antes de seguir» over «Nombre · Correo electrónico ·
   Celular · Contraseña · Confirmar contraseña · ¿Cómo nos conociste?», and
   each field says «! Escribe tu nombre», «! Escribe un correo válido»,
   «! Escribe tu número», «! Usa al menos 8 caracteres», «! Repite la
   contraseña», «! Elige una opción». Fix all but one: «Revisa 1 dato antes
   de seguir». Two different passwords: «! Las contraseñas no coinciden»; a
   code nobody holds: «! Revisa el código de referido». In the Staff app,
   as `camila.rojas@`, **Nuevo cliente**'s «¿Cómo nos conoció?» label is in
   normal case (not small capitals) and the chosen chip's label is
   semibold.

## Test 187: staff app redesign picks E1–E9

The owner's picks for the Staff app after the 2026-11-19 design audit
(`DECISIONES-AUDITORIA-2026-11-19.md`, «App del equipo»). No migration: the
refusal reason uses FIX-091's column. Every API change is additive, so
restart the API before reloading the app (an older API leaves the new parts
out): the trainer schedule's `attendeeInitials`, the roster's `capacity`
and each booking's `classNumber`, `GET /api/v1/sessions?includeAttendees=true`
(staff only) with `attendeeInitials`, the nutritionist agenda's
`clientPhone`, the client overview's `contact` (Coordinator and
Administrator only), `GET /api/v1/staff-members/current/pay-statements`,
`…/salary-payments` and `…/salary-payments/{id}/receipt` for every paid role
(ADR-0111), and a freeze decision's `refusalReason`, now stored and shown on
a refused Freeze's review as «Motivo del rechazo». The phones need only a
Metro reload or an OTA. Load the fixtures of Test 5A on a copy of your
local database and run the API, the worker and the Staff Metro server on
your own ports. The staff Accounts use the password `emma-local-2026`: Emma
Vargas (Trainer, `emma.vargas@example.com`), Camila (Assistant,
`camila.rojas@example.com`), Paola (Administrator,
`paola.mendoza@example.com`), Carolina (Coordinator,
`carolina.rivas@example.com`) and Gabriela (Nutritionist,
`gabriela.flores@example.com`). Walk each step on the iPhone 16 Pro and iPad
Simulators and the Android emulator; on the iPad every screen keeps a
phone's centred column.

A. **E1 · The Trainer's week and next class.** As `lucia@example.com` and
   `valeria@example.com`, book a class Emma leads today (Test 12). As Emma,
   **Mi agenda**: the strip «Esta semana · clases por día» shows under each
   day how many classes she has («—» for none; VoiceOver reads «jue 19, 2
   clases» or «…, sin clases»). Today's next class is the Palo de rosa block
   «Próxima» («Próxima · en N min» within the hour), «08:00 · Mat Pilates»,
   «Centro · 60 min» and Crema initials circles of who is coming («LF»,
   «VQ»; five at most, then «+N»); tapping it opens the list. Through
   Swagger, `GET /api/v1/trainer/sessions?on=…` carries `attendeeInitials`.
B. **E6 · The roster before and during the class.** Open that class before
   it starts: a Palo de rosa block «Empieza en N min» («Empieza a las 08:00»
   further off) over «08:00 · Mat Pilates» and «jue 19 nov · Centro · 2 de 8
   lugares» (plus «· 1 clienta nueva» when one comes for the first time);
   «Quién viene · 2 clientas» lists each one with «12.ª clase», or «Primera
   clase: explícale el método» and a **Nueva** pill; then **Tomar
   asistencia** and the link **Reportar una falla de equipo** (S26, Test
   82). Tap **Tomar asistencia**: the block reads «Marcadas 0 de 2», each
   Client has **Vino** and **No vino**, and **Guardar asistencia** stays off
   with «Podrás guardar la asistencia cuando empiece la clase.» (the API
   answers `403` before the start). Once the class has started the block
   reads «En curso · termina 09:00» and saving works as in Test 12. The
   roster's `capacity` and each booking's `classNumber` are in `GET
   /api/v1/trainer/sessions/{sessionId}/roster`.
C. **E2 · A statement as one block whose concepts open by day.** As Emma,
   **Mis pagos** › a row under «Historial» (Test 95 step 6): «Liquidación»
   (or «Periodo en curso») and the period, a Palo de rosa block «TOTAL» with
   the total in large Lora and its state («En curso · se aprueba desde el
   mié 18 nov», «Aprobada · por pagar», «Aprobada · pagada el dom 1 nov»),
   the payment strip, the proportions bar, one Crema row per concept
   («Clases dictadas · 1 × Bs 65 · Bs 65», «Canceladas por mínimo · 54 × Bs
   25 · Bs 1.350», «Comisiones de primer plan · 2 clientas nuevas · Bs
   119,90») and «Toca un grupo para ver cada clase con su fecha.». Tap a
   row: «‹ Liquidación», the concept's name, «54 clases × Bs 25 = Bs 1.350.
   Se te pagan aunque no se llegue al mínimo.», then day headers «LUNES 2
   NOV · 3 · Bs 75» over rows with the hour, the type, the Branch and the
   amount; commissions list the Client and her plan. A statement recalculated
   meanwhile reads «Esta liquidación ya no está» with **Volver a Mis
   pagos**.
D. **E8 · «Mis pagos» for every paid role.** As Carolina the tabs are
   **Clientas · Para contactar · Horario · Mis pagos · Perfil**; as Gabriela
   **Agenda · Disponibilidad · Mis pagos · Perfil**. Their **Mis pagos** has
   the same summary, «Historial» and statement as Emma's and ends in **Mi QR
   de cobro**; with nothing calculated or paid it reads «Todavía no tienes
   pagos» («Aquí verás cada mes lo que te corresponde y lo que se te
   pagó.»), and with payments but no statement the list is «Pagos». As
   Camila, **Perfil** has **Historial de pagos** («Último: Bs N» once she has
   a payment) above **Tu QR de cobro**, and it opens the same screen with a
   back arrow. Paola has no **Historial de pagos**. Through Swagger, `GET
   /api/v1/staff-members/current/salary-payments` and `…/pay-statements`
   return each one's own (Camila's `[]` until Paola pays her in Nómina);
   as Paola they answer `403` `back_office_access_denied`.
E. **E4 · The client file.** As Camila, **Clientas** › Lucía: the Plan in a
   Palo de rosa block (the plan name in small capitals with «Activa» or
   «Plan vencido», the classes in Lora 40, «5 de 8 del plan · vence el …»,
   the extra classes' origin, «Próximo plan ya pagado: …» when one is
   queued); a Freeze, when she has one, on its own Crema row with an Arcilla
   border («Congelado del … al …» over «Aprobado · no puede reservar esos
   días», or «Pidió congelar del … al …» over «Está por revisar»); then
   **Reservar clase** and **Registrar pago** side by side on top (only the
   one that applies), and the rows **Reservas** («Próxima: …» on the right)
   and **Historial de clases**. As Carolina, the same Client shows
   **Escribir por WhatsApp** and **Llamar** on top (for a missing or
   incomplete phone, «No tiene teléfono registrado, así que no se puede
   escribirle ni llamarla. Háblale en el estudio.» or «Su celular está
   incompleto (…), …»), an «Último contacto» card («Todavía no hay
   contactos anotados.», «La contactaste el …» or «Contactada el …», plus
   «Está en Para contactar.» while she is on the list) with **Anotar
   contacto** while she is on **Para contactar**: tap it and the card reads
   «La contactaste el …» and the link goes away. Then an outlined **Reservar
   clase** and no **Registrar pago**. `GET
   /api/v1/assistant/clients/{clientId}` carries `contact` `{ onContactList,
   lastContactedAt, lastContactedByYou }` for Carolina and Paola, never for
   Camila.
F. **E3 · Registrar pago.** As Camila, open `mariana@example.com` (no Plan)
   › **Registrar pago** › a Plan (Test 11 D). A Palo de rosa block on top:
   her initials, «Mariana Peña · <plan>», «A cobrar» and the amount large,
   «N clases · Bs …» and «Descuento · −Bs N» with a founder price. «Cómo
   paga» offers **Efectivo** («Entra a la caja de hoy») and **QR** («Subes
   el comprobante») as two large options, the chosen one Rosa profundo.
   «Empieza» is a strip of days (on a renewal, «el actual vence el …»
   beside it). **Pide factura** is a switch («Sin factura si no la pide»):
   on, NIT o CI and Nombre o razón social, prefilled from her last sale
   («Datos de su última compra. Confírmalos con la clienta.»); with a field
   missing the button stays off and says what is missing. **Confirmar Bs N
   en efectivo** activates the Plan. With **QR**, the one button
   **Confirmar Bs N por QR** stays off with «Primero fotografía el
   comprobante» until there is a photo; once a receipt is in review the
   other way reads «Hay un pago en revisión» and cannot be chosen.
G. **E5 · The Nutritionist's next appointment.** As Lucía book an
   Evaluation with Gabriela for tomorrow (Test 15) and another for a later
   day. As Gabriela, **Mi agenda** leads with a Palo de rosa block «Próxima
   cita» («En curso» once it started), «Mañana · 09:45», Lucía's initials
   and name, «Primera evaluación · 45 min · Pagada» (no «· Pagada» while the
   payment is in review), **Escribirle por WhatsApp**, which opens WhatsApp
   to her phone («Sin teléfono para WhatsApp» or «Celular incompleto para
   WhatsApp» instead when it cannot), and **Cancelar evaluación**. The rest
   come under «Después» with «lun 23 nov · Seguimiento · Pagada» and their
   own **Cancelar evaluación**. The agenda's `clientPhone` is in `GET
   /api/v1/nutritionist/evaluations`.
H. **E7 · The Assistant's «Hoy».** As Camila the tabs are **Hoy · Clientas
   · Horario · Caja · Perfil** and she opens on **Hoy**: «Hoy en Centro»
   under the eyebrow «Asistente · Jueves 19 de noviembre», the bell, the
   search («Nombre, teléfono o correo») and the outlined **Crear clienta nueva**
   button (Test 192).
   Today's next class at the Branch is a Palo de rosa block with «N de M»
   («Completa» when full), «Trainer · 50 min» and the booked Clients'
   initials (five, then «+N»). Under it, Crema rows with an Arcilla border:
   **Facturas por subir** («N facturas pendientes» or «Nada pendiente») and
   **Cerrar caja** «Al final del día» (once closed, **Caja de hoy** «Ya está
   cerrada»), which opens **Caja**. «Más tarde» lists the day's later
   classes. Type «Lucía» and tap her: her file opens (on the iPad, in
   Clientas' side panel beside the search). An Assistant with two Branches
   gets a Sucursal picker that changes the title and the classes. Maestro:
   `apps/staff-mobile/.maestro/assistant-today.yaml`. Through Swagger, `GET
   /api/v1/sessions?includeAttendees=true` as Camila adds
   `attendeeInitials`; a Client's token ignores the flag.
I. **E9 · The freeze review and a refusal reason.** The Test 5A fixtures
   hold no quarterly Plan, so use Carla's request on the walkthrough copy
   (`emma_vacia`, password «Password», Test 186 C) and review it as the
   Administrator (`ana@`) in **Pagos › Congelamientos › Revisar
   congelamiento**: her initials, «Pide congelar del vie 20 al dom 22 nov (3
   días)», the rows Plan, Vencería («… (antes …)») and Motivo, then
   **Aprobar** and **Rechazar con un motivo**. The second opens «Rechazar
   congelamiento» («Carla recibirá este motivo en su app.») with the chips
   «Faltan días de aviso», «Ya usó su congelamiento» and «Otro motivo»,
   «Mensaje para Carla» (optional, required with «Otro motivo»; «Ej.:
   Necesitamos 48 h de aviso para congelar.»), the Crema notice «Esto no se
   puede deshacer» / «Carla podrá pedir otro congelamiento.», **Rechazar y
   avisar a Carla** (off with «Elige un motivo.» until a chip is chosen) and
   **Volver**. Refuse with «Faltan días de aviso»: «Listo. La clienta ya fue
   avisada.»; Carla's notification reads «Tu solicitud de congelamiento fue
   rechazada. Motivo: Faltan días de aviso» (with a message, «Faltan días de
   aviso. <mensaje>»), and the refused Freeze's review
   under **Decididas** shows «Pidió congelar …» and «Motivo del rechazo».
   An approved one shows a «Vence» row instead of «Vencería».

## Test 188: the admin web in Rosa Emma, and verification fixes W1, W2, W4 and W11

Follow-up 284 and the boards in `design/web` (renders in
`propuestas/v3/web/png/`). No migration. The admin roster gains two
additive fields (`classNumber`, `founder`), so rebuild the API from the
branch. Use a copy of `emma_vacia` (password «Password») or of the golden
fixtures, the API, the worker and the admin web on your own ports, and
check every step at 1440 px and at 420 px (open the menu with **Abrir
menú**). Only the Rosa Emma scale (50–600), crema and white appear; no
grey, no other hue.

1. **Frame.** Wide: a Rosa profundo sidebar with «Emma Pilates Studio» in
   Lora and the nine destinations in white (the current one a white pill,
   its count swapped to Rosa profundo). The Rubor band holds the search, the
   Branch cell and the account as white pills, then the page title in Lora,
   the subtitle in 19 px bold and the page's actions. The page is Rosa 100;
   tabs and a tab's views are a white segmented bar with the current one
   solid. At 420 px a Rosa profundo top bar (menu, wordmark, search, avatar)
   sits over the band, which starts with the Branch cell.
2. **Shared pieces.** Tables, lists, forms and filter bars are white cards
   with a soft shadow and the pagination inside; table heads are on 50.
   Primary buttons and chosen chips are solid Rosa profundo with white text;
   secondary ones white with a Rosa profundo outline. A calm state is a soft
   50 pill, an exception a white pill with an Arcilla ring, «Por revisar» a
   solid one. Side panels are white from the right with a rounded edge;
   confirmation dialogs are white cards with the solid confirm and
   **Volver** as a link. Empty states lead with a Lora 24 line.
3. **Figure rows.** Comentarios, Informes › El mes and Clientas lead with a
   Rosa profundo figure, then a Palo de rosa one with its word under the
   number in large type, then white cards. Clientas lifts «Clientas», «con
   plan activo», «Por vencer» and «Sin reservar» from its subtitle and chips.
   Informes › Dinero leads with **Entró**; Inicio's **Cobrado hoy** and
   Para contactar's count are the page's Rosa profundo block. Sueldos cards
   carry a Rosa profundo head with the name and total in Lora; Equipos'
   open faults sit under a Rosa profundo head.
4. **W2 Horario.** Today's header is solid Rosa profundo («VIE 20 · HOY»)
   over a soft 50 column, with no Rubor fill. Each class in the week is two
   lines: «Reformer Pilates» and «Daniela · 0 de 12» (a full class reads
   «Daniela · Llena · 3 en espera»), on a white card with the class type's
   bar (Reformer 600, Mat 300, Cadillac 500). At 420 px the day list keeps
   the time in Lora, the time range, her photo and name, and the places.
5. **W1 Editar clase.** Book a Client into a class still to come. In
   **Reservas** each Client shows «Primera clase», «12.ª clase» or
   «3.ª clase · Fundadora» under her name and a **Quitar** link. **Quitar**
   asks «¿Quitar a <nombre> de esta clase?» («La clase vuelve a su plan y, si
   hay lista de espera, entra la primera.»); confirming says «Quitamos a
   <nombre> de la clase.», the count drops and her class returns to her
   Plan. Inside the cancellation window the dialog says «La clase ya está
   dentro del plazo de cancelación: no se puede quitar esta reserva.». A
   past class has no **Quitar**. **Cerrar** at the foot closes the panel.
6. **W4 Pagos.** With nothing to review, «Por revisar · 0» shows «No hay
   pagos pendientes.». Click **Todos**: the payments appear; «Todavía no hay
   pagos.» never flashes while they load.
7. **W11 Gastos.** Delete the month's only Expense: the confirmation reads
   «… Sale de la lista y queda en «Ver gastos borrados» del mes, con quién y
   cuándo, y ya no se puede editar.». After **Eliminar**, **Ver gastos
   borrados** lists it, marked «Eliminado por <nombre> · <fecha>», never
   «No hay gastos borrados en …».

## Test 189: Rosa Emma in the Client and Staff apps

The owner's approved redesign (2026-11-20, design follow-up 284; boards in
`design/client/phone` and `design/staff/phone`, system in `design/system/`).
JavaScript only: no migration, no API change, no native build. Use the Test 5A
fixtures (password `emma-local-2026`), run the API, the worker and both Metro
servers on your own ports, and walk the iPhone 16 Pro, the iPad Pro 11 and the
Android emulator. Open each screen next to its board (open the `.dc.html`
file in a browser, or the canvases linked from follow-up 284).

A. **Colours.** Every screen uses only the Rosa Emma scale (50 `#FEF6F2`, 100
   `#F9E7DF`, 200 `#E7CCBF`, 300 `#DAB9AB`, 400 `#CDA697`, 500 `#B78380`, 600
   `#93615D`) plus white `#FFFBFB`. The screen is 100, cards are white with a
   soft rosa shadow and no border, and no text smaller than 19 pt bold or 24 pt
   regular sits directly on 100, 200 or 500.
B. **Header band.** Every screen opens with a 200 band that reaches behind the
   status bar and both side edges, with rounded lower corners and the screen's
   Lora title. A pushed screen's back button is a white disc on the band; an
   eyebrow («Instructora · Viernes 20 de noviembre») and a subtitle sit on
   white capsules. On Inicio the band scrolls away with the content; on staff
   screens it stays fixed. On Reservar the branch pill, the weekly line and the
   days are inside the band; on Mis reservas, «Próximas · Historial». Sign out
   and check that Login's band also clears the status bar on the iPhone.
C. **Heroes and blocks.** The screen's one strong block is solid 600 with
   white text: Inicio's next class, Mi plan's count, Mis reservas' next
   booking, the class detail, Pagos pendientes' total, the Liquidación total,
   the client file's plan. Inicio's plan count is a 500 block («5 restantes»,
   on one line on every device).
D. **Rows.** Class rows start with a 5 pt bar in the class type's colour
   (Reformer 600, Mat 300, Cadillac 500) and the time in Lora. Lists are white
   cards with 100 hairlines; staff section labels («PENDIENTES», «TU CUENTA»)
   sit inside their cards.
E. **Buttons, chips and tabs.** The primary button is 600, 52 pt, radius 16,
   with a bold white label; secondary buttons are white with a 600 outline.
   The chosen chip, day or segment is 600 with a white label. The tab bar is
   white and the open tab is a 600 pill with a white icon and label, whole on
   Android too; with five staff tabs, «Para contactar» and «Disponibilidad»
   stay on one line.
F. **States, sheets and footers.** Empty, error and success states are white
   cards with the glyph on a 50 disc and a Work Sans 16/600 title over a 15
   pt note (Test 191); a load failure says its sentence in Work Sans 15 and
   has «Reintentar» inside the card. Confirmation sheets are white with a grabber
   and radius 28. A screen's fixed button sits in a white footer with an
   upward shadow, its hint inside the footer.
G. **Liquidación (verification E2).** As a Trainer whose statement was drafted
   before its lines carried the class (Test 95), open Mis pagos › the
   statement › «Canceladas por mínimo». Identical undated lines now show as
   one row, «Mínimo no alcanzado · 54 × Bs 25» with «Bs 1.350», instead of 54
   rows. A newer statement still lists its classes by day with time, type and
   Branch.

## Test 190: the admin web type scale (follow-up 285)

Follow-up 285 closed one type scale for the web and both apps: thirteen
styles and four named variants. In the admin web each is a `tipo-*` class in
`apps/admin-web/src/index.css` that carries family, size, weight,
line-height, letter-spacing and case; `src/components/ui/typography.ts`
describes the same scale for the tests. The boards in `design/web` are
the reference.

A. **Automated.** From `apps/admin-web`:
   - `pnpm exec jest src/theme.spec.ts`: `@theme` holds exactly the thirteen
     sizes, two families and no weight, leading or tracking tokens, and every
     style has its class.
   - `pnpm lint`: the `typography/no-raw-typography` rule
     (`eslint-rules/no-raw-typography.js`) refuses raw sizes, families,
     weights, `leading-*`, `tracking-*`, `uppercase`, underlines, opacity and
     any text colour but `text-texto` and `text-sobre-primario` in class
     strings. `pnpm exec jest eslint-rules` checks the rule itself.
   - `pnpm exec playwright test e2e/type-scale.spec.ts` (Test 31, item 22)
     measures every route and four open panels at 1440 and at 420 px with
     the rules of
     `design/system/revisor/revisar.cjs` and axe's `color-contrast`.
     Expected: 70 passed, every `type-audit` line «0 off the rules, 0
     contrast». On `main` before this change the same check counted 1021 of
     2341 texts off the rules and 2 contrast failures.
B. **By eye, at 1440 and at 420 px** (Paola, `emma-local-2026`):
   1. Every page title is Lora 34 (30 at 420), the band subtitle Work Sans
      19 bold. Section, panel and dialog titles are Lora 28.
   2. Lora appears only in titles and figures (a price or an amount in a
      row is a figure, `cifra`): empty messages, errors and hints are Work
      Sans.
   3. Nothing small sits on the page's 100 or the band's 200: Horario's
      «N clases con más lugares que equipos · Revisar», the Dinero «Desde /
      Hasta» fields, list summaries and errors are inside white cards or
      pills.
   4. Choosing a chip, a tab, a segment or a menu row changes its background
      only; the label never gets bolder or wider.
   5. Hovering the primary button keeps it Rosa profundo and lifts it with a
      shadow; hovering a link thickens its underline. No text changes colour.
   6. A disabled field reads at full ink on 50; field examples are italic.
   7. Every link is underlined and bold: «Ver horario», «Ver las 9»,
      «Volver», «Descartar».

## Test 191: the type scale in the Client and Staff apps (follow-up 285)

The owner's type scale (2026-11-20, design follow-up 285): thirteen styles and
four named variants, the same names as the admin web. JavaScript only: no
migration, no API change, no native build. Use the Test 5A fixtures (password
`emma-local-2026`), run the API, the worker and both Metro servers on your own
ports, and walk the iPhone 16 Pro, the iPad Pro 11 and the Android emulator
with each screen next to its board in `design/client/phone` or
`design/staff/phone`.

A. **Two families, one ink.** Titles and figures are Lora at one weight: the
   band title 30, a section, sheet or dialog title 24, a card or 600-block
   title 22, figures 24 and big figures 34 (Inicio's «5», Mi plan's count,
   Pagos pendientes' total, the Caja count). Everything else is Work Sans:
   a row's first line 16 semibold, buttons 16 bold (small ones 14), sentences
   15, table cells and chips 14, second lines and hints 13, rótulos 12 bold in
   spaced capitals and pills 12 bold. Text is rosa profundo, or white on 600;
   nothing is faded.
B. **No sentence in Lora.** A load failure («No pudimos cargar tus
   reservas.»), an empty state's note, and «Hoy no quedan clases…» read in Work Sans. An
   empty or error state's title is Work Sans 16 semibold.
C. **Small text on white.** On the 100 screen, the 200 band and a 500 block you
   only see titles, figures and 19 pt bold text. Check the sheets that used to
   be 100: the phone prompt (Perfil › teléfono vacío), «Otra fecha» in
   Reservar, the country picker of a phone field, and the enlarged transfer
   QR. They are white. Congelar plan's calendar and its «Toca el primer día»
   line sit in one white card; in Mi plan › Renovar the «Tu plan actual vence
   el…» line and the start-date note are on white. On Hoy, with two Branches,
   the «Sucursal» line sits in a white card.
D. **Same weight, any state.** A chosen chip, day, segment, tab or time-wheel
   row changes its ground (600) and turns white; its letters keep their
   weight. The open tab's label is 12 bold like the others, never shrunk:
   «Disponibilidad» and «Para contactar» stay whole.
E. **Fields.** An empty field's example («tu@correo.com», «Buscar clienta»)
   is italic in the same ink; once you type, the text is upright. Labels are
   14 semibold; hints and field errors 13. The Caja count is typed in Lora 34.
F. **Links.** «¿Olvidaste tu contraseña?», «Volver», «Ver», «Ocultar» and
   «Cerrar mi cuenta» are 14 bold and underlined; a link inside a sentence
   («Regístrate») is the sentence's size, bold and underlined.
G. **Disabled.** A disabled invitation row in the Staff app and the «−» of
   Reportar una falla at its limit are in full ink with an outline or a 50
   ground, and say why in words. The time wheel's unavailable hours are
   struck through, not pale.
H. **Larger text.** In Settings › Accessibility › Display & Text Size › Larger
   Text, drag to the largest standard size (not the accessibility sizes) and
   reopen Inicio, Reservar and Hoy: text grows, nothing is cut with «…», the
   class times stay whole. At the accessibility sizes text stops growing at
   1.3 times by design.

## Test 192: Buscar clienta redesign (option A)

Start the Staff app (Test 1B) with the backend running and log in as
`camila.rojas@example.com` (Assistant); repeat with
`carolina.rivas@example.com` (Coordinator). Open **Clientas**.

A. **Field in the band.** The search field («Nombre, teléfono o correo») is
   the last thing in the 200 band, under «Buscar clienta» and the bell. No
   card asks to type «al menos dos letras»: with one letter nothing happens,
   from the second the results appear.
B. **One card before searching.** Under the band a single white card holds
   two rows, each behind a 50 disc: **Nueva clienta** «Crea su ficha si aún
   no está» (plus) and **Facturas por subir** (document) with the count in a
   600 pill when invoices wait. Each row ends in ›. **Nueva clienta** opens
   the new-client form; **Facturas por subir** opens Facturas.
C. **Results.** Type «luc»: the card goes away, the results show in one white
   card, and under them an outlined button **+ Crear clienta nueva** opens the
   form. It also shows under «No pudimos buscar clientas.» when the search
   fails. No match still reads «No encontramos a nadie» with **Nueva
   clienta**.
D. **Hoy.** The Assistant's **Hoy** shows the same outlined **Crear clienta
   nueva** button above the next class.
E. Check on the iPhone 16 Pro and the Android emulator.

## Test 193: Login with the logo and the form in a sheet (follow-up 288)

The owner's Login (2026-11-21, design follow-up 288 option A) in both apps.
JavaScript only: no migration, no API change, no native build. Run the API and
both Metro servers on your own ports, sign out, and walk the iPhone 16 Pro,
the iPad Pro 11 and the Android emulator next to
`design/client/phone/C01h-iniciar-sesion-hoja-con-logo.dc.html`, `design/staff/phone/E-A14.dc.html` and `design/staff/tablet/E-A14T-iniciar-sesion.dc.html`.

A. **No empty half.** Login opens with the Rosa 200 band from the top edge
   down to the form, the studio's logo centred in it (the Staff app with
   «Acceso del equipo» under it). The form is a white sheet with rounded
   upper corners that reaches the bottom edge; the home indicator sits inside
   the sheet. No Rosa 100 shows under it.
B. **Everything is still there.** «Correo electrónico», «Contraseña» with its
   eye, «Iniciar sesión», «¿Olvidaste tu contraseña?», and on the Client app
   «¿No tienes una cuenta? Regístrate» at the foot of the sheet under a thin
   line. There is no «Ej.: …» under the email field on Login. «Recuperar
   contraseña» still shows its example.
C. **Keyboard.** Tap «Correo electrónico»: the sheet rises above the keyboard
   with both fields and «Iniciar sesión» in view, the logo moved up above it.
   Drag the form up: white, never the band, shows under the sheet. Close the keyboard: the sheet
   settles back at the bottom.
D. **iPad.** On the iPad Pro 11 (portrait and landscape), the sheet is a
   centred column at most 560 pt wide anchored to the bottom, with the logo
   centred above it.
E. **States.** A wrong password shows «El correo o la contraseña no son
   correctos.» at the top of the sheet; Cerrar mi cuenta returns to Login
   with its notice at the top of the sheet.
F. **VoiceOver / TalkBack.** The logo reads «Emma Pilates Studio, imagen».

## Test 194: App Store review fixes

What App Review checks first, fixed before the iOS submission. Run the API on
a copy of `pilates_dev_sim`, the Client and Staff apps on the iPhone 16 Pro,
the iPad, and the Android emulator.

A. **Privacy and support from the app (5.1.1(i)).** As Lucía, **Perfil**:
   «Cuenta» shows **Soporte** and **Política de privacidad** before **Cerrar
   sesión**. Each opens the browser on
   `https://app.emmapilatesstudio.com/soporte` and `/privacidad`. In the
   Staff app, **Perfil › Ajustes** shows the same two rows after
   **Notificaciones**, also while an Administrator sees the app as someone
   else.
B. **In-person classes (3.1.3(e)).** **Comprar un plan ›** any Plan: «Qué
   incluye» starts with «N clases presenciales».
C. **No «prueba» on the courtesy Plan (2.2).** Grant tester access from the
   admin web (Test 78) to a Client without it: her Inicio and **Mi plan** say
   «Plan de cortesía». A hidden Plan still called «Acceso de prueba» from
   before is renamed on its next grant; Payments and Subscriptions granted
   earlier keep the old name until they end.
D. **Reviewer Accounts.** `store-review-accounts` names the reviewer Client
   and Trainer «Revisión tienda» (a rerun renames ones made as «Revisión
   Google Play») and refuses with `no_upcoming_sessions` (dry run too) while
   no scheduled class lies ahead.
E. **Export compliance.** Both `app.json` files set
   `ios.config.usesNonExemptEncryption: false`, so App Store Connect stops
   asking on each build (seen only on a store build).

## Test 195: Entrar con huella o Face ID (biometric device key)

The owner's bank-style model ([ADR-0112](./adr/0112-sign-in-with-a-rotating-biometric-device-key.md),
2026-11-23; canvas rows Android Main, B, C, D and iPhone iOS-1 to iOS-4):
signing out keeps fingerprint or Face ID sign-in, each phone holds a key
that changes on every use, the app opens with the system prompt by itself,
and «Usar otra cuenta» is the way to another Account. JavaScript only on the
apps (OTA); the backend needs this branch's migration and endpoints. Use a
**development build**: the iPhone 16 Pro Simulator with **Features › Face ID ›
Enrolled**, and an Android emulator with a fingerprint enrolled in
**Settings › Security** (send it with `adb -e emu finger touch 1`). On a
device without biometrics nothing below appears and Login is unchanged.

A. **The offer.** Sign in with email and password. A bottom sheet slides up:
   the fingerprint (iOS: the Face ID glyph) on a round rosa disc, «¿Entrar con
   tu huella?» (iOS «¿Entrar con Face ID?»), **Usar mi huella** (iOS **Usar
   Face ID**) and **Ahora no**. Nothing else. It does not appear after a
   recovery link signs you in.
B. **Turn it on.** Tap **Usar mi huella**: the prompt opens (iOS: Simulator
   **Features › Face ID › Matching Face**; Android: touch the sensor). The
   toast «Listo: la próxima vez entras con tu huella.» (iOS «con Face ID»)
   floats over the tab bar. Cancelling the prompt just closes the sheet;
   **Ahora no** closes it for good on this phone.
C. **Every launch asks first.** Close the app fully and open it: only the logo
   on the band shows and the system prompt opens by itself. A match lands on
   Inicio with every screen loading. Each launch exchanges the key for a new
   one (`system.biometric_keys`: the old row `rotated`, one live row).
D. **Cancel → «Hola de nuevo».** On launch, cancel the prompt (iOS **Non-matching
   Face**, then **Cancelar**; Android: tap outside or **Cancelar**). The white
   sheet shows «Hola de nuevo», **Entrar con tu huella** (iOS **Entrar con
   Face ID**, with its glyph) which opens the prompt again, and the outlined
   **Usar otra cuenta**; on Android a line under it says «"Usar otra cuenta"
   quita la huella de este celular.». The prompt does not reopen by itself.
E. **Cerrar sesión keeps the key.** **Perfil › Cerrar sesión**: the next screen
   is «Hola de nuevo» straight away (no automatic prompt); **Entrar con Face
   ID** signs in again.
F. **No connection.** On «Hola de nuevo», stop the API and tap **Entrar con
   Face ID**: after a good scan the sheet shows «No pudimos entrar. Revisa tu
   conexión e intenta de nuevo.» and keeps both buttons; start the API and try
   again.
G. **Usar otra cuenta.** Tap it: the normal form (email, password, **Iniciar
   sesión**, **¿Olvidaste tu contraseña?**, **Regístrate** on the Client app)
   replaces the sheet, the key row turns `turned_off`, and the next launch
   opens the plain Login.
H. **Perfil.** Client **Perfil › Cuenta** and Staff **Perfil › Ajustes** show
   **Entrar con huella** (iOS **Entrar con Face ID**) with a switch: «Sin
   escribir tu contraseña» while off, «Sirve cualquier huella guardada en este
   celular» (iOS «Sirve cualquier cara guardada en el Face ID de este iPhone»)
   while on. Off revokes the key on the server. Since Test 211 the switch
   stays after «Ahora no» and when iOS refuses Face ID to the app.
I. **The server ends it.** Changing or recovering the password, deactivating a
   Staff Member, or closing the Account revokes every key of the Account; the
   phone's next launch prompts, gets 401 `biometric_key_invalid`, forgets the
   key and shows the plain Login. Sending a key that was already exchanged
   (`curl` the old `deviceKey`) revokes the installation's live key too
   (`reuse_detected`).
J. **Phones from PR #372.** A phone that turned biometrics on before this
   change opens locked, unlocks with one prompt (Android asks once more to
   store the new key) and keeps working; if no key can be stored it stays
   signed in and the offer shows again.

## Test 196: the Client app on iPad and Android tablets (follow-up 289)

The owner's tablet layouts for every Client screen (2026-11-24, boards
`design/client/tablet/`, follow-up 289). The app now
runs as a tablet app: `ios.supportsTablet` is on, the iPad turns to every
orientation, and an Android tablet (shorter side 600 dp or more) lifts the
manifest's portrait lock at launch through `expo-screen-orientation`. Phones
stay upright. **This needs a native build**: an older development build still
opens the iPad in iPhone mode and has no orientation module. Build locally
(Test 45's local builds: `npx expo prebuild`, then `xcodebuild` for the
Simulator and `./gradlew assembleDebug`) or use the 1.2.3 builds. Use the API
on a copy of the fixtures, sign in as Lucía, and walk the iPad Pro 11 (M4) in
portrait and landscape, an Android tablet emulator (for example a
2560 × 1600, 320 dpi AVD: 1280 × 800 dp) in both orientations, and the iPhone
16 Pro. Compare each screen with its `NNT … (Tablet).dc.html` board.

A. **When.** From a window 768 pt wide the tablet layout applies, in either
   orientation. The iPad and the Android tablet rotate; the iPhone and an
   Android phone stay upright. The iPad shows the app full screen, never in
   the small iPhone frame.
B. **Tab bar.** On a tablet the white bar shows the four tabs centred in one
   row, each 48 pt tall with the icon beside the label; the open tab is the
   600 pill with white icon and label. Tapping a tab opens it on its root
   screen, as on the phone. The bar hides on the same task screens as on the
   phone (plans, payment, Congelar plan, booking an Evaluation, Reprogramar,
   Editar perfil, Cambiar contraseña, Envíanos tu opinión, Cerrar mi cuenta).
C. **Page and header.** Content keeps 40 pt from both sides. The Rubor band
   pads 40 pt and its title is Lora 36; on a pushed screen the white back
   button sits left of the title on the same row, and «Marcar leídas» on
   Notificaciones sits at the end of that row.
D. **Sign-in pages (01T, 20T, 21T).** Iniciar sesión, Recuperar contraseña
   (and «Revisa tu correo») and Crea tu contraseña show the logo on the
   Rubor screen (380 pt on Iniciar sesión, 300 pt on the other two) and a
   560 pt white sheet anchored to the bottom with the page's title, text,
   fields and button. Recuperar contraseña keeps a white back button at the
   top left. On the first-load screen the logo is 300 pt.
E. **Inicio (02T).** Everything sits in a centred 720 pt column, the band's
   date, bell, avatar and greeting too. With a next class and a plan, the two
   cards sit side by side; «Reservar otra clase» is full width; the promotion
   card is 720 pt wide (narrower on a 768 pt window, never overflowing); the
   two quick accesses share a row.
F. **Reservar and Detalle de sesión (03T, 04T).** The band holds the title,
   the branch pill and, when it applies, the week's notice; wider than
   1000 pt (landscape) the pills move to the title's row. Below, a 392 pt
   panel from the left edge holds the days, the class types and the list
   (it scrolls and pulls to refresh); a rule separates the right panel,
   which says «Elige una clase» until a class is tapped. Tapping a class
   tints its row and shows its detail on the right, with «Reservar esta
   clase» (or the waitlist button) and its note in a white bar at the foot of
   the panel. Booking from there works as on the phone (toast, Mis reservas,
   the list refreshes). Detalle de sesión is not a separate screen on a
   tablet.
G. **Mis reservas and Historial (05T, 07T).** The Próximas · Historial
   switch sits in the band beside the title, 340 pt wide. The next-class
   hero is full width and the other bookings go two per row; the history
   groups each month over its classes two per row.
H. **Reprogramar (06T).** Your current booking in a 300 pt column, the other
   classes of the day beside it; «Confirmar cambio» and its note centred at
   480 pt in the footer.
I. **Planes y pagos (08T–12T).** Elige tu plan: the plans as cards two per
   row, each row's cards the same height. Detalle del plan: price and «Qué
   incluye» on the left, the start date and «Desglose» on the right, «Pagar»
   centred at 480 pt in the footer. Pago: the amount on top, «1 · Paga con
   el QR» and «2 · Sube tu comprobante» side by side, «Enviar comprobante»
   at 480 pt. Estado del pago: a centred 480 pt column. Mi plan: the plan,
   «Renovar mi plan» and notes on the left, Freeze, «Detalles» and «Tu plan»
   on the right. Congelar plan: a centred 560 pt column.
J. **Evaluación nutricional (13T–15T).** With nothing booked: the offer and
   the nutritionist in a 300 pt column, the booking card with days and times
   beside it. With a booked Evaluation: the coming ones on the left, «¿Otra
   evaluación?» and «Anteriores» on the right. Confirma tu cita: a centred
   520 pt column with its button at the same width.
K. **Invita a una amiga (16T).** The code card and «Cómo funciona» on the
   left, «Tus invitadas» on the right.
L. **Mis facturas (17T).** The invoices in the 392 pt panel with the NIT
   note under them; the right panel says «Elige una factura» («Toca una
   factura de la lista para ver sus datos y descargarla aquí.») until one is
   tapped, then shows «Factura» with its data and «Descargar» in a white bar
   at the panel's foot. With no invoices the page shows «Aún no tienes
   facturas» as on the phone. Opening an invoice from its notification still
   shows the full invoice screen.
M. **Perfil (18T).** Your card, «Cerrar sesión», the version and «Cerrar mi
   cuenta» in a 300 pt column; the three lists beside it (on a tablet
   «Cerrar sesión» is not repeated in «Cuenta»).
N. **The rest (19T, 22T–25T).** Notificaciones in a centred 640 pt column;
   Editar perfil 560 pt (and its button); Cambiar contraseña 480 pt; Cerrar
   mi cuenta in two columns (what happens on the left; the data note,
   promotions, password, «Cerrar mi cuenta» and «Cancelar» on the right,
   with no footer); Envíanos tu opinión 560 pt.
O. **States.** Loading, empty and error states show inside the same
   column or panel as the screen.
P. **The phone is unchanged.** On the iPhone 16 Pro every screen above looks
   as before: labels under the tab icons, the back button above the title,
   one column. The Staff app is unchanged on every device.

## Test 197: phones checked by libphonenumber

Every phone rule now comes from Google's libphonenumber metadata
(`libphonenumber-js`, full "max" metadata), decision 27 of
`decisiones-emma-pilates.md` (2026-11-25). A number is accepted when it is
valid for the chosen country and is a mobile (or a US/Canadian number, which
may be either). No prefix or length is kept by hand. The stored shape is the
same as before, `+<code> <national digits>`, so no migration. The apps and the
admin web share `packages/phone-number`; the backend reads the same metadata
in `apps/backend/src/phone/contact-phone.ts`. An OTA carries it: the
fingerprints of both apps do not change. Use a copy of `pilates_golden`.

A. **A Bolivian mobile starting with 5.** In the Client app's **Editar
   perfil** (iPhone 16 Pro and Android), type `57007684` with **🇧🇴 +591**
   and save: Perfil shows `🇧🇴 +591 57007684`. The same number is accepted by
   **Regístrate**, the Staff app's **Nuevo cliente**, and the admin web's
   **Nuevo miembro**, **Editar miembro** and a client's **Editar perfil**.
B. **A fixed line is refused.** `22123456` (La Paz) under Bolivia shows «Ese
   número no parece un celular de Bolivia.» and nothing is sent; so does
   `5123456` (seven digits). Spain: `612 34 56 78` is accepted,
   `912 34 56 78` (Madrid) refused with «… de España.».
C. **Other countries.** Argentina accepts `9 11 1234 5678` and the local
   `11 15 1234 5678`, both stored as `+54 91112345678`; Perú `912 345 678`;
   Estados Unidos `(201) 555-0123` as `+1 2015550123`. The placeholder is the
   digits of the country's example mobile («8 dígitos» for Bolivia, «9
   dígitos» for Perú).
D. **The country list.** It offers every country libphonenumber knows (about
   245), A–Z by Spanish name, with the chosen country first and the same
   «Frecuentes». A stored `+1 4165550123` opens as Canadá.
E. **Stored numbers still count.** `+591 70011001`, `+591 7001-1001`,
   `70011001`, `+54 9 11 1234 5678` and `+51 912345678` show without
   «Celular incompleto»; `+591 7000004` and `+591 22123456` show it.
F. **The API and the tester script.** `POST /api/v1/client-registrations`
   with `phone: "+591 57007684"` registers; `"+591 22123456"` answers `400`.
   The `20261120-android-test-studio` script takes a client with
   `+591 57007684` and refuses `2 2123456` with `client_phone_invalid`.

Specs: `packages/phone-number/src/phone-number.spec.ts` and
`country-names.spec.ts`, `apps/backend/src/phone/contact-phone.spec.ts`,
`android-test-studio/params.spec.ts`, `phone-field.spec.tsx` (both),
`new-client-phone.spec.tsx`, `staff-create.spec.tsx`.

## Test 198: walkthrough fixes that need no new design (mejoras del recorrido 3, 7, 12, 14, 17, 22, 25)

The owner's walkthrough of 25–26 Nov 2026 (`mejoras-recorrido.md`). Run the
API and the worker on a copy of `pilates_golden` (Test 2, Test 46), Metro for
both apps, and use the iPhone 16 Pro and the Android emulator. Every email
link comes from `apps/backend/.data/email-capture/` (Test 34).

A. **A stalled email check (n.º 3).** Register a Client in the app, stop the
   API, then open the verification link on the phone. «Verificando correo»
   gives way within 15 seconds to «No pudimos verificar tu enlace» · «Revisa
   tu conexión e inténtalo de nuevo.» with **Reintentar** and **Ir a iniciar
   sesión**. Start the API and tap **Reintentar**: «Correo verificado». If the
   first try did reach the server and only its answer was lost, the retry
   reads «Enlace ya utilizado» · «Si ya verificaste tu correo, puedes iniciar
   sesión.»: the server answers a used token as `invalid`, never verifying it
   twice.
B. **Signing out after a link (n.º 17).** Verify an email from its link, tap
   **Ir a iniciar sesión**, log in, then Perfil › **Cerrar sesión**: Login,
   not «Enlace no válido». The same after an activation link (Staff app, a
   new Staff Member's link) and after a recovery link (both apps): signing
   out never reopens the used link. A new link opened later still shows its
   own screen. A sign-in link opened while signed in is forgotten too: signing
   out afterwards opens Login.
C. **The invoice picker (n.º 25).** Staff app as Paola: Pagos ›
   Facturas por subir › Mariana › **Subir factura**. The sheet offers only
   **Elegir una imagen** and **Elegir un PDF** (no «Tomar foto»). Each one
   closes the sheet and then opens the phone's picker; on iOS it no longer
   fails with «No pudimos subir la factura. Revisa tu conexión…». If the
   picker itself fails, the screen says «No pudimos abrir tus archivos.
   Inténtalo de nuevo.» The Client app's receipt picker opens straight from
   its button, with no sheet, so it never had this race.
D. **A Guest Pass needs a paid Plan (n.º 22, owner's decision of 26 Nov).**
   Register a friend with the code of a Client who has never bought a Plan
   (or holds only a Courtesy Access or her own Guest Pass) and verify her
   email: the Account is created and logs in, with no Guest Pass on Inicio.
   Repeat with the code of a Client whose paid Plan is in force (Lucía): the
   friend gets «Tu clase gratis de invitada». `GET
   /api/v1/clients/current/referrals` answers `codeActive: true` for the
   paying host and `false` for the other; the app screens that use it come
   with their design.
E. **The receipt notice settles for everyone (n.º 12).** With two
   Administrators (Paola and one you create in Personal), submit a transfer
   receipt as a Client, then confirm it as Paola. Both Administrators'
   «Tienes un comprobante de pago pendiente de revisión.» are read
   (`select account_id, read_at from system.notifications where
   business_event_key = 'payment-submitted:<payment id>'`). The server
   already did this (Test 141); the Staff app shows a read notice almost like
   an unread one, which the redesign addresses.
F. **Faster uploads (n.º 7 and 14).** Both apps now ask for the upload's
   state every 0.25 s instead of 0.7 s, and a profile photo travels at
   1024 px (a receipt or invoice photo stays at 2048 px). Locally, a 2048 px
   receipt went from 1.32 s to 0.96 s from declaring to READY, and a profile
   photo from 0.75 s (781 KB) to 0.50 s (196 KB). On a phone most of the
   remaining time is the PUT over the mobile network, which the smaller
   profile photo cuts by three quarters. Read the production numbers with
   the query of Test 53 step 4.

## Test 199: walkthrough designs — sign-in and forms (mejoras del recorrido 4, 5, 6, 15, 18)

The owner approved these boards on 26 Nov 2026 (C01e2, C01c2, C01q, C01r,
C01b3–C01b6, C25c, C25d). Run the API and the worker on a copy of
`pilates_golden`, Metro for both apps, the iPhone 16 Pro and the Android
emulator. Emails land in `apps/backend/.data/email-capture/` (Test 34).

A. **An unconfirmed email on Login (n.º 4, C01e2).** In the Client app
   register a new Client and leave «Revisa tu correo» with **Iniciar
   sesión**. Log in with that address and its password: instead of «El
   correo o la contraseña no son correctos.» Login shows «Todavía no
   confirmaste tu correo · Te enviamos un enlace a … Ábrelo para activar tu
   cuenta y después inicia sesión.» with **Reenviar correo**, which opens
   «Revisa tu correo» and sends the email again. Any other address keeps the
   generic message (the server still answers the same for both).
B. **Confirmed elsewhere (n.º 4, C01c2).** With «Revisa tu correo» open,
   confirm the email from its link in a browser
   (`POST /api/v1/client-email-verifications` with the captured token). Send
   the app to the background and back, or reopen it: it goes to Login with
   «Tu correo ya está confirmado. Inicia sesión para entrar.», the email
   field already holding the registered address (C01c2). The server
   answers `POST /api/v1/client-registrations/status-checks` with
   `{ "registrationContinuation": … }` as `pending`, `verified` or `expired`.
C. **Only the Face ID offer (n.º 5, C01q, C01r).** On a phone with Face ID
   or a fingerprint enrolled, sign in for the first time: iOS or Android
   does not ask to save the password; only «¿Entrar con Face ID?» (or the
   fingerprint) appears. On a phone without biometrics (the emulator with no
   fingerprint enrolled) the email and password fields keep autofill and the
   system may offer to save the password, with no biometric offer. Same in
   the Staff app. The Simulator cannot show the system prompt reliably;
   check on real phones.
D. **Buttons at the end of the form (n.º 6, C01b3, C01b4).** With the
   keyboard open, «Crear cuenta» and «¿Ya tienes una cuenta? Inicia sesión»
   sit after the last field and scroll with it; nothing is pinned over the
   keyboard. The same in «Crea tu contraseña» / «Crea una contraseña nueva»
   (links), «Cambiar contraseña», «Envíanos tu opinión» and the Staff app's
   «Nueva clienta» (its note and «Crear cuenta» on a white card at the end).
E. **Always-on buttons (n.º 15, C25c, C25d).** In «Envíanos tu opinión» tap
   **Enviar comentario** with nothing chosen: «Elige el tipo de comentario»
   appears under the chips, «Escribe al menos 10 caracteres.» under a short
   text, and the screen scrolls back up; nothing is sent. «Guardar
   contraseña» and «Activar cuenta» likewise mark the missing fields on tap.
F. **A referral code on «Crea tu cuenta» (n.º 18, C01b5, C01b6).** The
   example reads «Ej.: LUCIA». Type Lucía's code (`lucia@example.com`'s, see
   Perfil › Invita a una amiga): after a moment «Código de Lucía» with a ✓
   shows under the field and «Recomendación de una amiga» is marked with «La
   marcamos por el código de Lucía.» A Trainer's code marks «Una
   instructora». A code nobody holds shows «No encontramos el código … Revisa
   cómo lo escribiste.» after an alert circle and **Crear cuenta** creates
   nothing. The open field keeps «¿Tienes un código de referido?» above it
   with an up chevron (tapping it closes the field and drops the code), the
   «La marcamos…» line starts with a check, and while a valid code is typed
   the other «¿Cómo nos conociste?» chips do not respond. With the code
   field focused on a phone (iPhone 16 Pro, the emulator) the form scrolls
   so the field and «Código de Lucía» sit above the keyboard. The «¿Te
   invitó Lucía?» sheet (C01b8) shows the gift on a round disc above a
   centred title and note.
   `GET /api/v1/referral-codes/lookup?code=lucia` answers without a
   credential: `{ code, status, holderFirstName, holderKind }`.

## Test 200: walkthrough designs — notifications and comments

The owner approved these boards on 26 Nov 2026 (`aprobacion-disenos-recorrido.md`
rows 3–6): C19, C19c, C19d, E-F06, E-F15 (n.º 10), E-F07 (n.º 12), and E-F20,
E-F18, E-F25, E-F26, E-F19 (n.º 11). Run the API and the worker on a copy of
`pilates_golden` (Test 2, Test 46), Metro for both apps, and use the iPhone 16
Pro and the Android emulator. The new API pieces are additive: `DELETE
/api/v1/notifications/{id}`, `POST /api/v1/notifications/{id}/restore`,
`review` and `feedback` on each notification, `type` on `GET
/api/v1/administrator/feedback`, and `GET /api/v1/administrator/feedback/{id}`.

A. **Swipe a notification away (n.º 10, Client app).** As Lucía, Inicio's bell
   › Notificaciones. Swipe a notice to the left: «Borrar» shows on the 600
   ground. Tap it: the notice leaves, «Nuevas · N» counts one less, and «Notificación
   borrada» shows with «Deshacer» over the tab bar for about five seconds.
   «Deshacer» brings it back in place. With VoiceOver or TalkBack the row
   offers «Borrar» as an action. There is no «Borrar todas»; «Marcar leídas»
   stays. In the database the row keeps its data with `deleted_at` set
   (`select id, deleted_at from system.notifications where account_id = …`);
   «Deshacer» clears it. A notice removed more than two minutes ago answers
   `404 notification_not_found` to `POST …/restore`.
B. **The same in the Staff app (E-F06, E-F15).** As any Staff Member,
   Perfil › Notificaciones: swipe a single notice or one inside an opened group;
   a group row itself does not swipe. «Marcar todo leído» stays.
C. **A month of notifications.** Back-date a notice of yours past 30 days
   (`update system.notifications set created_at = now() - interval '31 days'
   where id = …`, on your copy only): it leaves the list and the bell's count
   in both apps.
D. **Reviews for the Administrator (n.º 12, E-F07).** As a Client submit a
   transfer receipt; as Paola open Notificaciones. «Por revisar» on top reads
   «<Client> · <plan> · Bs <amount>», «Comprobante por revisar» and the time,
   and opens Revisar pago. Approve it and go back: it moves to the dimmed «Ya
   revisados» card with a ✓ and no chevron, «Pago de <Client> aprobado por
   Paola · hace un momento» and «<plan> · Bs <amount>». A rejected receipt reads
   «rechazado por»; a Freeze reads «Congelamiento de <Client> aprobado por …»
   with «Del lun 23 al dom 29 nov». They are no longer grouped as «N
   comprobantes recibidos». Every other notice keeps its grouped rows.
E. **A comment's notice (n.º 11, E-F20).** As Lucía send «Envíanos tu opinión»;
   as Paola the comments group lists «Lucía … · Problema: «<start of the
   text>…»» and «App de clientas · Hace un momento», opens that comment, and
   ends with «Ver todos los comentarios».
F. **Comentarios (E-F18, E-F25, E-F26).** As Paola, Perfil › «Comentarios»
   (only the Administrator sees the row). The tabs read «Nuevos · N»,
   «Revisados» and «Resueltos»; each card shows the initials, the name, «hoy
   11:20», «Problema · App de clientas» and the text. «Filtrar» opens «Filtrar
   comentarios» with Tipo (Todos, Problema, Sugerencia, Otro) and App (Las
   dos, Clientas, Personal); «Ver N comentarios» counts the choice. After it
   the button reads «Filtrar · 2» and one chip «Problema · Clientas» with
   «Quitar filtro» clears both. «Quitar filtros» in the sheet does the same.
G. **One comment (E-F19).** The detail shows who sent it («Clienta · email»),
   the type, the text, «App de clientas · 1.1.0 · iOS 26.2», «Enviado» with the
   day and time, «Estado» (Nuevo, Revisado, Resuelto) and «Qué cambiamos»,
   the internal note. «Guardar» triages it like the admin web (Test 80): the
   web shows the same status and note, and `system.audit_records` holds
   `feedback.triaged`.

## Test 201: walkthrough designs — payments, profile photo, invoice and referrals

The owner's approved boards for walkthrough n.º 6 (Editar perfil), 7, 9, 13,
14, 20, 22, 23, 24 and 25 (canvas «Mejoras del recorrido»: C10u, C10b, C10v,
C10c, C11n, C22c, C22d, E-D19, E-D20, E-D27, E-D28, E-D29, E-D30, C16, C16s, C16g,
C16h). Run the API and the worker on a copy of `pilates_golden` (Test 2,
Test 46), Metro for both apps, and use the iPhone 16 Pro and the Android
emulator.

A. **The receipt (C10u, C10b, C10v, C10c).** As Mariana, buy «Paquete de 8
   clases» by transfer and tap «Elegir comprobante». The upload starts as soon
   as the photo is chosen: the row reads «Subiendo comprobante» with a bar and
   the percentage, and «Enviar comprobante» is off with «Espera a que termine
   de subir». Then «Comprobante listo» with an outlined **Cambiar** and the ×,
   the title whole on a 390–402 pt phone;
   the row itself no longer opens the picker. Tap the thumbnail: «Tu
   comprobante» over the whole screen, «Revisa que se lean el monto, la fecha
   y el destinatario.», **Cambiar comprobante** and **Cerrar**. Open «¿Necesitas
   factura?» with an empty NIT: «Completa el NIT o CI, o cierra la factura»
   under the button. The percentage follows the steps (declared, sent,
   finalized, ready, attached), not each byte. The paid Evaluation's receipt
   uses the same row, with «Cambiar» and the ×, without the big view.
B. **Notifications after the receipt (C11n).** On a phone that was never
   asked for notifications, send the receipt: over «Tu pago está en revisión»
   the sheet «Te avisamos cuando aprobemos tu pago» · «Activa las
   notificaciones y te escribimos apenas el estudio revise tu comprobante.»
   with **Activar notificaciones** and **Ahora no**. After «Ahora no», neither
   this sheet nor the booking one (C04n) comes back for thirty days; once the
   phone has answered the system prompt, never again.
C. **The profile photo (C22c, C22d).** Client app: Perfil › Editar › Cambiar
   foto. The new photo shows in the circle at once, under a ring while it
   uploads; there is no «Subiendo foto…» line and «Guardar cambios» stays on.
   Stop the API before choosing to make it fail: the photo stays, with «No
   pudimos subir tu foto. Tus otros cambios sí se guardaron.» and
   **Reintentar**, which sends the same photo without opening the picker.
   **Quitar foto** shows beside **Cambiar foto** for a first photo too, while
   it uploads and after it fails; after a failure it takes the photo away and
   the initials come back. On Android the picker's photo shows under the ring
   right after choosing it, never the initials while it is prepared, and it
   stays until the uploaded one has loaded.
   Staff app: Perfil › Cambiar foto behaves the same, with «No pudimos subir
   tu foto.» (Perfil has no other fields to keep). «Guardar cambios» now ends
   the Editar perfil form and scrolls with it, never pinned over the keyboard
   (walkthrough n.º 6).
D. **The Staff invoice (E-D19, E-D20, E-D27, E-D28, E-D29, E-D30).** As Paola,
   Pagos › Facturas por subir › a payment with invoice data. The dashed box
   reads «Toca para elegir un PDF o una imagen, hasta 10 MB» and opens the
   sheet, like the button, which reads **Elegir factura**. Choose a photo:
   «Factura lista» · «Foto · toca la miniatura para verla» with **Cambiar** and
   the ×; the thumbnail opens «Tu factura» big («Pellizca para ampliar. Revisa
   que se lean el NIT, el nombre y el monto.», **Cerrar**, **Cambiar**). Choose
   a PDF of two pages: it starts uploading at once («Subiendo factura», a bar
   and the percentage), then shows its name and «PDF · 2 páginas · size».
   Tap it (E-D29): a white page with the file name as the title, **× Cerrar**,
   the first page on a bordered sheet, «Página 1 de 2» between two arrows,
   «Desliza para pasar de página.» and **Cambiar**; swipe or tap the right
   arrow for «Página 2 de 2»; **Cambiar** closes it and opens the sheet.
   Tapping **Subir factura** while the PDF still uploads waits for it. Stop
   the API before choosing a PDF: «No se pudo subir» on the row and «No
   pudimos subir la factura. Revisa tu conexión e inténtalo de nuevo.» with
   **Reintentar** (uploads it again, sends nothing), **Elegir otro archivo**
   and **Cancelar**. Nothing is attached until **Subir factura**; then
   «Factura subida» as before. Cancelling the picker after **Cambiar** keeps
   the file already chosen; the × clears it.
E. **Invita a una amiga (C16, C16s, C16g, C16h).** As Lucía (paid Plan in
   force), the code card is the deep-rose hero: white code, outlined white
   copy button, a white **Compartir tu código** with the share icon (also in
   the Staff app's «Tu código de referido», E-F13) and a white **Editar
   código** link. **Compartir tu código** opens the phone's own share sheet with the
   text and `https://links.emmapilatesstudio.com/client/invite/LUCIA`. «Tus
   invitadas» shows under each status its next step: «Todavía no reservó su
   clase gratis.», «Si compra su primer plan, ganas una clase.» or «Ganaste 1
   clase. Ya está en tu plan.». «Cómo funciona» ends with «Puedes invitar a una
   amiga por mes.». As Mariana (no Plan) the card shows the code with «Se
   activa cuando compres un plan.» and a white **Comprar un plan** on the
   deep-rose card, which opens the Plans; there is no share or edit button,
   and no «Tus invitadas» while she has invited nobody. The link itself opens no page yet
   (CW01 waits for approval).

## Test 202: the invite link and the guest's Inicio (mejoras del recorrido 13, 19, 22)

The owner approved CW01, CW01b, CW01c, C01b8, C02f, C05j and C02j on 26 Nov
2026. Run the API and the worker on a copy of `pilates_golden`, Metro for the
Client app, the iPhone 16 Pro and the Android emulator.

A. **The link on a computer (CW01c).** Open
   `http://127.0.0.1:<port>/client/invite/LUCIA` (use Lucía's code from Perfil
   › Invita a una amiga) in a desktop browser: «Lucía te regala tu primera
   clase», «SU CÓDIGO», the code, and **App Store** and **Google Play**. An
   unknown code shows «Tu primera clase en Emma Pilates Studio» and the two
   stores. The page source carries `og:title`, `og:description` and
   `og:image` (`https://app.emmapilatesstudio.com/compartir.png`), so
   WhatsApp draws a card. As on the board, the title and the code are in
   Lora and the rest in Work Sans, the block sits in the middle of the
   window, and the code card has its shadow. The code of a Client without a
   paid Plan in force (Mariana, Sofía) reads «Mariana te invita a Emma
   Pilates Studio» and «Usa su código MARIANA al crear tu cuenta.», with no
   free class, as a Trainer's does.
B. **iPhone (CW01).** With an iPhone user agent (Safari on the Simulator) the
   page has one button, **Copiar código y abrir App Store**: it copies the
   code and opens the App Store.
C. **Android (CW01b).** `curl -I -A "Android" …/client/invite/LUCIA` answers
   302 to `https://play.google.com/store/apps/details?id=com.emmapilates.client&referrer=invite_code%3DLUCIA`.
D. **With the app installed.** The Client app claims `/client/invite/*`
   (Apple association and the Android intent filter; needs the 1.3.0 build).
   Opening the link signed out opens «Crea tu cuenta» with the code written,
   «Código de Lucía ✓» and «Recomendación de una amiga» marked; signed in it
   is ignored.
E. **After installing (CW01b, C01b8).** Android: on the first launch the app
   asks Google Play for the install referrer once and «Crea tu cuenta» opens
   with the code. iPhone: the first time «Crea tu cuenta» opens with no code
   it reads the clipboard once (iOS asks to allow pasting) and, for a live
   Client code, offers «¿Te invitó Lucía? · Usa su código y tu primera clase
   es gratis.» with **Usar código LUCIA** / **No, gracias**. A build older than
   1.3.0 reached by an update offers neither and keeps working.
F. **The guest's Inicio (C02f).** Register a friend with the code of a host
   with a paid Plan and verify her: Inicio's card reads «Te invitó Lucía»
   (with her initials), «Tu clase gratis de invitada», «Úsala antes del …»
   and a full-width white **Reservar mi clase gratis**, which opens Reservar.
   The card comes before the promotions, and there is no «Accesos rápidos»
   while she only holds the pass (no «Invita a una amiga» either). `GET
   /api/v1/clients/current/subscription` carries `guestPass.hostFirstName`
   and `hostInitials`.
G. **Booking it (C05j).** Book a class with the pass: «Reserva confirmada ·
   Usaste tu clase gratis. ¡Te esperamos el sáb 28 a las 13:00!» with the
   class's day and time.
H. **A code that was not active (C02j).** Register a friend with the code of
   a Client without a paid Plan and verify her: Inicio shows «El código de
   Lucía todavía no está activo · Esta vez tu cuenta no incluye la clase
   gratis.» above «Elige tu plan y empieza a moverte». The subscription
   answers `inactiveInvite: { hostFirstName }` while she has never had a
   Plan and the host still has no paid Plan.
I. **Code lookups are limited per address.** From one machine, ask
   `GET /api/v1/referral-codes/lookup?code=LUCIA` (or open
   `/client/invite/LUCIA`) 31 times within a minute: the 31st answers `429
   rate_limit_exceeded` with `Retry-After`, while other routes from that
   address still answer. Typing a code on «Crea tu cuenta» never comes near
   the limit.

## Test 203: class detail knows your bookings (mejoras del recorrido 1)

Boards C04p and C04q. Run the API on a copy of `pilates_golden` and Metro for
the Client app on the iPhone 16 Pro, logged in as a fixture Client with an
active Plan and classes left.

A. **A class she booked (C04p).** Book a class from Reservar, then open the
   same class again from Reservar. The footer says «Ya reservaste esta clase»
   after a check, with **Cancelar reserva** instead of «Reservar esta clase»,
   and «Cancelas gratis hasta el vie 20 nov a las 07:30.» (or «hoy» /
   «mañana a las …», with the month otherwise and a final period) while the
   free-cancellation window is still open.
B. **Cancelling it there.** Tap **Cancelar reserva**: «¿Cancelar esta
   reserva?» asks first; **Sí, cancelar reserva** cancels it and the footer
   turns back to **Reservar esta clase**. Mis reservas no longer lists it.
C. **Another class at that time (C04q).** With that class booked, open a
   class in another Branch that overlaps it. «Reservar esta clase» is off and
   says under it «Ya tienes Mat Pilates a las 10:00 ese día. Cancélala antes
   si prefieres esta.» (her class's name and start). **Ver esa reserva** opens
   Mis reservas, where that booking is listed. A class that starts exactly
   when hers ends is not blocked.
D. **The API.** `GET /api/v1/sessions/{id}` as the Client answers
   `yourBooking: { relation: "this_class" | "overlapping", bookingId,
   classTypeName, startsAt, endsAt }`, or `null` when she holds none; Staff
   get no `yourBooking`. A cancelled booking does not count. An app build
   without this change ignores the field and keeps working.

## Test 204: one left margin, error screens and profiles (mejoras del recorrido 3, 8, 16)

Boards SYS «un solo margen», C11, C01k, C01k2, C01k3, C18, C18s, E-F01,
E-F02, E-F03, E-F23 and E-F24. Run both apps against the local API.

A. **One left edge (n.º 8).** On any screen with the pink band in either
   app (Estado del pago, Mis facturas, Perfil, Horario), the back button,
   the band's title, the section titles, the left edge of the white cards
   and the footer buttons all start 16 pt from the screen's edge. The text
   inside a card starts 16 pt further in. Section titles no longer sit 4 pt
   inside the cards' edge.
B. **The email link fails (C01k2).** Stop the API, then open a verification
   link in the Client app: the band shows the mail icon on a white disc and
   «No pudimos verificar tu enlace»; a white card reads «Revisa tu conexión e
   inténtalo de nuevo.»; the white footer at the bottom holds **Reintentar**
   and **Ir a iniciar sesión**. Start the API and tap **Reintentar**.
C. **The link was already used (C01k3).** After a failed try whose request
   did reach the server, **Reintentar** shows «Enlace ya utilizado» and «Si
   ya verificaste tu correo, puedes iniciar sesión.» with **Ir a iniciar
   sesión** alone on the footer. A first try with a used or expired link
   shows «Enlace no válido» the same way.
D. **The email is verified (C01k).** A fresh link shows the check on the
   disc, «Correo verificado», «Tu cuenta está lista. Ahora puedes iniciar
   sesión.» and **Ir a iniciar sesión** on the footer, laid out like Estado
   del pago (C11).
E. **Client Perfil (C18, C18s).** «Cuenta» holds only **Cambiar contraseña**
   and the Face ID switch (where the phone has it); since Test 208
   **Cerrar sesión** is a card of its own at the end. A last
   section, «Ayuda y legal», holds **Envíanos tu opinión**, **Soporte** (with
   «Contacto y WhatsApp del estudio» under it) and **Política de
   privacidad** with a shield icon; Soporte and the policy open
   `app.emmapilatesstudio.com/soporte` and `/privacidad`. There is no
   «Términos y condiciones» row: the public site has no terms page yet.
F. **Staff Perfil (E-F01, E-F02, E-F03).** Sign in as each role. The
   identity is a deep-rose card: the white avatar with the initials or the
   photo, the name in serif, the email and the phone, **Cambiar foto** as an
   underlined white link (**Quitar foto** beside it once she has a photo)
   and, for everyone but an Administrator, the note «Tu nombre y tu correo
   los actualiza administración.» (item 8: no note for an Administrator). Below, serif titles outside white cards: «Tu cuenta» (Rol,
   Sucursal or Sucursales), «Ajustes» and «Ayuda y legal». Every row has its
   icon on a round pale disc.
G. **Staff rows per role (E-F03, E-F23 scrolled).** Administrator's Ajustes:
   **Mi QR de cobro**, **Ver la app como…**, **Comentarios**,
   **Notificaciones**, **Cambiar contraseña**, **Cerrar sesión**. Trainer
   (E-F01, E-F24): **Mis pagos**, **Mi QR de cobro**, **Tu código de
   referido**, **Notificaciones**, **Cambiar contraseña**, **Cerrar sesión**.
   Assistant (E-F02): **Mis pagos** with «Último: …», **Mi QR de cobro**,
   **Notificaciones**, **Cambiar contraseña**, **Cerrar sesión**. Each role's
   «Ayuda y legal» holds **Envíanos tu opinión**, **Soporte** and **Política
   de privacidad**, and every row opens what it opened before. Since Test 208
   **Cerrar sesión** leaves «Ajustes» for its own card after «Ayuda y legal»,
   and since Test 209 the groups are «Tus pagos» / «Administración»,
   «Ajustes» and «Ayuda», with Rol and Sucursal in the header.
H. **Seeing the app as someone.** As an Administrator, use **Ver la app
   como…**: Perfil hides the photo links, **Cambiar contraseña**, **Cerrar
   sesión** and **Envíanos tu opinión**, and shows **Dejar de ver como …** at
   the end of Ajustes.
I. **Staff screens on the same edge.** Step A holds on every Staff screen
   too (Hoy, Agenda, Pagos, Comentarios, Notificaciones, Mis pagos), lists
   and fixed footers included.
J. **Images and invoices (E-D19, E-D30, C10v).** The invoice drop box has a
   solid outline with a dashed line just inside it. Opening the uploaded
   invoice, the attached receipt (Client) or a QR shows a white page with
   the serif title and **Cerrar** with its × on one row, the image under it
   and the note under the image, on no inner card.
K. **Comentarios (E-F18, E-F19).** The comments are rows of one white card
   split by hairlines: two initials, two lines of text with «…», a chevron.
   **Filtrar** has a tag before it. In a comment, **Guardar** stays on the
   white footer at the bottom while the page scrolls.
L. **«Borrar» for screen readers.** With VoiceOver or TalkBack on, a
   notification row in either app offers «Borrar» among its actions.

## Test 205: sharing the referral code from one card (mejoras del recorrido 26, 27)

Boards C16, E-F13, E-F14, E-F21 and E-F22. Run the API on a copy of
`pilates_golden` and Metro for both apps, the Client app on the iPhone 16 Pro
and the Staff app on the Android emulator.

A. **The Client's card.** In the Client app open Perfil → «Invita a una
   amiga». One card holds the code on a single line (a long code shrinks,
   never wraps), **Copiar código** («Código copiado»), **Compartir tu código**
   (the system sheet with `https://links.emmapilatesstudio.com/client/invite/CODE`)
   and **Editar código**, which edits it in place.
B. **The Trainer's card.** Log in to the Staff app as a fixture Trainer and
   open Perfil → «Tu código de referido». The same card on Rosa Emma 600, with
   «Cómo funciona» in three steps («Compartes tu código o tu enlace con tus
   clientas», «Ella instala la app y crea su cuenta con tu código», «Queda
   registrada como tu clienta»). **Compartir tu código** sends «Crea tu cuenta
   en Emma Pilates Studio con mi código CODE.» with the link, and promises no
   free class.
C. **Attribution.** Open the Trainer's link on a desktop browser: «Ana te
   invita a Emma Pilates Studio» with both stores. Register a new Client with
   that code: the admin web's Clientas file shows «La trajo la instructora»
   with the Trainer's name under «¿Cómo nos conociste?», as before.

## Test 206: a bounced email (mejoras del recorrido 2)

Boards C01c3 and RW-clientas-ficha-correo-rebotado. A bounce is what Resend's
webhook stores in `system.email_suppressions` (ADR-0094); on a local database
insert one by hand for the address's digest, or send a signed
`email.bounced` event with `bounce.type: "Permanent"` to
`POST /api/v1/email-delivery-events/resend` when `RESEND_WEBHOOK_SECRET` is
set (the admin web's Playwright journey does that).

A. **The app (C01c3).** Register in the Client app with an address, then
   record its hard bounce. Reopen the app on «Revisa tu correo» (or bring it
   back to the front): a card says «El correo rebotó · No pudimos entregar el
   correo a {email}. Revisa la dirección.», with **Cambiar correo** and
   **Volver a iniciar sesión**; «Reenviar correo» is gone. **Cambiar correo**
   opens «Cambiar correo»; once the new address is sent, «Revisa tu correo»
   waits for it as usual. `POST /api/v1/client-registrations/status-checks`
   answers `bounced`; a complaint or a resolved bounce keeps `pending`.
B. **The Clientas file.** Invite a Client from the Staff app and record the
   bounce of her address. In the admin web open her file: the aviso reads «El
   correo rebotó · No pudimos entregar el correo de activación a {email}: esa
   dirección no existe. Confirma el correo con la clienta.», with no
   «Reenviar enlace» and no expiry line. A pending Client whose email did not
   bounce keeps «Pendiente de activación». `GET
   /api/v1/assistant/client-invitations/{clientId}/email-delivery` answers
   `{ clientId, email, bounced }` to the Administrator and the Coordinator.
C. **Automated.** `pnpm test:e2e e2e/clients.spec.ts` in `apps/admin-web`
   walks B at 1440 and 420 px through the real backend.

## Test 207: fixes from the testing session (mejoras del recorrido 5, 11, 20, 22)

Run the API on a copy of `pilates_golden` and Metro for both apps.

A. **Staff first sign-in with Face ID.** On an iPhone Simulator with Face ID
   enrolled (Simulator › Features › Face ID › Enrolled), sign in
   to the Staff app for the first time as Paola. «¿Entrar con Face ID?» comes
   first; after **Ahora no** the notification sheet «¿Te avisamos?» follows,
   never under it, and every tap on Pagos pendientes works afterwards.
B. **No «Save Password?» where biometrics are offered (#5).** On a real iPhone
   with Face ID, the first sign-in shows only «¿Entrar con Face ID?». The
   password field empties as she signs in and comes back if the sign-in is
   refused. A phone without biometrics keeps the system's autofill and its
   «Save Password?».
C. **A triaged comment (E-F20).** Send a comment from the Client app, then
   mark it «Revisado» from the Staff app's Comentarios as Paola: its
   «Nuevo comentario» notice turns read on every Administrator's bell. Setting
   it back to «Nuevo» does not.
D. **A friend without a free class (#20, #22).** Register a friend with
   MARIANA's code (no paid Plan) and verify her: Mariana's «Tus invitadas»
   reads «Rosa A. · Registrada · No recibió la clase gratis.», the same as a
   second friend of Lucía's in one month. The friend's Inicio reads «El código
   de Mariana todavía no está activo» (`GET /clients/current/subscription`
   answers `inactiveInvite`).

## Test 208: «Cerrar sesión» last, in brick red (follow-up 292)

Boards C18, C18s, C18l, E-F01, E-F02, E-F03, E-F23, E-F24, E-F27, E-F04 and
E-F28. Run both apps against the local API with the Test 5A fixtures. This
is JavaScript only: Metro reloads it, no new build.

A. **Client Perfil (C18, C18s).** Sign in as `sofia@example.com` and open
   **Perfil**. «Cuenta» holds only **Cambiar contraseña** and, where the
   phone has it, **Entrar con Face ID**. «Ayuda y legal» follows unchanged.
   Scroll to the bottom: **Cerrar sesión** stands alone on a white card,
   with a wider gap above it than between the other cards, its exit icon and
   label centred in brick red (`#A04640`). Under it, «Emma Pilates Studio ·
   versión … · Cerrar mi cuenta», and **Cerrar mi cuenta** still opens
   «Cerrar mi cuenta» (C24).
B. **The confirmation (C18l).** Tap **Cerrar sesión**: «¿Cerrar sesión?»
   slides up with its note, **Cerrar sesión** filled in brick red with white
   text, and **Cancelar** as a quiet link. **Cancelar** keeps you signed in;
   **Cerrar sesión** returns to Login.
C. **Staff Perfil (E-F01, E-F02, E-F03; scrolled E-F23, E-F24, E-F27).** Sign
   in as each role (Paola, Daniela, the Assistant). «Ajustes» now ends with
   **Cambiar contraseña** (and the Face ID switch where the phone has it).
   After «Ayuda y legal» comes the same brick-red **Cerrar sesión** card, and
   nothing follows it: the version line is gone.
D. **Staff confirmation (E-F04, E-F28).** Tap the card: the same sheet with
   the brick-red button; confirm and the app returns to Login.
E. **Seeing the app as someone.** As Paola use **Ver la app como…**: there is
   no **Cerrar sesión** card; **Dejar de ver como …** stays at the end of
   «Ajustes».

## Test 209: Perfil with no single-row group, the role in the header, a quiet footer (follow-up 293)

Boards C18, C18s, C18l, C18t, C25–C25e and E-F01–E-F05, E-F11, E-F12,
E-F23, E-F24, E-F27, E-F28, E-D26, E-F29–E-F32. Run both apps against the
local API with the Test 5A fixtures. This is JavaScript only: Metro reloads
it, no new build. Check each case once with Face ID (or a fingerprint) set
up and once without: no group may ever show a single row.

A. **Client Perfil (C18, C18s).** Sign in as `sofia@example.com` and open
   **Perfil**. The groups read, in order: «Tu plan» (**Plan actual** with its
   state pill, **Evaluación nutricional**, **Invita a una amiga**,
   **Facturas**), «Ajustes» (**Notificaciones** with «N sin leer»,
   **Cambiar contraseña**, **Entrar con Face ID**) and «Ayuda» (**Envíanos tu
   opinión**, **Preguntas frecuentes**). No row has a line under its label,
   and there is no «Preferencias», «Cuenta», «Ayuda y legal», **Soporte** or
   **Política de privacidad** row. Without Face ID, «Ajustes» keeps two rows.
B. **Client footer (C18s).** Scroll to the bottom: after the brick-red
   **Cerrar sesión** card come two small lines straight on the pink page,
   centred, in a slightly darker rose (`#8A5B57`): «Emma Pilates Studio ·
   versión 1.3.0» and «Política de privacidad · Cerrar mi cuenta», both links
   underlined at regular weight. **Política de privacidad** opens the
   studio's privacy page in the browser; **Cerrar mi cuenta** opens C24. Each
   link is easy to hit although the text is small (44 pt touch area).
C. **Help rows.** **Preguntas frecuentes** opens
   `app.emmapilatesstudio.com/soporte` in the browser (not WhatsApp).
   **Envíanos tu opinión** opens the feedback form titled «Envíanos tu
   opinión» (C25, E-F11); the rest of the form is unchanged (Test 80).
D. **Instructora (E-F01, E-F24).** Sign in as `emma.vargas@example.com`.
   Under her name, in a bold small line: «Instructora · Centro, Equipetrol,
   Urubó». There is no «Tu cuenta». «Tus pagos» holds **Historial de pagos**
   (opens her «Mis pagos» tab), **Tu QR de cobro** («Sin subir», nothing, or «Tiene un problema») and
   **Tu código de referido** with her code; then «Ajustes», «Ayuda», **Cerrar
   sesión** and the footer with **Política de privacidad** alone.
E. **Nutricionista and Coordinadora (E-F29–E-F32), Asistente (E-F02,
   E-F27).** Sign in as Gabriela, Carolina and Camila. Each header reads
   «Nutricionista · …», «Coordinadora · Todas las sucursales», «Asistente ·
   …». «Tus pagos» has two rows; the Assistant's **Historial de pagos** says
   «Último: Bs N» and opens her payments screen.
F. **Administradora (E-F03, E-F23).** Sign in as `paola.mendoza@example.com`:
   «Administradora · Todas las sucursales»; «Administración» holds **Ver la
   app como…**, **Comentarios de clientas** and **Tu QR de cobro**; «Ajustes»
   follows, and there is no «Ayuda» group. **Cerrar sesión** and the footer
   end the screen.
G. **Seeing the app as someone (E-D26).** As Paola, **Ver la app como…** a
   Trainer and open her **Perfil**: «Tus pagos» as hers, «Ajustes» with
   **Notificaciones** and **Dejar de ver como …** only, no «Ayuda», no
   **Cerrar sesión** card, and the footer under «Ajustes».
H. **Android.** Repeat A, B and D on the emulator: the fingerprint switch
   reads **Entrar con huella**, and the footer's two lines never wrap.

## Test 210: no badge after sign-out (TestFlight 1.3.0)

The owner's finding on TestFlight 1.3.0 (2026-11-27): after signing out and
reinstalling, the Emma Pilates icon showed 1 and the Staff icon 7 with nobody
signed in. The apps change only in JavaScript (an OTA reaches 1.3.0); the
backend change ships with the API, and a 1.3.0 app keeps working with it. Use
the development builds and the API and worker on a fixtures copy (Test 5A).

A. **Sign-out releases the phone.** Sign in on the Android emulator (it gets
   a real push token) as `emma.vargas@example.com`, let the app register
   (`system.account_devices` gets a live row), then **Perfil › Cerrar
   sesión**. The row now has `deactivated_at`, no token and the reason
   `logout`; the API log shows `POST /notifications/devices/current/deactivate`
   before `DELETE /authentication-sessions/current`. Nothing is deleted.
B. **A stale session does not keep it.** With `curl`, sign in twice as the
   same Account, register one `installationId` from both credentials, then
   `DELETE /api/v1/authentication-sessions/current` with the second: the
   device row turns `logout` although the first session is still live, and
   a notification for that Account queues no delivery to it. A
   `POST …/devices/current/deactivate` with `"reason": "logout"` records
   `logout`; without a reason (apps before this change) it records
   `permission_revoked`, as before.
C. **The badge with nobody signed in.** In either app with push allowed, sign
   out, send the app to the background and push a badge to it (iOS:
   `xcrun simctl push <udid> com.emmapilates.staff push.json` with
   `"badge": 7`). Opening the app on Login (or «Hola de nuevo») clears the
   icon's badge, and so does every return to the app and every push that
   arrives while it is open. Signed in, the badge is the unread count again.
   A launch that opens on the Face ID prompt (the session is still live behind
   it) keeps the unread count, even if the prompt is cancelled; only signing
   out or **Usar otra cuenta** clears it.

## Test 211: the Face ID switch after «Ahora no» or «No permitir» (TestFlight 1.3.0)

The owner's finding on TestFlight 1.3.0 (2026-11-27): a new Client who did
not turn Face ID on at «¿Entrar con Face ID?» found no **Entrar con Face ID**
in Perfil. Her iPhone's **Ajustes › Emma Pilates** showed Face ID off: she had
answered **No permitir** to iOS's own Face ID alert, and iOS then tells the
app it cannot use Face ID, as on a phone without it. **This needs a native
build** (`expo-local-authentication` reads whether iOS refuses Face ID to the
app; release 1.3.1): build locally (Test 45, `npx expo run:ios`) or use the
1.3.1 builds. Use the iPhone 16 Pro Simulator with **Features › Face ID ›
Enrolled**, the Android emulator with a fingerprint enrolled (Test 195), and
the API on a fixtures copy.

A. **«Ahora no», then Perfil.** Sign in with the password as
   `lucia@example.com` (Client) and as `emma.vargas@example.com` (Staff);
   answer **Ahora no**. Perfil still shows **Entrar con Face ID** (Android
   **Entrar con huella**) with «Sin escribir tu contraseña».
B. **Turning it on later.** Tap the switch: the system asks for Face ID (iOS
   **Features › Face ID › Matching Face**) or the fingerprint (`adb -e emu
   finger touch 1`), the toast «Listo: la próxima vez entras con Face ID.»
   (Android «… con tu huella.») floats over the tab bar and the switch stays
   on. The next launch opens with the prompt (Test 195 C).
C. **Back from Ajustes.** Whatever changes in Settings shows when the app
   comes back to the foreground, without signing out.
D. **A phone without biometrics** that never had them shows no switch, as
   before.
E. **Android without a fingerprint.** On a phone that had one and no longer
   does, the switch stays; tapping it shows «Tu huella no está disponible»
   with **Abrir ajustes**, which opens the security settings.
F. **iPhone: «No permitir» (a real iPhone only).** On a fresh install, sign in,
   tap **Usar Face ID** and answer **No permitir** to «¿Permitir que Emma
   Pilates use Face ID?». Perfil still shows **Entrar con Face ID**; tapping
   it shows «Face ID está desactivado» / «Para entrar con Face ID, permite que
   la app lo use en Ajustes.» with **Ahora no** and **Abrir Ajustes**, which
   opens **Ajustes › Emma Pilates**. Turn **Face ID** on there and come back:
   the switch now asks for Face ID and turns on (B).
G. **iPhone: Face ID locked out or not set up.** With the switch off, set
   **Features › Face ID › Enrolled** off and come back to the app. The switch
   stays; tapping it shows «Face ID no está disponible» / «Revisa Face ID en
   los ajustes del iPhone e intenta de nuevo.» with **Entendido** only, and
   the switch stays off. Enrol Face ID again.

## Test 212: the booking toasts on a Plan bought over a Guest Pass (TestFlight 1.3.0)

The owner's finding on TestFlight 1.3.0 (2026-11-28): Sofía used her Guest
Pass class, then bought «Trimestral 36 clases» starting the next day (a Plan
bought over a Guest Pass starts after its class, Test 122 C). Every class she
then booked from the new Plan confirmed «Usaste tu clase gratis. ¡Te esperamos
…!», although the class detail said «Usarás 1 de tus 34 clases.». The toasts
now speak of the Subscription the Booking consumed: `POST
/api/v1/sessions/{id}/bookings` and `POST /api/v1/bookings/{id}/reschedule`
answer `subscriptionId` beside `id`, and every booking in `GET
/api/v1/bookings` carries it too (a Waitlist Entry does not). A 1.3.0 app
ignores the new field. Use the iPhone 16 Pro Simulator or the Android
emulator with the API and worker on a fixtures copy (Test 5A).

A. **Set up the friend.** Register a friend with Lucía's code and verify her
   (Test 202 F), book her free class for today or tomorrow (Test 202 G), then
   buy a Plan from **Elige tu plan** starting the day after that class and
   have it confirmed (Paola in AW29, or cash at the Assistant's S10). Inicio
   shows «Tu plan · …» and «Empieza el …».
B. **A class from the new Plan.** Book a class on or after the Plan's start:
   the detail says «Usarás 1 de tus N clases.» and Mis reservas confirms
   «Reserva confirmada · Te quedan N−1 clases en tu plan». No «Usaste tu clase
   gratis» anywhere.
C. **Cancelling it.** Cancel that class from Mis reservas: «Reserva cancelada ·
   La clase volvió a tu plan · Te quedan N clases», never «Tu pase de invitada
   vuelve a estar disponible.».
D. **The free class itself is unchanged.** A friend booking the Guest Pass
   class still sees «Usaste tu clase gratis. ¡Te esperamos el … a las …!»
   (Test 202 G), and cancelling it «Tu pase de invitada vuelve a estar
   disponible.».
E. **A paid Plan comes before the Guest Pass (owner, 2026-11-28).** When a
   Guest Pass and a paid Plan both cover a class's day, the Booking uses the
   Plan and the pass stays unused; the pass funds only a class no paid Plan
   can (one before the Plan starts, or once the Plan has no class left). In
   the app: book the guest class, buy the Plan from the day after it, then
   cancel the guest class (which frees the pass). A class from the Plan's
   start reads «Usarás 1 de tus N clases.», not «Es tu clase gratis de
   invitada», and books on the Plan; the friend's pass stays unused. A
   purchase already ends the pass the day before the Plan starts (Test 122 C),
   so both rarely cover one day; the rule makes the choice explicit. Spec:
   `covering-subscription-order.integration-spec.ts`.

## Test 213: app improvements for 1.3.1 (follow-up 294)

The owner's picks after the TestFlight 1.3.0 walk (2026-11-28), drawn on the
boards in `design/client/phone/` («Mejoras 1.3.1»). Use the iPhone 16 Pro and
iPad Simulators and the Android emulator with the API on a fixtures copy
(Test 5A). Item C needs the API from the same release.

A. **The week's classes used (C04r).** Log in as a Client whose Plan has a
   weekly cap (Test 91) and book every class of one week. Open another class
   that week: the footer shows «Ya usaste tus clases de esta semana.», the
   off **Reservar esta clase** and «Podrás reservar de nuevo desde el lun …»
   (the Monday after that week). The «Te quedan 0 clases esta semana» box and
   «Usarás 1 de tus N clases.» are gone. With an extra class left (a gift or
   a campaign class, Test 176), the same class still offers **Reservar esta
   clase** with no «Te quedan 0 clases esta semana» above it, and the server
   books it. Reservar's notice above the days says nothing of that used
   week either (no «Ya usaste tus clases de esa semana»).
B. **No lock without a plan (C02b, C04c, C13b, C13b2).** As
   `mariana@example.com` (never bought) on Inicio: **Reservar una clase**
   («Mira los horarios») and **Evaluación nutricional** («Agenda tu cita»)
   are white rows with a chevron, no lock. **Reservar una clase** opens
   Reservar with every class; a class shows its facts and, in the footer,
   «Necesitas un plan activo» with a lock and **Ver planes** (Elige tu
   plan). **Evaluación nutricional** shows the real days and times under the
   card «Necesitas un plan activo» with **Ver planes**; tapping a time opens
   the sheet with the same words, **Ver planes** and **Volver**, and never
   books. A payment in review or rejected keeps Inicio's lock (C02c, C02d).
C. **Saved invoice data (C17, C17e, C10b–C10z).** Apply the branch's
   migration (`20261128150000_client_invoice_profile`) to the copy first.
   As `lucia@example.com`, open **Perfil › Facturas**: a first card
   «Datos de facturación» with **Editar**, the list under «Tus facturas».
   **Editar** opens the sheet «Datos de facturación» (NIT o CI, Nombre o
   razón social, «Pedir factura en cada pago», **Guardar**, **Volver**);
   the switch on with an empty NIT keeps **Guardar** off with «Completa el
   NIT o CI, o cierra la factura». Save «78228282» / «Guzman» with the switch
   on: the card reads «Guzman · NIT 78228282» and «Factura en cada pago».
   Then buy a Plan: under the receipt, **Factura** reads «NIT 78228282 ·
   Guzman» with the switch on (C10b) and the payment carries that data
   (`invoice_tax_id` on the Payment). Off: «Sin factura en este pago» (C10w),
   the saved data stay. Tapping the row's text opens the sheet prefilled
   with «Guardar para próximos pagos» and **Usar en este pago** (C10y). A
   Client with nothing saved sees the row switched off with no line (C10x);
   turning it on opens the sheet (C10z), empty or with her last sale's data;
   with «Guardar para próximos pagos» on it saves the data for her next
   payments. With «Pedir factura en cada pago» off, the payment shows her
   data switched off. After a rejection (Paola in AW29), **Subir otro
   comprobante** comes back with the rejected payment's choice: the same
   data on, or «Sin factura en este pago». Closing her Account erases the
   saved data (`booking.clients.invoice_*` back to null).
D. **The last places (≤ 3).** In the Client's **Reservar**, a class with 3
   free places reads «Quedan 3 lugares», with 1 «Queda 1 lugar», on its own
   line under the trainer, with «9 de 12» still at the end; the class name
   stays on one line and the trainer's name is whole. With 4 or more only
   «N de M» shows, as before. In the Staff app, as the Assistant
   (`camila.rojas@example.com`), open a Client › **Reservar clase**: the
   rows say the same on the same line, the next-class hero says it in its
   count, while «Completa» and «Ya reservada» keep their pills.
E. **The receipt while it uploads (C10u in the Staff app).** As the
   Assistant, **Registrar pago › QR › Fotografiar comprobante** (or **Elegir
   de la galería**): the card shows the photo, «Subiendo comprobante» and
   its percentage the moment the picker returns, on Android too and on the
   first pick after opening the app (the photo is the picker's own, shown
   while it is re-encoded; choosing QR loads the upload module ahead). The
   same holds for «Mi QR de cobro» (first upload and **Cambiar QR**, the
   thumbnail from 0 %) and the Client's C10u; the two source
   buttons are gone, so a second tap starts nothing, and **Confirmar … por QR** stays off with «Espera a que
   termine de subir» until «Comprobante listo» appears. On a slow network
   (Network Link Conditioner, 3G) the progress is easy to see.
F. **«Pide factura» on QR (Staff).** In **Registrar pago › QR** the same
   «Pide factura» switch as cash shows, prefilled from her last sale. On,
   with the receipt photographed, **Confirmar … por QR** sends the NIT and
   name with the transfer; in AW29 the payment shows them. An incomplete
   NIT keeps it off with «Completa el NIT o CI, o cierra la factura». Off,
   the payment goes «Sin factura».
G. **The Staff client overview refreshes (owner, iPad).** As the Assistant,
   open a Client with a payment in review. From another phone, Paola
   approves it in AW29. Pull the overview down: the plan card shows the new
   Plan and «Registrar pago» changes with it. Leaving for another screen and
   coming back refreshes it too. While the payment is in review (and she has
   no Plan) the card reads «Pago en revisión» with «Paquete de 8 clases ·
   Administración lo revisa y activa el plan de Lucía.» and no **Registrar
   pago**, never «Sin plan activo».
H. **Mi QR de cobro without expiry (owner, 2026-11-28).** Apply the branch's
   migration `20261128190000_payout_qr_problem` (`valid_until` nullable, the
   problem columns) and walk Test 166 steps 3–9: the gallery only, «Subiendo
   tu QR», «Subido el …», Administration's **Avisar que el QR tiene un
   problema**, the push «Tu QR de cobro tiene un problema», E-M08 and the
   Perfil row «Tiene un problema». With Perfil open, go to another tab while
   Paola reports the problem and come back: the row already says «Tiene un
   problema», with no need to leave the app or reopen it. The worker no longer sends «vence» or
   «venció» notices, and old ones from TestFlight 1.3.0 no longer appear in
   Notificaciones or the unread count (their rows stay). A 1.3.0 Staff build
   still uploads with its date step, and shows a reported problem as
   «Vencido».
I. **The Agenda heading counts only the classes that run (owner, Trainer).**
   As a Trainer with one class today and another cancelled for the minimum,
   **Agenda** reads «HOY · 1 CLASE», never «HOY · 1 CLASE · 1 CANCELADA»;
   the fold under it still says «1 cancelada por mínimo · Ver». With every
   class of the day cancelled it reads «HOY · SIN CLASES» over the fold.
J. **Saving attendance goes back to the Agenda (owner, Trainer).** Open a
   class that has started, mark everyone and tap **Guardar asistencia**: the
   app returns to **Agenda** with the toast «Asistencia guardada». Opening
   the class again shows the saved marks for a correction. With the API
   stopped, the save says «No pudimos guardar la asistencia.» and stays on
   the roster with the marks.
K. **Equipment faults in the Staff app (owner, placement A).** With the
   API and **worker** running, as Emma report a fault on a class (Test 82):
   «Reformer 2», «No frena», out of service. Paola (Administrator) and
   Carolina (Coordinator, if she has no Branches or has that one) get the
   push «Nueva falla en Centro» / «Reformer 2 · Emma Vargas: «No frena»»
   (a counted type reads «Balones · 2 dañados · …»); Emma does not. Tapping
   it opens that Branch's «Fallas de equipos». Paola finds the row
   «Fallas de equipos · N abiertas» under «Congelamientos» in Pagos ›
   Accesos (E-D01; since Test 213 L the Mosaico tile «Fallas de equipos»); Carolina finds it under «Cancelar una clase» in Horario
   (E-H03); with nothing open the row has no number. The list (E-H06) has
   the Branch, «Abiertas · N» / «Resueltas», each fault with what was
   written, «Reportó …» and «Fuera de servicio». A fault opens E-H07 with
   **Marcar resuelta**; its sheet (E-H08) reads «¿Marcar resuelta la falla
   del Reformer 2?» … **Sí, marcar resuelta** / **No, volver**; confirmed,
   the list says «Marcamos resuelta la falla del Reformer 2.» (E-H09).
   «Resueltas» shows «Resuelta por … · …» or «Dada de baja por …» (E-H10),
   and an empty Branch «No hay fallas abiertas» (E-H11). «Dar de baja»
   stays on the web.
   The access opens the Branch with the most open faults (on a tie, the
   one whose oldest fault is older), never an empty default Branch; the
   Branch chips read «Equipetrol · 1» for a Branch with open faults.
L. **Staff payments (owner, 2026-11-28; boards E-D01, E-D31–E-D34,
   RW-sueldos-personal*, RW-personal-sueldo*).** Apply the branch's two
   migrations (`20261128210000_pay_statement_evaluation_line`,
   `20261128210100_staff_salaries`) and run the API **and the worker**.
   The fixtures give Camila (Assistant) Bs 2.800 a month, Carolina
   (Coordinator) a Bs 3.500 base and Gabriela (Nutritionist) Bs 50 per
   Evaluation, from January 2026.
   1. **Sueldo (web).** As Paola, **Estudio › Personal › Editar miembro**
      on Camila: a «SUELDO» section with «Sueldo mensual Bs 2.800 · Desde
      …», «Nuevo sueldo mensual» and «Desde» (this month and the next 12,
      next month by default), the note that the months before keep their
      amount, and «Historial». Save Bs 3.000 from next month with
      **Guardar cambios**: the history shows both. Carolina shows «Sueldo
      base» with the new-client and bonus note and **Cambiar sueldo
      base**; Gabriela «Pago por evaluación». A Trainer or the
      Administrator has no «SUELDO» section. The API refuses a past month
      (`staff_salary_month_past`) and a Trainer
      (`staff_salary_not_applicable`).
   2. **The month's statements.** After a month ends the worker drafts
      Camila's «Sueldo mensual», Gabriela's one line per Evaluation she
      held that month («mar 3 nov · Carla Rivas», and «… · no vino» for a
      Client who missed it without notice; a cancelled Evaluation or one
      whose slot was released pays nothing), and Carolina's base from her
      salary (no base line if none is set). The Trainer and the
      Coordinator are drafted as before.
   3. **Sueldos › Personal (web).** **Dinero › Sueldos** opens
      «Personal» (it replaces «Por aprobar»; «Otro período» still drafts
      a Trainer's day, week or range): the totals Por pagar / Ya pagado /
      Se paga más adelante, and one row per statement with the role, what
      is owed and its summary («22 clases», «9 evaluaciones × Bs 50»,
      «Sueldo mensual», «Base Bs 3.500, 6 clientas nuevas y bono»), the
      state («Por pagar», «Pagado el mié 25 nov», «Se paga desde el 8
      dic») and the QR («Listo», «Tiene un problema», «Sin subir»). A
      later row's **Pagar** is off.
   4. **Pagar (web).** **Pagar** opens «Pagar a …» with the lines (three,
      then «Ver las N …»), the QR with **Ampliar** and **Avisar que el QR
      tiene un problema**, Monto (the total, editable), Fecha (today, not
      future) and «Comprobante · Obligatorio»: **Pagar Bs …** stays off
      until the receipt is attached. Paid, the page says «Pagaste Bs 450
      a Sofía Mercado. Le avisamos y ya lo ve en Mis pagos.», the row
      moves to Pagado with **Ver comprobante**, and the Salary Payment
      carries the amount and day chosen.
   5. **Staff app, Administrator home (E-D01).** Paola's **Pagos** opens
      the Mosaico: the block «Por confirmar · N · Bs … en total» (it opens
      the payments to confirm), the tiles Sueldos («N por pagar»), Caja de
      hoy («Sin cerrar» while a Branch is open), Fallas de equipos
      («Abiertas», opening the busiest Branch) and Congelamientos («Por
      revisar»), and the row «Facturas por subir · N». A tile with nothing
      pending says «Al día»; with no payment to confirm the block is the
      small «Todo al día» card; after confirming a payment she lands back
      on the home with the toast. «Cancelar una clase» is in Horario only.
   6. **Sueldos del personal (E-D31).** The Sueldos tile opens «Por pagar ·
      N · Bs … en total» and the cards Por pagar / Más adelante / Pagado,
      with «QR con problema», «Desde el 8 dic» or «Pagado el 25 nov» under
      a name. Only Por pagar rows open.
   7. **Pagar sueldo (E-D32, E-D33, E-D34).** «Vas a pagar · Bs 450 · 9
      evaluaciones × Bs 50», Monto and Fecha del pago with **Cambiar** (a
      sheet each; the amount above zero, the day not future), the lines
      row («8 hechas · 1 no vino» for a Nutritionist, «N dictadas · M por
      mínimo» for a Trainer, «Clientas nuevas · N» for the Coordinator; it
      opens the list), «QR de cobro · Ver» and «Comprobante · Adjuntar».
      **Marcar como pagado** stays off with «Adjunta el comprobante para
      marcarlo como pagado.» until the photo is up («✓ Adjunto», «Le
      avisamos a Sofía y lo ve en Mis pagos.»). Paid, the list shows the
      toast «Pagaste Bs 450 a Sofía» / «Le avisamos y ya lo ve en Mis
      pagos» and her row under Pagado («Pagado hoy»).
   8. **Pushes.** The person paid (from the app or the web, a statement
      or a hand payment) gets «Te pagamos tu sueldo» / «Te pagamos Bs 450
      por noviembre. Mira el detalle en Mis pagos.» (no month for a hand
      payment); it opens her Mis pagos. On the 1st at 09:00 Paola gets
      «Sueldos de noviembre por pagar» / «Hay N personas por pagar. Toca
      para ver cuánto le toca a cada una.», opening Sueldos; on the 8th
      «Ya puedes pagarle a Carolina» / «Su sueldo de noviembre está
      listo: Bs 3.780.», opening her pay screen. Both money notices show
      a generic text on the lock screen. The Coordinator never sees any
      of this.
   9. **Mis pagos.** Gabriela's statement groups her lines as
      «Evaluaciones · 9 × Bs 50». A 1.3.0 build lists them under «Otros»
      and the total still adds up.

## Test 214: the redesign's base in both apps (option 3, PR 1 of 7)

The shared look of the «opción 3» redesign, before each area takes its own
boards: `design/system/SYS-rediseno-1` to `3`, with `C02`, `C03`, `C05`,
`C18`, `C18l`, `02T`, `E-A14`, `E-D01`, `E-I01` and `E-F04` as the screens to
hold beside the app. Run both apps against the local API with the Test 5A
fixtures on the iPhone 16 Pro, the iPad Pro 11 and the Android emulator.
JavaScript only: Metro reloads it, no new build. Test 208 B and D now expect
the outline described in D below.

A. **Ground.** Every screen stands on near-white rosa 50 with a soft Rubor
   blob top right and bottom left and the branch drawing top right. No
   screen has the Rubor header band any more.
B. **Header.** The title is serif, top left, on the ground. A pushed screen
   has a white 36 pt disc with the back chevron on its own row above the
   title; in the staff app the previous screen's name follows the disc
   («Mi agenda»). On the iPad the back row also sits above the title.
C. **Tab bar.** A white capsule floats 22 pt over the screen's foot, clear of
   the home indicator, with a label on every tab; the open tab's icon is in a
   filled rosa profundo disc. On the iPad the capsule is 460 pt wide and
   centred. The ground runs on under the capsule, without a band. Every role
   of the staff app has its bar (the Assistant and the Coordinator five tabs;
   the Coordinator's are Inicio · Clientas · Horario · Mis pagos · Perfil,
   Test 236 U).
D. **Destructive actions (owner decision 10).** «Cerrar sesión» in the
   confirmation, «Cancelar reserva», «Cerrar mi cuenta», «Sí, cancelar clase»,
   «Rechazar» and «Sí, cancelar registro» are white with a brick-red
   (`#A04640`) outline and label, never filled.
E. **Loading (owner decision 9).** While a screen loads it shows Rubor
   blocks in the shape of a list (or of its card and list) instead of the
   breathing logo. The logo appears only while the app opens.
F. **Cards and states.** The main card (Mi plan, the staff profile, the
   trainer's next class) has a soft gradient. State labels («Activo», «Al
   día») are small rounded rectangles, white with an Arcilla rule. An empty
   list («Aún no tienes reservas», «Todavía no tienes pagos») stands on the
   ground with its icon on a white disc and a serif title, with no second
   sentence. A disabled button is white with a dashed outline and reads its
   reason as its label (Test 236 A).

## Test 215: the client's access, Inicio and Perfil in the redesign (PR 2 of 7)

Boards C01a, C01b, C01b2b, C20, 01Tb, C02, C02p, C02b, C02c, C02d, C02f, 02T,
C18, 18T, C19 and C22. Run the client app against the local API with the Test
5A fixtures on the iPhone 16 Pro, the iPad Pro 11 and the Android emulator.
JavaScript only.

A. **Sign-in (C01a).** The logo stands on the ground with its blobs and the
   branch; the form is a white sheet at the foot. Tap **Iniciar sesión** with
   nothing typed: each field turns brick red with an alert icon and its
   sentence, without a leading «!». On the iPad the sheet is 560 pt wide on
   the same ground.
B. **Crea tu cuenta (C01b).** The fields stand on the ground, not in a card,
   under «‹ Iniciar sesión». Make the server refuse with too many requests:
   the form scrolls back to the top to show the wait notice (E2).
C. **Recuperar contraseña (C20).** «‹ Iniciar sesión» above the title. A
   failed send says so with the alert icon (E31).
D. **Inicio (C02).** As Lucía with a booked class: the date, the bell and the
   avatar; the next class as the main card with the hour and class, the
   branch and trainer, the class drawing, «Hoy», «Mañana» or «En N días» and
   **Ver mi reserva**, and nobody else's initials (owner decision 1). Then
   **Reservar otra clase**, the promotions strip («Promoción · 1 de 2», the
   next card peeking, nothing to tap), the plan card with its ring («4 de 8»)
   and «Accesos rápidos». While it loads, Rubor blocks in that shape.
E. **Notices (C02b–C02f).** Without a plan, with a payment in review, with a
   rejected payment and as a guest: each notice is the main card with the
   amount or price as a white label, and its action (Comprar un plan, Subir
   otro comprobante, Reservar mi clase gratis) is the solid button under it.
F. **Inicio on the iPad (02T).** The next class beside the plan and the
   button; below, «Tus próximas clases» beside the shortcuts.
G. **Perfil (C18, 18T).** The identity on the ground with **Editar**, the
   plan card «Plan actual» with its ring, the groups, «N sin leer» as a dark
   label on Notificaciones, the plank drawing top right. Editar perfil,
   Cambiar contraseña, Cerrar mi cuenta and Envíanos tu opinión show
   «‹ Perfil»; Notificaciones shows «‹ Inicio» or «‹ Perfil» by where she came
   from.
H. **Fixes.** A stored number that is not a mobile opens «Revisa tu celular»
   without an error until she types or saves (E1). Save «Cambiar contraseña»
   empty: «Escribe tu contraseña actual.» and «Repite la contraseña nueva.»
   (E20). A failed resend or cancel of an email change shows as an error with
   its icon (E21).

## Test 216: the client's booking screens in the redesign (PR 3 of 7)

Boards C03, 03T, C04, C05, 05T, C06 and 06T. Run the client app against the
local API with the Test 5A fixtures on the iPhone 16 Pro, the iPad Pro 11 and
the Android emulator. JavaScript only.

A. **Reservar (C03).** Each class is a row with its drawing in a disc, the
   hour, the class and «trainer · branch», and on the right «N lugares»,
   «1 lugar» or «Llena» (owner decision 3). A day with one of her bookings
   has a dot under it in the day strip (decision 4). On a phone the day's
   heading says how many classes it holds; on a tablet it has no count.
B. **Detalle de la clase (C04).** The top is the main card with the hour in
   large type. The places read «N lugares», «1 lugar» or «Llena». With the
   class full and the waitlist open, the facts say so (E4). Inside the week
   notice the line is the one Reservar shows (E5). When the server answers
   that the class has room again, the screen loads it again (E6).
C. **Mis reservas (C05).** The next booking is the main card with
   «Cancela y vuelve a tu plan hasta lun 30 · 06:30» (E23, OQ-1) and no other
   client's
   initials. Under «Después» the later bookings and her waitlist places are
   rows of one list, in date order (C05l2). A booking opens its detail; one
   inside the cancellation window says the time left and keeps
   **Reprogramar** under it; a waitlist place says «En lista de espera»,
   opens nothing and keeps **Salir de la lista de espera** under it.
   **Reservar otra clase** ends the list. History rows show the time. While
   a cancellation is sent, the sheet's button spins (E12).
D. **Mis reservas on the iPad (05T).** «Próximas» and «Historial» side by
   side, no selector. The Historial column shows her last three attended
   classes as compact rows with «Asististe», then **Ver todo el historial**,
   which opens the whole history (07T) with «Mis reservas» to go back.
E. **Reprogramar (C06, 06T).** The list is titled with the booking's own day
   (E7); the chosen class is a filled row; **Confirmar cambio** ends the list.
   On the iPad the booking sits in a 300 pt column beside the day's classes.

## Test 217: plans, payment, Mi plan, invoices, evaluations and Invita in the redesign (PR 4 of 7)

Boards C08, C08r, 08T, C09, 09T, C10, 10T, C11, C12, 12T, C12i, 12Ti, C14, C16,
C16s, 16T and C17. Run the client app against the local API with the Test 5A
fixtures on the iPhone 16 Pro, the iPad Pro 11 and the Android emulator.
JavaScript only.

A. **Back control.** Mi plan, Elige tu plan, Pago, Mis facturas, Evaluación
   nutricional and Invita a una amiga name the screen she came from:
   «‹ Inicio» from Inicio, «‹ Perfil» from Perfil, «‹ Mi plan» from Mi plan.
   Detalle del plan says «‹ Elige tu plan»; Congelar plan «‹ Mi plan»;
   Confirma tu cita «‹ Evaluación nutricional».
B. **Elige tu plan (C08, C08r).** Each plan row has the name with the price
   in Lora on its line (the list price struck beside it), «8 clases» and no
   «Válido por…» line (Test 238 E). The offer is a white line with a tag icon;
   with few places left
   it becomes the main card with a flame on a white disc. With a plan to
   renew, its main card shows the price, the struck list price under it and
   a small white **Renovar este plan** beside them. With no plans, the side
   drawing and «Por ahora no hay planes disponibles.».
C. **Detalle del plan (C09, 09T).** No dark price card at the top: a
   discount shows «Desglose» with the list price, the discount and the Total,
   otherwise only the Total card (Test 238 E). «Qué incluye» is a compact
   list. The start days are 50 pt tiles, the chosen one dark.
   A booked-class rule is a white card; a refusal is a red line with its
   icon. **Pagar Bs …** ends the page with no line above it (in a 480 pt
   column on the iPad), with no white panel at the foot.
D. **Pago (C10, 10T).** The amount is the main card with the plank drawing.
   The studio QR sits at the left of its card with the underlined
   **Ampliar** and **Guardar QR** at its right, and no sentence. The receipt
   row's
   ready state has a pill **Cambiar** and a bare ×. The «Factura» switch is
   an outline when off and dark when on. **Enviar comprobante** ends the
   form; a refusal shows as one red line with one icon (no doubled icon).
E. **Estado del pago (C11).** The icon on a 56 pt white disc, the sentence
   card, the facts (key in regular, value in semibold), and the buttons at
   the end of the page instead of a white panel.
F. **Mi plan (C12, 12T).** The plan is the main card with the ring on a white
   disc («4 de 8»), «clases restantes» and «Vence el …», «Activo» or
   «Por vencer» as a white label. An ended plan is a white card with the ring
   at 0, no label, and «Venció el …» under the ring. A guest pass is the main
   card
   with the cobra drawing. The freeze card, «Detalles» and «Tu plan» rows
   have their icon on a 36 pt rosa 100 disc.
G. **Congelar plan (C12i, 12Ti).** The rules as a white line; the summary's
   two facts on rosa 50 inside the card; why a day is off in red on rosa 50
   inside the calendar card; **Enviar solicitud** ends the form.
H. **Mis facturas (C17).** «Lista» and «En preparación» as outline labels,
   «Pago anulado» outlined in red; **Editar** is 44 pt high.
I. **Confirma tu cita (C14).** The slot is the main card with the hour in
   large type and the plank drawing; a refusal is a red line.
J. **Tus invitadas (C16s).** With friends invited, each row shows the
   friend's initial on a dark disc, her name, the invitation's status and
   the next step (owner decision 2).

## Test 218: the staff shell, the trainer's day, the front desk's day and the nutritionist in the redesign (PR 5 of 7)

Boards E-I01, E-I05, E-I06, I01T, E-S01 and E-N01. Run the staff app against
the local API with the Test 5A fixtures on the iPhone 16 Pro, the iPad Pro 11
and the Android emulator. JavaScript only.

A. **Group titles.** Across the staff app, a group's name («Pendientes»,
   «Más tarde», «Hoy», «Quién viene») stands above its white card
   in Lora, not inside it as an uppercase label.
B. **Mi agenda (E-I01, decision 8).** As Daniela, today's next class is the
   main card on top: «Próxima» (or «Próxima · en N min»), the hour and class,
   the branch and length, the places with the person icon, the class drawing
   and **Ver la lista**, and no clients' initials. The week card comes under
   it, then «Hoy» (no count since round 2) with the other classes. A day whose
   only class is
   the main card shows no empty list.
C. **Lista de la clase (E-I05, E-I06).** **Ver la lista** opens «‹ Agenda»
   with the title «Quién viene» (no count) before the class and
   «Asistencia» while taking it. **Tomar asistencia** and «Reportar una falla
   de equipo» end «Quién viene»; **Guardar asistencia** ends «Asistencia»,
   without the fault link. No white panel at the foot.
D. **Mi agenda on the iPad (I01T, decision 7).** The week and every class of
   the day as rows on the left, the next class's row marked; its list on the
   right, titled without a way back. Tapping another row shows its list
   there instead of opening a new screen.
E. **Hoy (E-S01).** As Camila, the next class's card has «3/8 reservas»,
   «trainer · length» with the person icon and the class drawing; it opens
   «Clase» (Test 236 F, G). «Pendientes» rows have their icon on a
   rosa 100 disc.
F. **Nutritionist (E-N01).** With an appointment booked, its main card shows
   «Próxima cita», the day and hour in Lora, the side drawing, **Escribirle
   por WhatsApp** and «Cancelar evaluación».
G. **Cerrar caja (E-S04, E34).** Since round 2 the Assistant always counts
   blind (Test 236 K); this step is the Administrator's Pagos › Cerrar caja.
   On a day without cash payments, **Cerrar caja
   sin efectivo** and «Sí hay efectivo en la caja» follow the card, with no
   white panel at the foot. Tap «Sí hay efectivo en la caja», then «No hay
   efectivo» under the count: she is back to closing at zero. On Android the
   link reads whole after coming back. The class list that fails to load
   keeps «‹ Agenda» (E30).

## Test 219: the staff front desk in the redesign (PR 6 of 7)

Boards E-C02, E-C08, E-R01, E-P01, E-P02, E-H01, E-H07 and E-K01. Run the staff
app against the local API with the Test 5A fixtures on the iPhone 16 Pro, the
iPad Pro 11 and the Android emulator. JavaScript only.

A. **Tab bar.** The assistant's Caja tab is a padlock.
B. **Notes.** Informative lines across the staff app (Para contactar's
   explanation, Congelamientos…) are white strips with their glyph and no
   outline.
C. **Ficha de la clienta (E-C08).** As Camila, search «Luc» and open Lucía:
   the plan's main card says «Activa» on a white label; «Reservas» (with
   «Próxima: …» under it) and «Historial de clases» have their icon on a
   rosa 100 disc.
D. **Reservar una clase (E-R01).** «‹ Lucía Fernández» on top; the branch
   capsule, the day tiles and the class chips stand on the ground, with no
   card around them.
E. **Elige un plan, Registrar pago (E-P01, E-P02).** «‹ Lucía Fernández» on
   the plans, «‹ Elige un plan» on Registrar pago, whose note and
   **Confirmar Bs … en efectivo** end the form, with no white panel.
F. **Horario (E-H01).** The day tiles stand on the ground; **Reservar para
   una clienta** ends the content.
G. **Class detail, reschedule, payment done, equipment fault.** Their actions
   end the content instead of a white panel at the foot.

## Test 220: the staff administrator and account screens in the redesign (PR 7 of 7)

Boards E-D01, E-D04, E-D05, E-F01, E-M01, E-M08 and E-D32. Run the staff app
against the local API with the Test 5A fixtures on the iPhone 16 Pro, the
iPad Pro 11 and the Android emulator. JavaScript only.

A. **Inicio (E-D01, «Hoy» before round 2).** As Paola, each tile's icon sits
   on a rosa 100 disc; with payments to confirm, the main card shows «Por
   confirmar · N», the total and «Confirmar ›» (Test 236 O). «Facturas por
   subir» has its icon on a disc.
B. **Confirmar pago (E-D04, E-D05, «Revisar pago» before round 2).**
   **Confirmar pago** and **Rechazar** are pinned at the foot on a phone
   (Test 236 P); «Rechazar» is an outline in Destructivo (decision 10). The
   administrator's other task screens (Congelamiento, Cancelar clase, Pagar
   sueldo, QR de cobro, Comentario, Factura) also end with their actions,
   with no white panel at the foot.
C. **Perfil (E-F01).** Her photo or initials, name, role and branches, email
   and phone stand on the ground; «Cambiar foto» is an outline capsule with
   the camera, the role's note beside it; every row's icon on a rosa 100 disc.
D. **Mi QR de cobro (E42, E44).** From Perfil it says «‹ Perfil», from Mis
   pagos «‹ Mis pagos». When administration reported a problem, the quoted
   reason ends with a period before «Sube uno nuevo…».
E. **Pagar sueldo (E41).** «Cambiar monto» opens the «Monto» sheet with
   **Usar este monto** (Test 236 S).
F. **Código de referido (E45).** On the staff app the change confirmation says
   «Las clientas que ya se registraron…».
G. **Factura (E39).** If the payment was voided while she uploaded, after the
   reload the actions go but «Este pago fue anulado y ya no recibe factura.»
   stays on screen.

## Test 221: staff follow-ups of the redesign (E32, nutritionist availability on a tablet)

Boards E-I02, E-I10b, E-N05, E-N06, N05T and N07T. Run the staff app against the
local API with the Test 5A fixtures on the iPhone 16 Pro, the iPad Pro 11 and
the Android emulator. JavaScript only.

A. **Empty states (E32).** A trainer day without classes and a branch without
   equipment show a white card with the side drawing; a nutritionist with no
   availability too.
B. **Mi disponibilidad on the phone (E-N05).** «Nuevo horario» ends the list;
   the form says «‹ Mi disponibilidad» and ends with **Guardar** and, when
   editing, «Quitar horario» as a Destructivo outline.
C. **On the iPad (N05T, N07T).** The list on the left with the first block
   chosen (its weekday on a filled tag, no chevron) and its «Editar horario»
   form on the right, titled without a way back. Tapping another block shows
   its form there; «Nuevo horario» (an outline here) opens an empty form and
   clears a half-filled one. Saving keeps the chosen block and starts the form
   over. With nothing published, the empty card stands beside the new form.

## Test 222: fixes from the redesign audit (PR #437)

The audit's findings in both apps (`redesign-audit-client-findings.md` rows
1–38, `redesign-audit-staff-findings.md` E1–E33). Run both apps against the
local API with the Test 5A fixtures on the iPhone 16 Pro, the iPad Pro 11, the
Android phone emulator and an Android tablet (800 × 1280). JavaScript only.

A. **Launch without a server (rows 35–36).** Signed in, stop the API (or make it
   accept and never answer) and reopen the app: after at most 15 s it says «No
   pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.» with
   «Reintentar», never the logo forever, a blank screen or Login. Start the API
   and tap «Reintentar»: the app shows «Conectando con el estudio» while it
   waits, then opens signed in. A server that answers with an error (a 500) is
   not «can't connect»: the app lands on Login.
B. **Client class detail (rows 1, 2, 8, 9, 11).** «Reservar» ends the content;
   the back control says «‹ Reservar» or «‹ Mis reservas»; «Cancela y vuelve
   a tu plan hasta» keeps its hour and the day label grows on Android; the
   trainer is her
   name alone.
C. **Client forms and access (rows 4, 5, 10, 16, 19, 21, 27, 34).** The form
   summary and the sign-in failure are white with a Destructivo rule and icon;
   «Crea tu cuenta» scrolled under the clock shows a ground-coloured veil;
   pushed screens and forms have no branch drawing (tab roots and sign-in do);
   chips read Work Sans 12/700 and the Branch capsule 14/600; «Elige el país» is
   the same sheet on iOS and Android with a search icon and the chosen country
   filled rosa profundo; on Iniciar sesión the button stands 30 pt under the
   fields and a rosa 100 hairline sits 4 pt above «¿No tienes una cuenta?».
D. **Client Inicio, Perfil and lists (rows 3, 12–15, 18, 20, 22–25, 28–33, 37, 38).**
   Empty states carry their drawing; «Marcar leídas» is a small outline button
   with a check; the avatar initials are Lora; on a tablet the identity is a
   white card and the footer links are bold and apart (a «·» between them on a
   phone); «Subir otro comprobante» leads with the upload icon; «Accesos rápidos»
   are rows in one card; «Invita a una amiga» has the heart; end labels sit in
   the row's middle; «¿Cancelar esta reserva?» shows rows with icon discs; the
   Pago QR failure is a compact row with a solid «Reintentar»; Cerrar mi cuenta's
   discs are rosa 100; undo, sun and logout match the kit. At the largest text
   size, a class row's trainer line wraps and the plan ring's figure stays
   inside its stroke.
E. **Client tablets (rows 6, 25, 31–33).** The class chosen in Reservar is filled
   rosa profundo; the day tiles carry the disc shadow; «Elige una clase» and
   «Elige una factura» stand on a white card; the evaluation's day strip runs to
   the card's edge; on the 800 pt Android tablet Inicio is one column where only
   the next class and the plan sit side by side.
F. **Staff tablets, list and detail (E1).** On the iPad and the Android tablet,
   Pagos pendientes, Congelamientos, Fallas de equipos, Facturas, Comentarios,
   Sueldos, Mis pagos, Cancelar una clase and Horario show the list in a 377 pt
   column with a rosa 200 hairline and the first item's detail beside it, with
   no back control; tapping another item changes the detail in place and fills
   its row rosa profundo. Confirming, rejecting, resolving or paying from the
   panel keeps that item and its confirmation in the panel (the next item never
   slides under the finger): «Clase cancelada» stays until its back control, a
   decided payment shows its notice on «Pagos pendientes» instead of going to
   «Hoy», and a fault or salary closes the panel with its notice on the list.
   Horario keeps both columns while another day loads.
G. **Staff details (E2–E33).** A client with no phone says «Sin teléfono»;
   without a plan the class gives no class count; a rejection hides the discount
   note; an email in use is not counted in the form summary; every back control
   names the screen it returns to; Pagos pendientes has «Por revisar · N pagos»
   and keeps the time on a second line; Revisar pago shows «Pendiente» on a
   white capsule, the facts with icon discs, a bold «Total» and a ruled refusal
   notice; class rows carry the class thumbnail; «Próxima» and «Quién viene»
   draw the class; «Enviar reporte» ends the fault form; tab and row icons
   (bill, clock, QR, gift, padlock, wrench) match the boards; Notificaciones
   rows have their icon discs with the dot by the chevron; comment initials are
   on a filled disc; Mis pagos rows start with a state disc; the client file's
   contact is plain text; Horario with several branches sets the branch and
   days in one card; «Hoy» on the week card is bold.

## Test 223: the apps match every redesign board (final audit)

The final audit compared the HTML of every board in `design/client`,
`design/staff` and `design/system` with the code and fixed the 274 confirmed
differences, one commit each (`git log --grep "Audit: <ID>"`). Run both apps
against the local API with the Test 5A fixtures on the iPhone 16 Pro, the iPad
Pro 11, the Android phone emulator and the `Pilates_Tablet` AVD. JavaScript
only. The owner's decisions of 2026-12-03 are unchanged: Mis reservas
«instructora · sucursal», Mi plan from Perfil «‹ Perfil», «Rechazar» as a
Destructivo outline button and group titles above the card.

A. **Sheets.** Every bottom sheet (cancel a booking, leave the waitlist, Elige
   otra fecha, Editar tu código, Datos de facturación, ¿Cerrar sesión?, Face ID
   offer, notifications permission, Elige el país, Ver la app como…) has,
   since round 2, an X at the top right and on a phone a 36 × 5 grabber (a
   centred 540 sheet without one on a tablet, Test 236 A), a Lora 22 title and,
   when it leads with an icon, a
   56 pt rosa 100 disc with a 28 pt glyph and no border.
B. **Notices and toasts.** Notices are white strips with radius 14 and 10/12
   padding and an 18 pt icon; error notices are ruled rosa 200 with the
   Destructivo alert; the sign-in notices for a closed account or a confirmed
   email are the soft rosa 50 notice with an ink check, not a solid block; the
   weekly classes notice sits under the day strip in Reservar; toasts set their
   title in 14/600 and «Deshacer» as a link.
C. **Empty and result states.** Empty lists (Mi plan without a plan, Reprogramar
   with no options, Notificaciones, Comentarios, Para contactar, Congelamientos,
   Horario, Fallas, Mis pagos, Buscar clienta without results) show the side
   drawing; «Revisa tu correo», «Correo verificado», «Tu cuenta está activa» and
   the email-change link pages put the title at the top left and a white card
   that starts with a 56 pt rosa 100 disc; staff results («Clase cancelada»,
   «Pago registrado», «Caja cerrada», «Gracias por avisar») use the same card.
D. **Loading and failure.** Slow the API: each screen shows the skeleton of its
   board (Inicio, Reservar, class detail, Mis reservas, Historial, plans, Pago,
   Mi plan, evaluation, Perfil, Mi agenda, Hoy), never a spinner alone. Stop the
   API: «Reintentar» is a solid button; «Algo salió mal» shows the alert disc,
   centred, with a full-width action.
E. **Rows and type.** Fact rows (class detail, Mi plan, Factura, Revisar pago,
   Falla) set labels in 14/400 and values in 14/600; person rows show the amount
   in Lora 18 with a 40 pt face and two quiet lines (phone, then email); day
   strips show the day number in Lora 18 on 58–60 pt tiles; chips are 44 pt
   high; state capsules («Pendiente», «Completa», «Confirmado», «Nueva») are the
   board's pills.
F. **Tablets.** Mi disponibilidad, Liquidación (one concept per day) and Pagar
   sueldo's lines and QR open beside their list; Mis pagos opens its panel only
   for an open period; Cancelar una clase opens with no panel until a class is
   chosen and «Volver» closes it; Mis facturas fills the chosen invoice rosa
   profundo; headers of Hoy, Cerrar caja, Registrar pago, Nueva clienta and
   Detalle de clase run full width above the centred column.
G. **Viewers.** The enlarged QR and receipt stand on rosa 50 in a white card
   with an outline «Cerrar»; the full-screen PDF has a white button on the dark
   ground.

## Test 224: sheets with fields stay above the keyboard (item 4, 2026-12-04)

Every bottom sheet with a field now rises with the keyboard and drops back when
it hides, on iOS and Android. A sheet that no longer fits scrolls, and the
field that has the focus scrolls into view with room around it. The shared
pieces are `KeyboardSheetFrame` and `KeyboardSheetScroll` in mobile-core; every
`ConfirmationSheet` uses them. JavaScript only. On the iOS Simulator turn the
hardware keyboard off (**I/O › Keyboard › Connect Hardware Keyboard**, or
⇧⌘K) so the software keyboard shows. Check on the iPhone 16 Pro, the iPad Pro
11 and the Android emulator.

1. **Datos de facturación (client).** Planes › a plan › «Pago por
   transferencia» › the invoice data row. Tap **NIT o CI**. Expected: the
   sheet rises with the keyboard, and the field shows above it with room
   under it. The return key reads «Siguiente» (Android: an arrow) and moves
   to **Nombre o razón social**, which scrolls into view too. Its return key
   reads «OK»/«Listo» and closes the keyboard. While the keyboard is up, the
   sheet scrolls to «Guardar para próximos pagos» and «Usar en este pago»,
   and a tap on the button acts at once. When the keyboard hides, the sheet
   goes back down. The same sheet opens from Perfil › Mis facturas ›
   **Editar**.
2. **Agrega tu celular (client).** For a Client without a valid phone, the
   phone prompt rises with the keyboard; **Guardar** and «Ahora no» can be
   reached.
3. **Editar tu código (client, staff).** Perfil › your referral code ›
   **Editar**: the field and «Guardar código» stay above the keyboard; the
   return key closes it.
4. **Elige el país.** From «Crea tu cuenta» or Editar perfil, tap the
   **🇧🇴 +591** prefix and the search. The list ends above the keyboard, so
   its last rows can be scrolled to; the return key reads «Buscar» and closes
   the keyboard.
5. **Monto (staff, administrator).** Sueldos › a payout › change the amount:
   the amount sheet rises with the keypad, and «Usar este monto» can be
   reached (Android: the keypad's ✓ closes it).
6. **¿Qué problema tiene? (staff, administrator).** Sueldos › a payout's QR ›
   «Avisar un problema»: «Problema» and «Avisar a …» stay above the keyboard.
7. **Buscar clienta (staff).** On Hoy and Buscar clienta the search's return
   key reads «Buscar» and closes the keyboard, so the last results can be
   reached. That list is on the screen, not in a sheet; nothing else changed
   there.
8. Every other sheet (cancel a booking, ¿Cerrar sesión?, Cerrar caja, …)
   looks as before: content up to the screen's height shows whole, and taller
   content scrolls inside the sheet below the status bar.

## Test 225: sharp pilates drawings (item 5, follow-up 323, 2026-12-04)

The pilates drawings are redrawn from the owner's originals. Plank has no
original, so it was traced into a vector from today's file. Each keeps its
crop, colour, stroke weight and place; only the sharpness changes. Images only
(JavaScript assets), so an OTA carries them. Check on the iPhone 16 Pro, the
iPad Pro 11 and the Android emulator, next to a build from `main` if you want
the before.

1. **«Aún no tienes reservas» (client).** Reservas with no booking: the side
   stretch in the white disc has crisp lines, with the same framing as before
   (the arm reaches the top, the reformer's post at the bottom left).
2. **The main class card (client Inicio, staff Hoy and Agenda).** The white
   figure (cobra for Mat, reformer for Reformer, plank for Cadillac, the side
   stretch for any other type) sits in the same place and size, with crisp
   edges.
3. **Thumbnails.** Reservar and the class lists: the 48 pt discs show each
   class's figure with the same heavy stroke, sharper.
4. **Plank (client).** «Pago por transferencia»'s amount card, the
   subscription card and Agendar evaluación show the white plank. The springs
   and the hands read clearly, and nothing is missing.
5. **Decorations.** The rama branch at the top right of Inicio's ground
   (phone and, larger, tablet) and the hojas leaves keep their colour, and
   their edges are less soft.
6. Nothing moved: compare a few screens with the boards in `design/`.

## Test 226: the side stretch, rama and hojas as vectors (item 5b, follow-up 324, 2026-12-04)

In the empty states and the thumbnails, the side stretch now shows the whole
drawing (the figure and the full reformer), cleaned from the owner's vector
trace. Rama and hojas are drawn from
centreline vectors. Images and two sizes in JavaScript, so an OTA carries them.
Check on the iPhone 16 Pro, the iPad Pro 11 and the Android emulator.

1. **«Aún no tienes reservas» and the other empty states (client and staff).**
   The side stretch in the disc shows the whole figure and the whole reformer,
   legs included. No line touches or crosses the disc's edge; the drawing sits
   a little above the middle. Lines are crisp, with no stray specks at the
   face or the hand.
2. **Thumbnails.** A class whose type is not Mat, Reformer or Cadillac shows
   the whole side stretch inside its 48 pt disc, as heavy as the cobra
   thumbnail, with nothing cut off.
3. **The main class card.** For such a class the white side stretch is crisp.
   It is not shown whole here: as board C04 places it, it runs 12 pt past the
   card's right edge, so the end of the reformer is cut there, as intended.
4. **Decorations.** The rama branch (Inicio's ground, phone and tablet) and the
   hojas leaves are clean single lines, in their place, size and colour.
5. Cobra, reformer and plank are unchanged from Test 225.

## Test 227: booking another class after a booking (item 6, 2026-12-04)

The owner found, on the iPad, that «Reservar otra clase» reopened the class
just booked, still offering «Reservar esta clase». JavaScript only. Check on
the iPhone 16 Pro, the iPad Pro 11 (portrait and landscape) and the Android
emulator, signed in as a Client with classes left.

1. Reservar, open a class, **Reservar esta clase**. Mis reservas shows
   «Reserva confirmada» and the class.
2. **Reservar otra clase** (or «Reservar una clase» on an empty Mis reservas,
   and the same buttons on Inicio) opens Reservar on its class list, never on
   a class detail.
3. Open the class you just booked: it reads «Ya reservaste esta clase» with
   **Cancelar reserva**, one seat fewer and the week's count updated, at
   once, with no «Reservar esta clase».

## Test 228: images hold their place while they load (item 7, follow-up 325, 2026-12-04)

A remote image now keeps its final box from the first frame, with a rosa 100
skeleton and a soft light sweeping across it, then fades in. JavaScript only.
Slow the network so the wait shows: Network Link Conditioner («3G» or «Very
Bad Network») on the Mac for the Simulators, and on the Android emulator
Extended controls › Cellular › Network type «EDGE» or «GPRS».

1. **Client, «Factura» with a photo** (Perfil › Mis facturas › an invoice
   uploaded as a photo): the preview card shows a 150 × 200 rosa 100 box with
   a light sweeping across it (`C17c10`), never a thin strip. The photo fades
   in in its place and nothing under it moves.
2. **Staff, «Revisar pago»** (Administrator, Pagos pendientes › a transfer):
   the Comprobante card shows a 320 pt crema box with the skeleton
   (`E-D04d`). «Confirmar pago» stays disabled until the receipt is in. The
   receipt fades in whole inside the same box (`E-D04`), and nothing moves.
   Tapping it still opens it full screen.
3. **Reduce Motion** (iOS Settings › Accessibility › Motion, Android
   «Remove animations»): the skeleton is still, with no light, and the image
   appears with no fade.
4. **Failure**: turn the network off before opening either screen. The box
   gives way to the alert with «Reintentar». With the network back on,
   «Reintentar» shows the skeleton again, then the image.
5. On the iPad, the same in the invoice panel (17Tc) and the review panel
   (E-D04T).

## Test 229: no-shows in the client's Historial (item 11, follow-up 327, 2026-12-04)

A no-show also uses a class of her plan, so Historial now lists the classes she
missed, each marked. The API needs a restart (new `includeAbsences` query on
`GET /bookings/history`); the app change is JavaScript only. Check on the
iPhone 16 Pro, the iPad Pro 11 and the Android emulator.

Seed a no-show first: as a Trainer (or the Administrator), open a past class
the test Client booked and mark her absent in the attendance flow. Mark another
of her past classes as attended, so both kinds show.

1. **Mis reservas › Historial (phone, `C05d6`).** The missed class sits in its
   date order inside its month. Its disc is faded and grey, and an outline
   label «No asististe» sits on its right. The month reads «N clases · 1
   falta». The hero «Has asistido a N clases desde …» counts attended classes
   only. Under the hero: «Las faltas también descuentan una clase de tu
   plan.»
2. **A month with only no-shows (`C05d7`).** Its title reads «1 falta» (or
   «2 faltas»), never «0 clases».
3. **No no-shows.** With a Client who never missed a class, Historial looks
   as before: no note, no labels, «N clases» per month.
4. **VoiceOver / TalkBack.** The missed row ends with «no asististe».
5. **iPad (05T and 07T).** In Mis reservas, the Historial column marks the
   missed class with «No asististe» and its faded disc in place of
   «Asististe». «Ver todo el historial» shows the missed class as a card with
   the label, the month strip's «N clases · 1 falta» and the note (`07T`).
6. **Staff.** The assistant's client history (`E-R10`) still lists attended
   classes only.

## Test 230: warmer Congelar plan copy and today on the calendar (item 12, follow-up 328, 2026-12-04)

JavaScript only. Check on the iPhone 16 Pro, the iPad Pro 11 and the Android
tablet emulator, in portrait and landscape, signed in as a Client with an
active plan that can be frozen.

1. **Mi plan › Congelar plan (`C12i`, `12Ti`).** The empty Motivo field reads
   «Cuéntanos un poquito qué pasa». The note under it reads «Tranquila: si
   tienes clases reservadas esos días, las cancelamos por ti y vuelven a tu
   plan.», with its glyph, in its place.
2. **Today picked on the calendar** (the owner saw it on the Android tablet):
   tap today as the first day, then a later day. Today's filled rosa circle
   shows its number in white, with no ring around it. The end of the range
   shows its white number as before.
3. Tap today alone (a single day): its number is white too. Clear the
   selection: today goes back to its rosa ring and rosa number.

## Test 231: Pagos · Revisados and who decided each receipt (item 13, follow-up 329, 2026-12-04)

Needs the backend from this branch (new `GET /api/v1/administrator/payments/decided`);
the app part is JavaScript only. Check on the iPhone 16 Pro, the Android phone
emulator, the iPad Pro 11 and the Android tablet emulator, in portrait and
landscape, signed in as the Administrator (Paola). First approve one pending
transfer and reject another, from two different Administrator accounts if you
can, so «Revisados» has both kinds and two names.

1. **Hoy › «Por confirmar» (`E-D01`).** Opens a screen titled «Pagos». Under
   the hero sits the selector «Por revisar | Revisados» on «Por revisar»; the
   list under it is unchanged («Por revisar · N pagos»).
2. **Revisados (`E-D02b`).** Tap «Revisados». The payments are grouped by
   day, «Hoy», «Ayer», then «mié 2 dic», each with «N pagos». An approved row
   has a filled rosa disc with initials and «✓ Aprobado por Paola · 10:15».
   A rejected row has a white disc with a rosa 400 ring, «✕ Rechazado por …»
   and its amount struck through. Newest decision first.
3. **A voided sale.** Void a confirmed transfer from the admin web (Pagos ›
   Anular). It stays in Revisados with the outlined disc, the struck amount
   and «Anulado por … · hora» (or the day, if voided on another day).
4. **Ver más.** With more than 30 decided transfers, «Ver más» under the
   last day loads the next ones and disappears at the end.
5. **The review (`E-D06`, `E-D06a`, `E-D06b`).** Tap a row. Under «Enviado el
   …» a row with the decider's initials reads «Aprobado por Paola Mendoza»
   (or «Rechazado por …») with the date and time. A voided sale adds
   «Anulado por …». No Confirmar or Rechazar buttons. The back button reads
   «Pagos».
6. **Nothing waiting (`E-D01a`, `E-D02`, `E-D02c`).** With no pending
   transfer, the «Todo al día» card on Hoy shows a chevron and opens Pagos:
   «Todo al día», then the selector. On a fresh database with nothing decided,
   Revisados shows «Todavía no hay pagos revisados.»
7. **Tablet (`E-D02bT`).** On «Revisados» the first decided payment's review
   stands beside the list, its row filled rosa with white words; tapping
   another row swaps the panel.
8. **Narrow rows and the largest text size.** At the default size the decision
   line shows its time: where the row is too narrow (a phone, the iPad's list
   pane) «· 10:15» moves to a second line rather than being cut. With the
   largest text it ends in «…» after two lines; the day titles and counts stay
   on one line.
9. **Scoping.** An Assistant cannot open Pagos (no change); the endpoint
   answers 403 for a non-Administrator.

## Test 232: Mi plan's date on one line, on the boards too (item 10, follow-up 330, 2026-12-04)

Design only: no app or backend change. Open the client boards `C12`, `C12c`
to `C12r` and the tablet board `12T`.

1. **The ring row.** In each board's Mi plan hero, «Vence el …» sits on one
   line next to the ring, as the app shows it since item 10.
2. **The plank.** The count stays clear of the plank illustration on the
   hero's right; nothing overlaps it.
3. **Unchanged.** Every other part of those boards reads as before.

## Test 233: Observar pago, the Plan on hold, and a voided sale (item 14, follow-up 331, 2026-12-04)

Needs the backend from this branch with its migration
(`20261204120000_payment_observations`) applied, then a native-free reload of
both apps (JavaScript only). Check on the iPhone 16 Pro, the Android phone
emulator, the iPad Pro 11 and the Android tablet emulator. Use one Client with
a confirmed Plan **transfer** (buy a plan by transfer and approve it as Paola)
and a class booked for later in the week, and a second Client for the void.

1. **Observar pago (`E-D06c`).** As Paola, open the confirmed transfer from
   Pagos › Revisados. Under the receipt sits the outlined «Observar pago» and
   the line «Si el dinero no llegó, el plan queda en pausa hasta que la
   clienta lo regularice.» A cash sale, an evaluation and a rejected or voided
   sale show no button.
2. **The reason (`E-D06d`).** Tap it. The sheet «Observar pago» says
   «{Nombre} verá el motivo y su plan quedará en pausa…», then «Motivo» with
   the example «Ej.: El banco no muestra la transferencia.» and «La clienta lo
   verá tal cual. Máximo 300 caracteres.» «Observar pago» stays disabled until
   something is typed; more than 300 characters cannot be typed. Confirm:
   you stay on the review, with the toast «Pago observado», the pill «En
   pausa», «Observado por …» and no «Observar pago»; closing the toast keeps
   the review, and back returns to Revisados (not Hoy).
3. **Revisados (`E-D02d`).** The row reads «⏸ Observado por Paola · hh:mm»
   with an outlined disc and a «En pausa» tag under the amount (white with a
   rosa 200 rule: the boards fill it rosa 100; small text never sits on
   rosa 100). Opening it: the pill reads «En pausa», a row «Observado por
   Paola Mendoza» and a «Motivo» row with the reason; no «Observar pago».
4. **Her notice (`C19j`).** On the Client's phone: a push and a notification
   «Revisa tu pago», «No pudimos confirmar tu pago del plan … Tu plan queda en
   pausa hasta que lo regularices.» with «Regularizar mi pago».
5. **Inicio (`C02n`).** The hero «Tu plan está en pausa», the plan, «No
   pudimos confirmar tu pago: El banco no muestra…» (the reason keeps the
   case Paola typed, so an acronym stays intact), «Regularízalo para volver
   a reservar. Tus clases reservadas siguen en pie.», the amount and
   «Regularizar mi pago». «Reservar una clase» says «Tu pago no se confirmó».
6. **Mi plan (`C12s`).** «En pausa» pill, the end date unchanged, the card
   «No pudimos confirmar tu pago» with the reason as written and «Regularizar
   mi pago». No «Congelar plan» and no «Renovar» while on hold. Perfil's
   plan card shows the soft «En pausa» label, never «Activo».
7. **Booking is refused (`C04p`).** Open another class: the footer says «Tu
   plan está en pausa: regulariza tu pago para reservar.» with «Regularizar mi
   pago»; no Reservar, no waitlist. The class booked before stays in Mis
   reservas and can still be cancelled. Rescheduling it is refused. Buying a
   new plan from Planes is still possible.
8. **Regulariza tu pago (`C10r`).** «Monto exacto a transferir» with the same
   amount, «Plan … · el mismo monto de tu compra», the studio QR, the receipt
   upload and «Enviar comprobante». Send a receipt: back to Inicio, now «Tu
   pago está en revisión» (`C02n2`) with «Te avisamos apenas el estudio lo
   confirme. Hasta entonces tu plan sigue en pausa.»; booking is still
   refused.
9. **Por revisar (`E-D02e`).** As Paola, the payment is back in Por revisar
   with a «Regularización» tag; Hoy's count includes it. The review shows the
   new receipt with «Confirmar pago» and «Rechazar».
10. **Reject, then approve.** Reject with a reason: the Client gets
    «Comprobante rechazado» with the reason and «Regularizar mi pago», Inicio
    is back to `C02n`, and she can send another receipt. Approve the next one:
    she gets «Pago confirmado … Ya puedes volver a reservar.» with «Ver mi
    plan», Inicio and Mi plan are back to normal and she can book again. In
    Revisados the row reads «Aprobado por …» again, with no tag.
11. **A voided sale (`C19k`, `C12t`, `E-D02d`, `E-D06e`).** Void the second
    Client's confirmed sale from the admin web. She gets «Anulamos tu compra»,
    «Anulamos la compra de tu … y cancelamos tus reservas desde hoy. Si tienes
    dudas, consúltanos en recepción.» with «Ver mi plan» (no reason, no
    WhatsApp). Mi plan and Perfil's plan card show «Anulada» and «Compra
    anulada el …». In
    Revisados the row reads «Aprobado por Paola · anulado por …» with the
    amount struck and an «Anulada» tag; its review is titled «Pago anulado»
    with Aprobado por, Anulado por and «Motivo» (the void's reason). Voiding a
    sale on hold ends the hold too.
12. **Account closure.** While a regularization receipt waits, the Client
    cannot close her account («closure_payment_pending»).
13. **A wrapped decision line (item 13 nit).** In Revisados at a large text
    size, where «Rechazado por …» wraps to two lines, the ✓ or ✕ sits beside
    the first line, not between the two.

## Test 234: the usability batch (follow-up 332, 2026-12-05)

Needs the backend from this branch with its migration
(`20261205120000_usability_plan_branch_welcome`) applied, the fixtures or the
Android test studio, then a JavaScript reload of both apps. Check on the
iPhone 16 Pro, the iPad Pro 11 and the Android phone emulator. The admin web
does not change in this batch: its redesign (W1–W6) comes later, so the new
Plan and Branch details are set with the SQL in
[Plan and branch details](runbooks/plan-and-branch-details.md). Booking
ADR-0016 records the decisions.

1. **No weekly limit (`C03r`, M17).** As a Client on a Plan that used to cap
   the week (Trimestral 24, for example), book four or more classes in one
   week: every one is accepted while the plan has classes, then extra
   classes are spent. Reservar and the class detail never say «Te quedan N
   clases esta semana», «Esa semana te quedan» or that the week is full.
2. **The recommendation (`C08c`, `C12u`, M8, M16).** Give a Plan the
   recommendation 3 and the badge «Mejor precio» with blocks 1 and 2 of the
   runbook. The admin web's old «Tope semanal» field in Planes still saves:
   3 or 4 sets the recommendation, «Sin tope» leaves it, and a recommendation
   of 2 (set by SQL) shows as «Sin tope» and survives a save of the price.
   Saving a Plan there keeps its badge.
   In the
   app, Elige tu plan shows the Mensual, Bimestral and Trimestral tabs
   (Mensual for a new Client, her current vigencia on renewal), the price per
   class, the badge band, «Recomendado: 3 por semana» and, on top,
   «Clase suelta · Bs 80 · 30 días» (round 2, Test 238 E). Mi plan › Detalles
   shows «Recomendado | 3 clases por semana». No «hasta N por semana»
   anywhere.
3. **Cancelling (`C04z`, `C04z2`, M12, M13).** A booking more than 2 h 30
   ahead reads «Cancela y vuelve a tu plan hasta …»; cancelling returns the
   class. Inside 2 h 30 the detail still offers **Cancelar reserva**; the
   sheet «¿Cancelar esta reserva?» says «Faltan menos de 2 h 30: se descuenta
   de tu plan.», with «Cancelar y descontar la clase». Confirm: the
   plan keeps the class spent and the first client on the waitlist gets the
   spot with «Lugar liberado». Once the class has started, the API answers
   `409 session_already_started`. No screen says «gratis» about cancelling.
   Staff still cannot cancel for her inside the window: «Quitar» in Horario
   answers `409 booking_cancellation_window` as before. Leave Mis reservas
   open on a class 2 h 31 away for two minutes, then tap «Cancelar reserva»:
   it opens the class detail and its late sheet, not the plain one.
4. **The first booking (`C04z3`, M14).** A Client who never had a class books
   one: its detail shows the «Tu primera clase» card.
5. **Inicio's plan card (`C02o`–`C02q`, M5–M7).** The title is the plan's
   name; with 5 days or fewer left it reads «Tu plan termina en N días»,
   «… mañana» or «… hoy». The subtitle is, in order: «¡Bienvenida! Reserva tu
   primera clase» (never booked), «¡Tu primera clase es el jueves! ✨» (hoy,
   mañana, a weekday or a date), «¡Llevas N clases esta semana! 💪» (only
   attended classes, Monday to Sunday in La Paz; «1 clase» singular), else
   «Te quedan N clases». Mark attendance from the Staff app to see the count
   move.
6. **The welcome (`C27`, M0).** A Client's first sign-in opens «Bienvenida a
   Emma Pilates Studio» with three tips, **Empezar** and «Ver cómo funciona el
   estudio». Either way out records it: signing in again, or on another
   device, never shows it twice (`POST /api/v1/clients/current/welcome`).
7. **El estudio (`C29`, `C29b`, `C18u`, M1–M4).** Perfil › Ayuda starts with
   «El estudio · Cómo llegar, WhatsApp y reglas». With one Branch it shows
   Achumani's address, **Cómo llegar** (opens Google Maps) and **Escríbenos
   por WhatsApp** (opens wa.me/59169041516), the first-class tips and «Cómo
   funciona el estudio». Add a second Branch in Sucursales: the screen turns
   into one card per Branch. A Branch without a Maps link or number hides
   that button. «Cómo funciona el estudio» lists every rule, with «Sin límite
   de clases por semana» and «Si cancelas después, se descuenta».
8. **Branch contact by SQL.** With blocks 3 and 4 of the runbook, give a
   Branch a Maps link and two WhatsApp numbers, one labelled «Recepción»: El
   estudio shows both in order with the label. An `http://` link or a number
   without `+` stops the block and changes nothing. Replacing the list
   archives the old numbers (`archived_at`), never deletes them. Editing the
   Branch's name or address on the admin web keeps its link and numbers.
9. **The public page.** `soporte/` shows «Cómo funciona el estudio» with the
   same rules.
10. **Production data.** The Achumani address, Maps link and WhatsApp number
    are set by the runbook's «Achumani, once after the release» block, run by
    hand after the migration; the Android test studio sets them itself.

## Test 235: the staff usability batch, backend (AFT-008 to AFT-011)

Needs the backend from `feature/staff-usability-backend` with its nine
migrations applied (`20261209120000_session_attendance_reminder` to
`20261209120800_payment_mistake_reports`), the fixtures, and the worker
running. Only the API, database and worker change here; the Staff app and the
admin web screens come in their own branches, so drive the steps with the API
(Swagger at `/api/docs` or `curl`) signed in as the fixture staff. The pay rule
from 2026-12-09 applies to classes on or after that day.

1. **Attendance reminder.** As Emma Vargas, lead a class and save no
   attendance: 30 minutes after it ends the worker sends her one
   `attendance_reminder` push. Saving attendance sends no more.
2. **Arrivals at the front desk.** As Camila Rojas (Assistant, Centro),
   `PUT /api/v1/assistant/bookings/{bookingId}/arrival` marks a booked client
   as arrived; `DELETE` undoes it. `GET /api/v1/administrator/sessions/{id}/roster`
   shows `arrivedAt`, and the trainer's roster shows `arrived: true` for her.
3. **Attendance review.** Emma marks «vino» a client nobody marked at the front
   desk and saves: every Administrator gets «Asistencia por revisar». As Paola
   Mendoza, `GET /api/v1/administrator/attendance-reviews` lists it;
   `PUT .../{reviewId}/answer` with `{"answer":"someone_attended"}` pays the
   class in full, `nobody_attended` pays the rule's share (50 %);
   `POST .../{reviewId}/reopen` undoes a mistaken answer until the statement is
   paid (`409 attendance_review_paid` after).
4. **Trainer pay by attendance.** In Emma's pay statement a class without saved
   attendance reads `attendance_pending` at Bs 0, a class nobody attended
   `nobody_attended` at «50 % de Bs …», a class in review
   `attendance_in_review` at Bs 0, and a class cancelled by the minimum has no
   line. These are the admin routes; since owner round 4 her own statement
   leaves the Bs 0 waiting lines out and counts them in
   `classesWithoutAttendance` (Test 237). Approving the statement while a
   review is open answers
   `409 pay_statement_attendance_in_review`.
5. **Evaluations.** Only the Administrator and the Coordinator cancel an
   evaluation; the nutritionist gets `403`. Her agenda's `paymentConfirmed` is
   always `false`. She marks attendance through the routes in Test 237 I. The
   admin evaluation list shows `coverage` `paid` or
   `included`.
6. **Days off.** As Gabriela Flores, `POST /api/v1/nutritionist/days-off` asks
   for days off (overlapping ones answer `409 day_off_overlaps`); the
   Administrator and Coordinator get `day_off_requested`. `POST
   /api/v1/administrator/days-off/{id}/approve` cancels the evaluations booked
   in those days (their clients are told) and withdraws the free slots;
   `reject` with `{"reason":"…"}` tells her why. She can withdraw only a
   pending request (`DELETE`), never an approved one (`409 day_off_decided`).
7. **Plan contact alerts and contacts.** A client whose plan ends in 5 days or
   ended up to 30 days ago appears in `GET /api/v1/administrator/contact-alerts`
   with `planEndsOn` and the reason in `planReasons` (never in `reasons`, so
   the 1.5.0 Staff app reads only the values it knows); renewing removes her. `POST
   /api/v1/administrator/clients/{clientId}/contacts` with an `outcome`
   (`responded`, `no_answer`, `will_renew`, …) and an optional `note` logs a
   contact; `DELETE .../contacts/{contactId}` undoes it (soft delete).
8. **Coordinator sales.** As Carolina Rivas, quote a plan and record a cash or
   transfer sale through the assistant payment endpoints: both succeed.
9. **Sale mistake report.** As the seller, `PUT
   /api/v1/assistant/payments/{paymentId}/mistake-report` with `{"reason":"…"}`
   tells every Administrator (`sale_mistake_reported`); `GET` reads it back. A
   voided or rejected sale answers `409 sale_mistake_closed`.
10. **Staff late cancel.** Inside the cancellation window, `DELETE
    /api/v1/bookings/{bookingId}` as staff still answers
    `409 booking_cancellation_window`; `POST
    /api/v1/bookings/{bookingId}/late-cancellation` cancels it and the
    client's class stays spent.
11. **Blind cash close.** As Camila, `GET /api/v1/cash-closes/today` returns
    `blindCount: true` until she closes the day, and `false` after `POST
    /api/v1/cash-closes`; Paola always gets `false`. `expectedCentavos` stays
    in the response so the 1.5.0 Staff app keeps working; the new build hides
    it while `blindCount` is true.
12. **Fault from the profile.** As Emma or Camila, `GET
    /api/v1/staff/branches/{branchId}/equipment` lists a Branch's equipment and
    `POST .../equipment-issues` reports a fault (a unit or a damaged count)
    without a class; Administrators and Coordinators are told. A Branch that is
    not hers, or another role, answers `403`.
13. **Singular minimum.** With Minimum Bookings 1, a class cancelled for no
    bookings tells its trainer «no llegó al mínimo de 1 reserva».

## Test 236: the Staff app's redesign round 2 (follow-up 335, 2026-12-10)

The owner's usability rework of the Staff app: one fact once per screen, no
loose helper lines (a disabled button says its reason as its label), errors in
Destructivo red, one solid button per screen, and «N/8 reservas» everywhere.
Boards: `design/staff/phone/` and `design/staff/tablet/` as listed in
[follow-up 335](./design/prompts/followups/335-app-redesign-round-2-usability.md).
Needs the backend from `feature/staff-usability-batch` with every migration
applied (`20261210120000_evaluation_attended_at` is the last), the fixtures and
the worker, then a JavaScript reload of the Staff app. Check every step on the
iPhone 16 Pro, the iPad Pro 11, the Android phone emulator and the
`Pilates_Tablet` AVD. Fixture Staff as in Test 235: Emma Vargas and Daniela
(Trainers), Camila Rojas (Assistant), Paola Mendoza (Administrator), Carolina
Rivas (Coordinator), Gabriela Flores (Nutritionist). Test 237 walks the
attendance and unmarked-evaluation changes of owner round 4.

A. **Sheets and shared pieces (both apps).** Every sheet closes from an X at
   the top right, a tap on the dim area, a swipe down and Android back; no
   sheet has a «Cerrar», «Volver», «No, volver» or «Ahora no» link in its body.
   On a phone it is a bottom sheet with a 36 × 5 grabber; on an iPad or an
   Android tablet it is a centred sheet 540 wide with no grabber. A disabled
   button reads its reason as its label («Completa el NIT o CI», «Elige un
   motivo»), with no line under it. Field, form and load errors are red. Forms
   have no «Ej.:» hints; an empty phone says «Escribe su celular.». Empty
   lists show the drawing and the title only. Offline, the banner reads «Sin
   conexión. Mostrando lo último guardado.». The Staff push permission sheet
   says «Te avisamos cuando cambie una clase o haya algo por revisar.» and its
   X declines.
B. **Capacity.** Every class row, hero and roster reads «3/8 reservas»; with 3
   or fewer places left it adds «quedan 3 lugares» or «queda 1 lugar» (the
   Assistant's Reservar una clase keeps the capital «Quedan 3 lugares»); a
   full class shows «Llena» (the tablet panel «Llena», «8/8», «reservas · 2 en
   espera»). Heroes name the trainer and length without the Branch.
C. **Trainer Mi agenda (E-I01, I04, I01T).** As Daniela, the day heading reads
   «Hoy» or «Sábado» with no count. A class cancelled for too few bookings is
   gone (no row, no fold); a studio cancel still folds as «1 cancelada por el
   estudio»; a day of only too-few-bookings cancels reads «Hoy no tienes
   clases». A day without classes reads «El domingo 29 no tienes clases» with
   **Ver mis clases de hoy** and no note.
D. **Quién viene and Asistencia (E-I05 to E-I09a, I16, I07T, I06T, I16T).**
   - The roster is titled «Quién viene» with no count and no eyebrow; the
     detail reads «vie 27 nov · Achumani · 3/8 reservas»; a first class shows
     «Primera clase» and «Nueva». **Tomar asistencia** and «Reportar una falla
     de equipo» are both there. With no bookings the detail has no places and
     the card says only «Sin reservas»; the fault link stays.
   - Before the start the eyebrow is «Hoy · Achumani», the pills read
     «Asistió» / «Faltó» with «Marcar a todas: asistió», there is no fault
     link, and the disabled button reads «Guardar a las 11:00». Mark some
     Clients, go back to the agenda and reopen (or close the app): the marks
     are kept.
   - During the class the eyebrow stays «Hoy · Achumani», after it «Terminó a
     las 08:50». **Guardar asistencia** stays disabled until every Client is
     marked (never «Faltan 2 por marcar»). «Marcar a todas» marks only the
     unmarked ones, then disappears. Saving returns to the agenda with
     «Asistencia guardada»; reopening shows the saved marks without «Marcar a
     todas». A failed save shows «No pudimos guardar la asistencia.» and keeps
     the marks. A finished class with no bookings shows «Marcadas 0 de 0»,
     «Sin reservas» and the disabled button.
   - Clients the Assistant marked «Llegó» (step G) start as «Asistió» with
     «12.ª clase · llegó a recepción»; the Trainer can still change them.
   - On a tablet the panel beside Mi agenda is titled «Quién viene» or
     «Asistencia», with «Marcar a todas» under the title.
E. **Reportar una falla (E-I10e, I13b, I17, I12T).** From Perfil › Ayuda ›
   «Reportar una falla» (Trainer and Assistant only): with one Branch the form
   opens with «‹ Perfil» and «Equipos de la sucursal X» and no class line;
   with two Branches «¿En qué sucursal está el equipo?» lists name and address
   first. Sending shows «Gracias por avisar» / «Administración ya puede ver la
   falla del Reformer 3.» and **Listo** back to Perfil. From a class the back
   reads «Clase · 08:00», there is no «Para enviarlo» or line under «No se
   puede usar», and the disabled **Enviar reporte** has no reason line.
   Balones with none usable: «Todos ya están reportados.»; a conflict «Solo
   hay 1 que se puede usar.»; a failure «No pudimos enviar el reporte.»; a
   Branch without equipment «Avísale a coordinación para que los cargue.». In
   Fallas de equipos the detail shows «Fuera de servicio» alone with no
   Sucursal row, «Marcar resuelta» says «El Reformer 4 vuelve a estar
   disponible.», and an empty «Abiertas» shows «No hay fallas abiertas» only.
F. **Assistant Hoy (E-S01, S01T).** As Camila, with one Branch the title reads
   «Hoy en Achumani»; with two, «Hoy» and the Sucursal field under it. The hero
   shows «3/8 reservas» and «Daniela Ortiz · 50 min». «Pendientes» shows
   «Facturas por subir» with only its count pill and «Cerrar caja» with no line.
   The «Próxima» card or a «Más tarde» row opens «Clase»; «‹ Hoy» goes back. A
   failed load shows the red retry notice.
G. **Clase from Hoy or Horario (E-H12 to E-H12d, H12T, H12T2).**
   - The header reads «‹ Horario» (or «‹ Hoy») and «Cadillac · 11:00»; the
     card «Hoy · Achumani», «Daniela Ortiz · 50 min», «3/8 reservas». Under
     «Reservadas» each row shows «9.ª clase» or «Primera clase» and an outline
     **Llegó**. Tap it: it fills with a check and the toast «Paola Méndez
     llegó · Deshacer» (one line on a tablet too); «Deshacer» or a tap on the
     filled pill unmarks her. Her name opens her file. An empty waitlist shows
     only its title; no bookings shows «Sin reservas».
   - A full class shows «Llena», «8/8», «reservas · 2 en espera», waitlist
     rows «1.ª en la lista» and **Anotar en lista de espera**.
   - **Agregar una clienta**: the sheet shows «Cadillac · hoy 11:00» and
     «Buscar clienta»; two letters list Clients with «24 clases disponibles»
     or «Sin plan activo» (that row does nothing). Picking one asks «¿Reservar
     a Lucía Fernández en Cadillac, hoy 11:00?» → **Reservar a Lucía** → toast
     «Reserva confirmada» and the count goes up. On a full class it asks
     «¿Anotar a … en la lista de espera?» with «Queda 3.ª en la lista.». The X
     on the question returns to the search; a refusal shows in red («Ya tiene
     esta clase reservada.»).
   - As Paola or Carolina (E-H13, H13T) the rows show a «Llegó» tag or «Sin
     llegar» and cannot be tapped; **Agregar una clienta** is solid and
     **Cancelar esta clase** (Destructivo outline) opens Cancelar clase with
     this class.
   - On a tablet the chosen class is filled in the Horario list and the right
     panel shows «Hoy · 18:00», the class, trainer · minutes, the count, the
     lists and the actions, with no trainer, branch or time rows.
H. **Horario (E-H01, H01b, H02 to H05a).** The Assistant has no «Solo lectura»
   card; an empty day shows «Este día no hay clases» with its drawing;
   **Reservar para una clienta** ends the content. The Administrator and the
   Coordinator see «Clases · Evaluaciones» under the title; «Clases» holds
   «Cancelar una clase» (plus «Fallas de equipos» for the Coordinator), the
   week and the classes; the fold reads «1 cancelada por pocas reservas», and
   an opened row in it «Cancelada · mínimo no alcanzado».
I. **Evaluaciones in Horario (E-H14, H15 to H15c and their T boards).** As
   Paola, then Carolina, tap «Evaluaciones»: «3 evaluaciones hoy» over one
   card of rows «10:30 · Isabel Arce» / «Primera evaluación · Gabriela Rojas»
   with a «Pagada» or «Incluida» tag and a chevron. Pick another day on
   «Clases» and come back: the heading becomes «Martes 15 de diciembre · 3
   evaluaciones». An empty day shows «Este día no hay evaluaciones»; a failed
   load «No pudimos cargar las evaluaciones.» with a retry.
   - Tap a paid row: «‹ Horario», «Evaluación», the hero «Hoy · 10:30 · 45 min»
     with «Pagada», the name and «kind · nutritionist», then Plan, Vence («sáb
     26 dic») and Teléfono (each row hidden when she has no plan or phone), and
     the Destructivo outline **Liberar horario**. The sheet «¿Liberar este
     horario?» shows «Hoy, 10:30 · Isabel Arce», «Le avisamos y elige otro
     turno», «No se puede deshacer.» and **Sí, liberar horario**: the
     evaluation leaves the list and the Client gets «Se liberó tu evaluación
     del …: elige otro horario.».
   - Tap an included row: **Cancelar evaluación** → «¿Cancelar esta
     evaluación?» with «Le avisamos y el horario queda libre» and «Puede
     reservar otra dentro de las fechas de su plan.» → **Sí, cancelar
     evaluación**. A refusal stays in the sheet in red («No pudimos liberar el
     horario.» / «No pudimos cancelar la evaluación.»).
   - On a tablet the detail is a centred column and the sheet is centred 540.
J. **Reservar una clase, Detalle, Reservas, Cambiar de clase (E-R01, R03,
   R07, R08T, R12, R13).**
   - Reservar una clase has no «Reservando para» card; empty days show the
     drawing, one sentence and «Ver mañana» / «Ver todas las clases».
   - The detail's banner reads «Reservando para Lucía Fernández · 24 clases
     disponibles»; the hero «Viernes 27 de noviembre» and «5/8 reservas»; the
     rows Instructora, Sucursal and «18:00 – 18:50». Only **Reservar para
     Lucía** shows. A full class shows «Anotarla en la lista de espera» alone.
     With 0 classes, «Reservar para Natalia» is disabled beside **Registrar
     pago**. A refusal (a frozen plan) is a red notice; an existing booking or
     waitlist place reads «Ya tiene esta clase reservada.» / «Ya está en la
     lista de espera.». The toast after booking reads «Mat Pilates · vie 27
     nov, 18:00».
   - In Reservas every booking has «Cambiar de clase» and «Cancelar»; inside
     2 h 30 «Cambiar de clase» is greyed. «Cancelar» outside the window asks
     «¿Cancelar esta reserva de Lucía Fernández?» with «La clase vuelve a su
     plan.» → toast «Reserva cancelada · La clase volvió a su plan». Inside
     the window it says «Faltan menos de 2 h 30 para la clase.» and «Mat
     Pilates · Hoy, 18:00» → **Sí, cancelar y descontar la clase**: the class
     stays spent and the waitlist moves up. A failed cancel is a red notice.
   - «Cambiar de clase» reads «‹ Reservas de Sofía», has no banner or intro,
     and lists options as «5/8 reservas»; a refused change is a red line.
K. **Caja (E-S04 to E-S07, S07T).** As Camila the count form opens even on a
   day without cash sales: the question, the Bs field and «Nota (opcional)»,
   with no expected total or difference. «Cerrar caja» asks «¿Cerrar la caja
   de hoy?» with «Contaste Bs X en Sucursal. No se puede deshacer.». After
   closing, «Caja cerrada» shows «La cerró … a las …», the hero «Faltan/Sobran
   Bs …» or «Cuadra», then Esperado / Contaste / Nota, with no button
   (centred at 520 on a tablet). If someone else closed it, «La caja de hoy ya
   se cerró en esta sucursal.» sits above the summary. As Paola, Pagos ›
   Cerrar caja shows the date and Branch chips; a day without cash offers
   «Hoy no hubo pagos en efectivo» with **Cerrar caja sin efectivo** (sheet
   «Cerrarás la caja de X en Bs 0,00. No se puede deshacer.») and «Sí hay
   efectivo en la caja»; typing a count shows «Esperado según los pagos» and
   «Diferencia»; closed, the same summary, with no «Listo».
L. **Buscar clienta, Nueva clienta and the file (E-C01 to E-C16).**
   - Buscar clienta (Assistant, Administrator) has «Nueva clienta» with no
     hint and «Facturas por subir» with its count; the Coordinator only
     «Nueva clienta». No results: drawing, «No encontramos a nadie» and
     «Nueva clienta». A tablet with nothing picked: «Selecciona una clienta
     para ver sus detalles».
   - Save Nueva clienta empty: four red fields and the red «Faltan 4 datos
     para guardar»; with one or two wrong fields only the fields. A used email
     «Este correo ya pertenece a otra cuenta.»; a wrong code «No encontramos
     ese código.»; limits «Enviaste muchos correos en poco tiempo.» or «Ya
     enviamos un correo a esa dirección hace poco.» with «Podrás intentarlo en
     m:ss». A self-registered email: «Este correo ya se registró desde la app y
     espera verificación.», **Enviar enlace de verificación** and «Ver
     clienta». A pending invitation reopened: «Ya estaba pendiente: le
     enviamos un enlace nuevo.»; ⋯ opens «Invitación de X» with «Cambiar
     correo» and «Cancelar invitación» (disabled, with its sub-lines, once she
     has payments or bookings).
   - The file: «Vence el lun 1 feb» under the count; expired «Venció el …» and
     «clases sin usar» with no pill; Freeze «Aprobado» / «Por revisar»; no
     plan «Sin plan activo» with **Registrar pago** and no sentence; a QR in
     review «Pago por confirmar».
   - **Ventas (E-C15, C15T).** Under the actions, one row per sale with its
     amount and line. Under the seller's own live sale (any sale for the
     Administrator) «Avisar a administración» opens «¿Te equivocaste en esta
     venta?»; type a reason → **Avisar a administración** → toast «Avisamos a
     administración», and the row reads «Avisaste a administración hoy,
     hh:mm». A failure keeps the sheet with a red notice. No sales, no card.
M. **Elige un plan and Registrar pago (E-P01, P02, P05, P09, P09a).** Each plan
   reads «Paquete de 8 clases» / «Válido 30 días» and the price (two columns
   on a tablet). Cash: the hero «A cobrar Bs 476», «Precio · Bs 560»,
   «Descuento · −Bs 84»; «Efectivo» and «QR» with no lines; «Pide factura»
   with no line, turned on with earlier data «Datos de su última compra.»;
   with the NIT empty the button reads «Completa el NIT o CI», with
   «6123457/LP» «Corrige el NIT o CI»; with no Branch «Elige la sucursal»,
   with two «Sucursal donde recibes el efectivo» and chips (the Coordinator's
   own Branches). QR: the hero tagged «Por confirmar», the QR card «QR del
   estudio · muéstraselo a la clienta», the button «Falta el comprobante»
   until the photo is up («Preparando foto…» / «Subiendo comprobante»), then
   «Comprobante listo» with «Cambiar». A Client with a receipt in review: red
   «La clienta tiene un pago en revisión.», «Efectivo» dashed with the tag
   «Pago en revisión», and the cash button disabled.
N. **Pago registrado (E-P06 to E-P09b, D42).** A cash sale: «¡Pago
   registrado!», «El plan de Valentina ya está activo.» (renewal «… queda
   programado.»), Plan / Cobrado en efectivo / Vence, then inside the card
   «¿Te equivocaste? Avisar a administración ›», then **Reservar clase para
   Valentina**; back reads «‹ Valentina …» to her file. A QR sale: «Comprobante
   enviado», «Fabiola podrá reservar cuando administración confirme el
   pago.», no «Estado» row, the mistake row and **Listo**. Sending a mistake
   (button disabled until something is typed) shows «Avisamos a
   administración», and «Avisaste a administración hoy, 10:15» with the
   reason replaces the row; the Administrator gets «Venta con error». As
   Paola, a QR sale shows «Comprobante guardado», «Confirma el pago para que
   Fabiola pueda reservar.», Estado «Por confirmar» and **Confirmar ahora**,
   which opens Confirmar pago for it.
O. **Administrator Inicio (E-D01, D01f, D01fT).** As Paola the first tab is
   «Inicio» with the house icon and the title «Inicio»; screens opened from it
   go back with «‹ Inicio». The hero shows «Por confirmar · N», the amount and
   «Confirmar ›». Six equal tiles: Sueldos, Caja de hoy, Fallas,
   Congelamientos, Asistencia por revisar, Días libres por aprobar (on a
   tablet on the right, with the hero and Facturas on the left). Caja reads
   «Sin cerrar» and «Esperado» while a Branch is open; once all close «Cuadra
   ✓» and «Contado · 2 sucursales», or «Faltan/Sobran Bs X» (tablet «1
   sucursal con diferencia»). The Asistencia tile opens its list; Días libres
   opens the soonest pending request.
P. **Pagos and Confirmar pago (E-D02 to E-D06, D39, D39a, D40 and T boards).**
   - Pagos: the hero «Por confirmar · 3» and the total (no «en total»), the
     segment «Por confirmar | Revisados», rows «Plan · hace 34 min» on one
     line, a new receipt for an observed sale tagged «Nuevo comprobante»;
     empty «Todo al día ✓». VoiceOver and TalkBack read each pending row as
     «Confirmar pago de <name>». Revisados: «Aprobado por Paola · 10:15»,
     «Rechazado por Andrea · 09:40», a paused sale «Esperando nuevo
     comprobante», a voided one «Anulado por Emma» with the amount struck.
   - Confirmar pago: eyebrow «2 de 3 por confirmar», title «Confirmar pago de
     Sofía», back «‹ Pagos pendientes»; the hero «Monto a verificar», the
     receipt under it, «Ver desglose» (discounted only) and the facts;
     **Confirmar pago** and «Rechazar» pinned at the foot on a phone, confirm
     disabled until the receipt loads.
   - Confirm one: the next opens in place with «Confirmaste el pago de Sofía»
     and «3 de 3»; after the last, Pagos with «Confirmaste 3 pagos», «Todo al
     día ✓» and **Listo** to Inicio (a single payment returns to Inicio with
     «Confirmaste el último pago» / «Rechazaste el último pago»). The same from
     a notification. On a tablet the panel moves to the next row.
   - A Client who asked for an invoice: «Pago confirmado / Sofía pidió
     factura.» with the data; «Subir factura ahora» opens the upload,
     «Después» goes on and leaves it in Facturas por subir.
   - Rechazar: «Rechazar pago de Fabiola», each chip fills an editable
     message, «Otro motivo» empties it, «Confirmar rechazo» (red outline) is
     disabled while it is empty.
   - A decided payment (Revisados or a notice): «Pago de Valeria», «Monto
     pagado», «Confirmado por Paola Mendoza»; voided adds «Anulado», «Anulado
     por …» and «Motivo». On a confirmed plan transfer, «El dinero no llegó»
     opens a sheet with «El plan de Valeria queda en pausa.» and «Motivo»
     («Máximo 300 caracteres.»); then «Pago observado» and the tag «Esperando
     nuevo comprobante».
Q. **Asistencia por revisar, Días libres, Venta con error (E-D41 to E-D44a).**
   - Asistencia por revisar (Inicio tile, Sueldos «Ver» or the notice): rows
     «Clase · día · hora» / «Instructora · marcó N · recepción 0»; none:
     «No hay asistencias por revisar.». A class shows «Instructora · Sucursal
     · N/M reservas», «Lo que marcó X» with «Asistió» / «Faltó» tags and
     «Recepción no registró ninguna llegada.»; **Sí, asistió alguien** (full
     pay) or «No asistió nadie» (half) returns to the list without that row.
     Already paid: red «El sueldo de esta clase ya se pagó.».
   - Días libres (Paola and Carolina, from «Días libres por aprobar»): «‹
     Inicio», «Pide días libres del … (N días)», «Si apruebas · avisamos a cada
     clienta para que elija otro horario», «Motivo», the affected evaluations
     with «Pagada» / «Incluida». **Aprobar** shows a toast and goes back; the
     Nutritionist sees «Aprobado» and paid evaluations are released, not
     cancelled. «Rechazar» opens «Rechazar el pedido» with the button disabled
     until a reason is typed; a request decided elsewhere reads «Este pedido
     ya fue decidido.».
   - Venta con error: the seller, «Avisó el …», Clienta / Plan / Cobrado … /
     Vendido and «Lo que escribió», with no buttons (voiding stays on the
     web).
R. **Congelamientos, Cancelar clase, Ver la app como… (E-D09 to E-D13,
   D09b4).** Congelamientos has no explanation line; decided rows read
   «Aprobada · vence el …». A freeze already started reads «Ya empezó:
   recházalo…»; one decided by another admin reads «Aprobado por X el 27 nov»
   (or «Rechazado…» with «Motivo: …») with no buttons; approving shows «La
   clienta ya fue avisada.». Rechazar has no subtitle, example, «Volver» or «No
   se puede deshacer»; its button reads «Elige un motivo», then «Escribe el
   motivo» for «Otro motivo». Cancelar clase lists «Cada clienta recupera su
   clase», «Avisamos a cada clienta» and «No se puede deshacer.», shows a red
   box offline and ends with «Avisamos a las N clientas.» and **Listo**; empty
   days show only «Elegir otra fecha». Ver la app como… has no intro or
   footnote, one fact and «Sus datos privados no se ven…».
S. **Sueldos and Pagar sueldo (E-D30 to E-D36f).** Sueldos: «‹ Inicio», with a
   class in review the notice «Resuelve 1 asistencia antes de aprobar» with
   «Ver», the hero «Por pagar · N» / «Bs X», after paying only «Pagaste Bs X a
   Nombre». Pagar sueldo: the hero's QR tile «Ver QR» (or «Con problema»,
   dashed), «Cambiar monto» opens «Monto» with «Usar este monto» (0 says
   «Escribe un monto mayor a cero.»), «Fecha del pago · Cambiar», «Evaluaciones
   · 13 hechas · 1 faltó» / «Clases · 10 dictadas · 1 a mitad · 2 canceladas»,
   and the button «Adjunta el comprobante» until the receipt is attached, then
   **Marcar como pagado**. A trainer with a class still without attendance
   gets the «Falta que … tome asistencia…» message and stays. The detail
   («‹ Pagar sueldo») shows no Bs 0 «canceladas» rows. The QR has no
   «Escanéalo…» line; «Guardar en fotos» asks only to add photos, then
   «Guardado en Fotos.» (check Photos and the Android gallery); «Avisar un
   problema» opens «¿Qué problema tiene?» and afterwards the note «Avisaste que
   tiene un problema: «…»». On a tablet each opens beside its list.
T. **Facturas (E-D26 to E-D29, D27T, D29T).** No intro line; empty «Por
   subir» «No hay facturas por subir», empty «Subidas» «Sin facturas». The
   box reads «Sube la factura emitida» / «PDF o imagen, hasta 10 MB» with
   «Elegir factura»; a refused file «Este archivo no sirve…». An image: «Factura
   lista» / «Foto» with «Cambiar» and ×. A PDF: «Subiendo factura» with a
   percentage, then the first page, «Ver · 2 páginas», the name and «PDF · NNN
   KB»; the page opens the dark viewer «Factura · 1 de 2» with «Cambiar
   archivo». «Quitar factura» opens a sheet with «Sí, quitar factura» and «X
   dejará de verla en Mis facturas.», then «Factura quitada».
U. **Coordinator Inicio and contacts (E-K02 to E-K08, C16, K06T to K08T).**
   - As Carolina the tabs are Inicio · Clientas · Horario · Mis pagos · Perfil
     and she lands on Inicio («COORDINADORA», «Inicio», the bell; the tab
     carries the Para contactar count). «Para contactar · N» with «Ver todas»
     lists the three most urgent («Vence el …», then «Nueva · …», then
     «Venció el …»). Tiles: Congelamientos and Días libres «Por aprobar» with
     a count, Fallas de equipos «Abiertas», Clases de hoy with the Branch tag,
     and «Facturas por subir» full width; no Bs amount. All clear: «Nadie para
     contactar» and tiles at 0. On an iPad a centred 560 column.
   - Para contactar («‹ Inicio», «N clientas»): one line per row with a
     chevron and no WhatsApp button; empty «Nadie para contactar» with
     «Buscar una clienta». A row opens the sheet: name and reason › (the
     file), solid **WhatsApp** and a phone disc; no phone «Sin teléfono» /
     «Háblale en el estudio.» with «Anotar contacto»; an incomplete one
     «Celular 7012345 incompleto: háblale en el estudio.».
   - Back from WhatsApp or a call (from the list or the file), the banner
     «¿Anotar el contacto con Carla?» with «Anotar» floats over the tab bar and
     leaves by itself after about 8 s; nothing if she never left the app.
   - Anotar contacto: «Name · 🇧🇴 +591 …», «¿QUÉ PASÓ?» with five chips, «Nota
     (opcional)» with «N/500»; the button reads «Elige qué pasó» until a chip
     is picked. Guardar: the Client leaves Para contactar and the toast
     «Contacto anotado · <resultado>» with «Deshacer» brings her back. A
     failure: «No pudimos anotar el contacto. Inténtalo de nuevo.».
   - Her file: WhatsApp and phone disc, «Contactos» with «Anotar contacto» and
     the latest «Respondió · jue 19 nov · Ana Méndez» › (or «Todavía no hay
     contactos anotados.»), then «Reservar clase», «Registrar pago»,
     «Reservas», «Historial de clases». The history («‹ <name>», «N
     contactos») lists «jue 19 nov · Respondió», the note and «Anotó Ana
     Méndez», and ends with **Anotar contacto**.
V. **Nutritionist Mi agenda and availability (E-N01 to E-N12, N01aT, N11T).**
   - As Gabriela: the week card «Esta semana · evaluaciones» with each day's
     count («—» for none), the hero «Próxima cita», then «Después»; rows
     «11:15 / 45 min» and «Lucía Fernández / Hoy · Seguimiento». No «Cancelar
     evaluación» and no «Pagada» anywhere. Another day in the strip shows only
     that day; «Hoy» brings all back. No phone: «Sin teléfono para WhatsApp».
     Empty: «No tienes evaluaciones» with «Ver mi disponibilidad».
   - From the start time the hero reads «En curso» with «¿Asistió Mariana?»
     and «Asistió» / «Faltó»; «Faltó» stays chosen after leaving (N12).
   - Mi disponibilidad has no grey note; rows read «Sucursal · N turnos · N
     reservado(s)» with «Desde el …» / «Hasta el …». «Días libres» with
     «Pedir días libres» lists requests tagged Aprobado / Pendiente /
     Rechazado (a rejection shows «Motivo del rechazo: «…»» on top). With no
     blocks: «Aún no publicaste horarios», «Nuevo horario» and an outline
     «Pedir días libres».
   - Pedir días libres: Desde/Hasta in the calendar sheet (past days struck)
     and a reason. With no evaluations: «No tienes evaluaciones en esos días.
     Se aplican al instante.», and the row lands «Aprobado». With evaluations:
     their list, «Si lo aprueba…» and **Enviar pedido a administración**,
     then «Pedido enviado» and a «Pendiente» row; Paola and Carolina get «Días
     libres por aprobar». Overlapping days: «Ya pediste días libres en esas
     fechas.».
   - Nuevo/Editar horario: no «El sistema generará…»; «Hasta (opcional)»
     shows «Sin fecha de fin»; pick a day and save: «Hasta el <día>» and no
     turnos after it. The outline button is «Quitar horario». The time wheel
     shows «1 turno de 45 min» or «4 h · 5 turnos de 45 min» with no «Cada 15
     minutos»; check it scrolls on Android.
W. **Perfil, Notificaciones, QR and Comentarios (E-F01 to E-F25, F07T).**
   - Perfil: Trainer and Assistant start Ayuda with «Reportar una falla»
     (others have none); no «Tu nombre y tu correo…» or «Mientras ves…» line;
     «Quitar foto» shows only the ring over the initials until done.
   - Notificaciones: push off «Las notificaciones están desactivadas.» with
     «Abrir Ajustes»; a group shows «N sin leer» without a time; empty «No
     tienes notificaciones.». Gabriela: «Días libres aprobados · 14 al 16
     dic». The Administrator's «Por revisar» puts attendance, days off and
     sale-mistake notices on top (message as title, kind under it), then
     «Comprobante por confirmar» and «Congelamiento · 14 al 20 dic»; decided
     rows «confirmado por Patricia». Carolina's two requests group as «2
     pedidos de días libres».
   - The notices open: «Asistencia por revisar», «Días libres por aprobar» and
     «Venta con error» their screens; a payment notice Confirmar pago in
     queue mode; Carolina's fault notice Fallas over Inicio; Gabriela's «Días
     libres aprobados/rechazados» Disponibilidad. New notices read «Se canceló
     Mat Pilates del jue 26 nov, 18:00: no tuvo reservas.» (or «… no llegó al
     mínimo de reservas.»), «Te pagamos Bs 2.340 por octubre.» and «Se te
     asignó Reformer Pilates del sáb 28 nov, 08:00.»; older rows keep their
     text.
   - Mi QR de cobro: no explanation card; a flagged QR «Tu QR tiene un
     problema» with «Administración avisó: «…»» and a dimmed QR; empty «Elige
     la imagen del QR de tu banco.»; a failed save «No pudimos guardar tu QR.».
     Tu código de referido: no note under «Cómo funciona». Comentarios: no «N
     comentarios» line, the Filtrar sheet closes on its X, «Qué cambiamos» has
     no placeholder.

## Test 237: classes without attendance and unmarked evaluations (follow-up 336, 2026-12-10)

Owner round 4: Mis pagos lists only what is paid, the Trainer's agenda carries
the classes without attendance, and the Nutritionist marks «Asistió» or
«Faltó» from the start time with no limit. Boards `E-I14` to `E-I14d`, `E-M01`,
`E-M01f`, `E-M01h`, `E-M12`, `E-M12a`, `E-N13` to `E-N13b` and their tablet
boards ([follow-up 336](./design/prompts/followups/336-owner-round-4-attendance-and-unmarked-evaluations.md)).
Same setup and devices as Test 236. Marking counts from 1 December 2026
(`attendanceMarkingSince`, in the backend's `salaried-pay.ts` and the Staff
app's `unmarked-evaluations-query.ts`): an evaluation held before it with no
mark is paid as before.

A. **Today's class ended without attendance (E-I14, E-I14T).** As Daniela,
   let a booked class end without saving: Mi agenda's card has the white tag
   «Falta tomar asistencia», «08:00 · Mat Pilates», «Terminó a las 08:50»,
   «3/8 reservas» and «Tomar asistencia ›», with no «+N» chip. The same class
   in the day's list shows the solid tag instead of its places and opens its
   attendance. On a tablet one centred column, no list panel. A pending class
   from yesterday reads «vie 27 nov · terminó a las 08:50» (E-I14aT).
B. **Several pending (E-I14b, E-I14c).** The oldest is on the card with «+2
   clases más sin asistencia ›». Tap it: the sheet «Clases sin asistencia»
   with the count, «Márcalas antes del mar 8 dic» (day 8 of the next month)
   and rows oldest first (today's last); X, scrim and swipe close it. A row
   opens «Asistencia» for that class.
C. **After saving (E-I14d).** Back on Mi agenda with «Asistencia guardada»,
   the card shows the next class with «+1 clase más sin asistencia ›»; after
   the last one the next-class hero returns (and the tablet split).
D. **The reminder (E-I15, E-I15a).** 30 minutes after the class ends the push
   «Falta tomar asistencia» says «Mat Pilates de hoy, 08:00 · Achumani.» (or
   «del vie 27 nov, 08:00» on a later day); in Notificaciones it is on top and
   opens that class's attendance (on a tablet still as a pushed screen).
E. **Trainer Mis pagos (E-M01, E-M12, E-M12a, M01T).** With classes without
   attendance, «N clases sin asistencia · no se pagan todavía ›» sits under
   the card («1 clase …» singular), with no clock notice or «Plazo», and opens
   Agenda; with none, no line. Tu pago lists only paid rows (Clases dictadas,
   Nadie asistió, Comisiones de primer plan), with the line between the bar
   and the rows; no «Falta tomar asistencia» or «En revisión» rows and the
   total is unchanged. «Clases de noviembre» («‹ Pago de noviembre») has no
   tags, lists only classes with attendance saved and reads a nobody-attended
   class «nadie asistió · 50 %». On a tablet the open month sits beside the
   list and the line shows once, in the panel. The rest of Mis pagos:
   «Tu pago de noviembre», «N clases dictadas · puede cambiar», history rows
   «Noviembre 2026 · Mes en curso» / «Octubre 2026 · Pagado el …», an approved
   unpaid month «Por cobrar» / «Revisado», a gone statement «Este pago ya no
   está» with **Listo**, a failure «No pudimos cargar tu pago.» with
   «Reintentar».
F. **Nutritionist «Sin marcar» (E-N13 to E-N13b).** As Gabriela leave a past
   evaluation unmarked: Mi agenda starts with «Sin marcar» and its count,
   rows «09:00 / 45 min · Valeria Quiroga · mié 25 nov · Seguimiento ›».
   Tap one: «‹ Agenda», «Evaluación», the tag «Sin marcar», the date and
   «¿Asistió Valeria?» with «Asistió» / «Faltó». Mark it: back to the agenda
   with «Asistencia guardada» and the count down by one. «‹ Agenda» or Android
   back leaves without marking; offline, «No pudimos guardar la asistencia.»
   and the screen stays. On a tablet the evaluation opens on the right with
   the row filled rosa profundo.
G. **Nutritionist pay (E-M01f, E-M12b, M01fT).** Mis pagos shows «N
   evaluaciones sin marcar · no se pagan todavía ›», which opens Mi agenda;
   «Evaluaciones N × Bs 50» counts only «Asistió». As Paola, approving her
   statement with an unmarked evaluation from 1 December on answers `409
   pay_statement_attendance_pending`; mark it, **Recalcular**, and it is paid
   and approves. Mark one «Faltó» and recalculate: it leaves her pay and the
   admin view, and the total drops by Bs 50.
H. **The admin web refusal.** In a browser, Sueldos › Por aprobar (and
   Personal › Pagar) approving a Trainer with classes without attendance says
   «Daniela tiene clases sin asistencia. Vuelve a calcular cuando la tome.»;
   a Nutritionist with unmarked evaluations «Sofía tiene evaluaciones sin
   marcar. Vuelve a calcular cuando las marque.».
I. **Through the API.** `POST /api/v1/nutritionist/evaluations/{id}/attended`,
   `.../no-show` and `DELETE .../attendance` return 204 from the start time
   on (`409 evaluation_started` before it, `409 evaluation_not_booked` on a
   cancelled or released one); `GET /api/v1/nutritionist/evaluations?includeEnded=true`
   lists ended ones with `attendance`. `GET /api/v1/trainer/sessions/attendance-pending`
   lists earlier days' pending classes, oldest first. Own pay statements carry
   `classesWithoutAttendance` (Trainer) or `unmarkedEvaluations`
   (Nutritionist) and leave the Bs 0 waiting lines out; the admin routes keep
   them.

## Test 238: the Client app's redesign round 2 (follow-up 335, 2026-12-10)

The same usability rules as Test 236 in the Client app: no loose helper lines,
the reason on a disabled button, errors in Destructivo red, and never «gratis»
about cancelling. Boards: `design/client/phone/` and `design/client/tablet/`
([follow-up 335](./design/prompts/followups/335-app-redesign-round-2-usability.md)).
Same backend as Test 236, then a JavaScript reload of the Client app. Check on
the iPhone 16 Pro, the iPad Pro 11, the Android phone emulator and the
`Pilates_Tablet` AVD, as Lucía and the other Test 5A Clients. Sheets behave as
in Test 236 A; the push permission sheet says «Te avisamos antes de cada clase
y de novedades de tu plan.».

A. **Access (C01, C20, C21, C26).**
   - Crea tu cuenta: no «Ej.:» hints, no line under the code field or «La
     marcamos…»; the footer shows only «Inicia sesión». **Crear cuenta** empty:
     the red box «Revisa 6 datos antes de seguir» and the confirm field red
     without a sentence; with one or two wrong fields, no box. «Mínimo 8
     caracteres» goes while «Usa al menos 8 caracteres» shows. A copied code
     offers a friend sheet with the free-class line, or an instructor sheet
     with only the title and «Usar código DANIELA».
   - Revisa tu correo: «Ábrelo para activar tu cuenta.»; two fast resends show
     the ink notice «El enlace que te enviamos sigue sirviendo.» and «Reenviar
     en 0:30»; bounced: «Cambiar correo» and «Ir a iniciar sesión»; after 7
     days «Registrarme de nuevo». «Cambiar correo» goes back only through the
     header.
   - Iniciar sesión: too many tries show «Demasiados intentos.» with a red
     clock; an email confirmed elsewhere «Tu correo ya está confirmado.»;
     biometric sign-in offline «No pudimos entrar. Revisa tu conexión.». The
     Face ID offer shows the «Sirve cualquier…» note; Perfil's switch row has
     no subtitle.
   - Recuperar contraseña (both apps): no intro; sent: two short lines; a
     limit: red notice with a countdown. Crear contraseña: no intro, checking
     shows the skeleton, «Tu correo quedó verificado.». Correo verificado
     «Tu cuenta está lista.». The email-change link: signed in «Ir al inicio»
     (Staff «Ir a mi agenda», «Ir a Hoy» or «Ir a Inicio» by role), signed out
     «Continuar».
B. **Inicio (C02 to C02h).** Without a plan the quick rows read «Reservar una
   clase» and «Evaluación nutricional», and the plan card has no «Mat y
   Reformer…» line. A payment in review: «Te avisamos apenas el estudio lo
   confirme.» and the locked row «Tu pago está en revisión» (a renewal only
   «Mientras, sigues usando tu plan actual.»). Rejected: the reason and amount
   and **Subir otro comprobante**, with no «Sube uno nuevo…». Frozen: «Plan
   congelado» with the range and «Ver mi congelamiento»; the ring still says
   «Te quedan N clases». Paused: the reason, «Tus clases reservadas siguen en
   pie.» and **Regularizar mi pago**; after sending «Tu plan sigue en pausa
   hasta que el estudio lo confirme.». The heading on the dark card stays in
   its light colour with the alert icon (OQ-31).
C. **Reservar and the class detail (C03, C04 and their T boards).**
   - A filtered empty day «Hoy no hay Mat Pilates» with «Ver todas las
     clases»; an empty day «Este día no hay clases» with «Ver mañana»; a frozen
     day «Del … al …. Tu plan vence el …». On a tablet the day header has no
     class count; on a phone it does.
   - The detail's facts: Instructora, Sucursal (phone only), Lugares and
     «Cancela y vuelve a tu plan hasta». No line under **Reservar esta clase**
     except «Usarás tu última clase.» on the last one and «Es tu clase gratis
     de invitada» on a guest pass.
   - Full: only «Unirme a la lista de espera»; after joining, the tag «En
     lista de espera» and the outline «Salir de la lista de espera», still
     there after reopening; inside the cancellation window, the disabled
     «Lista de espera cerrada».
   - Blocked: no plan «Ver planes»; 0 classes «Sin clases en tu plan» and
     «Comprar un plan»; in review «Pago en revisión» and «Ver estado del
     pago»; rejected «Pago no confirmado» and «Subir otro comprobante»; same
     time «Otra reserva a las HH:MM» and «Ver esa reserva»; frozen day
     «Congelado hasta el …» and «Elegir otro día»; paused «Tu plan está en
     pausa» and **Regularizar mi pago**. Refusals are red notices above the
     button («Tu plan todavía no empieza.», «Se liberó un lugar: ya puedes
     reservar.»).
   - Her booking: only the red outline «Cancelar reserva»; the sheet «¿Cancelar
     esta reserva?» with **Sí, cancelar reserva**, inside 2 h 30 «Faltan menos
     de 2 h 30: se descuenta de tu plan.» with «Cancelar y descontar la
     clase». The tablet's empty pane shows only «Elige una clase».
D. **Mis reservas and Reprogramar (C05, C06).** Empty: the title and the
   button. Leaving the waitlist asks only with «Sí, salir de la lista». After
   booking the toast says «Te quedan N clases» / «Te queda 1 clase» (a guest
   «Usaste tu pase de invitada.»). Reprogramar reads «<Instructora> · 50 min»,
   lists «Otras clases del sáb 28 nov», keeps **Confirmar cambio** disabled
   until a class is picked, with no line above it, and shows **Listo** when
   there is no other class.
E. **Plans and payment (C08 to C11).** Cards read «8 clases» / «24 clases»
   with no «Válido por…»; Trimestral adds «Recomendado: 3 por semana»; the
   anchor reads «Clase suelta · Bs 80 · 30 días». Detalle del plan has no dark
   price card; «Qué incluye» lists «En cualquier sucursal» (two Branches or
   more), the cancellation rule, the days and the recommendation; a discount
   shows «Desglose», otherwise only the Total; renewing «Puedes empezar entre
   el … y el ….»; a booked guest class «Elige un inicio después de tu clase
   reservada.». Pago: the QR card with the QR, «Ampliar» and «Guardar QR»
   only, «Elegir comprobante», and **Enviar comprobante** greyed with its own
   label until the upload ends. A failed QR load: red «No pudimos cargar el QR
   del estudio.» with an outline «Reintentar». The invoice data button reads
   «Completa el NIT o CI» while the NIT is missing. Estado del pago: in review
   one line and **Listo**; confirmed «Tu plan ya está activo.» with «Reservar
   una clase» / «Ir al inicio»; rejected the reason with «Subir otro
   comprobante».
F. **Mi plan and Congelar plan (C12).** Active: Detalles shows only «Empezó»
   (and «Recomendado»), «Congelar plan · Hasta 15 días, una vez por plan», no
   line under «Renovar mi plan» unless the founder price applies. A paid next
   plan: «Tu plan siguiente empieza el …» / «… · ya está pagado.». No plan:
   «Aún no tienes un plan.» and «Comprar un plan». Expired or voided: no tag,
   «Venció el …» or «Compra anulada el …» under the ring and «Paquetes desde
   Bs 560.». A freeze in review «En revisión» («Retirar solicitud» sheet);
   approved «Aprobado»; running «Congelado hasta el …»; refused «No aprobado»
   with «Pedir otro congelamiento». Congelar plan: «Toca el primer día.», then
   «Toca el último día: hasta el …»; a past day red «Ese día ya pasó.»; Motivo
   with no placeholder and «Tus reservas de esos días se cancelan y vuelven a
   tu plan.».
G. **Evaluación nutricional (C13, C14).** Nothing booked: the offer line, the
   Nutritionist and the turnos, with no «Puedes reservar hasta…» («No hay
   horarios disponibles por ahora.» without slots). Booked free: «Gratis ·
   primera del trimestre» and «Puedes cancelarla hasta 2 h 30 antes.». Paid
   and confirmed: «Puedes reprogramarla hasta 2 h 30 antes.», too late «Ya no
   se puede reprogramar.». Released: «Tu pago de Bs 100 sigue vigente.» and
   «Elegir turno». Cambiar fecha: «Cambias tu cita del …», a taken turno «Ese
   horario ya no está disponible.». Confirma tu cita: the price and «Cancela
   hasta 2 h 30 antes» with no reminder row; a paid one keeps «Confirmar
   evaluación» disabled until the receipt is chosen. Change the cancellation
   window on the admin web (to 3 h) and reopen: every line follows.
H. **Perfil and the rest (C16 to C25).** El estudio › Cómo funciona el
   estudio has the short rows («Reserva y cancela hasta 2 h 30 antes.», «Una
   amiga al mes: clase de regalo.»…). The welcome reads «Tres cosas para tu
   primera clase:» (not on the iPad). Invita a una amiga: «Aún no invitaste a
   nadie.»; a friend who bought «Ganaste 1 clase». Editar perfil: two cleared
   fields show only their messages; three show «Faltan 3 datos para guardar».
   Notificaciones with push denied «Las notificaciones están desactivadas.»
   with «Abrir Ajustes»; empty «No tienes notificaciones.»; new notices read
   «¡Ya puedes reservar clases!», «Compra anulada» or «Del 7 al 13 dic: tu plan
   ahora vence el 3 mar.». Mis facturas: empty «Aún no tienes facturas», in
   preparation «El estudio está preparando tu factura». Envíanos tu opinión
   (both apps): no intro, «N / 2000», no type red «Elige el tipo de
   comentario», sent «¡Gracias por tu comentario!». Cerrar mi cuenta: «Al
   cerrar tu cuenta:», «Tu contraseña, para confirmar», the button disabled
   until typed, and with a payment pending «Podrás cerrarla cuando el estudio
   revise tu pago.».

## Test 239: the round 2 integration pass and the device-test fixes (2026-12-10)

Leftovers of follow-ups 335 and 336 and the fixes from the iPhone, iPad and
Android test rounds. Same backend and builds as Tests 236 to 238. Check on the
iPhone 16 Pro, the iPad Pro 11, the Android phone emulator and the
`Pilates_Tablet` AVD.

A. **Pay (Staff, admin and trainer; admin web).**
   - A class that hasn't ended has no line in Mis pagos and doesn't count in
     «N clases sin asistencia»; a class she saved that waits for the
     Administrator's review doesn't count either but still blocks approval.
     Saving attendance, a front-desk arrival or the Administrator's review
     answer updates her open statement at once; opening Mis pagos does too.
   - A taught class with bookings and no saved attendance pays Bs 0 and counts
     as pending under either pay rule.
   - Approving or paying a salary with attendance pending: admin web «Daniela
     tiene clases sin asistencia. Vuelve a calcular cuando la tome.» (a
     Nutritionist «…evaluaciones sin marcar…»); Staff › Pagar sueldo «Podrás
     pagar este sueldo cuando la tome.» and she stays on the screen. Paid
     meanwhile: «Este sueldo no está por pagar» with «Ya está pagado o todavía
     no se puede pagar.».
   - Mis pagos: «1 turno», «no se paga todavía» in the singular.
B. **Front desk (assistant and coordinator).**
   - After a cash or QR sale, «‹ Clientas» shows her ficha with the new plan or
     «Pago por confirmar» and the Ventas card, without picking another client.
   - «Anotar contacto» fits the Contactos card header on phone and tablet.
   - An empty waitlist draws nothing (class panel and Horario).
   - Nueva clienta saved empty scrolls to the top so «Faltan 4 datos para
     guardar» shows; on the tablet a client created from an empty search
     clears «No encontramos a nadie».
   - Report a fault: the keyboard never covers «Enviar reporte» and dragging
     the form dismisses it. Pago registrado «¿Te equivocaste?» and ficha ›
     Ventas «Avisar a administración» open the same sheet.
   - Pagos rows (VoiceOver/TalkBack): «Confirmar pago de <name>».
   - Cambiar de clase outside the 2 h 30 window: «Cambiar de clase · desde
     2 h 30 antes», not underlined and announced as disabled.
C. **Administrator.**
   - Rejecting days off keeps the request on screen with «Estado ·
     Rechazado» and the reason. One day reads «Pide días libres el lun 14 dic
     (1 día)».
   - «Rechazar» in the review sheet shows its spinner and never closes the
     app; Pagos › Revisados shows «Esperando nuevo comprobante» under the row
     text; an empty Pagos card reads «Todo al día» with one check.
   - Horario › Evaluaciones has the branch picker and the week strip, sharing
     the day with Clases. Inicio: «Días libres por aprobar» wraps; the cash
     tag «Faltan Bs 20» is solid red; the attendance tile shows a clipboard.
   - Back labels: Sueldos › Pagar sueldo «‹ Sueldos» from the first frame (also
     its Clases and QR de cobro); Facturas reached from Hoy keeps «‹ Hoy». A
     notice opened from Notificaciones goes back to the screen under the
     inbox. QR de cobro «Guardar en fotos» on one line (1080-wide Android).
D. **Trainer and nutritionist.**
   - The agenda refreshes about 5 s after each class starts and ends; a past
     day's attendance hero reads «jue 3 dic · terminó a las 08:50». «2/14
     reservas» wraps on Android; the attendance save error is red.
   - Nutritionist strip counts «evaluaciones» and leaves out an ended, marked
     one; Disponibilidad's disabled «Guardar» names what's missing («Elige un
     día», «Elige la sucursal», «Elige la hora de inicio», «Elige la hora de
     fin»); an overlap error clears on changing the date.
   - Perfil: removing the photo, VoiceOver says «Quitando foto».
E. **Client.**
   - A confirmed renewal that starts later: Estado del pago «Tu plan empieza
     el sáb 9 ene.» with the renewal's own Vence. Estado del pago refreshes on
     returning to the app and every 15 s while in review.
   - Mi plan dates keep the month («Empezó jue 10 dic») on Android.
   - Mis facturas: a download error goes after a retry or on opening the
     viewer.
   - Reprogramar doesn't offer a class she's booked in. After the studio
     releases her evaluation, Inicio reads «Elige el nuevo horario»; Android
     back cancels a move first.
   - Revisa tu celular shows the error under the saved number from the start;
     Editar tu código keeps the other half of its rule line; Congelar hides
     its rules line once both days or a reason show.
F. **Branch filter (staff).** Tapping «Sucursal X» swaps the line for the
   chips alone; choosing one closes them back to «Sucursal <new>».
G. **Last fixes (after the final recheck).**
   - Reprogramar or «Cambiar de clase» on a booking cancelled meanwhile: «Esta
     reserva ya no está activa.» and the list reloads (staff). Two Clients
     booking the last place at once: one gets it, the other «clase llena»,
     never an error.
   - A rejected days-off request opens again with «Estado · Rechazado».
     Pedir días libres: the keyboard never covers the button.
   - Mis pagos: «1 clase en revisión · no se paga todavía ›» after «sin
     asistencia». On the iPad, saving attendance keeps the month selected in
     Mis pagos (no «Este pago ya no está»).
   - A class whose bookings were all cancelled never blocks approval; under
     the new rule it pays the «nadie asistió» share. Approving recalculates
     first, so a class that ended after the draft blocks it until attendance
     is taken. Marking an evaluation updates the nutritionist's statement at
     once.
   - The studio facts job runs with a Client moved into a class after its
     window closed.
   - Back labels: «‹ Pagar sueldo» on its Clases and QR de cobro; Confirmar
     pago reads «‹ Pagos». «Cambiar de clase · desde 2 h 30 antes» and the
     client's «Cancela y vuelve a tu plan hasta…» wrap inside their cards;
     «Esperando nuevo comprobante» wraps in full. Reportar una falla shows its
     header while the equipment loads. Quién viene refreshes on a pull.

## Test 240: the hidden review Branch (AFT-039)

Run the API and the worker on a copy of `pilates_golden` with migration
`20261216120000_store_review_branch` applied, never on `pilates_dev_sim` or a
shared database. Then run the store-review seed against that copy:

```bash
cd apps/backend
pnpm build
DATABASE_URL=postgresql://$USER@localhost:5433/<your copy> node dist/src/script-runner-main.js 20261031-store-review-accounts
```

It logs one `store_review_account_ready` line per Account with its password;
use them only on the Simulators and the emulator. Check on the iPhone 16 Pro,
the iPad, the Android emulator and the admin web.

A. **Seed.** Admin web: no «Sede Revisión» in Sucursales, Horario, Clientas,
   Pagos, Reporte, Finanzas or Sueldos, and no «Revisión tienda» or «Ana
   Prueba» in any list. Rerun the script: the counts in
   `store_review_agenda` are 0 for classes and slots, and each Account gets a
   new password.
B. **Review Client** (`revision-tiendas@emmapilatesstudio.com`). Horario and
   «El estudio» show only «Sede Revisión», with classes Monday to Saturday for
   the next two weeks, each with people booked and free places. Book a class,
   join a waitlist on a full one if any, book an evaluation, then cancel.
   Mi plan shows the «Plan de cortesía». No real class or Branch appears.
C. **Real Client** (any Client of the golden copy). Horario, «El estudio»,
   Evaluaciones and Mis reservas show no review Branch, class or slot. A
   review Session or slot id typed into a deep link answers as a missing one.
D. **Review Trainer and Nutritionist** (Staff app). The Trainer's Agenda has
   3 classes a day at «Sede Revisión» with fictitious Clients; attendance can
   be taken. The Nutritionist sees her evaluations from 10:00 to 12:00.
E. **Totals unchanged.** Before and after B to D, Reporte, Finanzas, Sueldos
   and the Inicio KPIs read the same; the Administrators get no notification
   from the review Client (upload a receipt from her Mi plan to check).
F. **Upkeep.** With the worker running, the log shows
   `store_review_upkeep` once an hour; the review Branch keeps 14 days of
   classes ahead.

## Test 241: the owner's small decisions (AFT-013, AFT-016, AFT-017, AFT-018, 2026-12-16)

The owner answered the last small questions on 2026-12-16 (design follow-up 337).
Use a copy of `emma_vacia` (password «Password») with the API of this branch and
the Client and Staff builds on 1.5.0 pointed at it. Check on the iPhone 16 Pro,
the iPad, the Android phone emulator and the `Pilates_Tablet` AVD.

A. **Until when she may cancel (Client).** With a paid plan: the class detail
   reads «Cancela y vuelve a tu plan hasta …», Mis reservas' next class «Cancela
   y vuelve a tu plan hasta … · …», and the plan detail (Renovar mi plan) «Cancela
   y vuelve a tu plan hasta 2 h 30 antes». With no plan (a new Client) and with a
   Guest Pass: the class detail reads «Puedes cancelar hasta», the plan detail
   «Puedes cancelar hasta 2 h 30 antes», and the guest's booked class in Mis
   reservas «Puedes cancelar hasta … · …». No screen says «gratis».
B. **Late cancel from the card (Client).** Book a class that starts in less than
   2 h 30 (or wait until it does). Mis reservas › «Cancelar reserva» on the next
   class opens the class with the sheet «¿Cancelar esta reserva?» and «Faltan
   menos de 2 h 30: se descuenta de tu plan.» already up. «Cerrar» leaves the
   class detail with its «Cancelar reserva»; «Cancelar y descontar la clase»
   cancels it. «Después» rows keep only «Reprogramar» (AFT-017b).
C. **Welcome (Client and API).** A Client who never booked reads «¡Bienvenida!
   Reserva tu primera clase» on Inicio's plan card. Book a class and cancel it
   with nothing else booked: Inicio now reads «Te quedan N clases» (or the plan's
   usual line), never the welcome. `GET /api/v1/clients/current/home` answers
   `hasBooked: true` for her.
D. **Caja on phones (Staff, Assistant on the Caja tab; Administrator from
   Pagos).** Type the count, then «Nota»: «Cerrar caja», «No hay efectivo» (when
   shown) and the line under «Nota» stay above the keyboard on the iPhone and on
   Android. Dragging the form puts the keyboard away. On the iPad and the tablet
   AVD the centred column is unchanged.
E. **Payment words (Staff).** Administrator › Pagos › Revisados: confirmed rows
   read «Confirmado por Paola · 10:15», never «Aprobado». Mark a payment «El
   dinero no llegó»: the toast reads «Esperando nuevo comprobante», the ficha's
   row «El dinero no llegó · <name>», and its Revisados row «El dinero no llegó ·
   <name> · <hh:mm>» with the tag «Esperando nuevo comprobante». The Coordinator
   and the Assistant see «Por confirmar» after a QR sale and no «Aprobado»,
   «Observado» or «Regularización» anywhere on a payment. Freezes and days off
   keep «Aprobar» and «Aprobado».
F. **Guest copy (Client, follow-ups 337c and 337e).** With a Guest Pass: «Cancelar
   reserva» on her booked class in Mis reservas shows «Podrás reservar otra clase
   con tu pase» under the class (C05c3). Inside the last 2 h 30 the class detail's
   sheet reads «Faltan menos de 2 h 30: pierdes tu clase de invitada.» with
   «Cancelar y perder mi clase» (C04z4). Perfil › El estudio › Cómo funciona el
   estudio reads «Así podrás reservar otra clase con tu pase.», «Si cancelas
   después, la pierdes», «Si faltas, pierdes tu clase de invitada», and under «Tu
   plan» only «Cuando compres tu plan, verás aquí sus reglas» (C28b). Her welcome's
   cancel tip reads «Así podrás reservar otra clase con tu pase.» (C27b). A Client
   with a paid plan still reads the plan's words everywhere.
G. **Blocked class detail (Client, owner's Option A, follow-up 337h).** Each
   state says its reason once in one neutral line led by the info glyph (ink, never
   red), with at most one outlined button, no grey «Reservar esta clase» and no
   «Cancela y vuelve a tu plan hasta» row. No classes left: «No te quedan clases en
   tu plan.» + «Comprar un plan». Payment in review: «Tu pago está en revisión.
   Podrás reservar cuando lo confirmemos.» + «Ver mi pago». Payment rejected: «No
   pudimos confirmar tu pago.» + «Subir otro comprobante». Waitlist closed: «La
   lista de espera ya está cerrada.» alone. Frozen day: «Tu plan está congelado
   hasta el …» + «Elegir otro día» over the usual dark hero. Another booking at
   that time: «Ya tienes otra reserva a las HH:MM.» + «Ver esa reserva».
H. **Refused bookings (Client).** Book while the server refuses: before the plan
   starts «Podrás reservar a partir del …» alone; a frozen date «Tu plan está
   congelado en esa fecha.» + «Elegir otro día»; a guest on the last place «Un pase
   de invitada no puede tomar el último lugar.» + «Elegir otra clase» (back to
   Reservar); a used pass «Ya usaste tu pase de invitada.» + «Comprar un plan»;
   already booked «Ya tienes una reserva en esta clase.» + «Ver mi reserva». A
   booking at the same time reloads the class onto the state of G. With the API
   stopped the line is red, «No pudimos reservar. Revisa tu conexión e inténtalo
   otra vez.», and «Reservar esta clase» stays on.
I. **Congelar plan blocked (Client, follow-up 337k).** With a next plan that
   starts the day after this one ends (or a freeze already asked): Congelar plan
   shows only the neutral line (e.g. «Tu plan siguiente empieza el …: ya no se
   puede congelar.»), with no rules line, no Motivo, no bookings note and no
   «Enviar solicitud».
J. **Staff (follow-ups 337c, 337d, 337i).** Revisados' decision line wraps to two
   lines with no «…» on the iPhone and on the iPad in both orientations, the tag
   just under it. Caja on the iPad in landscape: the blind count stays in view
   while typing. «No hay efectivo» is the outlined button. Registrar pago for a
   Client whose QR payment went into review meanwhile: only the summary and «La
   clienta tiene un pago en revisión.». An Assistant's class detail for a Client
   with no classes left: «<Nombre> no tiene clases disponibles.» + outlined
   «Registrar pago», and no «· 0 clases disponibles» in the header. The
   Assistant's class detail and «Cambiar de clase» actions sit 4 under the
   content and 8 apart (E-R boards).
K. **Admin web (follow-ups 337i, 337j).** Each blocked state is the white «aviso»
   with its glyph: Sueldos waiting to be approved («Su bono espera las
   renovaciones: se aprueba desde el …» or «El rango llega hasta el …: se aprueba
   desde el …», with the clock, no grey button); Horario › Reservar refused («La
   clase se llenó mientras elegías.» and the other refusals, with an outlined
   «Elegir otra clase» and no «Confirmar la reserva»; a failure stays red with
   «Confirmar la reserva»); Clientas › Cerrar cuenta with a QR payment in review
   («No se puede cerrar todavía: tiene un pago por QR en revisión.», then two
   outlined buttons, «Ir a Pagos» first and «Volver», no «Cerrar cuenta»). Check at 1440 px and at phone width.

## Test 242: the studio website «Muy pronto» (AFT-044, ADR-0115)

The studio's public website is one static Spanish page in
`apps/studio-website/`, option A («Portada marfil») of the owner-approved
canvas: the desktop board (1440 × 1000) and the phone board (390 × 844) of the
same page. Cloudflare Pages project `emma-pilates-website` publishes it on the
apex on every merge to `main` that touches the folder.

### Locally

1. `python3 -m http.server 4391 --bind 127.0.0.1 --directory apps/studio-website`,
   then open `http://localhost:4391/`.
2. At 1440 px: three items spread across the top, «EMMA PILATES STUDIO»,
   «MUY PRONTO», and «LA PAZ, BOLIVIA», over a thin Plomo rule, the logo, «MUY PRONTO» in rosa, «La calma de
   moverte con intención.» in Alex Brush, the paragraph, «DESCARGA LA APP»
   with the two dark buttons, «SÍGUENOS» with the two outlined Instagram and
   Facebook buttons, and the footer «© 2026 Emma Pilates Studio» on the left
   and «Soporte y privacidad de las apps» on the right. A Rosa empolvado
   circle top left and an Arena circle bottom right breathe slowly; the page
   fades in once.
3. At 390 px: the header reads only «EMMA PILATES STUDIO» and «LA PAZ», the
   buttons sit two by two, and the footer is centred on two lines, with no
   horizontal scroll. At 768 × 1024, 1024 × 768, and 1024 × 1366 the desktop
   layout fits (1024 × 768 scrolls a little). At 320 px the buttons stack.
4. Links: «App Store» opens the Client app's App Store page
   (`id6838534444`), «Google Play» its Play page
   (`com.emmapilates.client`), Instagram `@emmapilates.bo`, Facebook the
   studio's page, and the footer link `https://app.emmapilatesstudio.com/`.
5. Tab through the page: each link shows a Plomo outline. Hover: the app
   buttons get a pale rosa ring, the social buttons fill pale rosa, the
   footer link's underline turns rosa.
6. With «Reduce motion» on (macOS Accessibility → Display), reload: the
   circles stand still and the page does not fade in.
7. `http://localhost:4391/nada` answers `404`; open `/404.html` to see
   «No encontramos esta página.» with «Volver al inicio». The local server
   does not apply `_headers`; check those on production.

### On production

Once AFT-045 has created the project and domains:

1. `curl -sI https://emmapilatesstudio.com/`. Expected: `200` with
   `content-security-policy: default-src 'none'; style-src 'self';
   font-src 'self'; img-src 'self'; …`, `referrer-policy: no-referrer`, and
   `x-content-type-options: nosniff`. An unknown path answers `404`.
2. `curl -sI "https://www.emmapilatesstudio.com/hola?x=1"`. Expected: `301`
   to `https://emmapilatesstudio.com/hola?x=1`.
3. Open the page in a browser. Expected: no console errors, and the network
   panel shows requests to `emmapilatesstudio.com` only (no Google Fonts).
4. Paste `https://emmapilatesstudio.com/` into WhatsApp: the preview shows
   the logo on Marfil with the title «Emma Pilates Studio · Muy pronto».
5. `https://app.emmapilatesstudio.com/privacidad/` still answers `200`, and
   an email to `soporte@emmapilatesstudio.com` still arrives.

## Test 243: invoice zoom on Android and the payout QR (AFT-014, AFT-015, 2026-12-17)

The invoice viewer is the shared `PdfInvoice` in both apps. iOS zooms with the
native scroll view as before; Android now zooms with gesture-handler and
Reanimated, both already in the 1.5.0 binaries, so it would fit an OTA, but it
reaches users with the 1.6.0 native build (AFT-051). Use a
copy of `emma_vacia` with the API of this branch, a cash sale for a Client with
invoice data and a two-page PDF invoice attached by the Staff, and a payout QR
uploaded by a Trainer or the Assistant. Check on the iPhone 16 Pro, the iPad, the
Android phone emulator and the `Pilates_Tablet` AVD.

A. **Staff viewer.** As the Administrator: Inicio › Facturas por subir ›
   Subidas › the Client › «Ver la factura». The viewer opens with «<file>.pdf ·
   1 de 2» and the first page at full width.
B. **Pinch (both platforms).** Pinch out with two fingers: the page grows around
   the fingers up to 4× and no further; pinching in stops at 1×. On Android,
   while zoomed one finger drags the page and stops at its edges, and the pages
   do not scroll; back at 1× they scroll again. On iOS the native zoom is
   unchanged.
C. **Double tap (Android).** Double-tap a line of small print: it zooms to 2×
   around that point. Double-tap again: back to 1×, the page centred. While
   zoomed, two fingers both zoom and move the page; lift one and the drag goes
   on without a jump. Start a pinch with one finger already moving down the
   pages: it still zooms. Close the viewer and open it again: it starts at 1×.
D. **Client viewer.** As the Client: Mis facturas › the invoice › «Ver · 2
   páginas»: the same viewer, «Factura · 1 de 2», with B and C.
E. **Payout QR (Staff, Administrator).** Sueldos › a Staff Member with a QR ›
   «QR de cobro · Ver» (E-D36; on a tablet beside the pay screen, E-D36T and
   E-D36fT). «Guardar en fotos» asks once for permission to add photos, then
   reads «Guardado en Fotos.» and the image `qr-de-cobro-….jpg` is in the
   gallery. «Compartir» opens the system share sheet with that JPEG (on the iPad
   a popover).

## Test 244: fixes for the 1.6.0 build (AFT-042, AFT-043, AFT-035, AFT-019, AFT-036, AFT-020, AFT-047, 2026-12-17)

Same setup as Test 243: a copy of `emma_vacia`, the API and worker of this
branch, and both apps on this branch. These reach users with the 1.6.0 native
build (AFT-051), with no OTA before it.

A. **One state per observed payment (Staff, Administrator, AFT-042).** Mark a
   confirmed transfer «El dinero no llegó». Pagos › Revisados: its row reads
   «El dinero no llegó · <name> · <hh:mm>» with the tag «Esperando nuevo
   comprobante». As the Client, upload a new receipt from «Regularizar mi
   pago». Back in Revisados (pull to refresh): the same row now has the tag
   «Nuevo comprobante», as its row in Por confirmar does, and never «Esperando
   nuevo comprobante». Confirm the new receipt: the row loses the tag.
   `GET /api/v1/administrator/payments/decided` answers
   `regularizationPending: true` for it while the receipt waits.
B. **Solid outlines on Android (AFT-043).** As the Assistant: a class › a
   Client › «Cambiar de clase». «Confirmar cambio» is dashed until a class is
   chosen, then solid, in Rosa profundo, filled. As the Administrator: Sueldos ›
   a Staff Member › «QR de cobro · Ver»: «Guardar en fotos» and «Compartir» are
   solid outlines on the Android phone and tablet (they were dashed). iOS looks
   as before.
C. **One attendance review per Session (Staff, AFT-035).** A Trainer saves
   attendance with someone «Asistió» whom the front desk never marked «Llegó»:
   Inicio › «Asistencia por revisar» lists the class once and every
   Administrator gets one notice. As the Assistant, mark her «Llegó»: the review
   leaves the list. «Deshacer»: it comes back, the same review with its first
   time, and no new notice (an Administrator added since gets hers, once).
   Repeat «Llegó» and «Deshacer» a few times: still one review, one notice. In the database `back_office.attendance_reviews` holds
   one row for that Session.
D. **Maestro flows (Client, AFT-019).** On a disposable database with the
   API: `welcome-and-studio` passes on the Android phone (it scrolls to «El
   estudio») and on the iPhone; `late-cancel` passes on both: it seeds a class
   about 10 minutes away booked by Lucía and a new Client, «Cancelar reserva»
   opens the class with the late sheet up (AFT-017a), and «Cancelar y descontar
   la clase» cancels it.
E. **Integration suite (AFT-036).** `pnpm --filter @pilates/backend
   test:integration` runs with a 4 GB heap like CI;
   `staff-email-budget.integration-spec.ts` passes, including a request that
   waits six seconds behind another on the same Account's lock.
F. **Studio rules copy (AFT-020).** Perfil › El estudio › Cómo funciona el
   estudio and the public page /soporte say: cancel up to 2 h 30 before, a
   later cancel deducts the class, 10 minutes of tolerance, anti-slip socks are
   mandatory, and never call a cancellation «gratis». Nothing changed: this
   check found them already right.
G. **Superseded by Test 248 (follow-up 340): skip.** **The password stays filled while signing in (both apps, AFT-047).** On a
   phone with Face ID or a fingerprint enrolled (where the app offers biometric
   sign-in; elsewhere the field was never emptied), type the email and password
   and tap «Iniciar sesión»: while the button spins the
   password field keeps its dots, never blank, in both apps on iOS and Android.
   With a wrong password the refusal shows and the field holds what she typed
   (the eye shows it). On iOS 26 with Face ID enrolled a successful sign-in
   offers no «Save Password?»; on Android no «Save password to Google?». Sign
   a Client in to the Staff app: she stays on Login and the field is empty and
   can be typed in again.

## Test 245: «Muy pronto» and «Avísame» while no Plan is visible (AFT-048, follow-up 338b, 2026-12-17)

Same setup as Test 243, with migration `20261217120000_presale_interests`
applied. As the Administrator, hide every Plan (Planes › each Plan ›
«Ocultar»; a Bs 0 courtesy Plan does not count). Use three Clients: one with a
valid mobile, one without a mobile, and one who already asked. Check each
screen on the phone and the tablet (landscape on Android).

A. **Coming-soon screens (C02m, C08m, C12v, C03s).** Inicio
   shows the «Muy pronto» card «Abrimos Emma Pilates Studio», «Ver lo que
   viene», «Avísame cuando empiece la preventa», and the shortcuts «El estudio»
   and «Cómo funciona el estudio». Elige tu plan has the title «Muy pronto
   abrimos Emma Pilates Studio» and the three offer rows. Mi plan reads «Los
   planes llegan muy pronto.» with «Ver lo que viene». Horario on an empty day
   with no filter reads «El horario llega muy pronto.».
B. **«Avísame» with a valid mobile, notifications never asked (C08m4,
   C02m2).** Tap «Avísame…» on Inicio: the request is saved at once
   (`booking.presale_interests` has her row), no mobile sheet opens, and the
   «Te avisamos cuando empiece la preventa» sheet with «Activar
   notificaciones» does. Whatever she answers, the button is gone, the card's
   label reads «Te avisaremos», and Elige tu plan says «Te avisaremos cuando
   empiece la preventa.».
C. **«Avísame» without a mobile (C08m3).** Dismiss Inicio's own «Agrega tu
   celular», open Elige tu plan and tap «Avísame…»: her row is saved first,
   then «Agrega tu celular» opens. Close it with ✕: the request stays, and the
   notifications offer opens right after (check it is not lost on iOS as the
   first sheet slides away). Repeat with a new Client and save a mobile
   instead: «Celular guardado», then the offer.
D. **Already allowed or denied.** With notifications allowed (or denied in
   Settings), «Avísame» shows no offer; the confirmation shows at once.
E. **Clientas › «Avísame» (RW-clientas-avisame, laptop and phone width).**
   The chip «Avísame · N» is second, after «Todas». Under it: the bell line
   «N clientas pidieron que les avisemos cuando empiece la preventa. Les llega
   una notificación cuando hagas visibles los planes.», newest first, each row
   with «Pidió aviso el …» under her name and her mobile or «Sin celular».
   «Exportar CSV» downloads `clientas-avisame-<día>.csv` whose last column
   «Pidió aviso» holds the Bolivia day. A Client who closes her account leaves
   the list and the count.
F. **The preventa push (C19p).** Make one Plan visible (Planes › «Mostrar»).
   Within a minute each Client who asked (and still has an open Account) gets
   «¡Empezó la preventa de Emma Pilates Studio!» / «Ya puedes elegir tu plan
   en la app.»; tapping it opens Elige tu plan. Notificaciones keeps it with
   «Ver los planes». Hide and show the Plan again: nobody gets it twice. A
   Client who asks after the Plan is visible gets it within a minute. A closed
   account gets nothing. `booking.presale_interests.notified_at` is set for
   each one told.
G. **Plans visible again.** With a Plan visible, Inicio, Elige tu plan, Mi plan
   and Horario show their usual screens; Clientas keeps the «Avísame» chip.

## Test 246: pay periods, each Evaluation paid apart and «Lo que ganaste por mes» (AFT-026 to AFT-030, ADR-0116, 2026-12-17)

Same setup as Test 243, with migration `20261218120000_staff_pay_periods`
applied (every live Trainer starts Mensual from the month she was created). On
the admin web, as the Administrator, give the fixture Trainers the boards'
periods: Mónica Diario, Daniela Semanal, Andrea Quincenal. Leave one class of
Andrea's in her last closed quincena without Attendance. Check each staff
screen on the phone and the tablet (landscape on Android).

A. **Nuevo miembro (RW-personal-nuevo-periodo, laptop and phone width).**
   «Período de pago» shows after «Sucursales asignadas» only for Instructora,
   with Mensual chosen. Create one as Semanal: `back_office.staff_pay_periods`
   has her `WEEKLY` row from today. A Coordinadora or an Asistente shows no
   chips.
B. **Editar miembro (RW-personal-periodo).** Change an Instructora's period:
   the help line says from which day it applies and that the leftover days are
   paid apart. Pick her current period again: the waiting change is withdrawn.
   The audit has `staff_member.pay_period_changed`.
C. **Sueldos on the phone (E-D31p).** «Por pagar · N» counts payments. Each row
   names its period: «Miércoles 16 dic», «Semana 7–13 dic», «Evaluación ·
   Mariana Peña». «Más adelante» lists the running periods with «· desde el
   18 dic» and Andrea's held quincena with «· falta 1 asistencia»; a period
   held only by a class in review reads «· asistencia en revisión», as the web
   (final round 2). «Pagado»
   says «· pagado el 16 dic», an Evaluation «Evaluación de Sofía · pagado el
   15 dic».
D. **Pagar sueldo (E-D32p, E-D32r, E-D32q, E-D35q).** Daniela's week reads
   «Instructora · semana 7–13 dic» and «10 clases × Bs 65». Mónica's day reads
   «Instructora · miércoles 16 dic». Gabriela's Evaluation reads «Evaluación
   del mié 16 dic», «1 evaluación × Bs 50», and the «Evaluación» row «Mariana
   Peña · sin marcar» opens the detail with «Cada evaluación se paga por
   separado, apenas se hace: con «Asistió», «Faltó» o sin marcar.». Pay it
   with a receipt: the Nutritionist gets «Te pagamos Bs 50 por una
   evaluación.» / «Mariana Peña, mié 16 dic.», a Trainer «Te pagamos Bs 650
   por la semana 7–13 dic.».
E. **Sueldos on the web (RW-sueldos-por-periodo, -nutricionista-cel,
   -periodo-falta-asistencia).** The cards Por pagar, Ya pagado and «Se paga
   más adelante» (the same total as the phone's «Más adelante»), one row per
   Evaluation («Evaluación de Mariana Peña, mié 16 dic»), each row with its role
   and period, the pay panel («Nutricionista · evaluación del mié 16 dic»,
   «Pagar Bs 50»), and Andrea's quincena with «Falta 1 asistencia» and «Pagar»
   disabled. In «Otro período» a week reads «Semana del lun 7 al dom 13 dic»
   and the held quincena shows «Falta guardar la asistencia de Reformer del
   mar 15 dic, 19:00: se aprueba cuando se guarde.» with no «Aprobar».
F. **Mis pagos, Trainer (E-M01p, E-M01r, E-M01q).** Daniela: «Tu pago de esta
   semana», «Semana 14–20 dic · 6 clases dictadas · puede cambiar»; Historial
   «En curso», «En revisión», «1–6 dic · Pagado el lun 7 dic». Mónica: «Tu pago
   de hoy». Andrea: «Tu pago del 1 al 15 dic», «Quincena cerrada · 19 clases
   dictadas», the aviso «Falta guardar la asistencia de Reformer del mar 15
   dic, 19:00. Tu quincena se revisa cuando la guardes.» and the outlined
   «Guardar asistencia», which opens her agenda; Historial «Falta 1
   asistencia».
G. **Mis pagos, Nutritionist and Coordinator (E-M03p, E-M02p).** Gabriela:
   «Por cobrar», «2 evaluaciones · cada una se paga aparte»; one row per
   Evaluation this week («Evaluación · mié 16 dic», «Mariana Peña · por
   cobrar»), earlier paid weeks as one row, November «Por mes, antes del
   cambio». The Coordinator's screen is as before plus the new row.
H. **«Lo que ganaste por mes» (E-M10p, E-M10q, E-M10c, E-M10n).** The row
   above «Mi QR de cobro» opens the month: its total, «pagado / por cobrar»,
   its periods (a week across two months counts only this month's classes),
   and earlier months, each of which opens. The Coordinator's month shows
   base, new clients and «Por calcular» for the bonus with «hasta hoy»; the
   Nutritionist's counts her Evaluations.
I. **Notices at 09:00 (E-F06p, E-F07p).** Run the worker on the day a period
   becomes payable. The Administrator gets «Sueldos por pagar · Bs …» /
   «Mónica, Daniela y Gabriela ya se pueden pagar» and, for Andrea, «Andrea
   Suárez · 1–15 dic» / «Sueldo sin revisar · falta 1 asistencia», both first
   in «Por revisar» and opening Sueldos; on the lock screen they read «Sueldos
   por pagar» and «Un sueldo sin revisar». Andrea gets «Falta la asistencia de
   Reformer (mar 15 dic)» / «Guárdala para revisar tu quincena.», which opens
   Mis pagos. Running the worker again that day sends nothing new. The
   notice names what became payable since the last one: an Evaluation held
   after 09:00 is named the next morning, and after a day the worker missed,
   the next notice names both days' payments. A period with a class still in
   review reads «Sueldo sin revisar · 1 clase en revisión», stays out of
   «Sueldos por pagar», and sends the Trainer nothing.

## Test 247: the invoice viewer on the light ground and on tablets, and the payout QR on tablets (AFT-049, AFT-053, follow-ups 341 and 341a, 2026-12-17)

Same setup as Test 243. Boards: phone `staff/phone/E-D29`, `client/phone/C17v`;
tablet `staff/tablet/E-D29T`, `E-D29TH`, `E-D29T2`, `client/tablet/17Tv` (and its
`-horizontal` and `-android`), `E-D36T`, `E-D36TH`, `E-D36T2`, `E-D36fT`,
`E-D36fTH`, `E-D36fT2`. Check on all four devices, the iPad in both
orientations.

A. **Light ground (phone and tablet, both apps).** Open a two-page PDF invoice
   (Staff «Factura del pago», Client Factura). The viewer has the screens'
   `rosa[50]` ground, not Rosa profundo; the status bar text is dark; the ✕ and
   «… · 1 de 2» are Rosa profundo; each page is a white card with a 1 pt Rosa
   arcilla rule and the soft card shadow, 12 pt apart; «Cambiar archivo»
   (staff) and «Descargar» (client) are the solid Rosa profundo button.
B. **Phone.** The page fills the width less 16 pt on each side; the button is
   under the pages.
C. **Tablet portrait (iPad, `Pilates_Tablet` in portrait if available).** One
   centred 560 pt column: the header, the pages and the button all 560 pt wide.
D. **Tablet landscape (iPad, `Pilates_Tablet`).** Each page fits the height
   (about 450 × 636 on the iPad); the header and the button narrow to the
   page's width; the button is in view without scrolling; the next page comes
   with a scroll.
E. **Zoom.** Pinch (and double tap on Android) still zoom as in Test 243, on
   phones and tablets; a zoomed page uses the screen's whole width, never cut
   at the column's edge (final round 2: it was cut on `Pilates_Tablet`). Two
   quick swipes never zoom (a moving finger is no double tap). The counter
   names the page that fills most of the view: with page 2 over half of it,
   «2 de 2»; a short last page counts once the scroll reaches its end. A
   double tap still zooms when the two taps land a little apart. A zoomed page
   pans only to its own edges: a hard pan either way never shows a blank strip
   beside it, on any device. On a tablet a double tap zooms the page to the
   screen's whole width (at least 2×).
F. **Not changed.** The invoice photo (E-D21b), the payment receipt (E-D04g) and
   the receipt in Mis pagos (E-M01i) still open on Rosa profundo.
G. **Payout QR on tablets (E-D36T, E-D36fT).** As the Administrator: Sueldos ›
   a Staff Member with a payout QR › «Ver QR», on the iPad in landscape and the
   `Pilates_Tablet`. Pagar sueldo stays on the left and the QR on the right,
   with «Guardar en fotos», «Compartir» and «Avisar un problema»; «Guardar en
   fotos» shows «Guardado en Fotos.».

## Test 248: passwords saved by the phone (AFT-052, follow-up 340, 2026-12-17)

The phone's own password saving needs a signed build with the
`webcredentials` entitlement and an `apple-app-site-association` it can reach,
so the iOS «Save Password?» and the filled password are checked on a
TestFlight or store build on a real iPhone (an owner check, like Test 244 G
was). Before that, ship the backend first and check
`https://app-site-association.cdn-apple.com/a/v1/links.emmapilatesstudio.com`
lists `webcredentials` with both apps. On Simulators and emulators check the
rest. Boards: `client/phone/C01r-iniciar-sesion-contrasena-del-telefono`,
`C01b11`, `C21s`, `C01q`, `C02k`; `staff/phone/E-A01g`, `E-A06g`, `E-A06bg`,
`E-A11a`, `E-A11b`; and their tablet boards (`01Tr`, `01Tb2`, `21Ts`, `02Tf`,
`E-A14gT`, `E-A06gT`, `E-A06bgT`, `E-A11aT`).

A. **The association file.** `GET /.well-known/apple-app-site-association` on
   this branch's API answers `applinks` as before and `webcredentials` with
   `SN44D2645V.com.emmapilates.client`, `….client.staging`,
   `….staff` and `….staff.staging`.
B. **Sign-in fields (both apps).** On Iniciar sesión, with Face ID or a
   fingerprint enrolled: the e-mail field offers the phone's saved accounts
   (iOS QuickType «Contraseñas», Android autofill) and the password is filled
   with it. While she signs in the password stays as typed (no emptied or
   locked field).
C. **Save Password? (real iPhone, owner check).** Sign in with a password not
   saved yet: iOS offers «¿Guardar la contraseña?» for
   «links.emmapilatesstudio.com». Accept: the next sign-in fills it. On Android
   Google offers to save it.
D. **New passwords.** Crea tu cuenta (client), Activar cuenta (staff) and Crea
   una contraseña nueva (both): iOS suggests a strong password in «Contraseña»
   and fills «Confirmar contraseña» with it; after saving, the phone offers to
   keep it.
E. **«¿Entrar con Face ID?» (C01q, C02k, E-A11a, E-A11b).** After the first
   password sign-in on a phone with biometrics enrolled: it opens on Inicio
   (client) or Mi agenda (staff) about a second and a half after landing,
   never over Iniciar sesión and never on top of the system's save prompt
   (with the prompt up it waits until it is answered). ✕ declines it and it
   does not come back on its own; Perfil still has the switch. Sign out and in
   again: no offer. Without biometrics: no offer.
F. **Tablet.** On the staff tablet the offer is the centred dialog (E-A11aT).
   On the client tablet it is the app's centred 540 pt tablet sheet (design
   principles §2, as decided on 2026-12-17; board 02Tf is to be aligned).
G. **Notifications after it (staff).** On the staff app's first landing with
   the Face ID offer, after it is answered the notifications offer does **not**
   open; close the app completely (swipe it away, not just to the background)
   and open it again: «Entérate al momento» opens then. A Client's
   «Avísame» still asks for notifications at once after the Face ID offer.
H. **After a password reset.** Open a reset link, create a new password: she
   lands on Inicio signed in and, with biometrics enrolled and the offer never
   answered, «¿Entrar con Face ID?» opens there.
I. **Android.** Google saves passwords per app with no setup; the
   `delegate_permission/common.get_login_creds` relation in `assetlinks.json`
   (sharing them with a website) is not needed in phase 1 and is not added.
J. **Staging build.** A staging build claims
   `webcredentials:links-staging.emmapilatesstudio.com`, never the production
   host.


## Test 249: a Branch's Maps link and WhatsApp numbers, and a Plan's recommendation and tag, in the admin web (AFT-055, owner 2026-12-17)

The current admin web, in today's look, gains the fields of the approved
boards `web/RW-ajustes-sucursal-editar-contacto`, `RW-ajustes-sucursal-dos-numeros`,
`RW-ajustes-plan-editar-recomendacion`, `RW-ajustes-plan-etiqueta-repetida` and
the list of `RW-ajustes-planes-recomendacion`. No migration and no API change:
the backend already took these fields. Sign in as an Administrator in a
desktop browser; repeat B and F at a phone width.

A. **Branch: Maps link.** Ajustes › Sucursales › a Branch. «Link de Google
   Maps» shows the stored link (empty when none), with «Opcional. Lo abre el
   botón «Cómo llegar» en la app de clientas.». Paste
   `https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7` and save: in the client app's
   «El estudio», «Cómo llegar» opens it. Clear it and save: «Cómo llegar» is
   gone.
B. **Branch: WhatsApp numbers.** «+ Agregar número» adds a row with «Número»
   and «Etiqueta (opcional)» («Ej.: Recepción»). Add `+591 6904 1516`
   «Recepción» and `+591 71234567` «Instructora de turno», save and reopen: both
   show, in that order, with the spaces dropped. «Quitar» removes a row. After
   five numbers «+ Agregar número» gives way to «Hasta 5 números.». In the
   client app each number is one «Escríbenos por WhatsApp» with its label.
C. **Branch: refusals.** A link without `https://` says «Pega un link que
   empiece con https://.»; a number without the country code says «Escribe el
   número con el código del país, como +591 69041516.»; the same number twice
   says «Este número ya está en la lista.»; nothing is saved. (These three
   messages are not drawn on the boards.)
D. **Branch: history.** After replacing the list, the old numbers are archived,
   not deleted: `SELECT phone, label, archived_at FROM booking.branch_whatsapp_numbers
   WHERE branch_id = '<id>' ORDER BY archived_at NULLS FIRST;`. Saving without
   changing the numbers archives nothing.
E. **Plan: recommendation.** Ajustes › Planes › a Plan. «Tope semanal» is gone;
   «Clases recomendadas por semana (opcional)» offers «Sin recomendación» and 1
   to 7, on 30-, 60- and 90-day Plans alike, with «Solo es una sugerencia para
   la clienta; no limita sus reservas.». Pick 2 on a 30-day Plan and save: the
   list's «Recomendado» column says «2 por semana» (others «—»); in the client
   app the plan card says «Recomendado: 2 por semana» and the plan's detail
   «… 2 clases por semana». A hidden Plan's tag never triggers the hint in G.
F. **Plan: tag.** «Etiqueta (opcional)» counts «12/20» as you type «Mejor
   precio», stops at 20 characters, and shows the tag as a pill after «Hasta 20
   caracteres. En la app el plan se destaca con borde y esta etiqueta:». Save:
   the list shows it beside the name, and the client app's plan card shows it.
   Clear it and save: it is gone everywhere.
G. **Plan: a second tag in the same duration.** With another 60-day Plan
   tagged, type a tag on a 60-day Plan: ««…» también tiene etiqueta en
   Bimestral. Te recomendamos una sola etiqueta por duración para que destaque.
   Puedes guardar igual.» shows, and saving still works.
H. **Unchanged.** Creating a Branch or a Plan, archiving a Branch and hiding a
   Plan work as before; a Coordinator still only reads these pages.

## Test 250: Horario's folded hours, «Ir a Sucursales» and the Reglas fijas wording (AFT-056, owner 2026-12-17)

The current admin web in today's look; admin web only. Desktop browser,
signed in as an Administrator unless a step says otherwise.

A. **Folded hours (follow-up 311, decision 4; boards `web/RW-horario`,
   `RW-horario-desplegado`).** Horario, a week with classes at 07:00 and 16:00
   only. Two or more hours with no class on any day fold into a dashed strip
   across the week, «Ver de 08:00 a 16:00 · sin clases esta semana» and «Ver de
   17:00 a 22:00 · sin clases esta semana»; one empty hour alone (06:00) stays
   open. The hour labels and the classes stay in step with the strips; a
   cancelled class keeps its hour open.
B. **Open and fold again.** Click a strip: every hour shows, with its empty
   slots for «Nueva clase», and «Plegar las horas sin clases» appears under the
   week, with the focus on it; click it and the strips come back, the focus on
   the first. Moving to another week folds again. A week with no classes is one
   strip, «Ver de 06:00 a 22:00 · sin clases esta semana». At a phone width the
   day list is unchanged (no strips).
C. **«Ir a Sucursales» (`RW-horario-sin-sucursales`).** With no active Branch,
   Horario shows «Sin sucursal», «Todavía no hay sucursales activas. Crea una
   en Sucursales para armar su horario.» and the link «Ir a Sucursales», which
   opens Ajustes › Sucursales. Signed in as the Coordinator, the notice has no
   link (Sucursales is not hers).
D. **Reglas fijas (`RW-ajustes-reglas-sin-tope`).** Ajustes › Reglas del
   estudio › Reglas fijas starts with «Clases por semana · Sin límite · cada
   plan puede recomendar cuántas», then «Ventana de cancelación · Hasta 2 h 30
   antes la clase vuelve al plan; después se puede cancelar y la clase se
   descuenta» (the window from the Studio Settings). The Coordinator's
   read-only page shows the same.

### Test 246, addendum after final round 2: short periods in Mis pagos

K. **A daily Trainer the day after a class (Emma).** With no class today and
   yesterday's statement closed but not approved, the Mis pagos card reads
   «Pago del mié 16 dic», «Día cerrado · administración lo está revisando.
   1 clase dictada.», never «Mes cerrado». Its statement says the same under
   the total. A weekly Trainer reads «Semana cerrada · administración la está
   revisando», a quincena «Quincena cerrada · administración la está
   revisando», and while running, the statement says «Semana en curso ·
   administración la revisa desde el …» («Día en curso», «Quincena en curso»),
   never «Mes en curso». «Historial» keeps «En revisión».


## Test 251: one image zoom on iOS and Android (Testeo 2, owner approved 2026-12-17)

Every full-screen image now zooms the same way on iPhone, Android phones, iPad and Android tablets. It uses the gesture zoom of the invoice PDF viewer (Test 243). Nothing about the screens' look changes.

The rules in every viewer below:
- a pinch zooms around the fingers, up to 4×;
- a double tap zooms in to 2×, and another double tap goes back to 1×;
- while zoomed, one finger pans the image, never past its edges;
- closing and reopening starts again at 1×;
- two quick swipes never zoom;
- a pinch let go just above 1× (under 1.05×) springs back to 1×; on a promotion, its text returns and the swipe works again.

A. **Client.**
   - Mis pagos › a payment's receipt photo (dark).
   - Pagar › the studio's transfer QR (light, framed).
   - Inicio › a promotion. While zoomed, its headline and text hide and the swipe between promotions does nothing. Back at 1×, the text returns, a sideways swipe turns to the next promotion, and a swipe down closes.
B. **Staff.**
   - A Trainer's invoice photo (Facturas: the invoice screen and its cards).
   - Perfil › a receipt in Mis pagos.
   - Perfil › the payout QR.
   - Administrator › a payment's receipt (Pagos).
C. **Not changed.** The invoice PDF viewer keeps Test 243's behaviour, and iOS keeps its native zoom there.
D. **Tablets in landscape (Testeo 2).**
   - The staff «Tu factura» photo («Ver factura en grande») is centred in its 480 pt column above «Cambiar», as in portrait, and a pinch back returns it to that frame.
   - In the invoice PDF viewer, a page that fits the height opens without scrolling, and a pinch back returns it exactly to where it opened.
   - Every viewer opened after a rotation is laid out for the new orientation.

## Test 252: the admin web in the Brand Book design (AFT-006, AFT-033, follow-up 345)

Where an older test describes the admin web's look, its **Abrir menú** drawer or its side panels differently, this test is the current one. Permissions, requests, filters and confirmations did not change. Set up as in Test 24 and look at 1440, 1024 and 390 px.

A. **Shell.** From 1024 px the side menu opens each destination's pages under it, with the account at its foot. Below that a floating tab bar has **Inicio · Horario · Clientas · Pagos · Más** (the Coordinator has **Comentarios** instead of **Pagos**); **Más** lists every other page and the account. The magnifier opens the search as its own screen. There is no **Abrir menú**.
B. **Lists.** The table is a white card with its count and **Anterior · Siguiente** under it. «página 1 de 3» shows only with more than one page. On a phone each record is a row, and only the page button that works is drawn. An empty list shows a drawing, a title and a line, with no table header.
   In the menu the third page of Clientas is **Pausas**, with two bars in a circle. The page itself keeps the word «Congelamientos» until it is built.
C. **Clientas › Todas.** The subtitle leaves out what is zero («ninguna con plan todavía»). Three figures: Clientas, Por vencer, Sin reservar. **Todas** carries its count. A Plan that ends within 3 days has its date as a solid tag in the table and **Por vencer** in the rows. In the tables of **Todas** and **Cuenta cerrada** a long email ends in «…» on its one line and shows whole on hover. Under 1280 px the list is always rows.
D. **The file.**
   - From 1280 px it opens in a column beside the list: the list turns into rows, hers is filled, and the list still scrolls, searches and opens another Client. **×** or Esc closes it and the focus returns to her row. Esc in a dialog opened from the file closes only the dialog.
   - From 1024 to 1279 px it is a panel over the page. On a phone it is its own screen with «Volver a Clientas».
   - The line under her name has her Fundadora number, when she has one: «Fundadora n.º 3 · clienta desde …».
   - Resumen: Contacto, Plan (a ring with the classes left), **Próxima clase**, Referidos, ¿Cómo nos conociste? (**Corregir** beside its title), and **Acciones** with **Devolver una clase**, **Editar perfil** and **Cerrar cuenta**. The Coordinator sees only **Editar perfil**.
   - **Próxima clase** is the first class she has booked, not a waitlist place, and opens **Reservas**. With none it says «No tiene clases reservadas.»; without an active Plan the block is not there.
   - An approved pause adds its days under the Plan («En pausa del … Vence ahora el …»). The tag and «Plan actual · en pausa» appear only while it runs; before its first day and after its last she is **Activa**. The API does not send the pause to this file yet, so only the unit tests show it.
   - **Editar perfil** puts the form where Contacto was, with the focus on Nombre; its **×** leaves without saving.
   - Pending, bounced and deactivated accounts say so in a box over the tabs.
E. **Cuenta cerrada.** Each former Client keeps **Dejar de enviar**; the confirmation is one paragraph.
F. **Inicio.** The day and the Branch over the greeting (only the day on a phone). A rose card leads with today's bookings, occupancy and hours at the selected Branch, over a drawing; without classes it says «Sin clases hoy.» with another drawing.
   - Beside it, **Cobrado hoy** has the total, Efectivo and QR in their own lines, and «3 QR por revisar, aún no cuentan» only when there are some. The Coordinator sees **Clientas** with three figures instead.
   - **Por resolver** has one tile for each thing that waits: a number, its name and a note. The whole tile opens its page; there is no **Revisar** button. The order is payments, pauses, contacts, pay, comments, supplies.
   - **Clases de hoy** lists each class with its places left («1 lugar» solid, «Llena» outlined) and opens Horario. Without classes the section is not there.
   - **Recomendaciones** has one card per group, at most three, with **Ver las 9** beside the title. The Coordinator has no **Descartar**.
G. **Horario.** The week is one card: today's number is in a solid circle, the other days say how many classes they have. Each class shows its hour, its short type and its places («6 lugares», «Llena · 3» with a waitlist); its Trainer is in the detail. A cancelled class keeps its place in a dashed box with its hour crossed out.
   - Runs of hours without classes stay folded («Ver de 08:00 a 16:00 · sin clases esta semana»); **Plegar las horas sin clases** folds them again.
   - From 1360 px a class opens in a column beside the week and its block is marked; under that it is a panel over the week, and on a phone its own screen. **×** or Esc closes it and the focus returns to its block. **Reservas**, **Editar** and **Serie semanal** work as before; there is no second **Cerrar** below the bookings.
   - **Reservar a una clienta** opens in the same place; closing it returns to the class. An absence reads «Faltó».
   - On a phone the week is a strip of days with their class counts and one list per day; **Hoy** shows only while another week is open.
   - **Nutrición** lists the week's evaluations as rows: who, «Primera evaluación · Gabriela Rojas» and when. **Nutricionista** is a pill, as every list filter now is.
