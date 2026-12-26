# Designs: Emma Pilates Studio

The approved designs of the client app, the staff app and the admin web, in the **Rosa Emma** system (approved by the owner on 2026-11-20). The two apps are being redrawn in the **redesign** the owner approved on 2026-11-29 (option 3), batch by batch; the admin web was redrawn in option 3 too (approved on 2026-12-02), in batches 11 to 17 from [follow-up 310](../docs/design/prompts/followups/310-web-redesign-shell-access-home.md): every web screen at laptop size (1440) with a phone twin (`…-cel`, 390) that replaces the old 420 px board. Every board is an HTML reference exported from Claude Design. It shows the intended look, copy and behaviour; it is not production code. On 2026-12-22 the owner approved the admin web in the Brand Book, and every web board was exported in that look ([345](../docs/design/prompts/followups/345-web-brand-book-preparation.md)).

**Never edit a board by hand.** A change goes through a prompt or a follow-up in [`docs/design/prompts/`](../docs/design/prompts/README.md), following the [`design-workflow`](../.agents/skills/design-workflow/SKILL.md) skill.

## Structure

One folder per surface, then one per device.

| Folder | What it holds | Boards | Board size |
|---|---|---|---|
| [`system/`](./system/) | The Rosa Emma system (`Sistema Rosa Emma.html`, `tokens.json`, `SYS-un-solo-margen.dc.html`), the redesign system for the apps (`SYS-rediseno-1` to `4`: foundations, components, states, the 36 rules), the illustrations (`ill/`, `ilustraciones-originales/`) and the checkers in `revisor/` | 6 pages | n/a |
| [`client/phone/`](./client/phone/) | Client app on a phone, every screen and state | 671 | 390 × 844, taller when the screen scrolls; small phones at 320 × 568 and 360 × 640 (two web invitation pages at 1280 × 760) |
| [`client/tablet/`](./client/tablet/) | Client app on a tablet, every screen and state | 268 | 834 × 1194; `-horizontal` lying at 1194 × 834, `-android` at 800 × 1280 |
| [`staff/phone/`](./staff/phone/) | Staff app on a phone, every role | 653 | 390 × 844, taller when the screen scrolls; small phone at 320 × 640 |
| [`staff/tablet/`](./staff/tablet/) | Staff app on a tablet, every screen and state, see its [README](./staff/tablet/README.md) | 330 | 834 × 1194; `-horizontal` lying at 1194 × 834, `-android` at 800 × 1280 |
| [`web/`](./web/) | Admin web in the Brand Book (follow-up [345](../docs/design/prompts/followups/345-web-brand-book-preparation.md), approved on 2026-12-22), every screen and state, laptop and phone (`…-cel`), and its loose pieces (`SYS-web-piezas-marca`) | 1339 | 1440 wide; phone twins 390 wide; `-tableta` lying at 1194, `-tableta-parada` upright at 834 |
| [`email/`](./email/) | The seven e-mails the server sends (follow-up [364](../docs/design/prompts/followups/364-emails-and-public-pages-as-approved-for-1-7-0.md)), light, dark and with images blocked | 25 | 390 wide; `-computadora` 1080, `-320` a small phone |
| [`public/`](./public/) | The public site and the page a link opens where the app is not installed (follow-up 364) | 30 | 390 wide; `-computadora` 1200, `-320` a small phone |

## The redesign of the apps

The owner approved «option 3» as the visual direction for both apps on 2026-11-29. The boards are redrawn in batches, one follow-up each, starting with [296](../docs/design/prompts/followups/296-app-redesign-system-and-reference-boards.md). Until a board's batch arrives it stays in the earlier Rosa Emma look, so a folder holds both looks for a while.

- [`docs/design/redesign-coverage.md`](../docs/design/redesign-coverage.md) says which boards are redrawn, which states of [`missing-boards-2026-11.md`](../docs/design/missing-boards-2026-11.md) are drawn, and the decisions left to the owner.
- `system/SYS-rediseno-4-reglas.dc.html` holds the 36 rules every redrawn board meets; `system/revisor/rediseno.cjs` measures the ones a machine can measure, AA contrast included.
- The boards are composed with the kit in [`docs/design/redesign/`](../docs/design/redesign/) (`kit/` the components, `boards/` one module per flow), published on a Claude Design canvas and exported from there. The kit is the source to change; the files here are still never edited by hand.
- A redrawn folder carries an `ill/` folder with the illustrations its boards load. Keep it beside the boards.
- [`docs/design/audit-2026-11.md`](../docs/design/audit-2026-11.md) lists where the boards not yet redrawn no longer match the apps.

