import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { openProfile, readRoutes } from "../profile/profile-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

const mockDownloadInvoice = jest.fn();
jest.mock("./invoice-download", () => ({
  downloadInvoice: (...args: unknown[]) => mockDownloadInvoice(...args),
}));

jest.setTimeout(20_000);

const failure = "No pudimos descargar la factura. Inténtalo de nuevo.";
const ready = {
  paymentId: "payment-1",
  purchaseLabel: "Paquete de 8 clases",
  amountDueCentavos: 50_200,
  paidAt: "2026-11-05T13:30:00.000Z",
  state: "ready",
  voided: false,
  invoiceData: { taxId: "123456", name: "Mariana Quiroga" },
  file: {
    fileName: "factura-000123.pdf",
    mediaType: "application/pdf",
    byteSize: 248_000,
    uploadedAt: "2026-11-05T14:42:00.000Z",
  },
};

const pngPage = () => {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(bytes.buffer).setUint32(16, 1400);
  new DataView(bytes.buffer).setUint32(20, 1980);
  return new Response(bytes, { headers: { "Content-Type": "image/png", "X-Page-Count": "2" } });
};

async function openFailedInvoice() {
  const screen = await openProfile(
    createClientRuntime(
      routeFetcher({
        ...readRoutes,
        "/api/v1/clients/current/invoices": () => jsonResponse({ items: [ready] }),
        "/api/v1/clients/current/invoices/payment-1/file/pages/1": pngPage,
        "/api/v1/clients/current/invoices/payment-1/file/pages/2": pngPage,
      }),
    ),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Facturas" }));
  await fireEvent.press(
    await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
  );
  mockDownloadInvoice.mockRejectedValueOnce(new Error("offline"));
  await fireEvent.press(await screen.findByRole("button", { name: "Descargar" }));
  expect(await screen.findByText(failure)).toBeOnTheScreen();
  return screen;
}

// Tester item 5: the red download notice belongs to the last try only.
describe("The invoice's download failure notice", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    mockDownloadInvoice.mockReset();
  });

  it("goes away when a retry succeeds", async () => {
    const screen = await openFailedInvoice();
    mockDownloadInvoice.mockResolvedValueOnce("shared");

    await fireEvent.press(screen.getByRole("button", { name: "Descargar" }));

    await waitFor(() => expect(screen.queryByText(failure)).toBeNull());
  });

  it("goes away when she opens the viewer", async () => {
    const screen = await openFailedInvoice();

    await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));

    expect(screen.queryByText(failure)).toBeNull();
  });

  // 1-89: the viewer covers the screen, so a download there ended in silence.
  it("shows inside the viewer when the download started there", async () => {
    const screen = await openFailedInvoice();
    await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));
    const viewer = within(await screen.findByTestId("pdf-invoice-viewer"));
    mockDownloadInvoice.mockRejectedValueOnce(new Error("offline"));
    await fireEvent.press(viewer.getByRole("button", { name: "Descargar" }));
    expect(await viewer.findByText(failure)).toBeOnTheScreen();

    mockDownloadInvoice.mockResolvedValueOnce("downloads");
    await fireEvent.press(viewer.getByRole("button", { name: "Descargar" }));
    expect(await viewer.findByText("Guardada en Descargas")).toBeOnTheScreen();
    expect(viewer.queryByText(failure)).toBeNull();
  });

  // 1-90 (C17c8): 16 at each side and over the tab bar, as every other notice.
  it("floats the saved notice with its own margins on the phone", async () => {
    const screen = await openFailedInvoice();
    mockDownloadInvoice.mockResolvedValueOnce("downloads");
    await fireEvent.press(screen.getByRole("button", { name: "Descargar" }));

    const toast = await screen.findByTestId("invoice-toast");
    expect(toast).toHaveStyle({ left: 16, right: 16 });
    expect(StyleSheet.flatten(toast.props.style).bottom).toBeGreaterThanOrEqual(88);
  });
});
