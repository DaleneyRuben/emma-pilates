import type {
  PayStatementLineDto,
  StaffPayDto,
  StaffPayRowDto,
} from "@pilates/api-contracts";
import { staffPay, staffPayRow } from "./staff-pay-fixtures";

// AFT-027 (follow-ups 339, 339a and 339b, RW-sueldos-por-periodo): the
// boards' jueves 17 dic 2026, each Trainer by her own period and each
// Evaluation of the Nutritionist on its own statement.

const line = (
  kind: PayStatementLineDto["kind"],
  amountCentavos: number,
  detail: string,
): PayStatementLineDto => ({ kind, detail, amountCentavos });

const classes = (count: number, day: string) =>
  Array.from({ length: count }, () =>
    line("class", 6_500, `${day} · 10:45 · Achumani · Reformer · 2 clientas`),
  );

const period = (
  periodStart: string,
  periodEnd: string,
  periodLabel: string,
  approvableOn = periodEnd,
) => ({
  month: `${periodStart.slice(0, 7)}-01`,
  periodStart,
  periodEnd,
  periodLabel,
  approvableOn,
});

export const danielaWeek = staffPayRow(
  "daniela",
  "Daniela Ortiz",
  "trainer",
  classes(10, "mar 8 dic"),
  {},
  period("2026-12-07", "2026-12-14", "Semana 7–13 dic"),
);

export const andreaQuincena = staffPayRow(
  "andrea",
  "Andrea Suárez",
  "trainer",
  [
    ...classes(19, "lun 7 dic"),
    line(
      "attendance_pending",
      0,
      "mar 15 dic · 19:00 · Achumani · Reformer · Falta tomar asistencia",
    ),
  ],
  { standing: "later" },
  {
    ...period("2026-12-01", "2026-12-16", "1–15 dic"),
    classesWithoutAttendance: 1,
  },
);

const evaluation = (id: string, client: string, mark = "") =>
  staffPayRow(
    `gabriela-${id}`,
    "Gabriela Rojas",
    "nutritionist",
    [line("evaluation", 5_000, `mié 16 dic · ${client}${mark}`)],
    { payoutQr: "flagged" },
    {
      ...period("2026-12-16", "2026-12-17", `Evaluación · ${client}`),
      staffMemberId: "staff-gabriela",
      evaluationId: `evaluation-${id}`,
    },
  );

export const valeriaEvaluation = evaluation("valeria", "Valeria Quiroga");
export const marianaEvaluation = evaluation(
  "mariana",
  "Mariana Peña",
  " · sin marcar",
);

export const monicaDay = staffPayRow(
  "monica",
  "Mónica Vargas",
  "trainer",
  classes(2, "mié 16 dic"),
  { payoutQr: "none" },
  period("2026-12-16", "2026-12-17", "Miércoles 16 dic"),
);

export const paulaDecember = staffPayRow(
  "paula",
  "Paula Rivas",
  "coordinator",
  [
    line("base", 350_000, "Base"),
    ...Array.from({ length: 4 }, (_, index) =>
      line("new_client", 5_000, `Clienta ${index + 1}`),
    ),
    line("new_client", 8_000, "Clienta 5"),
  ],
  { standing: "later" },
  period("2026-12-01", "2027-01-01", "Diciembre", "2027-01-08"),
);

const paid = (row: StaffPayRowDto, paidOn: string): StaffPayRowDto => ({
  ...row,
  standing: "paid",
  paidOn,
  paidAmountCentavos: row.statement.totalCentavos,
  hasReceipt: true,
  statement: {
    ...row.statement,
    id: `${row.statement.id}-paid`,
    state: "approved",
    salaryPaymentId: `pay-${row.statement.id}`,
  },
});

export const monicaPaid = paid(
  staffPayRow(
    "monica",
    "Mónica Vargas",
    "trainer",
    classes(2, "mar 15 dic"),
    {},
    period("2026-12-15", "2026-12-16", "Martes 15 dic"),
  ),
  "2026-12-16",
);

export const danielaShortPaid = paid(
  staffPayRow(
    "daniela",
    "Daniela Ortiz",
    "trainer",
    classes(6, "mié 2 dic"),
    {},
    period("2026-12-01", "2026-12-07", "1–6 dic"),
  ),
  "2026-12-07",
);

export const gabrielaPaid = paid(
  evaluation("lucia", "Lucía Fernández"),
  "2026-12-15",
);

export const december = (): StaffPayDto => ({
  ...staffPay([
    danielaWeek,
    valeriaEvaluation,
    marianaEvaluation,
    monicaDay,
    andreaQuincena,
    paulaDecember,
    monicaPaid,
    danielaShortPaid,
    gabrielaPaid,
  ]),
  month: "2026-12",
});
