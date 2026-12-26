import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { issued, paymentId, staffMember } from "./invoices-flow-fixtures";

const mockPickImage = jest.fn();
const mockUploadImage = jest.fn();
jest.mock("../uploads/load-image-upload", () => ({
  loadImageUpload: () =>
    Promise.resolve({ pickImage: mockPickImage, uploadImage: mockUploadImage }),
}));

jest.setTimeout(20_000);

// Jest's Modal never reports its dismissal: the sheet's one-second fallback.
const sheetClosed = () => act(() => new Promise((resolve) => setTimeout(resolve, 1100)));

const replaced = { ...issued, file: { ...issued.file, fileName: "factura-nueva.jpg" } };

async function openIssued() {
  const attach = jest.fn();
  const screen = await render(
    <App
      runtime={createStaffRuntime(
        routeFetcher({
          "/api/v1/staff-members/current": () => jsonResponse(staffMember("administrator")),
          "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
          "/api/v1/administrator/payments/pending": () => jsonResponse([]),
          "/api/v1/staff/invoices": () => jsonResponse({ items: [issued] }),
          [`/api/v1/staff/payments/${paymentId}/invoice`]: () => jsonResponse(issued),
          [`PUT /api/v1/staff/payments/${paymentId}/invoice`]: (init) => {
            attach(JSON.parse(String(init?.body)));
            return jsonResponse(replaced);
          },
        }),
        "administrator",
      )}
    />,
  );
  await fireEvent.press(await screen.findByRole("button", { name: "Facturas, 1, Por subir" }));
  await fireEvent.press(await screen.findByRole("button", { name: /Mariana Quiroga, NIT 123456/ }));
  expect(await screen.findByText("factura-000123.jpg")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Reemplazar" }));
  await fireEvent.press(await screen.findByRole("button", { name: "Elegir una imagen" }));
  await sheetClosed();
  return { attach, screen };
}

// Audit 2-111 (E-D20, E-D21, E-D27): «Reemplazar» shows the chosen file and
// «Subir factura» puts it in place of the one already uploaded.
describe("replacing an uploaded invoice", () => {
  beforeEach(() => {
    mockPickImage.mockResolvedValue({
      uri: "file:///factura-nueva.jpg",
      bytes: new Uint8Array([1]),
      fileName: "factura-nueva.jpg",
    });
    mockUploadImage.mockResolvedValue("asset-9");
  });
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.clearAllMocks();
  });

  it("shows the chosen file and uploads it in place of the old one", async () => {
    const { attach, screen } = await openIssued();

    expect(await screen.findByText("Factura lista")).toBeOnTheScreen();
    expect(screen.queryByText("factura-000123.jpg")).toBeNull();
    expect(screen.queryByRole("button", { name: "Quitar factura" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Subir factura" }));

    await waitFor(() =>
      expect(attach).toHaveBeenCalledWith({
        imageAssetId: "asset-9",
        fileName: "factura-nueva.jpg",
      }),
    );
    expect(await screen.findByText("factura-nueva.jpg")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reemplazar" })).toBeOnTheScreen();
  });

  it("goes back to the uploaded invoice when the chosen file is removed", async () => {
    const { attach, screen } = await openIssued();

    await fireEvent.press(await screen.findByRole("button", { name: "Quitar archivo" }));

    expect(await screen.findByText("factura-000123.jpg")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reemplazar" })).toBeOnTheScreen();
    expect(attach).not.toHaveBeenCalled();
  });
});
