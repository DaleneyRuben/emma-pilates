import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { centro } from "../test/booking-handlers";
import {
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import { emptyExpenses, emptyIncome } from "../test/report-fixtures";
import {
  clearReportReads,
  expenseReads,
  incomeReads,
  reportHandlers as reports,
} from "../test/report-handlers";
import { signedInHandlers } from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";
import { expectLoadingArea } from "../test/loading-area";

const path = "/informes/dinero?from=2026-08-01&to=2026-09-30";
const heading = () =>
  screen.findByRole("heading", {
    level: 1,
    name: "Dinero",
  });
const tile = (name: string) => screen.getByRole("region", { name });

describe("AW16 Reporte on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    clearReportReads();
    server.use(...signedInHandlers());
  });

  it("opens on every Branch with income, expenses with payroll, and their net", async () => {
    server.use(...reports());
    const { user } = renderAdmin(path);
    await heading();

    expect(screen.getAllByRole("status")).toHaveLength(1);
    // The paid plans sit at the end, so the report's own loader
    // is the first one on the page.
    expectLoadingArea("Cargando el dinero…");
    expect(
      await within(
        await screen.findByRole("region", { name: "Entró" }),
      ).findByText("Bs 2.280"),
    ).toBeVisible();
    expect(
      within(tile("Entró")).getByText("Efectivo Bs 780 · QR Bs 1.500"),
    ).toBeVisible();
    expect(tile("Entró")).not.toHaveTextContent(/que en/);
    expect(within(tile("Salió")).getByText("Bs 4.380,50")).toBeVisible();
    expect(
      within(tile("Salió")).getByText(
        "Sueldos y gastos pagados en estas fechas.",
      ),
    ).toBeVisible();
    expect(within(tile("Quedó")).getByText("−Bs 2.100,50")).toBeVisible();
    expect(
      within(tile("Quedó")).getByText(
        "Falta descontar el impuesto y lo que aún no pagaste.",
      ),
    ).toBeVisible();
    // The break-even is another account, in Meta del mes and Inicio.
    expect(screen.queryByText(/Punto de equilibrio/)).toBeNull();
    const paid = screen.getByRole("region", { name: "Planes ya pagados" });
    expect(
      within(paid).getByRole("region", {
        name: "Te pagaron por días que faltaban",
      }),
    ).toHaveTextContent("Bs 180");
    expect(
      within(paid).getByRole("region", { name: "Clases que quedan por tomar" }),
    ).toHaveTextContent("5En los planes que hoy están activos.");
    await user.click(
      screen.getByRole("button", { name: "Ver detalle para mi contador" }),
    );
    expect(screen.getByText("Planes vendidos").parentElement).toHaveTextContent(
      "Bs 2.210Pagos confirmados en estas fechas.",
    );
    expect(screen.getByText("Evaluaciones").parentElement).toHaveTextContent(
      "Bs 70",
    );
    expect(screen.getByText("Caja").parentElement).toHaveTextContent(
      "Bs 300Pagos confirmados en septiembre.",
    );
    expect(screen.getByText("Devengado").parentElement).toHaveTextContent(
      "Bs 120",
    );
    expect(
      screen.getByText("sáb 1 ago – mié 30 sept · Todas las sucursales"),
    ).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Sucursal" })).toHaveValue(
      "all",
    );
    expect(screen.queryByText(/Sueldos y QR: solo en/)).toBeNull();

    const categories = screen.getByRole("table", {
      name: "En qué se gastó",
    });
    const payroll = within(categories).getByRole("cell", { name: /^Sueldos/ })
      .parentElement as HTMLElement;
    expect(payroll).toHaveTextContent("Bs 3.500");
    expect(
      within(categories).getByRole("cell", { name: "Reparación" }),
    ).toBeVisible();
    const total = within(categories).getByRole("cell", {
      name: "Total",
    }).parentElement as HTMLElement;
    expect(within(total).getByText("Bs 4.380,50")).toBeVisible();

    const months = screen.getByRole("table", { name: "Mes por mes" });
    expect(
      within(months)
        .getAllByRole("row")
        .map((row) =>
          [...row.children].map((cell) => cell.textContent).join(" | "),
        ),
    ).toEqual([
      "Mes | Entró | Salió | Quedó",
      "Agosto | Bs 780 | Bs 400 | Bs 380",
      "Septiembre | Bs 1.500 | Bs 3.980,50 | −Bs 2.480,50",
      "Total | Bs 2.280 | Bs 4.380,50 | −Bs 2.100,50",
    ]);

    expect(Object.fromEntries(incomeReads[0] ?? [])).toEqual({
      from: "2026-08-01T04:00:00.000Z",
      until: "2026-10-01T04:00:00.000Z",
    });
    expect(Object.fromEntries(expenseReads[0] ?? [])).toEqual({
      from: "2026-08-01T04:00:00.000Z",
      until: "2026-10-01T04:00:00.000Z",
    });
  });

  it("counts only a Branch's cash and Expenses, without payroll, when one is chosen", async () => {
    server.use(...reports());
    const { router } = renderAdmin(path);
    await within(
      await screen.findByRole("region", { name: "Entró" }),
    ).findByText("Bs 2.280");

    fireEvent.change(screen.getByRole("combobox", { name: "Sucursal" }), {
      target: { value: centro.id },
    });

    // Switching scope shows the loading line, then the new tiles.
    expect(
      await screen.findByText("Pagos en efectivo cobrados en Centro.", {
        selector: "[aria-label='Entró'] *",
      }),
    ).toBeVisible();
    expect(within(tile("Entró")).getByText("Bs 780")).toBeVisible();
    expect(within(tile("Salió")).getByText("Bs 480,50")).toBeVisible();
    expect(
      within(tile("Salió")).getByText("Gastos registrados en Centro."),
    ).toBeVisible();
    expect(within(tile("Quedó")).getByText("Bs 299,50")).toBeVisible();
    expect(
      screen.getByText("Sueldos y QR: solo en «Todas las sucursales»."),
    ).toBeVisible();
    const categories = screen.getByRole("table", {
      name: "En qué se gastó",
    });
    expect(within(categories).queryByText(/Sueldos/)).toBeNull();
    expect(incomeReads.at(-1)?.get("branchId")).toBe(centro.id);
    // RW-informes-dinero-sucursal (W11): the top bar names it too.
    const topBar = within(screen.getByRole("banner"));
    expect(topBar.getByText("Centro")).toBeVisible();
    expect(topBar.queryByText("Todo el estudio")).toBeNull();
    expect(expenseReads.at(-1)?.get("branchId")).toBe(centro.id);
    expect(router.state.matches.at(-1)?.search).toEqual({
      branch: centro.id,
      from: "2026-08-01",
      to: "2026-09-30",
      vista: "reporte",
    });
    expect(
      screen.getByText("sáb 1 ago – mié 30 sept · Sucursal Centro"),
    ).toBeVisible();
  });

  it("offers archived Branches for their history", async () => {
    server.use(...reports());
    renderAdmin(path);
    await heading();

    const selector = screen.getByRole("combobox", { name: "Sucursal" });
    expect(
      await within(selector).findByRole("option", {
        name: "Urubó (archivada)",
      }),
    ).toBeInTheDocument();
    expect(within(selector).getAllByRole("option")[0]).toHaveTextContent(
      "Todas",
    );
  });

  it("returns to every Branch when the address names a Branch the studio does not have", async () => {
    server.use(...reports());
    const { router } = renderAdmin(
      `${path}&branch=0b6f6f2e-1d38-5a52-9d44-7a0cf0a1c099`,
    );
    await heading();

    await waitFor(() =>
      expect(router.state.matches.at(-1)?.search).toMatchObject({
        branch: "all",
      }),
    );
    expect(
      await screen.findByText("sáb 1 ago – mié 30 sept · Todas las sucursales"),
    ).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Sucursal" })).toHaveValue(
      "all",
    );
  });

  it("reads each month's pair of bars aloud", async () => {
    server.use(...reports());
    renderAdmin(path);

    const chart = await screen.findByRole("figure", { name: "Mes por mes" });
    expect(within(chart).getByText("Entró")).toBeVisible();
    expect(within(chart).getByText("Salió")).toBeVisible();
    expect(
      within(chart).getByRole("img", {
        name: "septiembre de 2026: entró Bs 1.500, salió Bs 3.980,50",
      }),
    ).toBeInTheDocument();
  });

  it("says when nothing came in or went out in the range", async () => {
    server.use(
      ...reports(
        () => jsonResponse(emptyIncome(null)),
        () => jsonResponse(emptyExpenses(null)),
      ),
    );
    renderAdmin(path);

    expect(
      await screen.findByText("No entró ni salió dinero en estas fechas."),
    ).toBeVisible();
    expect(tile("Entró")).toHaveTextContent("Sin pagos en estas fechas.");
    expect(tile("Salió")).toHaveTextContent("Sin gastos en estas fechas.");
    expect(tile("Quedó").textContent).toMatch(/^QuedóBs\s0$/);
    expect(screen.queryByRole("figure", { name: "Mes por mes" })).toBeNull();
  });

  it("offers a retry when either half of the report cannot load", async () => {
    server.use(...reports(() => problemResponse(500, "unexpected_error")));
    renderAdmin(path);

    expect(
      await screen.findByText(
        "No pudimos cargar el dinero.",
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeEnabled();
  });

  it("tells an Administrator who lost access that the page is not theirs", async () => {
    server.use(
      ...reports(undefined, () =>
        problemResponse(403, "back_office_access_denied"),
      ),
    );
    renderAdmin(path);

    expect(
      await screen.findByText("No tienes permiso para ver esta sección."),
    ).toBeInTheDocument();
  });

  it("keeps the shell's Branch selector away from its own filter", async () => {
    server.use(...reports());
    renderAdmin(path);
    await heading();

    expect(
      within(screen.getByRole("banner")).getByText("Todo el estudio"),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /^Sucursal/ }),
    ).not.toBeInTheDocument();
  });
});

describe("AW16 Reporte on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers()));

  it("stacks the figures and turns the tables into rows", async () => {
    server.use(...reports());
    renderAdmin(path);

    expect(
      await within(
        await screen.findByRole("region", { name: "Quedó" }),
      ).findByText("−Bs 2.100,50"),
    ).toBeVisible();
    const months = screen.getByRole("table", { name: "Mes por mes" });
    expect(
      within(months).getByText("Septiembre").parentElement,
    ).toHaveTextContent(
      "Entró Bs 1.500 · Salió Bs 3.980,50 · Quedó −Bs 2.480,50",
    );
    expect(screen.getByRole("combobox", { name: "Sucursal" })).toBeVisible();
    expect(
      screen.queryByText("El reporte usa su propio filtro de sucursal"),
    ).toBeNull();
  });
});
