import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import {
  emmaSeptember,
  payrollStaffHandler,
  salaryPage,
  salaryPaymentsPath,
  salaryRow,
} from "../../test/payroll-fixtures";
import { camila, emma } from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import {
  attachSalaryReceipt,
  salaryReceiptHandlers,
} from "../../test/salary-receipt-upload";
import { signedInHandlers } from "../../test/session-handlers";
import {
  payStatementsPath,
  staffPay,
  staffPayPath,
  staffPayRow,
} from "../../test/staff-pay-fixtures";
import { uploadedAssetId } from "../../test/upload-fixtures";

const salaryOf = (
  id: string,
  total: number,
  statement: Parameters<typeof staffPayRow>[5] = {},
  extra: Parameters<typeof staffPayRow>[4] = {},
) =>
  staffPayRow(
    id,
    "Camila Rojas",
    "assistant",
    [{ kind: "base", detail: "Sueldo mensual", amountCentavos: total }],
    extra,
    { staffMemberId: camila.id, ...statement },
  );
const november = salaryOf("nov", 340_000);
const december = {
  month: "2026-12-01",
  periodStart: "2026-12-01",
  periodEnd: "2027-01-01",
};

// V12-3 A (owner, 2026-12-30): a payment says whether it is the salary she is
// owed, so the salary is not left «Por pagar» and paid twice.
describe("AW12 «¿Qué estás pagando?»", () => {
  useMockServer();
  let approvals: { id: string; body: unknown }[];
  let records: unknown[];
  beforeEach(() => {
    approvals = [];
    records = [];
    server.use(
      ...signedInHandlers(),
      ...salaryReceiptHandlers(),
      payrollStaffHandler(),
      http.get(apiUrl(salaryPaymentsPath), () =>
        jsonResponse(salaryPage([emmaSeptember])),
      ),
      http.post(apiUrl(salaryPaymentsPath), async ({ request }) => {
        records.push(await request.json());
        return jsonResponse(salaryRow("09", camila, 20_000, "2026-12-01"), 201);
      }),
      http.post(
        apiUrl(`${payStatementsPath}/:statementId/approve`),
        async ({ params, request }) => {
          approvals.push({
            id: String(params.statementId),
            body: await request.json(),
          });
          return jsonResponse(november.statement);
        },
      ),
    );
  });
  const owing = (...rows: ReturnType<typeof salaryOf>[]) =>
    server.use(
      http.get(apiUrl(staffPayPath), () => jsonResponse(staffPay(rows))),
    );
  const openFor = async (staffMemberId: string) => {
    const { user } = renderAdmin("/dinero/sueldos/pagados");
    await screen.findByRole("cell", { name: /Emma Vargas/ });
    await user.click(screen.getByRole("button", { name: "Registrar pago" }));
    const panel = await screen.findByRole("dialog", { name: "Registrar pago" });
    await attachSalaryReceipt(user, panel);
    await user.selectOptions(
      within(panel).getByLabelText("Persona"),
      staffMemberId,
    );
    await user.type(within(panel).getByLabelText("Fecha"), "01/12/2026");
    return { panel, user };
  };
  const save = (panel: HTMLElement) =>
    within(panel).getByRole("button", { name: "Guardar" });

  it("comes with the salary she is owed chosen and pays it", async () => {
    owing(november);
    const { panel, user } = await openFor(camila.id);

    const question = await within(panel).findByRole("group", {
      name: "¿Qué estás pagando?",
    });
    expect(
      within(question).getByRole("radio", {
        name: "Sueldo de noviembre · Bs 3.400",
      }),
    ).toBeChecked();
    expect(
      within(question).getByRole("radio", { name: "Otro pago" }),
    ).not.toBeChecked();
    expect(within(panel).getByLabelText("Monto")).toHaveValue("3.400,00");
    await user.click(save(panel));

    expect(
      await screen.findByText("Pago de Bs 3.400 a Camila Rojas registrado."),
    ).toBeInTheDocument();
    expect(approvals).toEqual([
      {
        id: "statement-nov",
        body: {
          receiptImageAssetId: uploadedAssetId,
          amountCentavos: 340_000,
          paidOn: "2026-12-01",
          expectedTotalCentavos: 340_000,
        },
      },
    ]);
    expect(records).toEqual([]);
  });

  // V03-04: she saw Bs 3.400 and transferred it; Bs 3.200 is what is owed now.
  it("pays nothing when the salary changed meanwhile, and shows the new one", async () => {
    owing(november);
    const { panel, user } = await openFor(camila.id);
    await within(panel).findByRole("radio", { name: /noviembre/ });
    const bodies: unknown[] = [];
    server.use(
      http.post(
        apiUrl(`${payStatementsPath}/:statementId/approve`),
        async ({ request }) => {
          bodies.push(await request.json());
          if (bodies.length > 1) return jsonResponse(november.statement);
          owing(salaryOf("nov", 320_000));
          return problemResponse(409, "pay_statement_total_changed");
        },
      ),
    );
    await user.click(save(panel));

    expect(
      await within(panel).findByText(
        "El monto cambió: antes era Bs 3.400. Revísalo antes de guardar.",
      ),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(within(panel).getByLabelText("Monto")).toHaveValue("3.200,00"),
    );
    await user.click(save(panel));

    expect(
      await screen.findByText("Pago de Bs 3.200 a Camila Rojas registrado."),
    ).toBeInTheDocument();
    expect(bodies).toEqual([
      expect.objectContaining({ expectedTotalCentavos: 340_000 }),
      expect.objectContaining({
        amountCentavos: 320_000,
        expectedTotalCentavos: 320_000,
      }),
    ]);
  });

  it("checks no amount that she typed herself", async () => {
    owing(november);
    const { panel, user } = await openFor(camila.id);
    await within(panel).findByRole("radio", { name: /noviembre/ });
    const amount = within(panel).getByLabelText("Monto");
    await user.clear(amount);
    await user.type(amount, "3.000");
    await user.click(save(panel));

    await waitFor(() => expect(approvals).toHaveLength(1));
    expect(approvals[0]?.body).toMatchObject({ amountCentavos: 300_000 });
    expect(approvals[0]?.body).not.toHaveProperty("expectedTotalCentavos");
  });

  it("records another payment apart, without the salary's amount", async () => {
    owing(november);
    const { panel, user } = await openFor(camila.id);
    await user.click(
      await within(panel).findByRole("radio", { name: "Otro pago" }),
    );
    expect(within(panel).getByLabelText("Monto")).toHaveValue("");
    await user.type(within(panel).getByLabelText("Monto"), "200");
    await user.click(save(panel));

    await waitFor(() => expect(records).toHaveLength(1));
    expect(records[0]).toMatchObject({
      staffMemberId: camila.id,
      amountCentavos: 20_000,
    });
    expect(approvals).toEqual([]);
  });

  it("offers every salary already payable, the oldest chosen, and none still ahead", async () => {
    owing(
      november,
      salaryOf("dec", 350_000, december),
      salaryOf(
        "jan",
        360_000,
        { month: "2027-01-01", periodStart: "2027-01-01" },
        { standing: "later" },
      ),
    );
    const { panel, user } = await openFor(camila.id);
    await within(panel).findByRole("radio", { name: /noviembre/ });
    expect(
      within(panel)
        .getAllByRole("radio")
        .map((radio) => radio.closest("label")?.textContent),
    ).toEqual([
      "Sueldo de noviembre · Bs 3.400",
      "Sueldo de diciembre · Bs 3.500",
      "Otro pago",
    ]);

    await user.click(within(panel).getByRole("radio", { name: /diciembre/ }));
    expect(within(panel).getByLabelText("Monto")).toHaveValue("3.500,00");
    await user.click(save(panel));
    await waitFor(() =>
      expect(approvals.map(({ id }) => id)).toEqual(["statement-dec"]),
    );
  });

  it("asks nothing about who is owed no salary, and forgets the last one's amount", async () => {
    owing(november);
    const { panel, user } = await openFor(camila.id);
    await within(panel).findByRole("radio", { name: /noviembre/ });

    await user.selectOptions(within(panel).getByLabelText("Persona"), emma.id);

    expect(
      within(panel).queryByRole("group", { name: "¿Qué estás pagando?" }),
    ).toBeNull();
    expect(within(panel).getByLabelText("Monto")).toHaveValue("");
  });

  it.each([
    [
      409,
      "pay_statement_already_paid",
      "Este sueldo ya estaba pagado. Cierra y mira Pagados.",
    ],
    // Its only sale was voided: nothing is left to pay.
    [
      404,
      "pay_statement_not_found",
      "Este sueldo ya no está por pagar. Cierra y mira la lista.",
    ],
  ])("says why that salary is not paid: %s %s", async (status, code, text) => {
    owing(november);
    server.use(
      http.post(apiUrl(`${payStatementsPath}/:statementId/approve`), () =>
        problemResponse(status, code),
      ),
    );
    const { panel, user } = await openFor(camila.id);
    await within(panel).findByRole("radio", { name: /noviembre/ });
    await user.click(save(panel));

    expect(await within(panel).findByText(text)).toBeInTheDocument();
    expect(records).toEqual([]);
  });

  // Review: once the salary was paid it left the list, and the next try
  // recorded a second payment.
  it("tries the same salary again after a lost answer, never another payment", async () => {
    let rows = [november, salaryOf("dec", 350_000, december)];
    const tried: string[] = [];
    server.use(
      http.get(apiUrl(staffPayPath), () => jsonResponse(staffPay(rows))),
      http.post(
        apiUrl(`${payStatementsPath}/:statementId/approve`),
        ({ params }) => {
          tried.push(String(params.statementId));
          if (tried.length > 1) return jsonResponse(november.statement);
          rows = rows.slice(1);
          return HttpResponse.error();
        },
      ),
    );
    const { panel, user } = await openFor(camila.id);
    await within(panel).findByRole("radio", { name: /noviembre/ });
    await user.click(save(panel));
    await within(panel).findByText(/No pudimos guardar/);
    await waitFor(() => expect(save(panel)).toBeEnabled());

    expect(
      within(panel).getByRole("radio", { name: /noviembre/ }),
    ).toBeChecked();
    expect(within(panel).getByLabelText("Monto")).toHaveValue("3.400,00");
    await user.click(save(panel));

    expect(
      await screen.findByText("Pago de Bs 3.400 a Camila Rojas registrado."),
    ).toBeInTheDocument();
    expect(tried).toEqual(["statement-nov", "statement-nov"]);
    expect(records).toEqual([]);
  });

  it("does not save while it cannot tell what she is owed", async () => {
    server.use(
      http.get(apiUrl(staffPayPath), () =>
        problemResponse(500, "internal_error"),
      ),
    );
    const { panel } = await openFor(camila.id);

    expect(
      await within(panel).findByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
    expect(save(panel)).toBeDisabled();
  });
});
