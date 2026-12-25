import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { boliviaMonth } from "../lib/bolivia-time";
import { branchesPath, page } from "../test/booking-handlers";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  emptyExpenses,
  emptyIncome,
  emptyMonthResult,
  expenseReportPath,
  incomeReportPath,
  revenueReportPath,
  emptyRevenueReport,
  monthResultPath,
  seededMonthResult,
} from "../test/report-fixtures";
import { signedInHandlers } from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";

const reads: string[] = [];
const finance = (
  result: (month: string) => Response = (month) =>
    jsonResponse(seededMonthResult(month)),
) => [
  http.get(apiUrl(revenueReportPath), () => jsonResponse(emptyRevenueReport)),
  http.get(apiUrl(incomeReportPath), () => jsonResponse(emptyIncome(null))),
  http.get(apiUrl(expenseReportPath), () => jsonResponse(emptyExpenses(null))),
  http.get(apiUrl(branchesPath), () =>
    jsonResponse(page([], { pageSize: 100 })),
  ),
  http.get(apiUrl(monthResultPath), ({ request }) => {
    const month = new URL(request.url).searchParams.get("month") ?? "";
    reads.push(month);
    return result(month);
  }),
];

describe("AW16 Meta del mes on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
    server.use(...signedInHandlers());
  });

  it("keeps the report as the page and opens Meta del mes from its tab", async () => {
    server.use(...finance());
    const { user, router } = renderAdmin("/informes/dinero");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Dinero",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("tab", { name: "Entró y salió", selected: true }),
    ).toBeVisible();

    await user.click(screen.getByRole("tab", { name: "Meta del mes" }));

    const income = await screen.findByRole("region", { name: "Entró" });
    expect(
      await within(income).findByText("Pagos confirmados este mes."),
    ).toBeVisible();
    expect(within(income).getByText("Bs 2.280")).toBeVisible();
    const goal = screen.getByRole("region", { name: "Necesitas" });
    expect(goal).toHaveTextContent("Bs 36.452,38");
    expect(goal).toHaveTextContent("Costos Bs 30.620 · Impuesto Bs 5.832,38");
    const missing = screen.getByRole("region", { name: "Te falta cobrar" });
    expect(missing).toHaveTextContent("Bs 34.172,38para pagar todo lo de");
    expect(screen.queryByRole("region", { name: "Resultado" })).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Ver detalle para mi contador" }),
    );
    const rowOf = (name: string) => screen.getByText(name).parentElement;
    expect(rowOf("Punto de equilibrio")).toHaveTextContent("Bs 36.452,38");
    expect(rowOf("Impuesto de lo cobrado")).toHaveTextContent(
      "Bs 364,8016 % de Bs 2.280.",
    );
    expect(rowOf("Resultado de hoy")).toHaveTextContent("−Bs 28.704,80");
    expect(router.state.location.search).toEqual(
      expect.objectContaining({ vista: "finanzas" }),
    );
    expect(reads[0]).toBe(boliviaMonth());
    expect(screen.queryByLabelText("Desde")).toBeNull();
  });

  it("lists each cost of the month, paid and to pay", async () => {
    server.use(...finance());
    const { user } = renderAdmin(
      "/informes/dinero?vista=finanzas&month=2026-10",
    );
    const table = await screen.findByRole("table", {
      name: "Lo que cuesta octubre",
    });
    const rows = within(table)
      .getAllByRole("row")
      .map((row) =>
        [...row.children].map((cell) => cell.textContent).join(" | "),
      );
    expect(rows).toEqual([
      "Costo | Pagado | Por pagar",
      "Internet | — | Bs 250",
      "Alquiler | Bs 8.500 | —",
      "Sueldos de septiembre · recepción y coordinación | — | Bs 12.125",
      "Instructoras | — | Bs 9.295",
      "Nutricionista | — | Bs 450",
      "Total | Bs 8.500 | Bs 22.120",
    ]);
    // The opening budget is kept, and no longer shown.
    expect(screen.queryByText(/[Pp]resupuesto/)).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Ver cómo se calcula" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Cómo se calcula" }),
    ).toHaveTextContent("Meta de octubre");
  });

  it("says when the month reached its goal", async () => {
    server.use(
      ...finance((month) =>
        jsonResponse({
          ...seededMonthResult(month),
          // Bs 40.000 in; Bs 6.400 of tax and Bs 30.620 of costs.
          cashIncomeCentavos: 4_000_000,
          taxCentavos: 640_000,
          resultCentavos: 298_000,
          breakEvenProgress: { missingCentavos: 0 },
        }),
      ),
    );
    renderAdmin("/informes/dinero?vista=finanzas&month=2026-10");
    const left = await screen.findByRole("region", { name: "Te queda" });
    expect(left).toHaveTextContent(
      "Bs 2.980después de los costos y el impuesto.",
    );
    expect(
      screen.queryByRole("region", { name: "Te falta cobrar" }),
    ).toBeNull();
  });

  it("has no goal while the month has no cost of the studio's own", async () => {
    server.use(...finance((month) => jsonResponse(emptyMonthResult(month))));
    renderAdmin("/informes/dinero?vista=finanzas&month=2026-10");
    const goal = await screen.findByRole("region", {
      name: "Necesitas",
    });
    expect(
      within(goal).getByText(
        "Registra tus gastos del mes y te decimos cuánto falta cobrar.",
      ),
    ).toBeVisible();
    expect(goal).not.toHaveTextContent("Bs");
    expect(
      screen.getByRole("region", { name: "Te falta cobrar" }).textContent,
    ).toBe("Te falta cobrar—");
    expect(screen.queryByRole("button", { name: /presupuesto/ })).toBeNull();
  });

  it("steps back a month and keeps it in the address", async () => {
    server.use(...finance());
    const { user, router } = renderAdmin(
      "/informes/dinero?vista=finanzas&month=2026-10",
    );
    await screen.findByRole("region", { name: "Entró" });

    await user.click(screen.getByRole("button", { name: "Mes anterior" }));

    await waitFor(() => expect(reads.at(-1)).toBe("2026-09"));
    expect(router.state.location.search).toEqual(
      expect.objectContaining({ vista: "finanzas", month: "2026-09" }),
    );
  });

  it("offers a retry when the month cannot load", async () => {
    server.use(...finance(() => problemResponse(500, "unexpected_error")));
    renderAdmin("/informes/dinero?vista=finanzas");

    expect(
      await screen.findByText("No pudimos cargar el dinero."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeEnabled();
  });
});

describe("AW16 Meta del mes on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers()));

  it("turns the costs into rows", async () => {
    server.use(...finance());
    renderAdmin("/informes/dinero?vista=finanzas&month=2026-10");

    const table = await screen.findByRole("table", {
      name: "Lo que cuesta octubre",
    });
    expect(
      within(table).getByText("Alquiler").parentElement?.textContent,
    ).toMatch(/^AlquilerPagado Bs\s8\.500\s*$/);
    expect(within(table).getByText("Total").parentElement).toHaveTextContent(
      "Pagado Bs 8.500 · Por pagar Bs 22.120",
    );
  });
});
