# Follow-up — Web redesign, batch 11: access, the shell and Inicio

Targets: Admin web `design/web/`: every `RW-acceso-*`, `RW-marco-*` and `RW-inicio*` board, redrawn in option 3 at laptop size (1440) with a phone twin (`…-cel`, 390), and new boards for every state of those sections in `docs/design/missing-boards-2026-11.md` (W-A-1 to W-A-43) and `docs/design/web-inventory-2026-12.md` (W-G-1 to W-G-5). The phone twins replace the old 420 px boards (`RW-acceso-login-420`, `RW-acceso-recuperar-420`, `RW-acceso-crear-420`, `RW-marco-404-420`, `RW-marco-buscar-420`, `RW-marco-cuenta-420`, `RW-marco-sucursal-420`, `RW-marco-menu-420`, `RW-inicio-420`, `RW-inicio-coordinadora-420`), which are deleted. The exact list is in `docs/design/redesign-coverage/web.md`.

Written on 2026-12-02. The owner approved option 3 for the admin web on 2026-12-02 from five proposal screens (Inicio, Horario, Clientas, Pagos, Reglas del estudio) and took five decisions:

1. The direction is approved for the whole web.
2. On the phone the web uses the apps' floating tab bar (Inicio, Horario, Clientas, Pagos, Más) instead of the menu drawer. The Coordinator, who never opens money pages, has Comentarios as her fourth tab.
3. Lists of rows on day-to-day pages (Clientas, Horario, Pagos por revisar). Sortable tables in the new style only on the laptop and only on pages with many records (payment history, Sueldos, Informes). Always rows on the phone.
4. The schedule folds hours with no class into a strip that opens when tapped.
5. «Pagos por revisar» stays as a tile of «Por resolver» on Inicio.

## What changes

1. **The kit.** Boards are composed in `docs/design/redesign/boards/web/` with the app kit unchanged (`docs/design/redesign/kit/`). `00-piezas.cjs` adds the web frame: the menu as a floating white card with the open page filled in rosa profundo, the search and branch on top, `page(spec)` that writes each screen once and lays it out at both sizes, dialogs (centred on the laptop, a sheet on the phone), side panels, toasts, tables and skeletons. `01-muestra.cjs` holds the sample every board shares (Friday 27 November 2026, 09:41, Sucursal Achumani). `kit/medir-web.cjs` measures each board's height and fails on cut text.
2. **Access** follows the staff app's access (E-A14): the logo on the ground and the form on white, a sheet rising from the foot on the phone.
3. **The shell.** The client search, branch selector and account menu are popovers on the laptop and a screen or a sheet on the phone. Change password is a side panel on the laptop. Loading is a skeleton everywhere; the logo shows only at start-up (owner's decision 9 of 2026-12-01). The phone's «Más» page lists the rest of the menu and the account, per role.
4. **Inicio.** The day as the main card, «Cobrado hoy» (the Coordinator's «Clientas» card instead), «Por resolver» as tiles, today's classes as rows, recommendations as cards. Every card has its loading, empty and error state.

## Unchanged

Every other web board (batches 12 to 17); the apps; the system.
