import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { encodeBase64 } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

// Shared by the purchase-flow and payment QR specs: a Client with no Plan
// buying «Paquete de 8 clases» by transfer.
export const profile = {
  id: "client-1",
  name: "Mariana Peña",
  email: "mariana@example.com",
  phone: null,
  referralCode: "REF-MARIANA",
};
export const plan = {
  id: "plan-8",
  name: "Paquete de 8 clases",
  durationDays: 30,
  weeklyClassCap: null,
  durationMonths: 1,
  classAllowance: 8,
  priceCentavos: 56_000,
};
export const intent = {
  id: "intent-1",
  planId: plan.id,
  planName: plan.name,
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 8,
  planPriceCentavos: 56_000,
  creditReservedCentavos: 0,
  amountDueCentavos: 56_000,
  state: "open",
  receiptAttached: false,
  createdAt: "2026-10-08T14:00:00.000Z",
  expiresAt: "2026-10-09T14:00:00.000Z",
};
export const payment = {
  id: "payment-1",
  method: "transfer",
  state: "pending",
  planId: plan.id,
  planName: plan.name,
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 8,
  planPriceCentavos: 56_000,
  creditAppliedCentavos: 0,
  amountDueCentavos: 56_000,
  submittedAt: "2026-09-21T16:00:00.000Z",
  decidedAt: null,
  rejectionReason: null,
  subscriptionId: null,
};
export const instructions = {
  beneficiaryName: "Emma Pilates Studio",
  bankName: "Banco Local",
  accountNumber: "0000000000",
  qrImageUrl: "/api/v1/transfer-instructions/qr",
};
export const receiptBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

export const baseRoutes = (credit: number) => ({
  "/api/v1/clients/current": () => jsonResponse(profile),
  "/api/v1/clients/current/subscription": () =>
    jsonResponse({ status: "none", subscription: null }),
  "/api/v1/clients/current/credit": () =>
    jsonResponse({ availableCentavos: credit, reservedCentavos: 0, activity: [] }),
  "/api/v1/plans": () => jsonResponse([plan]),
  "/api/v1/plans/plan-8": () => jsonResponse(plan),
  "/api/v1/purchase-intents/current": () => jsonResponse(intent),
  "/api/v1/transfer-instructions": () => jsonResponse(instructions),
  "/api/v1/transfer-instructions/qr": () =>
    new Response(receiptBytes, {
      status: 200,
      headers: { "Content-Type": "image/png" },
    }),
  "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
});

export async function openPlanDetail(
  fetcher: ReturnType<typeof routeFetcher>,
  overrides: Parameters<typeof createClientRuntime>[1] = {},
  /** Mi plan, where a guest buys while her free class is still ahead. */
  from: "Inicio" | "Mi plan" = "Inicio",
) {
  // Inicio shows an open purchase first: there is none until she starts it here.
  let started = false;
  const beforeBuying = ((input: string, init?: RequestInit) => {
    if (input === "/api/v1/purchase-intents" && init?.method === "POST") started = true;
    return input === "/api/v1/purchase-intents/current" && !started
      ? Promise.resolve(jsonResponse({ code: "purchase_intent_not_found" }, 404))
      : fetcher(input, init);
  }) as typeof globalThis.fetch;
  const screen = await render(<App runtime={createClientRuntime(beforeBuying, overrides)} />);
  if (from === "Mi plan") {
    await screen.findByText(/^Hola, /, {}, { timeout: 10_000 });
    await fireEvent.press(screen.getByRole("tab", { name: /^Perfil$/ }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
  }
  await waitFor(
    () => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));
  await waitFor(() => {
    expect(screen.getByRole("button", { name: /^Paquete de 8 clases,/ })).toBeOnTheScreen();
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Paquete de 8 clases,/ }));
  await waitFor(() => {
    expect(screen.getByText("Total")).toBeOnTheScreen();
  });
  return screen;
}

// A PNG signature followed by an IHDR chunk for the given size.
export function pngHeader(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

/** The photo picker gives this photo, whatever she picks. */
export function pickReceiptPhoto() {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: "file:///receipt.png", width: 10, height: 10 }],
  } as never);
  jest
    .mocked(ImageManipulator.manipulateAsync)
    .mockResolvedValue({ uri: "file:///receipt.jpg", width: 10, height: 10 });
  jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue(encodeBase64(receiptBytes));
}

/** Uploading a receipt and attaching it to «intent-1». */
export const uploadRoutes = {
  "POST /api/v1/uploads": () =>
    jsonResponse(
      {
        id: "asset-1",
        uploadUrl: "/api/v1/uploads/asset-1/object",
        expiresAt: "2026-10-08T14:15:00.000Z",
      },
      201,
    ),
  "PUT /api/v1/uploads/asset-1/object": () => new Response(null, { status: 204 }),
  "POST /api/v1/uploads/asset-1/finalize": () =>
    jsonResponse({ id: "asset-1", state: "processing" }, 202),
  "/api/v1/uploads/asset-1": () =>
    jsonResponse({ id: "asset-1", state: "ready", mediaType: "image/jpeg" }),
  "POST /api/v1/purchase-intents/intent-1/receipt": () =>
    jsonResponse({ ...intent, receiptAttached: true }),
};
