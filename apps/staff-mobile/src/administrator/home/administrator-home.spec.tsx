import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { ApiReadError, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../../App";
import { requestedFreeze } from "../freeze-fixtures";
import {
  balonesFault,
  faultsApi,
  reformerFault,
  withFaults,
} from "../../equipment-faults/equipment-faults-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { dayOff } from "../../test-support/usability-fixtures";
import {
  allRows,
  attendanceReviews,
  attendanceReviewsPath,
  homeRoutes,
  staffPay,
  staffPayPath,
  today,
} from "../salaries/salaries-test-support";

jest.setTimeout(20_000);

const pending = [
  {
    id: "payment-1",
    clientName: "Carla Mendoza",
    planName: "Paquete de 8 clases",
    amountDueCentavos: 56_000,
    submittedAt: new Date().toISOString(),
    receiptAvailable: true,
  },
  {
    id: "payment-2",
    clientName: "Andrea Roca",
    planName: "Paquete de 12 clases",
    amountDueCentavos: 63_900,
    submittedAt: new Date().toISOString(),
    receiptAvailable: true,
  },
];

const busyRoutes = homeRoutes({
  "/api/v1/administrator/payments/pending": () => jsonResponse(pending),
  "/api/v1/administrator/freezes": () =>
    jsonResponse([requestedFreeze, { ...requestedFreeze, id: "freeze-3" }]),
  "/api/v1/staff/invoices": () => jsonResponse({ items: [{ id: "invoice-1" }] }),
  "/api/v1/branches": () =>
    jsonResponse([
      { id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" },
      { id: "branch-equipetrol", name: "Equipetrol", address: "Av. San Martín" },
    ]),
  "/api/v1/cash-closes/today?branchId=branch-centro": () =>
    jsonResponse({
      branchId: "branch-centro",
      businessDate: today,
      expectedCentavos: 60_000,
      cashPaymentCount: 2,
      close: null,
    }),
  "/api/v1/cash-closes/today?branchId=branch-equipetrol": () =>
    jsonResponse({
      branchId: "branch-equipetrol",
      businessDate: today,
      expectedCentavos: 26_000,
      cashPaymentCount: 1,
      close: { id: "close-1" },
    }),
  [staffPayPath]: () => jsonResponse(staffPay(allRows)),
  [attendanceReviewsPath]: () => jsonResponse(attendanceReviews(2)),
  "/api/v1/administrator/days-off": () =>
    jsonResponse({
      items: [
        dayOff({ dayOffId: "day-off-done", state: "approved", decidedAt: "2026-12-01T12:00:00Z" }),
        dayOff(),
      ],
    }),
});

const counted = (branchId: string, expected: number, countedCentavos: number) => ({
  branchId,
  businessDate: today,
  expectedCentavos: expected,
  cashPaymentCount: 2,
  close: {
    id: `close-${branchId}`,
    branchId,
    businessDate: today,
    expectedCentavos: expected,
    cashPaymentCount: 2,
    countedCentavos,
    differenceCentavos: countedCentavos - expected,
    note: null,
    closedAt: new Date().toISOString(),
    closedByName: "Lorena Choque",
  },
});

const closedRoutes = (centro: number, equipetrol: number) =>
  homeRoutes({
    "/api/v1/branches": () =>
      jsonResponse([
        { id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" },
        { id: "branch-equipetrol", name: "Equipetrol", address: "Av. San Martín" },
      ]),
    "/api/v1/cash-closes/today?branchId=branch-centro": () =>
      jsonResponse(counted("branch-centro", 60_000, centro)),
    "/api/v1/cash-closes/today?branchId=branch-equipetrol": () =>
      jsonResponse(counted("branch-equipetrol", 25_000, equipetrol)),
  });

async function openHome(routes: ReturnType<typeof homeRoutes>, faults = {}) {
  const fetcher = withFaults(routeFetcher(routes), faultsApi(faults));
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await screen.findByRole("header", { name: "Inicio" });
  return screen;
}

const busyFaults = {
  "branch-centro": { open: [], resolved: [] },
  "branch-equipetrol": { open: [reformerFault, balonesFault], resolved: [] },
};

// Owner, 2026-11-28 (E-D01, «Mosaico»): the Administrator's home leads with
// what waits for her, money first; «Cancelar una clase» stays in Horario.
const hidden = { includeHiddenElements: true };

const window = (width: number, fontScale = 1) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 844, scale: 2, fontScale });

const nobodyToContact = {
  "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
};

const boxRows = (screen: Awaited<ReturnType<typeof openHome>>) =>
  screen.getAllByTestId("administrator-home-row").map((row) =>
    within(row)
      .getAllByRole("button")
      .map((box) => String(box.props.accessibilityLabel).split(",")[0]),
  );

describe("the Administrator's home", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  // With the cash already read, a pull the server answers badly says so.
  it("says a pull failed over the figures it had", async () => {
    let failing = false;
    const path = "/api/v1/cash-closes/today?branchId=branch-centro";
    const screen = await openHome({
      ...busyRoutes,
      // As the app's own fetcher does with a 500 (`failUnansweredReads`).
      [path]: (init) => {
        if (failing) throw new ApiReadError(500, "internal_error");
        return busyRoutes[path]!(init);
      },
    });
    const cash = () => within(screen.getByTestId("cash-close-entry"));
    await waitFor(() => expect(cash().queryByText("—")).toBeNull());
    expect(screen.queryByText("No pudimos cargar lo de hoy.")).toBeNull();

    failing = true;
    // React Native's Jest mock leaves the refresh control as the scroll view's first child.
    let scroll = screen.getByTestId("cash-close-entry").parent;
    while (scroll !== null && scroll.props.refreshControl === undefined) scroll = scroll.parent;
    const [refreshControl] = scroll?.children ?? [];
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    expect(await screen.findByText("No pudimos cargar lo de hoy.")).toBeOnTheScreen();
    expect(cash().queryByText("—")).toBeNull();
  });

  // Audit 2-01: a read that failed is unknown, never «Al día» nor «Bs 0».
  it("shows no figure and offers «Reintentar» when a tile's read fails", async () => {
    let failing = true;
    const orFail = (path: string) => (init?: RequestInit) =>
      failing
        ? jsonResponse({ code: "internal_error", status: 500 }, 500)
        : busyRoutes[path]!(init);
    const paths = [
      "/api/v1/administrator/freezes",
      "/api/v1/staff/invoices",
      "/api/v1/cash-closes/today?branchId=branch-centro",
      "/api/v1/administrator/days-off",
      staffPayPath,
      attendanceReviewsPath,
    ];
    const screen = await openHome(
      { ...busyRoutes, ...Object.fromEntries(paths.map((path) => [path, orFail(path)])) },
      busyFaults,
    );

    expect(await screen.findByText("No pudimos cargar lo de hoy.")).toBeOnTheScreen();
    for (const id of ["salaries", "attendance", "days-off"]) {
      expect(
        within(screen.getByTestId(`administrator-home-${id}`)).getByText("—"),
      ).toBeOnTheScreen();
    }
    expect(within(screen.getByTestId("cash-close-entry")).getByText("—")).toBeOnTheScreen();
    expect(within(screen.getByTestId("pending-payments-freezes")).getByText("—")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("pending-payments-equipment-faults")).getByText("2"),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Esperado · sin cerrar")).toBeNull();
    expect(
      within(screen.getByTestId("pending-payments-invoices")).queryByText("Al día"),
    ).toBeNull();

    failing = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await within(screen.getByTestId("pending-payments-freezes")).findByText("2"),
    ).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText("No pudimos cargar lo de hoy.")).toBeNull());
  });

  it("shows the payments to confirm and a figure on every box that waits (8D)", async () => {
    window(390);
    const screen = await openHome(busyRoutes, busyFaults);

    const block = await screen.findByRole("button", { name: "Por confirmar · 2 · Bs 1.199" });
    expect(within(block).getByText("Confirmar")).toBeOnTheScreen();
    expect(within(block).getByText("Bs 1.199")).toHaveStyle({ fontSize: 40 });
    for (const name of [
      "Sueldos, Bs 5.720, 4 por pagar",
      "Caja de hoy, Bs 860, Esperado · sin cerrar",
      "Fallas, 2, Abiertas",
      "Pausas, 2, Por revisar",
      "Asistencia, 2, Por revisar",
      "Días libres, 1, Por aprobar",
      "Facturas, 1, Por subir",
    ]) {
      expect(await screen.findByRole("button", { name })).toBeOnTheScreen();
    }
    expect(screen.getByTestId("pending-payments-freezes")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      boxShadow: "0 10px 18px -14px rgba(147,97,93,0.9)",
      minHeight: 96,
    });
    expect(screen.queryByText("Cancelar una clase")).toBeNull();
  });

  it("keeps the eight boxes in one order, two in a row on a phone", async () => {
    window(390);
    const screen = await openHome(busyRoutes, busyFaults);

    await screen.findByRole("button", { name: "Pausas, 2, Por revisar" });
    expect(boxRows(screen)).toEqual([
      ["Sueldos", "Caja de hoy"],
      ["Fallas", "Pausas"],
      ["Asistencia", "Días libres"],
      ["Clientas", "Facturas"],
    ]);
  });

  it("puts them four in a row under the payments on a tablet", async () => {
    window(800);
    const screen = await openHome(busyRoutes, busyFaults);

    expect(await screen.findByRole("button", { name: "Fallas, 2, Abiertas" })).toHaveStyle({
      minHeight: 112,
    });
    expect(boxRows(screen)).toEqual([
      ["Sueldos", "Caja de hoy", "Fallas", "Pausas"],
      ["Asistencia", "Días libres", "Clientas", "Facturas"],
    ]);
    expect(screen.getByTestId("administrator-home-to-confirm")).toHaveStyle({
      flexDirection: "row",
    });
  });

  it("says «Todo al día» only with the eight boxes up to date too", async () => {
    window(390);
    const screen = await openHome({ ...closedRoutes(60_000, 25_000), ...nobodyToContact });

    expect(
      await screen.findByRole("button", { name: "Todo al día. No hay pagos por confirmar" }),
    ).toBeOnTheScreen();
    for (const label of [
      "Sueldos",
      "Fallas",
      "Pausas",
      "Asistencia",
      "Días libres",
      "Clientas",
      "Facturas",
    ]) {
      expect(screen.getByRole("button", { name: `${label}, Al día` })).toHaveStyle({
        minHeight: 72,
      });
    }
    // Decision 5.10: every Branch closed and nothing missing.
    expect(screen.getByRole("button", { name: "Caja de hoy, Cuadra" })).toBeOnTheScreen();
  });

  it("only says that no payment waits while something else does", async () => {
    window(390);
    const screen = await openHome(
      { ...closedRoutes(60_000, 25_000), ...nobodyToContact },
      busyFaults,
    );

    await screen.findByRole("button", { name: "Fallas, 2, Abiertas" });
    expect(screen.getByRole("button", { name: "No hay pagos por confirmar" })).toBeOnTheScreen();
    expect(screen.queryByText("Todo al día")).toBeNull();
    // What is up to date stands low, on the ground.
    const calm = screen.getByRole("button", { name: "Pausas, Al día" });
    expect(calm).toHaveStyle({ minHeight: 58 });
    expect(calm).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
  });

  it("never says «Todo al día» over a count it could not read", async () => {
    window(390);
    const screen = await openHome({
      ...closedRoutes(60_000, 25_000),
      ...nobodyToContact,
      "/api/v1/administrator/freezes": () => {
        throw new ApiReadError(500, "internal_error");
      },
    });

    expect(await screen.findByText("No pudimos cargar lo de hoy.")).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Pausas, —" })).toBeOnTheScreen();
    expect(screen.queryByText("Todo al día")).toBeNull();
  });

  it("names a closed box's difference in red (E-D01f)", async () => {
    window(390);
    const screen = await openHome(closedRoutes(58_000, 25_000));

    expect(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 830, Faltan Bs 20" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Faltan Bs 20")).toHaveStyle({ color: "#A04640" });
  });

  it("names the surplus too", async () => {
    window(390);
    const screen = await openHome(closedRoutes(60_000, 25_500));

    expect(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 855, Sobran Bs 5" }),
    ).toBeOnTheScreen();
  });

  it("says how many branches differ on a tablet (E-D01fT)", async () => {
    window(1194);
    const screen = await openHome(closedRoutes(58_000, 25_000));

    expect(
      await screen.findByRole("button", {
        name: "Caja de hoy, Bs 830, Faltan Bs 20 · 1 sucursal",
      }),
    ).toBeOnTheScreen();
  });

  it("loads in its own shape", async () => {
    window(390);
    const never = new Promise<Response>(() => undefined);
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          (path, init) =>
            path === "/api/v1/administrator/payments/pending"
              ? never
              : routeFetcher(homeRoutes())(path, init),
          "administrator",
        )}
      />,
    );

    expect(await screen.findByLabelText("Cargando lo de hoy")).toBeOnTheScreen();
    expect(screen.getByTestId("home-hero-bone", hidden)).toBeOnTheScreen();
    expect(screen.getAllByTestId("home-box-bone", hidden)).toHaveLength(8);
  });

  it("opens Asistencia por revisar and the pending days off from their tiles", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Asistencia, 2, Por revisar" }),
    );
    expect(await screen.findByRole("header", { name: "Asistencia por revisar" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("back-bar"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Días libres, 1, Por aprobar" }),
    );
    expect(await screen.findByRole("header", { name: "Días libres" })).toBeOnTheScreen();
    expect(await screen.findByText(/Pide días libres del/)).toBeOnTheScreen();
  });

  it("opens the payments to confirm from the block", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Por confirmar · 2 · Bs 1.199" }),
    );

    expect(await screen.findByTestId("pending-payment-payment-1")).toBeOnTheScreen();
    expect(screen.getByTestId("pending-payment-payment-2")).toBeOnTheScreen();
  });

  it("opens the faults on the Branch that has them", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    await fireEvent.press(await screen.findByRole("button", { name: "Fallas, 2, Abiertas" }));

    expect(await screen.findByTestId("fault-issue-reformer")).toBeOnTheScreen();
  });

  it("opens Cerrar caja and Pausas from their tiles", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 860, Esperado · sin cerrar" }),
    );
    expect(await screen.findByTestId("cash-close-branch-branch-centro")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("back-bar"));
    await fireEvent.press(await screen.findByRole("button", { name: "Pausas, 2, Por revisar" }));
    expect(
      (await screen.findAllByLabelText("Revisar la pausa de Lucía Fernández")).length,
    ).toBeGreaterThan(0);
  });
});
