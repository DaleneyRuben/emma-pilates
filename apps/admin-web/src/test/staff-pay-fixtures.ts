import type {
  PayStatementLineDto,
  StaffPayDto,
  StaffPayRowDto,
} from "@pilates/api-contracts";

export const staffPayPath = "/api/v1/administrator/staff-pay";
export const payStatementsPath = "/api/v1/administrator/pay-statements";

const line = (
  kind: PayStatementLineDto["kind"],
  amountCentavos: number,
  detail: string,
): PayStatementLineDto => ({ kind, detail, amountCentavos });

const times = (count: number, make: (index: number) => PayStatementLineDto) =>
  Array.from({ length: count }, (_, index) => make(index));

// RW-sueldos-personal: one row per person of November 2026.
export const staffPayRow = (
  id: string,
  name: string,
  role: StaffPayRowDto["role"],
  lines: PayStatementLineDto[],
  extra: Partial<StaffPayRowDto> = {},
  statement: Partial<StaffPayRowDto["statement"]> = {},
): StaffPayRowDto => ({
  statement: {
    id: `statement-${id}`,
    staffMemberId: `staff-${id}`,
    staffMemberName: name,
    month: "2026-11-01",
    periodStart: "2026-11-01",
    periodEnd: "2026-12-01",
    approvableOn: "2026-12-01",
    state: "draft",
    totalCentavos: lines.reduce((sum, one) => sum + one.amountCentavos, 0),
    salaryPaymentId: null,
    lines,
    ...statement,
  },
  role,
  standing: "to_pay",
  paidOn: null,
  paidAmountCentavos: null,
  hasReceipt: false,
  payoutQr: "available",
  ...extra,
});

const classes = (count: number, amountCentavos: number) =>
  times(count, (index) =>
    line("class", amountCentavos, `lun ${index + 2} nov · 10:45 · Centro`),
  );

export const daniela = staffPayRow(
  "daniela",
  "Daniela Ortiz",
  "trainer",
  classes(22, 6_500),
);

export const lucia = staffPayRow(
  "lucia",
  "Lucía Rojas",
  "trainer",
  classes(15, 6_500),
  {
    standing: "paid",
    paidOn: "2026-11-25",
    paidAmountCentavos: 97_500,
    hasReceipt: true,
  },
  { state: "approved", salaryPaymentId: "pay-lucia" },
);

export const camilaTorres = staffPayRow(
  "camila",
  "Camila Torres",
  "trainer",
  classes(16, 6_500),
  { payoutQr: "flagged" },
);

const evaluationDetails = [
  "mar 3 nov · Carla Rivas",
  "jue 5 nov · Mariana Paz · no vino",
  "lun 9 nov · Andrea Gómez",
  "mié 11 nov · Laura Paz",
  "vie 13 nov · Nora Pay",
  "lun 16 nov · Elena Ríos",
  "mié 18 nov · Rosa Vaca",
  "vie 20 nov · Ana Soto",
  "lun 23 nov · Inés Gil",
];

export const sofiaMercado = staffPayRow(
  "sofia",
  "Sofía Mercado",
  "nutritionist",
  evaluationDetails.map((detail) => line("evaluation", 5_000, detail)),
);

export const valeria = staffPayRow(
  "valeria",
  "Valeria Suárez",
  "assistant",
  [line("base", 280_000, "Sueldo mensual")],
  { payoutQr: "none" },
);

export const paula = staffPayRow(
  "paula",
  "Paula Vargas",
  "coordinator",
  [
    line("base", 350_000, "Base"),
    ...times(4, (index) => line("new_client", 5_000, `Clienta ${index + 1}`)),
    ...times(2, (index) => line("new_client", 8_000, `Clienta ${index + 5}`)),
    line("bonus", 40_000, "Meta de renovaciones"),
  ],
  { standing: "later" },
  { approvableOn: "2026-12-08" },
);

const total = (rows: StaffPayRowDto[], paid = false) => ({
  count: rows.length,
  totalCentavos: rows.reduce(
    (sum, row) =>
      sum +
      (paid
        ? (row.paidAmountCentavos ?? row.statement.totalCentavos)
        : row.statement.totalCentavos),
    0,
  ),
});

export const staffPay = (rows: StaffPayRowDto[]): StaffPayDto => ({
  month: "2026-11",
  toPay: total(rows.filter((row) => row.standing === "to_pay")),
  later: total(rows.filter((row) => row.standing === "later")),
  paid: total(
    rows.filter((row) => row.standing === "paid"),
    true,
  ),
  rows,
  withoutAmount: [],
});

export const november = () =>
  staffPay([daniela, camilaTorres, sofiaMercado, valeria, paula, lucia]);
