# Designs: Emma Pilates Studio

The approved designs of the client app, the staff app and the admin web, in the **Rosa Emma** system (approved by the owner on 2026-11-20). The two apps are being redrawn in the **redesign** the owner approved on 2026-11-29 (option 3), batch by batch; the admin web was redrawn in option 3 too (approved on 2026-12-02), in batches 11 to 17 from [follow-up 310](../docs/design/prompts/followups/310-web-redesign-shell-access-home.md): every web screen at laptop size (1440) with a phone twin (`…-cel`, 390) that replaces the old 420 px board. Every board is an HTML reference exported from Claude Design. It shows the intended look, copy and behaviour; it is not production code.

**Never edit a board by hand.** A change goes through a prompt or a follow-up in [`docs/design/prompts/`](../docs/design/prompts/README.md), following the [`design-workflow`](../.agents/skills/design-workflow/SKILL.md) skill.

## Structure

One folder per surface, then one per device.

| Folder | What it holds | Boards | Board size |
|---|---|---|---|
| [`system/`](./system/) | The Rosa Emma system (`Sistema Rosa Emma.html`, `tokens.json`, `SYS-un-solo-margen.dc.html`), the redesign system for the apps (`SYS-rediseno-1` to `4`: foundations, components, states, the 36 rules), the illustrations (`ill/`, `ilustraciones-originales/`) and the checkers in `revisor/` | 6 pages | n/a |
| [`client/phone/`](./client/phone/) | Client app on a phone, every screen and state | 501 | 390 × 844 (two web invitation pages at 1280 × 760) |
| [`client/tablet/`](./client/tablet/) | Client app on a tablet, every screen and state | 98 | 834 × 1194; three landscape at 1194 × 834, two Android at 800 × 1280 |
| [`staff/phone/`](./staff/phone/) | Staff app on a phone, every role | 533 | 390 × 844 |
| [`staff/tablet/`](./staff/tablet/) | Staff app on a tablet, every screen and state, see its [README](./staff/tablet/README.md) | 153 | 834 × 1194; one landscape at 1194 × 834; two Android boards in the same frame |
| [`web/`](./web/) | Admin web in option 3, every screen and state in pairs, laptop and phone (`…-cel`) | 1162 | 1440 wide; phone twins 390 wide |

## The redesign of the apps

The owner approved «option 3» as the visual direction for both apps on 2026-11-29. The boards are redrawn in batches, one follow-up each, starting with [296](../docs/design/prompts/followups/296-app-redesign-system-and-reference-boards.md). Until a board's batch arrives it stays in the earlier Rosa Emma look, so a folder holds both looks for a while.

- [`docs/design/redesign-coverage.md`](../docs/design/redesign-coverage.md) says which boards are redrawn, which states of [`missing-boards-2026-11.md`](../docs/design/missing-boards-2026-11.md) are drawn, and the decisions left to the owner.
- `system/SYS-rediseno-4-reglas.dc.html` holds the 36 rules every redrawn board meets; `system/revisor/rediseno.cjs` measures the ones a machine can measure, AA contrast included.
- The boards are composed with the kit in [`docs/design/redesign/`](../docs/design/redesign/) (`kit/` the components, `boards/` one module per flow), published on a Claude Design canvas and exported from there. The kit is the source to change; the files here are still never edited by hand.
- A redrawn folder carries an `ill/` folder with the illustrations its boards load. Keep it beside the boards.
- [`docs/design/audit-2026-11.md`](../docs/design/audit-2026-11.md) lists where the boards not yet redrawn no longer match the apps.

## The Brand Book sample

[Follow-up 344](../docs/design/prompts/followups/344-apps-brand-book.md) proposes both apps in the official Brand Book (2026-12-17). `system/marca-344/` holds its sample: five key phone screens (`C01h`, `C02`, `C03`, `C04`, `E-I01`), each three times in a device frame (`antes-…` today's board, `despues-…` «Tu diseño», the owner's choice in [344d](../docs/design/prompts/followups/344d-brand-book-a-with-rosa-links.md): variant A with Plomo cálido text and a light main card, the solid button in Palo de rosa, and what is selected, tags, counts and text links in Rosa profundo; the hours a little larger per [344e](../docs/design/prompts/followups/344e-brand-book-larger-hours.md), and larger reading text with a tab bar without a disc per [344f](../docs/design/prompts/followups/344f-brand-book-readable-text-plain-tabs.md)), and `alternativa-…` the «Alternativa competitiva» of [344g](../docs/design/prompts/followups/344g-brand-book-competitive-alternative.md): one Rosa profundo accent, flat lists and one-tap booking; tablet and Android come with the full conversion, and `SYS-marca` with the palette and type. `docs/design/redesign/kit/marca.cjs` draws them from the boards above. They are a proposal for the owner to approve; the boards in `client/` and `staff/` stay as they are until she does.