## The Brand Book sample

[Follow-up 344](../docs/design/prompts/followups/344-apps-brand-book.md) proposes both apps in the official Brand Book (2026-12-17). `system/marca-344/` holds its sample for release 1.7.0: five key phone screens (`C01h`, `C02`, `C03`, `C04`, `E-I01`), each twice in a device frame. `antes-…` is today's board, and `pulida-…` is the «Alternativa pulida» of [344h](../docs/design/prompts/followups/344h-brand-book-alternative-polished.md) as narrowed to a visual-only release by [344i](../docs/design/prompts/followups/344i-brand-book-release-1-7-0-visual-only.md): one Rosa profundo accent, flat lists, and the main card and quick links in Rosa empolvado. The class list keeps today's rows; one-tap booking is deferred. Tablet and Android come with the full conversion. «Tu diseño» (344d–344f) and the plain «Alternativa» (344g) are only in git history. `SYS-marca` documents the palette and type of 1.7.0. `docs/design/redesign/kit/marca.cjs` draws them from the boards above. `TABLA-cambios` is [344j](../docs/design/prompts/followups/344j-brand-book-1-7-0-table-of-changes.md)'s table of every role, Antes and 1.7.0, with 19 numbered open questions. `propuesta-…` boards are [344k](../docs/design/prompts/followups/344k-brand-book-open-questions-drawn.md): twelve real boards (both apps; phone, tablet, Android tablet) with those questions drawn as unapproved proposals, each next to its `antes-…`. The 1.7.0 boards draw text, icons and links on Rosa empolvado cards in «rosa cacao» #6A4643, which the owner approved in [344l](../docs/design/prompts/followups/344l-brand-book-rosa-cacao-on-rosa-empolvado.md), with the white pills and the «Cancelar reserva» button of [344m](../docs/design/prompts/followups/344m-brand-book-cacao-pills-and-card-action.md). There is nothing white on the rose cards: the tags are cacao text and «Cancelar reserva ›» is a link, which is Opción A of [344n](../docs/design/prompts/followups/344n-brand-book-no-white-on-rose-cards.md), chosen by the owner. The rows marked 344o draw the pieces on the rose cards of other screens that the table did not cover ([344o](../docs/design/prompts/followups/344o-brand-book-pieces-the-table-did-not-cover.md)). The p344 boards draw the owner's answer to it: the plan summary as an outlined card, Rosa empolvado dividers, actions below the rose cards, the referral code as the card's hero and a frozen-plan card without an icon ([344p](../docs/design/prompts/followups/344p-brand-book-summary-card-and-actions-below.md)). The owner approved 344o and 344p on 2026-12-19. Every board in `client/` and `staff/` is now in this 1.7.0 look ([344q](../docs/design/prompts/followups/344q-brand-book-convert-every-board.md)): `node docs/design/redesign/kit/marca.cjs --convertir <out>` draws them and `node docs/design/redesign/kit/revisar-1-7-0.cjs design` checks them. `system/catalogo-1-7-0/` is the «Catálogo 1.7.0»: every element as the converted boards draw it, with the rows of the table it shows, and twelve representative screens; `docs/design/redesign/kit/catalogo-1-7-0.cjs` draws it. [`docs/design/review-slices-1-7-0.md`](../docs/design/review-slices-1-7-0.md) splits the boards into eight review slices.

The lines and the type of every app and web board follow [follow-up 370](../docs/design/prompts/followups/370-soft-lines-only-between-rows.md) and [follow-up 371](../docs/design/prompts/followups/371-two-fonts-eight-sizes.md) (owner, 2026-12-25). They replace what 344 said about both.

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
| `web/` | `RW-` + section + page or state; `-cel` marks the phone twin, `-tableta` and `-tableta-parada` a tablet lying and upright | `RW-sueldos-registrar-cel.dc.html` |
| `email/` | `EM` + number + what it is for; `-oscuro` is dark mode, `-sin-imagenes` has images blocked | `EM01-confirmar-el-correo-oscuro.dc.html` |
| `public/` | `PW` + number for the public site, `PE` + number for a link opened without the app | `PE05-equipo-activar-la-cuenta.dc.html` |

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
