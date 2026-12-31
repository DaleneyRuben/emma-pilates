import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, encodeBase64 } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import App from "../../App";
import { readRoutes } from "../profile/profile-test-support";
import { pausedView } from "../subscription/paused-plan-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { baseRoutes, receiptBytes } from "./purchase-test-support";

jest.setTimeout(30_000);

const pickOneReceipt = () => {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: "file:///receipt.png", mimeType: "image/png", width: 10, height: 10 }],
  } as never);
  jest
    .mocked(ImageManipulator.manipulateAsync)
    .mockResolvedValue({ uri: "file:///receipt.jpg", width: 10, height: 10 });
  jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue(encodeBase64(receiptBytes));
};

function regularizeRoutes(
  sent: unknown[],
  regularization = "awaiting_receipt",
  rejectionReason?: string,
) {
  return routeFetcher({
    ...baseRoutes(0),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse(pausedView(sent.length > 0 ? "in_review" : regularization, {}, rejectionReason)),
    "POST /api/v1/uploads": () =>
      jsonResponse({ id: "asset-1", uploadUrl: "/u", expiresAt: "2026-09-21T15:15:00.000Z" }, 201),
    "PUT /api/v1/uploads/asset-1/object": () => new Response(null, { status: 204 }),
    "POST /api/v1/uploads/asset-1/finalize": () =>
      jsonResponse({ id: "asset-1", state: "processing" }, 202),
    "/api/v1/uploads/asset-1": () =>
      jsonResponse({ id: "asset-1", state: "ready", mediaType: "image/jpeg" }),
    "POST /api/v1/payments/payment-9/regularization": (init) => {
      sent.push(JSON.parse(String(init?.body)));
      return jsonResponse({
        regularizationId: "regularization-1",
        paymentId: "payment-9",
        state: "pending",
        submittedAt: "2026-11-27T16:00:00.000Z",
      });
    },
  });
}

async function openRegularize(fetcher: ReturnType<typeof routeFetcher>) {
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(
    () => expect(screen.getByRole("button", { name: "Regularizar mi pago" })).toBeOnTheScreen(),
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("button", { name: "Regularizar mi pago" }));
  await waitFor(() => expect(screen.getByText("Regulariza tu pago")).toBeOnTheScreen());
  return screen;
}

// Follow-up 331 (C-regulariza-tu-pago): the same amount, the studio's QR and
// a new receipt on the observed payment.
describe("Regulariza tu pago", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("asks for the same amount with the studio's QR and a receipt", async () => {
    const screen = await openRegularize(regularizeRoutes([]));

    const hero = within(screen.getByTestId("payment-hero"));
    expect(hero.getByText("Monto exacto")).toBeOnTheScreen();
    expect(hero.getByText("Bs 1.862")).toBeOnTheScreen();
    // The page's own title, over the amount (follow-up 361).
    expect(hero.getByText("Regulariza tu pago")).toBeOnTheScreen();
    expect(
      hero.getByText("Plan Trimestral 36 clases · el mismo monto de tu compra"),
    ).toBeOnTheScreen();
    expect(screen.getByText("1 · Paga con el QR del estudio")).toBeOnTheScreen();
    expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Guardar QR" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Enviar comprobante" })).toBeNull();
    // No deadline, no invoice and no other Plan.
    expect(screen.queryByText(/Envíalo hasta/)).toBeNull();
    expect(screen.queryByTestId("payment-invoice-row")).toBeNull();
    expect(screen.queryByText("Elegir otro plan")).toBeNull();
  });

  it("sends the new receipt on the observed payment and returns to Inicio in review", async () => {
    pickOneReceipt();
    const sent: unknown[] = [];
    const screen = await openRegularize(regularizeRoutes(sent));

    await fireEvent.press(
      screen.getByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );
    await waitFor(
      () => expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled(),
      { timeout: 10_000 },
    );
    // Round 2 (C10r): no loose line over «Enviar comprobante».
    expect(screen.queryByText("El estudio revisa tu pago y te avisa por la app")).toBeNull();
    expect(screen.queryByText(/Escanéalo/)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));

    await waitFor(() => expect(screen.getByTestId("home-pause-card")).toBeOnTheScreen());
    expect(sent).toEqual([{ imageAssetId: "asset-1" }]);
    expect(
      within(screen.getByTestId("home-pause-card")).getByText("Tu pago está en revisión"),
    ).toBeOnTheScreen();
  });

  it("says why the last receipt was refused", async () => {
    const screen = await openRegularize(
      regularizeRoutes([], "rejected", "El comprobante no se lee."),
    );

    expect(
      screen.getByText("Tu comprobante fue rechazado: El comprobante no se lee."),
    ).toBeOnTheScreen();
  });

  // Audit V01-3: the observed payment may be of her next Plan or of one over,
  // which hold nothing, and only its notice leads here.
  describe("from the notice of a payment that holds no Plan in force", () => {
    const { pause, subscription, ...rest } = pausedView("awaiting_receipt");
    const otherObservedPayments = [{ ...pause, planName: "Mensual 8 clases" }];

    it.each([
      ["her next Plan", "active"],
      ["a Plan already over", "expired"],
    ])("asks for the receipt of %s", async (_, status) => {
      const screen = await render(
        <App
          runtime={createClientRuntime(
            routeFetcher({
              ...readRoutes,
              ...baseRoutes(0),
              "/api/v1/clients/current/subscription": () =>
                jsonResponse({ ...rest, status, subscription, otherObservedPayments }),
              "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
              "/api/v1/notifications?limit=50": () =>
                jsonResponse({
                  items: [
                    {
                      id: "notice-1",
                      category: "subscription_payment",
                      type: "payment_observed",
                      title: "Revisa tu pago",
                      message: "Regulariza el pago de tu plan Mensual 8 clases para reservar.",
                      destinationType: "payment",
                      destinationId: "payment-9",
                      createdAt: new Date(Date.now() - 60_000).toISOString(),
                      readAt: null,
                    },
                  ],
                  hasMore: false,
                  nextCursor: null,
                }),
            }),
          )}
        />,
      );
      await fireEvent.press(
        await screen.findByRole("button", { name: /^Notificaciones/ }, { timeout: 10_000 }),
      );
      await fireEvent.press(await screen.findByRole("button", { name: "Regularizar mi pago" }));

      const hero = within(await screen.findByTestId("payment-hero"));
      expect(hero.getByText("Bs 1.862")).toBeOnTheScreen();
      expect(
        hero.getByText("Plan Mensual 8 clases · el mismo monto de tu compra"),
      ).toBeOnTheScreen();
      expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    });
  });
});
