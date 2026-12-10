import { cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import App from "../../../App";
import { requestedFreeze } from "../freeze-fixtures";
import {
  balonesFault,
  faultsApi,
  reformerFault,
  withFaults,
} from "../../equipment-faults/equipment-faults-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import {
  allRows,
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

  it("shows the payments to confirm and a tile per pending kind (E-D01)", async () => {
    const screen = await openHome(busyRoutes, busyFaults);
    // E47 (redesign E-D01): «Revisar» on the main card, and each tile's icon on a disc.
    expect(
      await within(await screen.findByTestId("administrator-home-to-confirm")).findByText(
        "Revisar",
      ),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId("home-tile-disc", { includeHiddenElements: true }).length).toBe(4);
    // Audit SC-12 (E-D01 cifra-del-dia): padding 12/14, gap 4, a 36 pt disc with an 18 pt icon.
    expect(screen.getAllByTestId("home-tile-disc", hidden)[0]).toHaveStyle({
      backgroundColor: "#F9E7DF",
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

    const block = await screen.findByRole("button", {
      name: "Por confirmar · 2 · Bs 1.199 en total",
    });
    expect(within(block).getByText("Bs 1.199")).toBeOnTheScreen();
    // Audit SC-10 (E-D01): «en total» in compacto-600 after the Lora 34 total.
    expect(within(block).getByText("en total")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
    expect(
      await screen.findByRole("button", { name: "Sueldos, Bs 5.720, 4 por pagar" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 860, Sin cerrar" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Fallas de equipos, 2, Abiertas" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Congelamientos, 2, Por revisar" }),
    ).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Facturas por subir, 1" })).toBeOnTheScreen();
    // Audit SC-09 (E-D01): every tile's figure in Lora 24, counts like amounts.
    for (const tile of ["pending-payments-equipment-faults", "administrator-home-salaries"]) {
      expect(within(screen.getByTestId(tile)).getByTestId("home-tile-figure")).toHaveStyle({
        fontFamily: "Lora_500Medium",
        fontSize: 24,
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
    expect(
      await screen.findByRole("button", { name: "Congelamientos, 0, Al día" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Facturas por subir, Al día" }),
    ).toBeOnTheScreen();
  });

  it("reads a closed cash box as «Al día»", async () => {
    const screen = await openHome(
      homeRoutes({
        "/api/v1/cash-closes/today": () =>
          jsonResponse({
            branchId: "branch-centro",
            businessDate: today,
            expectedCentavos: 86_000,
            cashPaymentCount: 3,
            close: { id: "close-1" },
          }),
      }),
    );

    expect(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 860, Al día" }),
    ).toBeOnTheScreen();
  });

  it("opens the payments to confirm from the block", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Por confirmar · 2 · Bs 1.199 en total" }),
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

  it("opens Cerrar caja and Congelamientos from their tiles", async () => {
    const screen = await openHome(busyRoutes, busyFaults);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Caja de hoy, Bs 860, Sin cerrar" }),
    );
    expect(await screen.findByTestId("cash-close-branch-branch-centro")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("back-bar"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Congelamientos, 2, Por revisar" }),
    );
    expect(
      (await screen.findAllByLabelText("Revisar congelamiento de Lucía Fernández")).length,
    ).toBeGreaterThan(0);
  });
});
