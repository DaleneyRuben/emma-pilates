import { act, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { boliviaToday, formatCivilDate } from "../../../lib/bolivia-time";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../../test/msw";
import { payrollStaffHandler } from "../../../test/payroll-fixtures";
import { renderAdmin } from "../../../test/render-admin";
import {
  attachSalaryReceipt,
  salaryReceiptHandlers,
} from "../../../test/salary-receipt-upload";
import { signedInHandlers } from "../../../test/session-handlers";
import {
  daniela,
  november,
  payStatementsPath,
  sofiaMercado,
  staffPay,
  staffPayPath,
  valeria,
} from "../../../test/staff-pay-fixtures";
import { uploadedAssetId } from "../../../test/upload-fixtures";
import { staffPayKeyPrefix } from "./staff-pay-queries";

const qrHandler = (staffMemberId: string) =>
  http.get(
    apiUrl(`/api/v1/administrator/staff-members/${staffMemberId}/payout-qr`),
    () =>
      jsonResponse({
        payoutQr: {
          id: `qr-${staffMemberId}`,
          uploadedAt: "2026-11-20T15:00:00.000Z",
          problem: null,
          validUntil: "2026-11-20",
          standing: "valid",
          imageUrl: `/api/v1/administrator/payout-qrs/qr-${staffMemberId}/image`,
        },
      }),
  );

const openPanel = async (name: string) => {
  const rendered = renderAdmin("/dinero/sueldos?month=2026-11");
  await rendered.user.click(
    await screen.findByRole("button", { name: `Pagar a ${name}` }),
  );
  const panel = await screen.findByRole("region", { name: `Pagar a ${name}` });
  return { ...rendered, panel };
};

// Owner, 2026-11-28 (RW-sueldos-personal-nutricionista): one panel pays
// any Role: what she is owed, her QR, the amount and day, and the receipt.
describe("Sueldos › Personal › Pagar", () => {
  useMockServer();
  const paid: unknown[] = [];
  beforeEach(() => {
    paid.length = 0;
    server.use(...signedInHandlers());
    server.use(
      payrollStaffHandler(),
      ...salaryReceiptHandlers(),
      http.get(apiUrl(staffPayPath), () =>
        jsonResponse(
          paid.length === 0
            ? november()
            : staffPay([
                {
                  ...sofiaMercado,
                  statement: {
                    ...sofiaMercado.statement,
                    state: "approved",
                    salaryPaymentId: "pay-sofia",
                  },
                  standing: "paid",
                  paidOn: boliviaToday(),
                  paidAmountCentavos: 40_000,
                  hasReceipt: true,
                },
              ]),
        ),
      ),
      http.post(
        apiUrl(`${payStatementsPath}/${sofiaMercado.statement.id}/approve`),
        async ({ request }) => {
          paid.push(await request.json());
          return jsonResponse({
            ...sofiaMercado.statement,
            state: "approved",
            salaryPaymentId: "pay-sofia",
          });
        },
      ),
    );
    // After the signed-in defaults, which answer «no QR» for everyone.
    server.use(
      qrHandler(sofiaMercado.statement.staffMemberId),
      qrHandler(valeria.statement.staffMemberId),
    );
  });

  it("shows what the Nutritionist is owed, her evaluations and her QR", async () => {
    const { panel, user } = await openPanel("Sofía Mercado");

    expect(
      within(panel).getByText("Nutricionista · noviembre de 2026"),
    ).toBeInTheDocument();
    const owed = within(panel).getByRole("region", {
      name: "Lo que se le debe",
    });
    expect(within(owed).getByText("Bs 450")).toBeInTheDocument();
    expect(
      within(owed).getByText("9 evaluaciones × Bs 50 (1 faltó)"),
    ).toBeInTheDocument();
    expect(
      within(owed).getByText("Mariana Paz · faltó").closest("li"),
    ).toHaveTextContent("Mariana Paz · faltójue 5 nov");
    expect(within(owed).queryByText(/Inés Gil/)).not.toBeInTheDocument();
    await user.click(
      within(owed).getByRole("button", { name: "Ver las 9 evaluaciones" }),
    );
    expect(within(owed).getByText("Inés Gil").nextSibling).toHaveTextContent(
      "lun 23 nov",
    );

    expect(
      await within(panel).findByRole("img", {
        name: "QR de cobro de Sofía Mercado",
      }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", {
        name: "Avisar que el QR tiene un problema",
      }),
    ).toBeInTheDocument();

    expect(within(panel).getByLabelText("Monto")).toHaveValue("450,00");
    expect(within(panel).getByLabelText("Fecha")).toHaveValue(
      formatCivilDate(boliviaToday()),
    );
    expect(
      within(panel).getByText(
        "Calculado: 9 evaluaciones × Bs 50. Puedes cambiarlo.",
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Pagar Bs 450" }),
    ).toBeDisabled();
    expect(
      within(panel).getByText("Sofía recibe un aviso y lo ve en Mis pagos."),
    ).toBeInTheDocument();
  });

  it("pays the amount typed with the receipt and says so", async () => {
    const { panel, user } = await openPanel("Sofía Mercado");

    await attachSalaryReceipt(user, panel);
    // 3-A6-16: only the foot says where it is seen, not the receipt too.
    expect(
      within(panel).queryByText("Lo ve en su app, en Mis pagos."),
    ).not.toBeInTheDocument();
    expect(
      within(panel).getByText(/recibe un aviso y lo ve en Mis pagos\.$/),
    ).toBeVisible();
    await user.clear(within(panel).getByLabelText("Monto"));
    await user.type(within(panel).getByLabelText("Monto"), "400");
    await user.click(
      within(panel).getByRole("button", { name: "Pagar Bs 400" }),
    );

    await waitFor(() => expect(paid).toHaveLength(1));
    expect(paid[0]).toEqual({
      receiptImageAssetId: uploadedAssetId,
      amountCentavos: 40_000,
      paidOn: boliviaToday(),
    });
    expect(
      await screen.findByText(
        "Pagaste Bs 400 a Sofía Mercado. Le avisamos y ya lo ve en Mis pagos.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Pagar a Sofía Mercado" }),
    ).not.toBeInTheDocument();
    const row = await screen.findByRole("row", { name: /^Sofía Mercado/ });
    expect(
      await within(row).findByRole("button", {
        name: "Ver comprobante de Sofía Mercado",
      }),
    ).toBeInTheDocument();
  });

  it("pays an Assistant in the same panel, by her monthly salary", async () => {
    const { panel } = await openPanel("Valeria Suárez");

    expect(
      within(panel).getByText("Asistente · noviembre de 2026"),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText("Calculado: sueldo mensual. Puedes cambiarlo."),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Pagar Bs 2.800" }),
    ).toBeDisabled();
  });

  it("explains a refusal instead of a bare failure", async () => {
    server.use(
      http.post(
        apiUrl(`${payStatementsPath}/${sofiaMercado.statement.id}/approve`),
        () => problemResponse(409, "pay_statement_month_open"),
      ),
    );
    const { panel, user } = await openPanel("Sofía Mercado");

    await attachSalaryReceipt(user, panel);
    await user.click(
      within(panel).getByRole("button", { name: "Pagar Bs 450" }),
    );
    expect(
      await within(panel).findByText(
        "Todavía no se puede pagar: su sueldo se paga desde el mar 1 dic.",
      ),
    ).toBeInTheDocument();
  });

  // BE-GAPS, BE-NUTRI-PAY: approval waits for attendance, worded per Role.
  it.each([
    [
      "Daniela Ortiz",
      daniela.statement.id,
      "Pagar Bs 1.430",
      "Daniela tiene clases sin asistencia. Vuelve a calcular cuando la tome.",
    ],
    [
      "Sofía Mercado",
      sofiaMercado.statement.id,
      "Pagar Bs 450",
      "Sofía tiene evaluaciones sin marcar. Vuelve a calcular cuando las marque.",
    ],
  ])(
    "says %s still has attendance to save",
    async (name, statementId, payLabel, message) => {
      server.use(
        http.post(apiUrl(`${payStatementsPath}/${statementId}/approve`), () =>
          problemResponse(409, "pay_statement_attendance_pending"),
        ),
      );
      const { panel, user } = await openPanel(name);

      await attachSalaryReceipt(user, panel);
      await user.click(within(panel).getByRole("button", { name: payLabel }));
      expect(await within(panel).findByText(message)).toBeInTheDocument();
    },
  );

  // Review: another Administrator paid her first; never a «Pagaste» notice.
  it("says she was already paid when someone else paid her first", async () => {
    server.use(
      http.post(
        apiUrl(`${payStatementsPath}/${sofiaMercado.statement.id}/approve`),
        () => problemResponse(409, "pay_statement_already_paid"),
      ),
    );
    const { panel, user } = await openPanel("Sofía Mercado");

    await attachSalaryReceipt(user, panel);
    await user.click(
      within(panel).getByRole("button", { name: "Pagar Bs 450" }),
    );
    expect(
      await within(panel).findByText(
        "Este sueldo ya estaba pagado. Cierra y mira Pagados.",
      ),
    ).toBeInTheDocument();
  });

  // 3-A6-02, 6-02: the review may open after the page loaded.
  it("says an Attendance is in review and reads the month again", async () => {
    server.use(
      http.post(
        apiUrl(`${payStatementsPath}/${sofiaMercado.statement.id}/approve`),
        () => problemResponse(409, "pay_statement_attendance_in_review"),
      ),
    );
    const { panel, user, queryClient } = await openPanel("Sofía Mercado");
    const invalidate = jest.spyOn(queryClient, "invalidateQueries");

    await attachSalaryReceipt(user, panel);
    await user.click(
      within(panel).getByRole("button", { name: "Pagar Bs 450" }),
    );
    expect(
      await within(panel).findByText(
        "Resuelve las asistencias en revisión antes de pagar este sueldo.",
      ),
    ).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: staffPayKeyPrefix });
  });

  // 6-17: the month under it changes; the payment being written does not.
  it.each([
    { typed: null, sends: "420,00" },
    { typed: "400", sends: "400" },
  ])(
    "follows a new total unless an amount was typed ($typed) (2-148)",
    async ({ typed, sends }) => {
      const { panel, user, queryClient } = await openPanel("Sofía Mercado");
      const amount = within(panel).getByLabelText("Monto");
      if (typed !== null) {
        await user.clear(amount);
        await user.type(amount, typed);
      }
      server.use(
        http.get(apiUrl(staffPayPath), () =>
          jsonResponse(
            staffPay([
              {
                ...sofiaMercado,
                statement: {
                  ...sofiaMercado.statement,
                  totalCentavos: 42_000,
                },
              },
            ]),
          ),
        ),
      );
      await act(() => queryClient.invalidateQueries());

      expect(await within(panel).findByText("Bs 420")).toBeVisible();
      expect(amount).toHaveValue(sends);
    },
  );

  it("keeps the amount and the receipt when another month is read", async () => {
    const { panel, user } = await openPanel("Sofía Mercado");
    await attachSalaryReceipt(user, panel);
    const amount = within(panel).getByLabelText("Monto");
    await user.clear(amount);
    await user.type(amount, "55");

    await user.click(screen.getByRole("button", { name: "Mes anterior" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("status", { name: /Cargando/ }),
      ).not.toBeInTheDocument(),
    );
    const same = screen.getByRole("region", { name: "Pagar a Sofía Mercado" });
    expect(within(same).getByLabelText("Monto")).toHaveValue("55");
    expect(
      within(same).getByRole("button", { name: "Pagar Bs 55" }),
    ).toBeEnabled();
  });

  it("follows the total of its own month while another is shown (2-148)", async () => {
    const { user, queryClient } = await openPanel("Sofía Mercado");
    await user.click(screen.getByRole("button", { name: "Mes anterior" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("status", { name: /Cargando/ }),
      ).not.toBeInTheDocument(),
    );
    const { statement } = sofiaMercado;
    server.use(
      http.get(apiUrl(staffPayPath), ({ request }) =>
        jsonResponse(
          staffPay(
            new URL(request.url).searchParams.get("month") === "2026-11"
              ? [
                  {
                    ...sofiaMercado,
                    statement: { ...statement, totalCentavos: 42_000 },
                  },
                ]
              : [],
          ),
        ),
      ),
    );
    await act(() => queryClient.invalidateQueries());
    const panel = screen.getByRole("region", { name: "Pagar a Sofía Mercado" });
    expect(await within(panel).findByText("Bs 420")).toBeVisible();
  });
});
