# Follow-up 339a: flexible pay periods with the owner's answers

Written 2026-12-17 for the canvas «Follow-up 339 · Períodos de pago flexibles (equipo)». It updates that canvas's boards in place and adds two web boards. From here on, read this follow-up over [339](./339-flexible-pay-periods.md) wherever they differ. Nothing is exported to `design/` until the owner approves.

## The owner's answers (2026-12-17)

| # | Question in 339 | Answer | What changes |
| --- | --- | --- | --- |
| 1 | Is «Faltó» no longer paid? | «eso está mal, vamos a pagarle haya asistido o no» | **The 2026-11-28 rule stands.** Every Evaluation is paid: «Asistió», «Faltó» or unmarked. The «only Asistió» rule of 339 is dropped. |
| 2 | Leftover days at a period change | «Pagar aparte» | As drawn: they are paid as a short period of their own (Daniela's «1–6 dic»), then the new periods start. |
| 3 | Week start | «Lunes a domingo» | As drawn, with the real 2026 dates (semana 14–20 dic). |
| 4 | Where the period is chosen | «Solo en la web» | As drawn. No staff-app screen. |
| 5 | Default for new Trainers | «debería poder definir cuál será el periodo de pago cuando la instructora sea creada o después; mientras tanto, por defecto por mes» | **New:** «Nuevo miembro» gets a «Período de pago» field, preselected on Mensual. It can be changed later on the profile. |
| 6 | Nutritionist: accumulated or per evaluation | «Por evaluación» | **Changed:** one payment and one receipt per Evaluation, payable as soon as it is done. There is no batch. |
| 7 | Coordinator and Assistant | «Solo por mes» | As drawn: monthly only, with no period choice. |
| 8 | Diario | «Un pago por día» | As drawn: one payment and one receipt per day she taught. |

## Sample, corrected (jueves 17 dic 2026, 09:41)

- **Mónica, Daniela and Andrea are unchanged from 339.**
- **Gabriela Rojas** (nutricionista). Each Evaluation is its own payment of Bs 50.
  - **Por pagar:** mié 16 dic Valeria Quiroga («Asistió») and mié 16 dic Mariana Peña (unmarked).
  - **Already paid in December, one by one:** four evaluations from 7–12 dic, lun 14 Isabel Arce, mar 15 Lucía Fernández and mar 15 Sofía Guzmán («Faltó»). That is 7 × Bs 50 = Bs 350.
  - **November** (monthly, before the change): Bs 700, paid on jue 3 dic.
- **Totals.**
  - Por pagar: 4 items, Bs 880 (130 + 650 + 50 + 50).
  - Web «Ya pagado» for December: Bs 1.065 (Mónica 325 + Daniela 390 + Gabriela 350).
  - «Más adelante»: Bs 5.015, unchanged.
- **Monthly staff use the web's people**, so the staff app and the web agree:
  - Camila Rojas (asistente): Diciembre, «desde el 1 ene».
  - Paula Rivas (coordinadora): Bs 3.780, «desde el 8 ene».

## Boards that change

- **`E-D31p` Sueldos, its tablet twins `D31pT`, and `F07p` / `F07pT`.**
  - Por pagar reads «Por pagar · 4 · Bs 880».
  - Gabriela has one row per Evaluation: «Evaluación · Valeria Quiroga» and «Evaluación · Mariana Peña», Bs 50 each.
  - Her paid row reads «Evaluación · pagado el 15 dic · Bs 50».
  - «Más adelante» lists Camila Rojas and Paula Rivas.
  - The Administrator's notice reads «Sueldos por pagar · Bs 880».
- **`E-D32q` Pagar sueldo, nutricionista, and `D32qT`.** It pays one Evaluation.
  - Eyebrow: «Evaluación del mié 16 dic». Amount: Bs 50, «1 evaluación × Bs 50». (The web panel keeps its role line, «Nutricionista · evaluación del mié 16 dic».)
  - Lines row: «Evaluación · Mariana Peña · sin marcar», linking to `E-D35q`.
  - On tablet, Mariana's row is the selected one.
- **`E-D35q` Detalle and `D35qT`.**
  - The title is «Evaluación», with one line: «mié 16 dic · Mariana Peña · sin marcar · Bs 50». The «· sin marcar» follows the «· faltó» of `E-D35`.
  - A neutral line reads «Cada evaluación se paga por separado, apenas se hace: con «Asistió», «Faltó» o sin marcar.»
  - The «No se pagan: …» line is gone.
- **`E-M03p` Mis pagos, nutricionista, and `M03pT`.**
  - The card reads «Por cobrar · Bs 100 · 2 evaluaciones · cada una se paga aparte».
  - The history has one row per Evaluation, with the patient's name and «por cobrar» or «pagado el …»: Valeria and Mariana por cobrar; Sofía, Lucía and Isabel paid; then «7–12 dic · 4 evaluaciones · cada una pagada aparte · Bs 200».
  - «Noviembre 2026 · Bs 700» is labelled «Por mes, antes del cambio». It was paid as a month before per-evaluation pay started.
  - The `E-M01f` line «… sin marcar · no se pagan todavía» is removed, because unmarked Evaluations are paid.
- **`RW-sueldos-por-periodo` and its two `-cel` twins.**
  - The cards read Por pagar Bs 880 and Ya pagado Bs 1.065.
  - Gabriela has one row per Evaluation: «Nutricionista · Bs 50 · Evaluación de Valeria Quiroga, mié 16 dic», and the same for Mariana Peña. Each opens its own payment; Mariana's is the open one.
  - Paula's row reads «Coordinadora · Diciembre · Bs 3.780 · Base Bs 3.500 y 5 clientas nuevas; el bono se calcula el 8 ene».
  - The payment panel pays one Evaluation: «Nutricionista · evaluación del mié 16 dic», «1 evaluación × Bs 50», and one row «Mariana Peña · sin marcar · mié 16 dic».
  - The «Ver las … evaluaciones» link is gone.
  - Its help line: «Calculado: 1 evaluación × Bs 50. Se paga con «Asistió», «Faltó» o sin marcar. Puedes cambiarlo.» Its button: «Pagar Bs 50».
- **`RW-personal-periodo` and its `-cel` twin.** The second help line reads «… o mensual. Se elige al crearla y empieza en mensual si no se cambia.»
- **New: `RW-personal-nuevo-periodo` and `RW-personal-nuevo-periodo-cel`.** They start from `RW-personal-nuevo`.
  - Rol has «Instructora» selected.
  - After «Sucursales asignadas», in the same order as «Editar miembro», a «Período de pago» group with the same chips: «Diario · Semanal · Quincenal · Mensual», with **Mensual** selected.
  - Help line: «Solo para instructoras. Diario, semanal (lunes a domingo), quincenal (1–15 y 16–fin de mes) o mensual. Puedes cambiarlo después en su perfil.»
  - The group shows only while the role is Instructora. The Coordinator and the Assistant are monthly, and the Nutritionist is paid per evaluation.

## New: «Lo que ganaste por mes» (owner, 2026-12-17)

The owner's words: «la instructora debería poder ver cuánto ganó por mes; eso deberían poder verlo la coordinadora, que gana bonos, y también la instructora».

**Entry.** Mis pagos gets a row «Lo que ganaste por mes», with the chart icon, above «Mi QR de cobro»:
- for the Trainer (`E-M01p`), on every pay period;
- for the Coordinator (`E-M02p`, new: `E-M02` with Paula's months);
- for the Nutritionist (`E-M03p`).

**The screen** (`E-M10*`) is built from the approved `E-M06e`:
- back to «Mis pagos», the eyebrow «Lo que ganaste» and the month as the title;
- the total card: «Total del mes · Bs … », with «Bs … pagado · Bs … por cobrar» under it;
- a list of how the month is made up;
- «Meses anteriores», one row per month with its total and «Todo pagado · el …». Each row opens that month the same way.

| Board | Who | What it shows |
| --- | --- | --- |
| `E-M10p` | Daniela, semanal | Diciembre Bs 1.430: «Bs 390 pagado · Bs 1.040 por cobrar». «Tus pagos del mes» lists 1–6 dic (Bs 390, pagado el lun 7 dic), Semana 7–13 dic (Bs 650, en revisión) and Semana 14–20 dic (Bs 390 so far, en curso). Earlier months: Noviembre Bs 1.950, Octubre Bs 2.340, Septiembre Bs 2.210, all paid. |
| `E-M10q` | Daniela | An earlier month, Noviembre: Bs 1.950, «Todo pagado», from one monthly payment. |
| `E-M10c` | Paula, coordinadora | «Total del mes hasta hoy» Bs 3.780, «Por cobrar desde el 8 ene, más el bono · nada pagado todavía». «Cómo se compone»: Base Bs 3.500; Clientas nuevas «4 × Bs 50 · 1 × Bs 80» Bs 280; Bono de renovación «Se calcula el 8 ene» with «Por calcular» in place of an amount. Earlier months show base and bonuses in their line: «Base Bs 3.500 · bonos Bs 480 · pagado el mar 8 dic» and «Base Bs 3.500 · sin bonos · pagado el lun 9 nov». They open their liquidación (`E-M06e`). |
| `E-M10n` | Gabriela, nutricionista | Yes, the Nutritionist gets it too, as the per-evaluation payments totalled by month. Diciembre Bs 450, «Bs 350 pagado · Bs 100 por cobrar», with rows Pagadas «7 evaluaciones × Bs 50» and Por cobrar «2 evaluaciones × Bs 50». Earlier: Noviembre Bs 700. |

Each board has its three tablet twins. The whole screen sits in the 560 px column, header included. Each role keeps its own tab bar.

**Rules for Implementación:**
- A month counts what was earned in it: classes taught, or evaluations done, on its dates.
- A weekly period that crosses months (for example 28 dic – 3 ene) is split by class date between the two months. Each month says what part of it is paid.
- «Pagado» is the amount of that month's work whose statements are paid. «Por cobrar» is the rest, including a period still in progress.
- The Coordinator's bonuses come from her liquidación concepts. A bonus decided after the month closes shows «Por calcular» and «Se calcula el …» until it is set, and the total says «hasta hoy».
- The Assistant (monthly, fixed salary) gets the same entry. Her month is a single line, so no board is drawn for her.

## «Left as they are» in 339, now fixed on these boards

- **`E-D32` button.** The off «Adjunta el comprobante» (40%, `aria-disabled`) is now an enabled solid «Adjuntar comprobante» that opens the receipt step (`E-D33`). This affects `E-D32p`, `E-D32r`, `E-D32q` and the tablet panels.
- **`E-D32` «Cambiar».** It loses its underline and keeps its row link (337d).
- **Coordinator and Assistant names.** The staff-app boards now match the web: Paula Rivas is the Coordinator and Camila Rojas the Assistant.
- **Member count.** «7 miembros activos» becomes «6 miembros activos» on the Personal boards: there are six «Activa» rows.
- **Clipped web boards.** The fixed-height roots of `RW-personal-periodo` (laptop and `-cel`) and `RW-sueldos-por-periodo-cel` were shorter than their content and cut it off. They now fit it: 1742, 1592 and 1415 px.

## Data change AFT-027 needs, corrected

These replace items 1 and 4 of 339's data section. The rest stands.

- **New Trainer.** The create-staff request takes an optional `payPeriod` for the Instructora role. Without it, she gets a `MONTHLY` row (`effectiveFrom` = creation date).
- **Nutritionist.** Each Evaluation creates one payable statement of its own at once, whatever its attendance mark: `periodStart = periodEnd = the evaluation's date`, payable immediately, with one receipt.
  - Keep the 2026-11-28 rule in `salary-format.ts`.
  - `salaries_due` and the Administrator's grouped reminder include these statements.
- **Coordinator and Assistant.** They stay `MONTHLY`. The API rejects any other period for these roles.
- **Monthly earnings (new read model).** `GET /me/earnings?month=YYYY-MM` returns the month's total, paid and pending amounts, and its lines:
  - periods clipped to the month, for Trainers;
  - concepts, for the Coordinator: base, new clients, bonuses;
  - evaluation counts, for the Nutritionist.
  - `GET /me/earnings/months` returns the earlier months with their totals and paid state.
  - Both are computed from `PayStatement` lines by date. Nothing new is stored.

## Checks

- **First independent audit (2026-12-17).** No copy from the old rule was left.
  - Blocking issues fixed:
    - The web showed Gabriela as one row for two payments.
    - Her paid December evaluations did not add up across boards.
  - Minor issues fixed:
    - Paula's bonus wording on the web.
    - Paula's QR status: the clean row from `E-M01`.
    - The order of «Período de pago» in Nuevo miembro.
    - Daniela's caption: «semanal desde el lun 7 dic».
    - The November batch of the Nutritionist is labelled «antes del cambio».
  - Left for export: the tablet files of `D35qT` keep the slug `detalle-evaluaciones-con-asistencia` on the canvas. They are exported as `…-detalle-evaluacion`.
  - The «Quincenal» chip on `RW-personal-periodo` shows the edit being made before «Guardar». The help line says when it starts.
- **`rediseno.cjs`.**
  - The staff phone boards have no findings.
  - The coordinator boards (`E-M02p`, `E-M10c` and twins) get «barra de pestañas fuera del sistema», as the approved `E-M02` and `E-M06e` do.
  - The web findings also appear on the approved boards they start from: the sidebar's 40 px rows, «Todo el estudio» at 3.8:1, the web tab bar on `-cel`, the 21 px «Ver», and «Aprobar» beside the top button of `RW-sueldos-listos-cel`.
  - The `D32qT` eyebrow failed contrast (4.38:1) at its longer length. It is now shorter.
- **Second independent audit (the monthly earnings view and the fixes).** The first audit's fixes all hold, and every total and weekday checks out.
  - Blocking issue fixed: the coordinator's tablet tab bar now matches the approved `E-K06T`, with Inicio first. The kit's set started with Clientas.
  - Minor issues fixed:
    - The bonus reads «Por calcular» instead of Bs 0.
    - Paula's October reads «Base Bs 3.500 · sin bonos».
    - `E-D31p` «Pagado» shows both evaluations paid on 15 dic.
    - The coordinator's «6» badge is gone from the trainer and nutritionist earnings boards.
    - `E-M10q` no longer wraps.
  - Pre-existing, kept: on the Mis pagos tablets the «Mis pagos» title sits outside the 560 column, as in the approved `M01dT`.
- **Open for the owner.** The web card «Se paga más adelante» (Bs 5.015) counts Andrea and Paula. The phone's «Más adelante» list also shows the periods still running (Mónica's day, Daniela's and Andrea's current periods, Camila's month). Should the web card count the running periods too?
