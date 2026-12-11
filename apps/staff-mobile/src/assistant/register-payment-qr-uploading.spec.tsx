import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, expiredOverview, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

type Uploading = (state: { localUri: string; progress: number } | { preparing: true }) => void;
const upload: {
  finish?: () => void;
  calls: number;
  loads: number;
  preparingOnly?: boolean;
} = { calls: 0, loads: 0 };

jest.mock("./load-receipt-upload", () => ({
  loadReceiptUpload: async () => {
    upload.loads += 1;
    return {
      chooseTransferReceipt: (_fetcher: unknown, _source: unknown, onUploading: Uploading) => {
        upload.calls += 1;
        // Android: back from the picker before its photo arrives.
        onUploading({ preparing: true });
        if (!upload.preparingOnly) onUploading({ localUri: "file:///receipt.jpg", progress: 0.4 });
        return new Promise((resolve) => {
          upload.finish = () => resolve({ imageAssetId: "asset-1" });
        });
      },
    };
  },
}));

const png = () =>
  new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });

// Owner's report on 1.3.0: after «Fotografiar comprobante» nothing showed for
// seconds before «Comprobante listo». The Client app's C10u state now shows
// here too: the photo, «Subiendo comprobante» and its progress.
describe("Registrar pago by QR while the receipt uploads", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    upload.calls = 0;
    upload.loads = 0;
    upload.finish = undefined;
    upload.preparingOnly = false;
  });

  it("shows the upload's progress and takes no second receipt meanwhile", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
      "/api/v1/transfer-instructions/qr": png,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
    await fireEvent.press(await screen.findByRole("radio", { name: /^QR/ }));
    // Test session, Android retest: the first photo waited for this module;
    // choosing QR loads it before the camera opens.
    await waitFor(() => expect(upload.loads).toBe(1));

    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));

    expect(await screen.findByText("Subiendo comprobante")).toBeOnTheScreen();
    expect(screen.getByRole("progressbar", { name: "Avance de la subida" })).toHaveProp(
      "accessibilityValue",
      { max: 100, min: 0, now: 40 },
    );
    expect(screen.getByText("40 %")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Fotografiar comprobante" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Elegir de la galería" })).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeDisabled();
    // E-P05d: the button only waits; it keeps its own words.
    expect(screen.getByText("Confirmar Bs 560 por QR")).toBeOnTheScreen();
    expect(screen.queryByText("Espera a que termine de subir")).toBeNull();
    expect(upload.calls).toBe(1);

    upload.finish?.();
    await waitFor(() => expect(screen.getByText("Comprobante listo")).toBeOnTheScreen());
    expect(screen.queryByText("Subiendo comprobante")).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeEnabled();
  });

  // Test session, Android: the picker closed seconds before its photo came;
  // the buttons stayed. Back in the app, the card says so at once.
  it("says «Preparando foto…» between the picker's return and its photo", async () => {
    upload.preparingOnly = true;
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
      "/api/v1/transfer-instructions/qr": png,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
    await fireEvent.press(await screen.findByRole("radio", { name: /^QR/ }));

    await fireEvent.press(screen.getByRole("button", { name: "Elegir de la galería" }));

    expect(await screen.findByText("Preparando foto…")).toBeOnTheScreen();
    expect(screen.queryByText("Subiendo comprobante")).toBeNull();
    expect(screen.queryByRole("button", { name: "Fotografiar comprobante" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Elegir de la galería" })).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeDisabled();
  });
});
