# Follow-up 339: flexible pay periods (AFT-026)

Written 2026-12-17 for a new canvas, «Follow-up 339 · Períodos de pago flexibles (equipo)». Design only. App code waits for the owner's approval (AFT-027 to AFT-030). It ships in the next native release with everything else.

**Owner change of 2026-12-17.** Each Trainer gets paid on one of four periods: **Diario, Semanal, Quincenal (1–15 / 16–end of month) or Mensual**. The Nutritionist gets paid per Evaluation marked «Asistió», with no monthly wait.

**This reverses the 2026-11-28 rule.** Under that rule a missed («Faltó») Evaluation was still paid (`salary-format.ts`). From now on, «Faltó» and unmarked Evaluations are **never** paid.

## Targets

Every board starts from an approved export. Only the copy and the rows change. There are no new components.

**Staff app on phone** (390 × 844):

| Board | Starts from | Shows |
| --- | --- | --- |
| `E-D31p` Sueldos | `E-D31` | Rows labelled by period |
| `E-D32p` Pagar sueldo | `E-D32` | Weekly Trainer |
| `E-D32r` Pagar sueldo | `E-D32` | Daily Trainer |
| `E-D32q` Pagar sueldo | `E-D32` | Nutritionist, per evaluation |
| `E-D35q` Detalle del sueldo | `E-D35` | Only the evaluations marked «Asistió» |
| `E-M01r` Mis pagos | `E-M01` | Daily |
| `E-M01p` Mis pagos | `E-M01` | Weekly |
| `E-M01q` Mis pagos | `E-M01` | A quincena blocked by attendance (Option A) |
| `E-M03p` Mis pagos | `E-M01f` | Nutritionist |
| `E-F06p` Notificaciones | `E-F06` | Trainer |
| `E-F07p` Notificaciones | `E-F07` | Administrator |

**Tablet twins.** Each phone board above, except the two Pagar sueldo boards shown inside Sueldos, is drawn in three frames:

- iPad portrait (`…T-…`, 834 × 1194)
- iPad landscape (`…TH-…-horizontal`, 1194 × 834)
- Android tablet (`…T2-…-android`, 834 × 1194, with the Android tab bar and gesture handle of `S01T2`)

The layouts are the approved ones:

- Sueldos with the chosen person's Pagar sueldo beside it (`D31T`), used for `D31pT` and `D32qT`.
- Pagar sueldo with its lines beside it (`D35T`), used for `D35qT`.
- Mis pagos in the 560 px column (`M01dT`).
- Notificaciones stretched (`F06T`).

**Admin web**, only where the screens already exist (laptop 1440 and its `-cel` 390 twin):

| Board | Starts from |
| --- | --- |
| `RW-personal-periodo` | `RW-personal-instructora` |
| `RW-sueldos-por-periodo`, plus `RW-sueldos-por-periodo-cel` and `RW-sueldos-por-periodo-nutricionista-cel` | `RW-sueldos-personal-nutricionista` and `RW-sueldos-personal-cel` |
| `RW-sueldos-periodo-falta-asistencia` | `RW-sueldos-listos` |

## Sample (jueves 17 dic 2026, 09:41)

A class pays Bs 65 and an evaluation pays Bs 50. Weeks run from lunes to domingo.

**Mónica Vargas**, instructora, Diario:
- mié 16 dic: Bs 130 (2 clases), por pagar.
- jue 17 dic: in progress, Bs 65, «desde el 18 dic».
- mar 15 dic: paid on 16 dic.

**Daniela Ortiz**, instructora, Semanal since 1 dic (she was monthly before):
- Semana 7–13 dic: Bs 650, por pagar.
- Semana 14–20 dic: in progress, Bs 390, «desde el 21 dic».
- Her first, partial period, 1–6 dic: Bs 390, paid on lun 7 dic.
- Noviembre: Bs 1.950, paid on mar 1 dic.

**Andrea Suárez**, instructora, Quincenal:
- 1–15 dic: Bs 1.235. It ended, but it is **blocked**: Reformer of mar 15 dic, 19:00 has no saved Attendance.
- 16–31 dic: «desde el 1 ene».
- 16–30 nov: Bs 845, paid on 1 dic.

**Gabriela Rojas**, nutricionista:
- «Asistió» on lun 14 (Isabel Arce), mar 15 (Lucía Fernández) and mié 16 dic (Valeria Quiroga): Bs 150, por pagar now.
- Not paid: Sofía Guzmán («Faltó», mar 15 dic) and Mariana Peña (unmarked, mié 16 dic).

**Monthly staff stay as they are:**
- Lorena Choque (asistente): Diciembre, «desde el 1 ene».
- Ana Méndez (coordinadora): «desde el 8 ene» (Coordinator +7 days).

