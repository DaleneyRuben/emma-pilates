import { boliviaCivilDate } from "@pilates/mobile-core";

import { jsonResponse } from "../../test-support";

export const administrator = {
  id: "staff-2",
  name: "Ana Méndez",
  email: "ana@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};

export const branches = [{ id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" }];

export const today = boliviaCivilDate(new Date());
export const month = today.slice(0, 7);
export const staffPayPath = `/api/v1/administrator/staff-pay?month=${month}`;

type Line = { kind: string; detail: string; amountCentavos: number };

const statement = (id: string, name: string, lines: Line[], approvableOn = `${month}-01`) => ({
  id,
  staffMemberId: `member-${id}`,
  staffMemberName: name,
  month: "2026-11-01",
  periodStart: "2026-11-01",
  periodEnd: "2026-12-01",
  approvableOn,
  state: "draft",
  totalCentavos: lines.reduce((sum, line) => sum + line.amountCentavos, 0),
  salaryPaymentId: null,
  lines,
});

const evaluation = (detail: string): Line => ({
  kind: "evaluation",
  detail,
  amountCentavos: 5_000,
});

/** E-D31's people: four to pay, Paula later, Lucía paid. */
export const sofia = {
  statement: statement("statement-sofia", "Sofía Mercado", [
    ...Array.from({ length: 8 }, (_, index) => evaluation(`mar ${index + 3} nov · Carla Rivas`)),
    evaluation("jue 12 nov · Ana Paz · no vino"),
  ]),
  role: "nutritionist",
  standing: "to_pay",
  paidOn: null as string | null,
  paidAmountCentavos: null as number | null,
  hasReceipt: false,
  payoutQr: "available",
};
export const daniela = {
  ...sofia,
  statement: statement("statement-daniela", "Daniela Ortiz", [
    { kind: "class", detail: "lun 2 nov · 08:00 · Centro · Reformer", amountCentavos: 143_000 },
  ]),
  role: "trainer",
};
export const camila = {
  ...sofia,
  statement: statement("statement-camila", "Camila Torres", [
    { kind: "class", detail: "mar 3 nov · 10:00 · Centro · Reformer", amountCentavos: 104_000 },
  ]),
  role: "trainer",
  payoutQr: "flagged",
};
export const valeria = {
  ...sofia,
  statement: statement("statement-valeria", "Valeria Suárez", [
    { kind: "base", detail: "Sueldo mensual", amountCentavos: 280_000 },
  ]),
  role: "assistant",
};
export const paula = {
  ...sofia,
  statement: statement(
    "statement-paula",
    "Paula Vargas",
    [{ kind: "base", detail: "Base", amountCentavos: 378_000 }],
    "2026-12-08",
  ),
  role: "coordinator",
  standing: "later",
};
export const lucia = {
  ...sofia,
  statement: statement("statement-lucia", "Lucía Rojas", [
    { kind: "class", detail: "lun 2 nov · 08:00 · Centro · Mat", amountCentavos: 97_500 },
  ]),
  role: "trainer",
  standing: "paid",
  paidOn: "2026-11-25",
  paidAmountCentavos: 97_500,
  hasReceipt: true,
};

type Row = typeof sofia;

const total = (rows: Row[]) => ({
  count: rows.length,
  totalCentavos: rows.reduce(
    (sum, row) => sum + (row.paidAmountCentavos ?? row.statement.totalCentavos),
    0,
  ),
});

/** `GET /administrator/staff-pay` over the rows given, in the API's order. */
export function staffPay(rows: Row[]) {
  const by = (standing: string) => rows.filter((row) => row.standing === standing);
  return {
    month,
    toPay: total(by("to_pay")),
    later: total(by("later")),
    paid: total(by("paid")),
    rows: [...by("to_pay"), ...by("later"), ...by("paid")],
  };
}

export const attendanceReviewsPath = "/api/v1/administrator/attendance-reviews";

/** E-D41's reviews: `open` still «En revisión», one already answered. */
export function attendanceReviews(open: number) {
  const review = (index: number, answer: "attended" | null) => ({
    reviewId: `review-${index}`,
    sessionId: `session-${index}`,
    classTypeName: "Reformer",
    branchName: "Centro",
    trainerName: "Daniela Ortiz",
    startsAt: "2026-11-20T12:00:00.000Z",
    attendedClientNames: ["Carla Rivas"],
    openedAt: "2026-11-20T13:00:00.000Z",
    answer,
    decidedAt: answer === null ? null : "2026-11-21T13:00:00.000Z",
  });
  return {
    items: [
      ...Array.from({ length: open }, (_, index) => review(index, null)),
      review(open, "attended"),
    ],
  };
}

export const allRows = [daniela, camila, sofia, valeria, paula, lucia];

/** Everything the Administrator's home reads, each overridable. */
export function homeRoutes(overrides: Record<string, (init?: RequestInit) => Response> = {}) {
  return {
    "/api/v1/staff-members/current": () => jsonResponse(administrator),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse([]),
    "/api/v1/staff/invoices": () => jsonResponse({ items: [] }),
    "/api/v1/branches": () => jsonResponse(branches),
    "/api/v1/administrator/equipment-issues": () =>
      jsonResponse({ items: [], page: 1, pageSize: 100, totalItems: 0 }),
    "/api/v1/cash-closes/today": () =>
      jsonResponse({
        branchId: "branch-centro",
        businessDate: today,
        expectedCentavos: 0,
        cashPaymentCount: 0,
        close: null,
      }),
    [staffPayPath]: () => jsonResponse(staffPay([])),
    [attendanceReviewsPath]: () => jsonResponse(attendanceReviews(0)),
    ...overrides,
  };
}
