import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, deviceStorage, encodeBase64 } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library/legacy";

import { jsonResponse, routeFetcher } from "../test-support";
import { baseRoutes, intent, openPlanDetail, pngHeader } from "./purchase-test-support";

jest.setTimeout(30_000);

const qrBytes = pngHeader(400, 200);
const saved = "QR guardado en tus fotos";
// E10 (redesign-coverage): the studio is always «Emma Pilates Studio».
const refused =
  "No pudimos guardar el QR. Permite que Emma Pilates Studio agregue fotos en Ajustes.";

async function openPayment(id = intent.id) {
  const screen = await openPlanDetail(
    routeFetcher({
      ...baseRoutes(0),
      "/api/v1/transfer-instructions/qr": () =>
        new Response(qrBytes, { headers: { "Content-Type": "image/png" } }),
      "/api/v1/purchase-intents/current": () => jsonResponse({ ...intent, id }),
      "POST /api/v1/purchase-intents": () => jsonResponse({ ...intent, id }, 201),
    }),
  );
  await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
  await waitFor(() => {
    expect(screen.getByLabelText("Código QR del estudio")).toBeOnTheScreen();
  });
  return screen;
}

// MOB-063, design follow-up 95: «Guardar QR» adds the studio QR to the photo library.
describe("Client payment QR saving", () => {
  afterEach(async () => {
    await cleanup();
    await deviceStorage.setItem("payment-qr-saved", "");
    clearMobileQueryCache();
    jest.mocked(MediaLibrary.requestPermissionsAsync).mockClear();
    jest.mocked(MediaLibrary.saveToLibraryAsync).mockClear();
    jest.mocked(FileSystem.writeAsStringAsync).mockClear();
  });

  it("saves the QR it shows as a photo, asking only to add photos", async () => {
    const screen = await openPayment();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar QR" }));

    // Follow-up 361 (13C): it stays said under the step, and the button goes on.
    expect(await screen.findByText("QR guardado en tus fotos")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Elegir comprobante" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Guardar QR" })).toBeNull();
    expect(MediaLibrary.requestPermissionsAsync).toHaveBeenCalledWith(true, ["photo"]);
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      "file:///cache/emma-pilates-qr.png",
      encodeBase64(qrBytes),
      { encoding: "base64" },
    );
    expect(MediaLibrary.saveToLibraryAsync).toHaveBeenCalledWith(
      "file:///cache/emma-pilates-qr.png",
    );
    expect(screen.queryByText(refused)).toBeNull();
  });

  it("explains a refused permission without saving", async () => {
    jest
      .mocked(MediaLibrary.requestPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never);
    const screen = await openPayment();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar QR" }));

    await waitFor(() => {
      expect(screen.getByText(refused)).toBeOnTheScreen();
    });
    // Rule R07: over the button she pressed, not over the QR.
    expect(within(screen.getByTestId("payment-footer")).getByText(refused)).toBeOnTheScreen();
    // Round 2 (C10a3, C10e): an error, so red.
    expect(screen.getByText(refused)).toHaveStyle({ color: "#A04640" });
    expect(MediaLibrary.saveToLibraryAsync).not.toHaveBeenCalled();
    expect(screen.queryByText(/QR guardado/)).toBeNull();
    expect(screen.getByRole("button", { name: "Guardar QR" })).toBeEnabled();
  });

  it("explains a failed save", async () => {
    jest.mocked(MediaLibrary.saveToLibraryAsync).mockRejectedValueOnce(new Error("disk full"));
    const screen = await openPayment();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar QR" }));

    await waitFor(() => {
      expect(screen.getByText(refused)).toBeOnTheScreen();
    });
  });

  it("saves from the full-screen view's primary button, busy while it saves", async () => {
    let finish: () => void = () => undefined;
    jest.mocked(MediaLibrary.saveToLibraryAsync).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const screen = await openPayment();
    await fireEvent.press(screen.getByRole("button", { name: "Ampliar" }));
    const view = within(screen.getByTestId("full-screen-image"));

    await fireEvent.press(view.getByRole("button", { name: "Guardar QR" }));

    await waitFor(() => {
      expect(view.getByRole("button", { name: "Guardar QR" })).toBeBusy();
    });
    finish();
    await waitFor(() => {
      // UI audit, CLI-058: over the button, in the same words as the payment's own notice.
      expect(within(view.getByTestId("qr-saved-notice")).getByText(saved)).toBeOnTheScreen();
    });
    expect(view.getByRole("button", { name: "Guardar QR" })).not.toBeBusy();
    // Closed, the payment goes on from the receipt.
    await fireEvent.press(view.getByRole("button", { name: "Cerrar" }));
    expect(screen.getByRole("button", { name: "Elegir comprobante" })).toBeOnTheScreen();
  });

  it("remembers it for this purchase only, after closing the app", async () => {
    const first = await openPayment();
    await fireEvent.press(first.getByRole("button", { name: "Guardar QR" }));
    await first.findByRole("button", { name: "Elegir comprobante" });
    await cleanup();
    clearMobileQueryCache();

    const again = await openPayment();
    expect(await again.findByRole("button", { name: "Elegir comprobante" })).toBeOnTheScreen();
    expect(again.getByText("QR guardado en tus fotos")).toBeOnTheScreen();
    await cleanup();
    clearMobileQueryCache();

    const other = await openPayment("intent-2");
    expect(await other.findByRole("button", { name: "Guardar QR" })).toBeEnabled();
    expect(other.queryByText("QR guardado en tus fotos")).toBeNull();
  });
});
