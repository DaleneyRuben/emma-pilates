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

describe("AW16 Finanzas on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
    server.use(...signedInHandlers());
  });

  it("keeps the report as the page and opens Finanzas from its tab", async () => {
    server.use(...finance());
    const { user, router } = renderAdmin("/informes/dinero");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Dinero",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("tab", { name: "Reporte", selected: true }),
    ).toBeVisible();

    await user.click(screen.getByRole("tab", { name: "Finanzas" }));

    const income = await screen.findByRole("region", {
      name: "Ingresos en caja",
    });
    expect(within(income).getByText("Bs 2.280")).toBeVisible();
    expect(
      within(income).getByText("Pagos confirmados en el mes"),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Impuesto" })).getByText(
        "Bs 364,80",
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Impuesto" })).getByText(
        "16 % de los ingresos en caja",
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Resultado" })).getByText(
        "−Bs 28.704,80",
      ),
    ).toBeVisible();
    const result = screen.getByRole("region", { name: "Resultado" });
    expect(
      within(result).getByText(
        "Ingresos menos impuesto y costos del mes, pagados y por pagar",
      ),
    ).toBeVisible();
    expect(within(result).getByText("Por pagar Bs 22.120")).toBeVisible();
    const goal = screen.getByRole("region", { name: "Punto de equilibrio" });
    expect(within(goal).getByText("Bs 36.452,38")).toBeVisible();
    expect(
      within(goal).getByText("Costos del mes más el impuesto"),
    ).toBeVisible();
    expect(
      within(goal).getByText("Te faltan Bs 34.172,38 por cobrar"),
    ).toBeVisible();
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
      name: "Costos de octubre",
    });
    const rows = within(table)
      .getAllByRole("row")
      .map((row) =>
        [...row.children].map((cell) => cell.textContent).join(" | "),
      );
    expect(rows).toEqual([
      "Costo | Pagado | Por pagar",
      "Internet | Bs 0 | Bs 250",
      "Alquiler | Bs 8.500 | —",
      "Sueldos de septiembre · recepción y coordinación | Bs 0 | Bs 12.125",
      "Instructoras | Bs 0 | Bs 9.295",
      "Nutricionista | Bs 0 | Bs 450",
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
          breakEvenProgress: { missingCentavos: 0 },
        }),
      ),
    );
    renderAdmin("/informes/dinero?vista=finanzas&month=2026-10");
    expect(await screen.findByText("Llegaste a la meta del mes")).toBeVisible();
  });

  it("has no goal while the month has no cost of the studio's own", async () => {
    server.use(...finance((month) => jsonResponse(emptyMonthResult(month))));
    renderAdmin("/informes/dinero?vista=finanzas&month=2026-10");
    const goal = await screen.findByRole("region", {
      name: "Punto de equilibrio",
    });
    expect(
      within(goal).getByText(
        "Registra tus gastos del mes y te decimos cuánto falta cobrar.",
      ),
    ).toBeVisible();
    expect(goal).not.toHaveTextContent("Bs");
    expect(screen.queryByRole("button", { name: /presupuesto/ })).toBeNull();
  });

  it("steps back a month and keeps it in the address", async () => {
    server.use(...finance());
    const { user, router } = renderAdmin(
      "/informes/dinero?vista=finanzas&month=2026-10",
    );
    await screen.findByRole("region", { name: "Ingresos en caja" });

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
      await screen.findByText("No pudimos cargar las finanzas."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeEnabled();
  });
});

describe("AW16 Finanzas on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers()));

  it("turns the costs into rows", async () => {
    server.use(...finance());
    renderAdmin("/informes/dinero?vista=finanzas&month=2026-10");

    const table = await screen.findByRole("table", {
      name: "Costos de octubre",
    });
    expect(within(table).getByText("Pagado Bs 8.500")).toBeVisible();
    expect(
      within(table).getByText("Pagado Bs 0 · por pagar Bs 250"),
    ).toBeVisible();
  });
});
