# Follow-up 337c: guest cancel copy, Reservar on tablet, and splitting C04k

This follow-up was written on 2026-12-17. It records the owner's answers to the questions follow-ups 337 and 337b left open. It goes on the same canvas as 337 and 337b. Plan boards that are not listed here stay as they are.

## 1. Guest copy (Guest Pass, no plan)

The backend works like this (ADR-0016, `cancel-booking.ts`):

- **On-time cancel:** frees the pass, so the guest can book another class.
- **Late cancel:** uses up the pass.

The owner's wording matches that behaviour.

| Moment | Plan client (unchanged) | Guest (new) |
|---|---|---|
| On-time cancel | «La clase vuelve a tu plan» | «Podrás reservar otra clase con tu pase» |
| Late cancel | «… se descuenta de tu plan.» | «Pierdes tu clase de invitada.» |

Add a guest variant next to each plan board. Copy the plan board as it is and change only the sentences above. A guest also has no «tu plan» anywhere else on these boards.

| Plan board | New phone guest board | New tablet guest board |
|---|---|---|
| `C05c-cancelar-reserva` / `05Tc-cancelar-reserva` | `C05c3-cancelar-reserva-invitada` | `05Tc3-cancelar-reserva-invitada` |
| `C04z2-detalle-cancelacion-tardia` / `04Tz2-detalle-cancelacion-tardia` | `C04z4-detalle-cancelacion-tardia-invitada` | `04Tz4-detalle-cancelacion-tardia-invitada` |
| `C28-como-funciona-el-estudio` / `28T-como-funciona-el-estudio` | `C28b-como-funciona-el-estudio-invitada` | `28Tb-como-funciona-el-estudio-invitada` |
| `C27-bienvenida` / `27T-bienvenida` | `C27b-bienvenida-invitada` | `27Tb-bienvenida-invitada` |

Wording for the four guest boards:

- **C05c3 / 05Tc3 (on-time cancel sheet):** «Podrás reservar otra clase con tu pase» replaces «La clase vuelve a tu plan».
- **C04z4 / 04Tz4 (late cancel):** the notice reads «Faltan menos de 2 h 30: pierdes tu clase de invitada.» The sheet line reads «Pierdes tu clase de invitada.»
- **C28b / 28Tb (El estudio rules):**
  - The cancel rule reads «Si cancelas a tiempo, podrás reservar otra clase con tu pase.»
  - The late rule reads «Si cancelas después, pierdes tu clase de invitada.»
  - Rules that only make sense with a plan stay as they are. Do not add new rules.
- **C27b / 27Tb (welcome):** the cancel tip reads «Cancela a tiempo y podrás reservar otra clase con tu pase.»

`C05c2-cancelar-reserva-en-curso` gets no guest twin. A class already under way cannot be cancelled on time, so the guest sees the late board.

## 2. Tablet Reservar: remove «Cancela gratis hasta»

The deadline row in `03T Reservar (Tablet)`, `03T Reservar Horizontal (Tablet)` and `03Tr-reservar-sin-limite` still says «Cancela gratis hasta». These boards show a client with a plan, so the label becomes «Cancela y vuelve a tu plan hasta», as on `04T` and the phone boards from 337. The time value stays as it is. The word «gratis» must not appear anywhere in `design/client`.

## 3. Split C04k

C04k used to mix two different refusals. It becomes two boards.

**`C04k-detalle-error-al-reservar` (updated in place): network error.**
- Red notice: «No pudimos reservar. Revisa tu conexión e inténtalo otra vez.»
- «Reservar esta clase» stays **enabled**, with no `aria-disabled`.

**`C04k9-detalle-otra-reserva-a-esa-hora` (new phone board): you already have another class at that time.**
- Red notice: «Ya tienes una reserva a esa hora.»
- The button is **disabled**, drawn exactly like the disabled buttons in 337b (`aria-disabled="true"`, the same opacity). Its label is «Ya tienes una clase a esa hora».

**Tablet twins, both new and built on the `04Tk7` layout:**
- `04Tk-detalle-error-al-reservar` (network error, button enabled)
- `04Tk9-detalle-otra-reserva-a-esa-hora` (disabled)

## canvas.json and README

- Add every new board to `canvas.json`, next to its plan sibling.
- Update the board counts in `design/README.md`.
- Use the same `at` timestamp format as earlier entries.

## 4. Used Guest Pass: drop the line under the button

The owner decided this on 2026-12-17. On `C04k6-detalle-pase-de-invitada-usado` and `04Tk6-detalle-pase-de-invitada-usado`, remove the line «Es tu clase gratis de invitada» under the disabled button. After the change these boards show only two things: the red notice «Tu pase de invitada ya se usó.» and the disabled button «Ya usaste tu pase de invitada». Nothing else on them changes.

## 5. Staff Revisados: the decision line may wrap to two lines

On the phone, the longer words from 337 («Confirmado por Ana · 01:20», «El dinero no llegó · Ana · 01:21») don't fit on one line beside the amount, so they get cut off with «…». Draw the rows so the decision line wraps to a second line, still in the text column beside the amount. The name and the time must always show in full. Never cut the line with «…».

- **Phone:** in `design/staff/phone/E-D02b` and `E-D02d`, give at least one row a long line that wraps to two lines (for example «Confirmado por Alejandra · 10:15»). The amount stays in its column, aligned with the top of the row as it is now.
- **Tablet:** check `design/staff/tablet/E-D02bT-pagos-revisados` and `E-D02dT-pagos-revisados-dinero-no-llego`. Change them only if their text column is narrow enough for the line to wrap. If it fits, leave them unchanged and say so.
