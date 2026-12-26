import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, expiredOverview, openLucia, planQuotes } from "./assistant-fixtures";

jest.setTimeout(30_000);

jest.mock("./load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({ chooseTransferReceipt: async () => null }),
}));

const base = "/api/v1/assistant/clients/client-lucia";

// Owner, 2026-12-23 (idea 9): cash and QR follow the chosen start date.
describe("the amount of the chosen start date at the desk", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("collects the list price past the last day, in cash and by QR", async () => {
    const lastDay = addCivilDays(boliviaCivilDate(new Date()), 2);
    const late = addCivilDays(lastDay, 1);
    const holds: { startsOn: string; expectedAmountCentavos: number }[] = [];
    const screen = await openLucia({
      ...assistantRoutes(),
      [base]: () => jsonResponse(expiredOverview),
      [`${base}/plan-quotes`]: () =>
        jsonResponse({
          ...planQuotes,
          plans: [
            {
              ...planQuotes.plans[0],
              priceCentavos: 47_600,
              listPriceCentavos: 56_000,
              discountStartsBy: lastDay,
            },
          ],
        }),
      [`POST ${base}/qr-hold`]: (init) => {
        const body = JSON.parse(String(init?.body)) as (typeof holds)[number];
        holds.push(body);
        return jsonResponse({
          amountDueCentavos: body.expectedAmountCentavos,
          heldUntil: "2099-01-01T12:15:00.000Z",
        });
      },
      [`DELETE ${base}/qr-hold`]: () => new Response(null, { status: 204 }),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));

    expect(
      await screen.findByText(`Con 15 % de descuento, hasta el ${formatListDate(lastDay)}.`),
    ).toBeOnTheScreen();
    const block = within(screen.getByTestId("payment-charge-block"));
    expect(block.getByText("Descuento · −Bs 84")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    expect(screen.getByRole("button", { name: "Confirmar Bs 476 en efectivo" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(`start-date-${late}`));
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" })).toBeOnTheScreen();
    expect(block.queryByText(/^Precio|^Descuento/)).toBeNull();

    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    await screen.findByTestId("studio-qr-card");
    await fireEvent.press(screen.getByTestId(`start-date-${lastDay}`));
    await waitFor(() =>
      expect(holds).toEqual([
        expect.objectContaining({ startsOn: late, expectedAmountCentavos: 56_000 }),
        expect.objectContaining({ startsOn: lastDay, expectedAmountCentavos: 47_600 }),
      ]),
    );
  });
});
