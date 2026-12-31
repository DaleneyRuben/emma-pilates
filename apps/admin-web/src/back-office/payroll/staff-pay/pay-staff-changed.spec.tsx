import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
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
  november,
  payStatementsPath,
  sofiaMercado,
  staffPay,
  staffPayPath,
} from "../../../test/staff-pay-fixtures";

describe("Sueldos › Personal › Pagar: the salary changed meanwhile", () => {
  useMockServer();

  // V03-04: she saw Bs 450 and transferred it; Bs 420 is what is owed now.
  it("pays nothing when the total changed, and shows the new one", async () => {
    const bodies: unknown[] = [];
    server.use(...signedInHandlers());
    server.use(
      payrollStaffHandler(),
      ...salaryReceiptHandlers(),
      http.get(apiUrl(staffPayPath), () => jsonResponse(november())),
      http.post(
        apiUrl(`${payStatementsPath}/${sofiaMercado.statement.id}/approve`),
        async ({ request }) => {
          bodies.push(await request.json());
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
          return problemResponse(409, "pay_statement_total_changed");
        },
      ),
    );
    const { user } = renderAdmin("/dinero/sueldos?month=2026-11");
    await user.click(
      await screen.findByRole("button", { name: "Pagar a Sofía Mercado" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Pagar a Sofía Mercado",
    });

    await attachSalaryReceipt(user, panel);
    await user.click(
      within(panel).getByRole("button", { name: "Pagar Bs 450" }),
    );
    expect(
      await within(panel).findByText(
        "El monto cambió: antes era Bs 450. Revísalo antes de pagar.",
      ),
    ).toBeInTheDocument();
    await user.click(
      await within(panel).findByRole("button", { name: "Pagar Bs 420" }),
    );
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies).toEqual([
      expect.objectContaining({
        amountCentavos: 45_000,
        expectedTotalCentavos: 45_000,
      }),
      expect.objectContaining({
        amountCentavos: 42_000,
        expectedTotalCentavos: 42_000,
      }),
    ]);
  });

  it("says nothing is left to pay, and reads the list again", async () => {
    let rows = [sofiaMercado];
    server.use(...signedInHandlers());
    server.use(
      payrollStaffHandler(),
      ...salaryReceiptHandlers(),
      http.get(apiUrl(staffPayPath), () => jsonResponse(staffPay(rows))),
      http.post(
        apiUrl(`${payStatementsPath}/${sofiaMercado.statement.id}/approve`),
        () => {
          rows = [];
          return problemResponse(404, "pay_statement_not_found");
        },
      ),
    );
    const { user } = renderAdmin("/dinero/sueldos?month=2026-11");
    const open = await screen.findByRole("button", {
      name: "Pagar a Sofía Mercado",
    });
    await user.click(open);
    const panel = await screen.findByRole("region", {
      name: "Pagar a Sofía Mercado",
    });
    await attachSalaryReceipt(user, panel);
    await user.click(
      within(panel).getByRole("button", { name: "Pagar Bs 450" }),
    );
    await waitFor(() => expect(open).not.toBeInTheDocument());
    expect(
      within(panel).getByText(
        "Este sueldo ya no está por pagar. Cierra y mira la lista.",
      ),
    ).toBeInTheDocument();
  });
});
