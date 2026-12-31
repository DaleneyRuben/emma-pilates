import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";

import { assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { jsonResponse } from "../test-support";

jest.setTimeout(20_000);

const question = "¿Cuánto efectivo hay en la caja?";
const day = {
  branchId: "branch-centro",
  businessDate: "2026-10-23",
  expectedCentavos: 0,
  cashPaymentCount: 0,
  close: null,
};
const later = { expectedCentavos: 47_600, cashPaymentCount: 1 };

/** A cash payment of Bs 476 comes in once Caja is open. */
async function openCaja(before: object, after: object) {
  const posted: unknown[] = [];
  let read = before;
  const screen = await openClientSearch({
    ...assistantRoutes(),
    "/api/v1/cash-closes/today?branchId=branch-centro": () => jsonResponse(read),
    "POST /api/v1/cash-closes": (init) => {
      const body = JSON.parse(String(init?.body)) as { expectedCentavos?: number };
      posted.push(body);
      if (body.expectedCentavos === 47_600) {
        return jsonResponse(
          {
            ...day,
            ...later,
            id: "close-1",
            countedCentavos: 47_600,
            differenceCentavos: 0,
            note: null,
            closedAt: "2026-10-23T23:05:00.000Z",
            closedByName: "Camila Rojas",
          },
          201,
        );
      }
      read = after;
      return jsonResponse({ code: "cash_close_expected_changed" }, 409);
    },
  });
  await fireEvent.press(screen.getByTestId("tab-cash"));
  return { posted, screen };
}

const confirm = async (screen: Awaited<ReturnType<typeof openCaja>>["screen"]) =>
  fireEvent.press(await screen.findByTestId("cash-close-confirm"));

// V01-7: a close is never edited, so money that came in while the drawer was
// counted is counted before anything is saved.
describe("Cerrar caja while a payment comes in", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the new total and asks to count again after closing in zero", async () => {
    const { posted, screen } = await openCaja(day, { ...day, ...later });

    await fireEvent.press(await screen.findByTestId("cash-close-zero"));
    await confirm(screen);

    expect(
      await screen.findByText(
        "Entró otro pago: ahora se esperan Bs 476 en efectivo. Cuenta otra vez.",
      ),
    ).toBeOnTheScreen();
    // E-S08c: the plain strip, its icon by the first line.
    const notice = screen.getByTestId("cash-close-notice");
    expect(notice).toHaveStyle({ alignItems: "flex-start", gap: 8 });
    expect(notice).not.toHaveStyle({ borderWidth: 1 });
    expect(posted).toEqual([
      { branchId: "branch-centro", countedCentavos: 0, expectedCentavos: 0, note: null },
    ]);
    expect(screen.queryByText("Caja cerrada")).toBeNull();
    expect(screen.getByRole("button", { name: "Cerrar caja" })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText(question), "476");
    await fireEvent.press(screen.getByTestId("cash-close-submit"));
    await confirm(screen);
    expect(await screen.findByText("Caja cerrada")).toBeOnTheScreen();
    expect(posted[1]).toMatchObject({ countedCentavos: 47_600, expectedCentavos: 47_600 });
    expect(screen.queryByText(/^Entró otro pago/)).toBeNull();
  });

  // V13-6: a sale voided while Caja was open came out only on the next visit.
  it("shows the sales voided until the close, not until Caja was opened", async () => {
    const open = { ...day, ...later, voidedCashCentavos: 19_040 };
    const close = {
      ...day,
      ...later,
      id: "close-1",
      countedCentavos: 47_600,
      differenceCentavos: 0,
      note: null,
      closedAt: "2026-10-23T23:05:00.000Z",
      closedByName: "Camila Rojas",
    };
    let read: object = open;
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/cash-closes/today?branchId=branch-centro": () => jsonResponse(read),
      "POST /api/v1/cash-closes": () => {
        read = { ...open, close, voidedCashCentavos: 23_800 };
        return jsonResponse(close, 201);
      },
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));
    await fireEvent.changeText(await screen.findByLabelText(question), "476");
    await fireEvent.press(screen.getByTestId("cash-close-submit"));
    await confirm(screen);

    expect(await screen.findByText("Caja cerrada")).toBeOnTheScreen();
    expect(
      await screen.findByLabelText("Ventas anuladas (efectivo en caja), Bs 238"),
    ).toBeOnTheScreen();
  });

  it("empties the old count, keeps the note, and never tells a blind count the total", async () => {
    const blind = { ...day, expectedCentavos: 10_000, cashPaymentCount: 1, blindCount: true };
    const { posted, screen } = await openCaja(blind, { ...blind, ...later });

    await fireEvent.changeText(await screen.findByLabelText(question), "100");
    await fireEvent.changeText(screen.getByLabelText("Nota (opcional)"), "Sin cambio");
    await fireEvent.press(screen.getByTestId("cash-close-submit"));
    await confirm(screen);

    expect(await screen.findByText("Entró otro pago. Cuenta otra vez.")).toBeOnTheScreen();
    expect(posted[0]).toMatchObject({ countedCentavos: 10_000, expectedCentavos: 10_000 });
    expect(screen.queryByText(/476/)).toBeNull();
    await waitFor(() => expect(screen.getByLabelText(question)).toHaveProp("value", ""));
    expect(screen.getByLabelText("Nota (opcional)")).toHaveProp("value", "Sin cambio");
  });
});
