import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, encodeBase64 } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { jsonResponse, routeFetcher } from "../test-support";
import { baseRoutes, intent, openPlanDetail, receiptBytes } from "./purchase-test-support";

jest.setTimeout(30_000);

// Test session on Android (item 5): re-encoding the photo takes seconds there,
// so the payment showed nothing new until it was done.
describe("the receipt the Client just picked", () => {
  afterEach(async () => {
    await cleanup();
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

    await waitFor(() => expect(screen.getByText("Subiendo comprobante")).toBeOnTheScreen());
    expect(
      screen.UNSAFE_root.findAll(
        (node) => node.props.source?.uri === "content://media/receipt.jpg" && node.type === "Image",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: "Sube tu comprobante de transferencia" }),
    ).toBeNull();
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
  });
});
