import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { ApiReadError, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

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

describe("the Administrator's home", () => {
  afterEach(async () => {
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
    expect(screen.queryByText("Sin cerrar")).toBeNull();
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

  it("shows the payments to confirm and a tile per pending kind (E-D01)", async () => {
    const screen = await openHome(busyRoutes, busyFaults);
    // Redesign round 2 (E-D01): «Confirmar ›» on the main card, and each tile's icon on a disc.
    expect(
      await within(await screen.findByTestId("administrator-home-to-confirm")).findByText(
        "Confirmar",
      ),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId("home-tile-disc", { includeHiddenElements: true }).length).toBe(6);
    // Audit SC-12 (E-D01 cifra-del-dia): padding 12/14, gap 4, a 36 pt disc with an 18 pt icon.
    expect(screen.getAllByTestId("home-tile-disc", hidden)[0]).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 36,
      width: 36,
    });
    expect(screen.getByTestId("glyph-tool", hidden)).toHaveProp("width", 18);
    // Redesign round 2 (E-D01, stat card §6): 16/14 padding, one 148 height per row.
    expect(screen.getByTestId("pending-payments-equipment-faults")).toHaveStyle({
      minHeight: 148,
      paddingHorizontal: 14,
      paddingVertical: 16,
    });

    const block = await screen.findByRole("button", { name: "Por confirmar · 2 · Bs 1.199" });
    expect(within(block).getByText("Bs 1.199")).toBeOnTheScreen();
    // Redesign round 2 (E-D01): the total stands alone, no «en total».
    expect(within(block).queryByText("en total")).toBeNull();
    expect(within(block).queryByText("Revisar")).toBeNull();
    expect(
      await screen.findByRole("button", { name: "Sueldos, Bs 5.720, 4 por pagar" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 860, Sin cerrar, Esperado" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Fallas de equipos, 2, Abiertas" }),
    ).toBeOnTheScreen();
    const freezes = await screen.findByRole("button", { name: "Pausas, 2, Por revisar" });
    expect(
      within(freezes).getByTestId("glyph-circlePause", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    // E-D01: the two new tiles carry their count only, no tag while something waits.
    const attendance = await screen.findByRole("button", { name: "Asistencia por revisar, 2" });
    // E-D01: the attendance tile's clipboard with a check.
    expect(
      within(attendance).getByTestId("glyph-clipboardCheck", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Días libres por aprobar, 1" }),
    ).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Facturas por subir, 1" })).toBeOnTheScreen();
    // Audit SC-09 (E-D01): every tile's figure in Lora 24, counts like amounts.
    for (const tile of ["pending-payments-equipment-faults", "administrator-home-salaries"]) {
      expect(within(screen.getByTestId(tile)).getByTestId("home-tile-figure")).toHaveStyle({
        fontFamily: "CrimsonPro_600SemiBold",
        fontSize: 26,
      });
    }
    // Test session: the count sat above the chevron; E-D01 centres it in the row.
    expect(
      StyleSheet.flatten(screen.getByTestId("pending-payments-invoices-pill").props.style),
    ).toMatchObject({ alignSelf: "center" });
    expect(screen.queryByText("Cancelar una clase")).toBeNull();
    expect(screen.queryByText("Accesos")).toBeNull();
  });

  it("says «Al día» on every tile with nothing pending (E-D02 in the new mould)", async () => {
    const screen = await openHome(homeRoutes());

    const allClear = await screen.findByTestId("administrator-home-all-clear");
    expect(within(allClear).getByText("Todo al día")).toBeOnTheScreen();
    expect(within(allClear).getByText("No hay pagos por confirmar")).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Sueldos, Bs 0, Al día" })).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Fallas de equipos, 0, Al día" }),
    ).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Pausas, 0, Al día" })).toBeOnTheScreen();
    // E-D01a: the new tiles say «Al día» too.
    expect(
      await screen.findByRole("button", { name: "Asistencia por revisar, 0, Al día" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Días libres por aprobar, 0, Al día" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Facturas por subir, Al día" }),
    ).toBeOnTheScreen();
  });

  // Decision 5.10 (E-D01a, E-D01f, E-D01fT): once every Branch closed, the
  // tile shows what was counted, and a difference instead of «Cuadra ✓».
  it("reads every closed cash box as counted, «Cuadra ✓» (E-D01a)", async () => {
    const screen = await openHome(closedRoutes(60_000, 25_000));

    expect(
      await screen.findByRole("button", {
        name: "Caja de hoy, Bs 850, Cuadra ✓, Contado · 2 sucursales",
      }),
    ).toBeOnTheScreen();
  });

  it("names the shortfall on the tag of a closed box with a difference (E-D01f)", async () => {
    const screen = await openHome(closedRoutes(58_000, 25_000));

    expect(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 830, Faltan Bs 20" }),
    ).toBeOnTheScreen();
    // E-D01f: the difference is a solid Destructivo tag with white words.
    expect(screen.getByTestId("cash-close-entry-pill")).toHaveStyle({
      backgroundColor: "#A04640",
      borderColor: "#A04640",
    });
    expect(screen.getByText("Faltan Bs 20")).toHaveStyle({ color: "#FFFDFA" });
  });

  it("names the surplus too", async () => {
    const screen = await openHome(closedRoutes(60_000, 25_500));

    expect(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 855, Sobran Bs 5" }),
    ).toBeOnTheScreen();
  });

  it("says how many branches differ on a tablet (E-D01fT)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openHome(closedRoutes(58_000, 25_000));

    expect(
      await screen.findByRole("button", {
        name: "Caja de hoy, Bs 830, Faltan Bs 20, 1 sucursal con diferencia",
      }),
    ).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  // E-D01T: on a tablet the payments and Facturas lead the left column, the
  // six tiles fill the right one.
  it("lays the tablet out in two columns (E-D01T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openHome(busyRoutes, busyFaults);

    const lead = within(await screen.findByTestId("administrator-home-lead"));
    expect(lead.getByTestId("administrator-home-to-confirm")).toBeOnTheScreen();
    expect(lead.getByTestId("pending-payments-invoices")).toBeOnTheScreen();
    // Audit 2-64: the drawing is the tablet's only.
    expect(lead.getByTestId("to-confirm-figure", hidden)).toBeOnTheScreen();
    const tiles = within(screen.getByTestId("administrator-home-tiles"));
    expect(tiles.getAllByTestId("home-tile-disc", hidden)).toHaveLength(6);
    jest.restoreAllMocks();
  });

  it("opens Asistencia por revisar and the pending days off from their tiles", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    // Audit 2-64: a phone draws no reformer.
    expect(screen.queryByTestId("to-confirm-figure", hidden)).toBeNull();
    await fireEvent.press(await screen.findByRole("button", { name: "Asistencia por revisar, 2" }));
    expect(await screen.findByRole("header", { name: "Asistencia por revisar" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("back-bar"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Días libres por aprobar, 1" }),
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

    await fireEvent.press(
      await screen.findByRole("button", { name: "Fallas de equipos, 2, Abiertas" }),
    );

    expect(await screen.findByTestId("fault-issue-reformer")).toBeOnTheScreen();
  });

  it("opens Cerrar caja and Pausas from their tiles", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 860, Sin cerrar, Esperado" }),
    );
    expect(await screen.findByTestId("cash-close-branch-branch-centro")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("back-bar"));
    await fireEvent.press(await screen.findByRole("button", { name: "Pausas, 2, Por revisar" }));
    expect(
      (await screen.findAllByLabelText("Revisar la pausa de Lucía Fernández")).length,
    ).toBeGreaterThan(0);
  });
});
