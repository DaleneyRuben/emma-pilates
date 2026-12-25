import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, encodeBase64 } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { AppState } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import { forgetReceipt } from "./kept-receipt";
import { baseRoutes, intent, openPlanDetail, receiptBytes } from "./purchase-test-support";

jest.setTimeout(30_000);

// Test session on Android (item 5): re-encoding the photo takes seconds there,
// so the payment showed nothing new until it was done.
describe("the receipt the Client just picked", () => {
  afterEach(async () => {
    await cleanup();
    // A photo still on its way up is kept when it ends: not for the next test.
    await forgetReceipt();
    clearMobileQueryCache();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockReset();
    jest.mocked(ImageManipulator.manipulateAsync).mockReset();
  });

  it("shows its photo uploading at once, before it is re-encoded, and takes no second tap", async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "content://media/receipt.jpg", width: 3000, height: 4000 }],
    } as never);
    jest
      .mocked(ImageManipulator.manipulateAsync)
      .mockImplementation(() => new Promise(() => undefined));
    jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue(encodeBase64(receiptBytes));
    const screen = await openPlanDetail(
      routeFetcher({
        ...baseRoutes(0),
        "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
        "/api/v1/clients/current/invoice-data": () =>
          jsonResponse({ invoiceData: null, savedInvoiceData: null, invoiceEveryPayment: false }),
      }),
    );
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );

    await waitFor(() => expect(screen.getByText("Subiendo · 0 %")).toBeOnTheScreen());
    expect(screen.getByTestId("payment-receipt-photo")).toHaveProp("source", {
      uri: "content://media/receipt.jpg",
    });
    expect(
      screen.queryByRole("button", { name: "Sube tu comprobante de transferencia" }),
    ).toBeNull();
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
  });

  // Test session, Android: the picker closed seconds before its photo came,
  // and «Elegir comprobante» stayed. Back in the app, the row says so.
  it("says «Preparando foto…» from the picker's return until its photo arrives", async () => {
    let listener: ((state: string) => void) | undefined;
    const subscribe = jest.spyOn(AppState, "addEventListener").mockImplementation(((
      _type: string,
      handler: (state: string) => void,
    ) => {
      listener = handler;
      return { remove: jest.fn() };
    }) as never);
    try {
      let finishPicking: (() => void) | undefined;
      jest.mocked(ImagePicker.launchImageLibraryAsync).mockImplementation(
        () =>
          new Promise((resolve) => {
            listener?.("background");
            listener?.("active");
            finishPicking = () => resolve({ canceled: true, assets: null } as never);
          }),
      );
      const screen = await openPlanDetail(
        routeFetcher({
          ...baseRoutes(0),
          "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
          "/api/v1/clients/current/invoice-data": () =>
            jsonResponse({ invoiceData: null, savedInvoiceData: null, invoiceEveryPayment: false }),
        }),
      );
      await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
      await fireEvent.press(
        await screen.findByRole("button", { name: "Sube tu comprobante de transferencia" }),
      );

      expect(await screen.findByText("Preparando foto…")).toBeOnTheScreen();
      expect(
        screen.queryByRole("button", { name: "Sube tu comprobante de transferencia" }),
      ).toBeNull();
      expect(screen.getByTestId("payment-submit")).toBeDisabled();

      // She cancelled after all: the row to choose one comes back.
      finishPicking?.();
      expect(
        await screen.findByRole("button", { name: "Sube tu comprobante de transferencia" }),
      ).toBeOnTheScreen();
    } finally {
      subscribe.mockRestore();
    }
  });
});
