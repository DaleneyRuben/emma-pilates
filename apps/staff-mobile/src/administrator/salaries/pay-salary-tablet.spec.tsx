import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { allRows, homeRoutes, staffPay, staffPayPath } from "./salaries-test-support";

jest.setTimeout(20_000);

jest.mock("../../assistant/load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: async () => ({ imageAssetId: "asset-receipt" }),
  }),
}));

async function changeAmount(screen: Awaited<ReturnType<typeof render>>, from: string, to: string) {
  await fireEvent.press(screen.getByRole("button", { name: `Monto, ${from}, Cambiar` }));
  await fireEvent.changeText(screen.getByTestId("salary-amount-input"), to);
  await fireEvent.press(screen.getByTestId("salary-amount-confirm"));
}

// Review of #439: on a tablet Pagar sueldo first stands in Sueldos' panel;
// opening her lines turns it into the list column of a pushed screen, which
// keeps what she already did there, and the panel sees what she does next.
describe("Pagar sueldo on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("keeps the amount and the receipt when her lines open beside it", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher(homeRoutes({ [staffPayPath]: () => jsonResponse(staffPay(allRows)) })),
          "administrator",
        )}
      />,
    );
    await fireEvent.press(
      await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }),
    );
    await screen.findByRole("header", { name: "Sofía Mercado" });

    await changeAmount(screen, "Bs 450,00", "400");
    await act(async () => {
      fireEvent.press(screen.getByRole("button", { name: "Comprobante, Adjuntar" }));
    });
    expect(await screen.findByRole("button", { name: "Comprobante, Adjunto" })).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 no vino" }),
    );
    const list = () => within(screen.getByTestId("pay-salary-split-list"));
    await waitFor(() => expect(screen.getByTestId("pay-salary-split-list")).toBeOnTheScreen());
    expect(list().getByRole("button", { name: "Comprobante, Adjunto" })).toBeOnTheScreen();
    expect(list().getByRole("button", { name: "Monto, Bs 400,00, Cambiar" })).toBeOnTheScreen();
    expect(list().getByRole("button", { name: "Marcar como pagado" })).toBeEnabled();

    // What she changes beside her lines is what Sueldos' panel shows on return.
    await fireEvent.press(list().getByRole("button", { name: "Monto, Bs 400,00, Cambiar" }));
    await fireEvent.changeText(screen.getByTestId("salary-amount-input"), "420");
    await fireEvent.press(screen.getByTestId("salary-amount-confirm"));
    await fireEvent.press(list().getByRole("button", { name: /Sueldos/ }));
    await waitFor(() => expect(screen.queryByTestId("pay-salary-split-list")).toBeNull());
    expect(
      await screen.findByRole("button", { name: "Monto, Bs 420,00, Cambiar" }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Comprobante, Adjunto" })).toBeOnTheScreen();
  });
});