## What each board shows

- **Sueldos (`E-D31p`, `D31pT`, `RW-sueldos-por-periodo`).**
  - Every row names its period in the place where it used to say the month or role: «Miércoles 16 dic», «Semana 7–13 dic», «1–15 dic», «Diciembre», and «3 evaluaciones con asistencia» for the Nutritionist.
  - «Por pagar» holds only closed periods that can be paid. On phone the summary is «Por pagar · 3 · Bs 930» (130 + 650 + 150).
  - «Más adelante» shows «· desde el {day after the end}» with the clock icon.
  - The blocked quincena shows «1–15 dic · falta 1 asistencia» with the info icon instead of the clock.
  - The red attendance banner of `E-D31` is not used: the blocked row carries the reason.
  - On the web, the three summary cards and the list rows add the period («Instructora · Semana 7–13 dic · Bs 650 · 10 clases»), and the blocked row's tag reads «Falta 1 asistencia».
- **Pagar sueldo (`E-D32p`, `E-D32r`, `E-D32q`).**
  - The eyebrow names the period: «Instructora · semana 7–13 dic», «Instructora · miércoles 16 dic», «Nutricionista · evaluaciones».
  - The reason line reads «10 clases × Bs 65» or «3 evaluaciones × Bs 50».
  - The lines row reads «Clases · 10 dictadas» or «Evaluaciones · 3 con asistencia».
- **Detalle (`E-D35q`, `D35qT`).**
  - Only the evaluations marked «Asistió» are listed.
  - One neutral info line names what is not paid: «No se pagan: Sofía Guzmán (faltó, mar 15 dic) y Mariana Peña (sin marcar, mié 16 dic).»
  - On the web panel the line reads «Calculado: 3 evaluaciones con «Asistió» × Bs 50. «Faltó» y sin marcar no se pagan. Puedes cambiarlo.»
- **Mis pagos.** The main card names the current period:
  - «Tu pago de hoy», «Tu pago de esta semana», «Tu pago del 1 al 15 dic», and «Por cobrar» for the Nutritionist.
  - The history has one row per period with «En curso», «En revisión» or «Pagado el …».
  - The Nutritionist keeps the `E-M01f` line «1 evaluación sin marcar · no se paga todavía ›».
- **Blocked quincena (`E-M01q`, `M01qT`, `RW-sueldos-periodo-falta-asistencia`): Option A (337h).**
  - One neutral line: «Falta guardar la asistencia de Reformer del mar 15 dic, 19:00. Tu quincena se revisa cuando la guardes.»
  - In the staff app, one outlined «Guardar asistencia» button that opens the attendance screen (`E-I14b`).
  - On the web, the card has no «Aprobar» button. It shows the neutral line «… se aprueba cuando se guarde.», the same way Paula's bonus waits in `RW-sueldos-listos`.
  - No disabled button anywhere.
- **Notificaciones.** Reminders follow each person's period:
  - The Trainer (`E-F06p`): «Falta guardar la asistencia de Reformer del mar 15 dic, 19:00: sin ella tu quincena del 1 al 15 dic no se puede revisar.» Her payment notice reads «Te pagamos Bs 845 por tu quincena del 16 al 30 nov.»
  - The Administrator (`E-F07p`): «Sueldos por pagar · Bs 930 — Mónica, Daniela y Gabriela ya se pueden pagar», plus the blocked «Andrea Suárez · 1–15 dic — Sueldo sin revisar · falta 1 asistencia».
- **Choosing the period (`RW-personal-periodo`).**
  - «Editar miembro» gains a «Período de pago» section between «Rol y sucursales» and «Código de invitación».
  - The chips «Diario · Semanal · Quincenal · Mensual» use the same style as the Rol chips.
  - Help lines:
    - «Hoy cobra por semana. Quincenal empieza el vie 1 ene; del lun 21 al jue 31 dic se le paga como un período corto.»
    - «Diario, semanal (lunes a domingo), quincenal (1–15 y 16–fin de mes) o mensual. Las instructoras nuevas empiezan en mensual.»
  - The staff app has no screen to edit another staff member, so the choice lives only on the web (owner question 4).

## Data change AFT-027 needs (doc only, no migration yet)

1. **Per-Trainer period with history.** Add `StaffPayPeriod (staffMemberId, period ∈ DAILY | WEEKLY | SEMIMONTHLY | MONTHLY, effectiveFrom date)`, the same pattern as `StaffSalary.effectiveFrom`.
   - The period in force on a day is the latest row with `effectiveFrom ≤ day`.
   - A new Trainer gets a `MONTHLY` row on creation.
   - Changing the period inserts a row whose `effectiveFrom` is the start of the next period under the current one. It never rewrites the period in progress.
