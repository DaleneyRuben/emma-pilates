# Follow-up — Web redesign, batch 16: Estudio (Personal, Insumos, Equipos)

Targets: Admin web `design/web/`: every `RW-personal*`, `RW-insumos*` and `RW-equipos*` board, redrawn in option 3 at laptop size with a phone twin (`…-cel`), and new boards for every Estudio state of `docs/design/missing-boards-2026-11.md` (W-B-67 to W-B-112, W-B-153, W-B-154) and `docs/design/web-inventory-2026-12.md` (W-G-53 to W-G-60). The phone twins replace the old 420 px boards of these pages, which are deleted. The exact list is in `docs/design/redesign-coverage/web.md`.

Written on 2026-12-02, after [314](./314-web-redesign-money.md), with the same kit and the owner's decisions of 2026-12-02.

## What changes

1. **Personal**: the team as rows with role, branches, contact and the state label (Activa, Pendiente de activación, Desactivada), the role filter, and the member open beside the list (its own screen on the phone): photo, data, gender and role as selectors, branches as checks, the instructor's personal code, the salary section (monthly, base with bonuses, per evaluation, with its history), invitation and e-mail-change states, and «Desactivar cuenta» or «Cancelar invitación» in Destructivo. The Coordinator sees a read-only file and may only change an instructor's branches and photo; the Administrator's own account is read-only.
2. **Insumos**: the stock as rows with the state label and «Retiro» / «Reposición» (Retiro off at 0 in stock), the movements as a sortable table with the month's consumption beside it, new, edit, archive, withdrawal and restock as side panels and dialogs. The Coordinator sees the stock without «Nuevo insumo».
3. **Equipos**: open faults first as cards with their actions, then the branch's equipment types as cards that open in place: units by number with their state and actions, or a count with usable and damaged pieces. New type, edit type, add unit, fault, damage and quantity as side panels; resolve and write-off as dialogs.
4. One solid button per screen; header buttons turn to outline while their form is open.

## Unchanged

Every other web board; the apps; the system.