## Opening a board

- Open any `.html` file in a browser. Each folder carries the `support.js` its boards load and, where a board draws the logo, `emma-logo.png`. Keep them beside the boards.
- Every folder of boards has a `canvas.json` that lists every board with its title, position and section. A board that is not in `canvas.json` is an orphan: index it or remove it.
- `support.js` and the `<x-dc>` wrapper are the design tool's runtime. Ignore them; the markup inside is the design. Styling is inline on every element, and `style-hover`, `style-focus` and `style-active` hold the pseudo-state styles.

## How boards are named

| Folder | Pattern | Example |
|---|---|---|
| `client/phone/` | `C` + screen number + state letter, then a Spanish slug | `C04c-detalle-sin-plan.dc.html` |
| `client/phone/` | `CW` the three invitation link pages (phone, Android, computer), `CP` permission sheet | `CW01-invitacion-web.dc.html` |
| `client/tablet/` | Screen number + `T`, then the screen name | `03T Reservar (Tablet).dc.html` |
| `staff/phone/` | `E-` + area letter + number; the title is in `canvas.json` | `E-D01.dc.html` |
| `staff/tablet/` | The phone board's name + `T` | `E-A14T-iniciar-sesion.dc.html` |
| `web/` | `RW-` + section + page or state; `-cel` marks the phone twin | `RW-sueldos-registrar-cel.dc.html` |

Staff area letters: `A` access and common states, `I` trainer, `N` nutritionist, `S` assistant's day and cash, `C` clients, `R` bookings, `P` payments, `K` coordinator's contacts, `H` schedule and equipment faults, `D` administrator, `F` profile and notifications, `M` pay.

Client screen numbers follow the screen index in [`docs/design/prompts/README.md`](../docs/design/prompts/README.md): `C01` sign-in and sign-up, `C02` home, `C03`–`C06` booking, `C08`–`C12` plans and payments, `C13`–`C15` evaluations, `C16` referrals, `C17` invoices, `C18` profile, `C19` notifications, `C20`–`C26` account.

## Rules that hold across the boards

These are the Rosa Emma rules. A redrawn board follows the 36 rules of the redesign instead where they differ (the ground, the header, the tab bar); brand, copy and money formats are the same.

- **Brand:** «Emma Pilates Studio». Only the Rosa Emma colours of `system/tokens.json`; the one hue outside the rosa family is Destructivo `#A04640`, for actions that end something.
- **Type:** the 13 text styles of follow-up [285](../docs/design/prompts/followups/285-rosa-emma-type-scale.md), shared by the web and the apps. `system/revisor/revisar.cjs` checks a board against them and `cortes.cjs` finds clipped text.
- **One left margin** on every client and staff screen: 16 px to the band, titles, cards and footers, and 16 px more to the text inside a card (`system/SYS-un-solo-margen.dc.html`, follow-up 291).
- **Copy:** neutral Spanish (Bolivia) with «tú». Money is `Bs 1.200` in the apps and `Bs 1.200,00` on the web, dates `dd/mm/aaaa`, times in 24 hours.
- **Sign-in:** `client/phone/C01h-iniciar-sesion-hoja-con-logo.dc.html`, `staff/phone/E-A14.dc.html` and `staff/tablet/E-A14T-iniciar-sesion.dc.html` are the layout both apps use (follow-up 288). The older `C01` and `E-A01` boards draw the layout it replaced.
- **Tablet:** a window at least 768 px wide uses the tablet layout. The rules are in follow-up [289](../docs/design/prompts/followups/289-client-app-on-tablet.md).

## History

Until 2026-11-28 this folder also held the earlier palettes: loose files in the root (`01`–`25`, `S01`–`S29`, `AW01`–`AW39`, `Sistema de Diseño.dc.html`) and a `v2/` folder, with the current boards under `v3/`. The owner asked for one structure with no old designs, so they were deleted and `v3/` was unfolded into the folders above. Git keeps all of it: the last commit with the old layout is `24c91dbee`.

Older prompts and follow-ups name those paths. Read them as:

| Old path | Now |
|---|---|
| `design/v3/sistema/` | `design/system/` |
| `design/v3/cliente/` | `design/client/phone/` |
| `design/v3/equipo/` | `design/staff/phone/` |
| `design/v3/admin/` | `design/web/` |
| `design/NNT … (Tablet).dc.html` | `design/client/tablet/` |
| `design/v2/propuestas-login/A-*` | the three sign-in boards named above |
| anything else under `design/v2/` or in the root | deleted; see git history |
