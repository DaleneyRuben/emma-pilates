import type { ExpenseReportDto, IncomeReportDto } from "@pilates/api-contracts";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { centro } from "../test/booking-handlers";
import { jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  centroExpenses,
  centroIncome,
  studioExpenses,
  studioIncome,
} from "../test/report-fixtures";
import { clearReportReads, reportHandlers } from "../test/report-handlers";
import { signedInHandlers } from "../test/session-handlers";

const august = { from: "2026-08-01T04:00:00.000Z" };
const isAugust = (params: URLSearchParams) =>
  params.get("from") === august.from &&
  params.get("until") === "2026-09-01T04:00:00.000Z";

// September against August: more came in and more went out.
const septemberIncome: IncomeReportDto = {
  ...studioIncome,
  totalCentavos: 150_000,
  byKind: { plan: 145_000, evaluation: 5_000 },
};
const augustIncome: IncomeReportDto = {
  ...studioIncome,
  totalCentavos: 78_000,
  byKind: { plan: 76_000, evaluation: 2_000 },
};
const septemberExpenses: ExpenseReportDto = {
  ...studioExpenses,
  totalCentavos: 398_050,
  expensesCentavos: 48_050,
  salaryPaymentsCentavos: 350_000,
};
const augustExpenses: ExpenseReportDto = {
  ...studioExpenses,
  totalCentavos: 40_000,
  expensesCentavos: 40_000,
  salaryPaymentsCentavos: 0,
};

const byMonth = () =>
  reportHandlers(
    (params) =>
      params.has("branchId")
        ? jsonResponse(centroIncome)
        : jsonResponse(isAugust(params) ? augustIncome : septemberIncome),
    (params) =>
      params.has("branchId")
        ? jsonResponse(centroExpenses)
        : jsonResponse(isAugust(params) ? augustExpenses : septemberExpenses),
  );

const row = (table: HTMLElement, name: string) =>
  within(table).getByRole("cell", { name }).parentElement as HTMLElement;

// FIX-091 (W5 B): the month the range ends in against the month before.
describe("AW16 Reporte month against month", () => {
  useMockServer();
  beforeEach(() => {
    clearReportReads();
    server.use(...signedInHandlers());
  });

  it("compares each concept with the month before and says how much more came in", async () => {
    server.use(...byMonth());
    renderAdmin("/informes/dinero?from=2026-09-01&to=2026-09-30");

    const table = await screen.findByRole("table", {
      name: "Este mes y el anterior",
    });
    expect(
      within(table).getByRole("columnheader", { name: "Septiembre" }),
    ).toBeVisible();
    expect(
      within(table).getByRole("columnheader", { name: "Agosto" }),
    ).toBeVisible();
    const plans = row(table, "Planes vendidos");
    expect(await within(plans).findByText("Bs 1.450")).toBeVisible();
    expect(await within(plans).findByText("Bs 760")).toBeVisible();
    expect(within(row(table, "Evaluaciones")).getByText("Bs 20")).toBeVisible();
    expect(
      within(row(table, "Sueldos pagados")).getByText("Bs 3.500"),
    ).toBeVisible();
    expect(
      within(row(table, "Gastos del estudio")).getByText("Bs 400"),
    ).toBeVisible();
    expect(within(row(table, "Salió")).getByText("Bs 3.980,50")).toBeVisible();
    expect(within(row(table, "Quedó")).getByText("−Bs 2.480,50")).toBeVisible();

    const entered = screen.getByRole("region", { name: "Entró" });
    expect(within(entered).getByText("Bs 1.500")).toBeVisible();
    expect(
      await within(entered).findByText("92 % más que en agosto."),
    ).toBeVisible();
  });

  // R13 (3-A10-02, 3-A10-03): only one month compares with the one before.
  it.each([
    ["two months", "from=2026-08-01&to=2026-09-30"],
    ["the start of a month", "from=2026-09-01&to=2026-09-15"],
    ["the end of a month", "from=2026-09-10&to=2026-09-30"],
  ])("compares nothing for %s", async (_range, dates) => {
    server.use(...byMonth());
    const { queryClient } = renderAdmin(`/informes/dinero?${dates}`);

    await screen.findByRole("table", { name: "En qué se gastó" });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(
      screen.queryByRole("table", { name: "Este mes y el anterior" }),
    ).toBeNull();
    expect(
      within(screen.getByRole("region", { name: "Entró" })).queryByText(
        / que en agosto/,
      ),
    ).toBeNull();
  });

  it("drops the salaries row for one Branch", async () => {
    server.use(...byMonth());
    renderAdmin("/informes/dinero?from=2026-09-01&to=2026-09-30");
    await screen.findByRole("table", { name: "Este mes y el anterior" });

    fireEvent.change(screen.getByRole("combobox", { name: "Sucursal" }), {
      target: { value: centro.id },
    });

    await screen.findByText("Pagos en efectivo cobrados en Centro.", {
      selector: "[aria-label='Entró'] *",
    });
    const table = await screen.findByRole("table", {
      name: "Este mes y el anterior",
    });
    expect(
      within(row(table, "Entró")).getAllByRole("cell", { name: "Bs 780" }),
    ).toHaveLength(2);
    expect(within(table).queryByRole("cell", { name: /Sueldos/ })).toBeNull();
  });

  // The card says only what it counts; the change is not lost.
  it("keeps one Branch's change in the accountant's detail", async () => {
    server.use(
      ...reportHandlers(
        (params) =>
          jsonResponse({
            ...centroIncome,
            totalCentavos: isAugust(params) ? 40_000 : 60_000,
          }),
        () => jsonResponse(centroExpenses),
      ),
    );
    const { user } = renderAdmin(
      `/informes/dinero?branch=${centro.id}&from=2026-09-01&to=2026-09-30`,
    );
    await user.click(
      await screen.findByRole("button", {
        name: "Ver detalle para mi contador",
      }),
    );

    const change = await screen.findByText("50 % más que en agosto.");
    expect(change.parentElement).toHaveTextContent("EntróBs 600");
    expect(screen.getByRole("region", { name: "Entró" })).not.toHaveTextContent(
      /que en agosto/,
    );
  });

  it("leaves the tables of the range below the comparison", async () => {
    server.use(...byMonth());
    renderAdmin("/informes/dinero?from=2026-09-01&to=2026-09-30");

    const table = await screen.findByRole("table", {
      name: "Este mes y el anterior",
    });
    const categories = screen.getByRole("table", {
      name: "En qué se gastó",
    });
    expect(
      table.compareDocumentPosition(categories) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // What is paid for days to come closes the page.
    expect(
      categories.compareDocumentPosition(
        screen.getByRole("region", { name: "Planes ya pagados" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // 9F: one month has no chart; the comparison already says it.
    expect(screen.queryByRole("figure", { name: "Mes por mes" })).toBeNull();
    expect(screen.queryByRole("table", { name: "Mes por mes" })).toBeNull();
  });
});
