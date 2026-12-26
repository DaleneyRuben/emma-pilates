import {
  getGetStaffPayQueryKey,
  getListAdminSalaryPaymentsQueryKey,
} from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import {
  attachSalaryReceipt,
  salaryReceiptHandlers,
} from "../../test/salary-receipt-upload";
import { emma } from "../../test/people-fixtures";
import { payrollStaffHandler } from "../../test/payroll-fixtures";
import { signedInHandlers } from "../../test/session-handlers";

const statement = {
  id: "statement-1",
  staffMemberId: emma.id,
  staffMemberName: "Emma Vargas",
  month: "2026-09-01",
  periodStart: "2026-09-01",
  periodEnd: "2026-10-01",
  approvableOn: "2026-10-01",
  state: "draft",
  totalCentavos: 29_700,
  salaryPaymentId: null,
  lines: [
    {
      kind: "class",
      detail: "lun 7 sep · 10:45 · Centro · Reformer · 1 alumna",
      amountCentavos: 29_700,
    },
  ],
};

const statementsPath = "/api/v1/administrator/pay-statements";

describe("Sueldos por aprobar: what an approval answers", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), payrollStaffHandler());
  });

  // BE-GAPS, BE-NUTRI-PAY: approval waits for attendance, worded per Role.
  it.each([
    [
      "pay_statement_attendance_pending",
      {},
      "Emma tiene clases sin asistencia. Vuelve a calcular cuando la tome.",
    ],
    [
      "pay_statement_attendance_in_review",
      {},
      "Resuelve las asistencias en revisión antes de pagar este sueldo.",
    ],
    [
      "pay_statement_attendance_pending",
      { unmarkedEvaluations: 1 },
      "Emma tiene evaluaciones sin marcar. Vuelve a calcular cuando las marque.",
    ],
  ])(
    "says attendance is still missing (%s, %j)",
    async (code, extra, message) => {
      server.use(
        ...salaryReceiptHandlers(),
        http.get(apiUrl(statementsPath), () =>
          jsonResponse([{ ...statement, ...extra }]),
        ),
        http.post(apiUrl(`${statementsPath}/statement-1/approve`), () =>
          problemResponse(409, code),
        ),
      );
      const { user } = renderAdmin(
        "/dinero/sueldos?month=2026-09&period=range&from=2026-09-01&to=2026-09-30",
      );

      await user.click(
        await screen.findByRole("button", { name: "Aprobar Bs 297" }),
      );
      const confirming = await screen.findByRole("alertdialog");
      await attachSalaryReceipt(user, confirming);
      await user.click(
        within(confirming).getByRole("button", { name: "Aprobar Bs 297" }),
      );
      expect(await screen.findByText(message)).toBeInTheDocument();
    },
  );

  // The notice says it is in Pagados, so what was read there is old.
  it("reads Pagados and Personal again after approving", async () => {
    server.use(
      ...salaryReceiptHandlers(),
      http.get(apiUrl(statementsPath), () => jsonResponse([statement])),
      http.post(apiUrl(`${statementsPath}/statement-1/approve`), () =>
        jsonResponse({ ...statement, state: "approved" }),
      ),
    );
    const { user, queryClient } = renderAdmin(
      "/dinero/sueldos?month=2026-09&period=range&from=2026-09-01&to=2026-09-30",
    );
    const paid = getListAdminSalaryPaymentsQueryKey({ page: 1, pageSize: 20 });
    const personal = getGetStaffPayQueryKey({ month: "2026-09" });
    await user.click(
      await screen.findByRole("button", { name: "Aprobar Bs 297" }),
    );
    queryClient.setQueryData(paid, {});
    queryClient.setQueryData(personal, {});
    const confirming = await screen.findByRole("alertdialog");
    await attachSalaryReceipt(user, confirming);
    await user.click(
      within(confirming).getByRole("button", { name: "Aprobar Bs 297" }),
    );
    expect(await screen.findByText(/Quedó en Pagados/)).toBeVisible();
    await waitFor(() =>
      expect(queryClient.getQueryState(paid)?.isInvalidated).toBe(true),
    );
    expect(queryClient.getQueryState(personal)?.isInvalidated).toBe(true);
  });
});