2. **Statements.** `PayStatement` already stores `periodStart`/`periodEnd` for any range (ADR-0109, BKO-009), and live statements cannot overlap.
   - Statement generation walks the Trainer's periods. Periods are daily, Mon–Sun, 1–15/16–end, or calendar month.
   - `approvableOn = periodEnd` (the day after the last day). The Coordinator keeps her +7 days.
   - A switch can leave a partial first period (Daniela's 1–6 dic), which is closed as its own statement.
   - `month` stays filled for released apps (the month of `periodStart`).
3. **Attendance block.** It is unchanged: a statement whose classes lack saved Attendance is not approvable. It now applies to every period length.
4. **Nutritionist.** For the `PER_EVALUATION` kind, each Evaluation marked «Asistió» becomes a payable line at once.
   - Lines accumulate into one open statement until it is paid. Paying closes it at that moment, so the period runs from the first unpaid line to the payment date.
   - «Faltó» and unmarked Evaluations create no line. This replaces the 2026-11-28 rule in `salary-format.ts`.
5. **Reminders (`salary-reminders.ts`).**
   - `salaries_due` runs daily at 09:00 for statements whose `approvableOn` is today. It is grouped in one notification per Administrator: «Sueldos por pagar · Bs {total}».
   - `salary_ready` uses the period label instead of «{mes}».
   - New: a reminder to the Trainer at 09:00 on the day her period becomes approvable while it is still blocked by attendance.
   - `salary-notices.ts` names the period: «Te pagamos Bs … por tu {período}».
6. **Labels.** One formatter returns the period label used everywhere:
   - «Miércoles 16 dic»
   - «Semana 7–13 dic»
   - «1–15 dic»
   - «Diciembre»
   - «3 evaluaciones»

## Owner questions, in priority order

1. **«Faltó» is no longer paid.** This reverses the 2026-11-28 decision. Confirm, and confirm that the change also applies to evaluations already done in December.
2. **The change itself.** It applies from the next period. When the new period's boundary falls mid-period, is the leftover paid as a short period of its own (Daniela's «1–6 dic»), or added to the first new period?
3. **Weeks run lunes to domingo.** The brief's examples («Martes 16 dic», «Semana 15–21 dic») do not match the 2026 calendar. The boards use the real dates (mié 16 dic; semana 14–20 dic).
4. **Where the Administrator picks the period.** Is it only on the web Personal profile, which is where it is drawn, or should the staff app also get a screen to edit staff?
5. **Default for new Trainers.** The boards use Mensual.
6. **Nutritionist.** Is each payment whatever has accumulated with «Asistió» when the Administrator pays (drawn), or one payment per evaluation?
7. **Coordinator and Assistant.** Do they stay monthly only (drawn), or can they also get a period?
8. **Diario.** Does each day need its own payment and receipt? That is up to 26 transfers a month per Trainer.

## Checks

- **Independent audit (2026-12-17).**
  - Blocking issues fixed: the web Sueldos totals now match their rows (Por pagar Bs 930, Ya pagado Bs 915 for December's periods, Más adelante Bs 5.015). The daily Trainer is Mónica Vargas, so the web's Assistant Camila Rojas stays as she is. Paula's coordinator pay is unchanged.
  - Minor issues fixed:
    - The Administrator's tablet tab bar matches the exported «Inicio».
    - The partial period after a switch is spelled out on Personal.
    - The Nutritionist's history has no gap (1–12 dic).
    - Her card says «falta pagarte».
  - Verified correct: all totals, weekdays and «desde el …» dates. Nothing pays «Faltó» or unmarked evaluations. The blocked state is Option A everywhere, and no new underlined link or disabled button was added.
- **`rediseno.cjs`.** Every finding also appears on the approved board each one starts from. None is new:
  - The disabled «Adjunta el comprobante» of `E-D32`/`D31T`.
  - On the web phone twins: the web tab bar, and «Aprobar» beside the top button of `RW-sueldos-listos-cel`.
  - The 21 px «Ver» on the receipt row.
  - The web sidebar's 40 px rows and «Todo el estudio» at 3.8:1.
- **Tablet panels.** As in the exported `D31T`, the white Pagar sueldo panel keeps «Ver QR» only in the thumbnail's label for screen readers. The kit's white label was invisible there (1:1 contrast) and is removed.
- **Frames.** Every board fits its frame; no board overflows.

## Left as they are (from the approved boards, for a later follow-up)

- `E-D32` disables «Adjunta el comprobante» at 40% and underlines «Cambiar». Both go against 337h and 337d.
- The staff app has Ana Méndez as Coordinator, while the web has Paula Rivas as Coordinator and Ana as Administrator.
- `RW-personal-instructora` says «7 miembros activos» but shows 6.
