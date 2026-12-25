import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { encodeBase64 } from "@pilates/mobile-core";
import { forgetReceipt } from "./kept-receipt";
import {
  baseRoutes,
  instructions,
  intent,
  openPlanDetail,
  payment,
  plan,
  receiptBytes,
} from "./purchase-test-support";

jest.setTimeout(30_000);

describe("Client purchase flow", () => {
  afterEach(async () => {
    await cleanup();
    // A photo still on its way up is kept when it ends: not for the next test.
    await forgetReceipt();
    clearMobileQueryCache();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockReset();
    jest.mocked(FileSystem.readAsStringAsync).mockReset();
  });

  it("shows the full price on the Plan detail, never Credit, and opens the transfer payment (PAY-005)", async () => {
    const created = jest.fn();
    const instructionsRequested = jest.fn(() => jsonResponse(instructions));
    const fetcher = routeFetcher({
      ...baseRoutes(6000),
      "/api/v1/transfer-instructions": instructionsRequested,
      "POST /api/v1/purchase-intents": (init) => {
        created(init?.headers, JSON.parse(String(init?.body)));
        return jsonResponse(intent, 201);
      },
    });
    const screen = await openPlanDetail(fetcher);

    // A store build's API answer may still carry a balance; it is ignored.
    expect(screen.queryByText("Crédito aplicado")).toBeNull();
    expect(screen.queryByText(/crédito/)).toBeNull();
    expect(screen.getAllByText("Bs 560").length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));

    await waitFor(() => {
      expect(screen.getByText("Monto exacto")).toBeOnTheScreen();
    });
    expect(created).toHaveBeenCalledWith(
      expect.objectContaining({ "idempotency-key": expect.any(String) }),
      { planId: "plan-8", startsOn: "2026-10-08", expectedAmountCentavos: 56_000 },
    );
    expect(screen.getAllByText("Bs 560").length).toBeGreaterThan(0);
    expect(screen.queryByText(/crédito/)).toBeNull();
    // Round 2 (C10): no «Escanéalo…» line beside the QR.
    expect(screen.queryByText(/Escanéalo/)).toBeNull();
    expect(screen.queryByText("El estudio revisa tu pago y te avisa por la app")).toBeNull();
    await waitFor(() => {
      expect(screen.getByLabelText("Código QR del estudio")).toBeOnTheScreen();
    });
    // PAY-003: the QR is the only instruction; no bank details are read or shown.
    expect(instructionsRequested).not.toHaveBeenCalled();
    expect(screen.queryByText("Emma Pilates Studio")).toBeNull();
    expect(screen.queryByText(/Cuenta/)).toBeNull();
    // Follow-up 361: one solid button, which starts by saving the QR.
    expect(screen.getByRole("button", { name: "Guardar QR" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Enviar comprobante" })).toBeNull();
  });

  it("uploads the chosen receipt, waits for verification, attaches it, and submits the transfer", async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [
        {
          uri: "file:///receipt.png",
          mimeType: "image/png",
          fileSize: receiptBytes.byteLength,
          width: 10,
          height: 10,
        },
      ],
    } as never);
    jest
      .mocked(ImageManipulator.manipulateAsync)
      .mockResolvedValue({ uri: "file:///receipt.jpg", width: 10, height: 10 });
    jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue(encodeBase64(receiptBytes));
    const calls: string[] = [];
    let statusReads = 0;
    const fetcher = routeFetcher({
      ...baseRoutes(6000),
      "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
      "POST /api/v1/uploads": (init) => {
        calls.push(`upload ${String(init?.body)}`);
        return jsonResponse(
          {
            id: "asset-1",
            uploadUrl: "/api/v1/uploads/asset-1/object",
            expiresAt: "2026-09-21T15:15:00.000Z",
          },
          201,
        );
      },
      "PUT /api/v1/uploads/asset-1/object": (init) => {
        calls.push(`put ${(init?.headers as Record<string, string>)["Content-Type"]}`);
        return new Response(null, { status: 204 });
      },
      "POST /api/v1/uploads/asset-1/finalize": () => {
        calls.push("finalize");
        return jsonResponse({ id: "asset-1", state: "processing" }, 202);
      },
      "/api/v1/uploads/asset-1": () => {
        statusReads += 1;
        return jsonResponse({
          id: "asset-1",
          state: statusReads < 2 ? "processing" : "ready",
          mediaType: "image/jpeg",
        });
      },
      "POST /api/v1/purchase-intents/intent-1/receipt": (init) => {
        calls.push(`attach ${String(init?.body)}`);
        return jsonResponse({ ...intent, receiptAttached: true });
      },
      "POST /api/v1/purchase-intents/intent-1/submit": () => {
        calls.push("submit");
        return jsonResponse(payment, 201);
      },
      // No Payment until the receipt is sent (follow-up 246).
      "/api/v1/payments/current": () =>
        calls.includes("submit")
          ? jsonResponse(payment)
          : jsonResponse({ code: "payment_not_found" }, 404),
    });
    const screen = await openPlanDetail(fetcher);
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Sube tu comprobante de transferencia" }),
      ).toBeOnTheScreen();
    });

    await fireEvent.press(
      screen.getByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );

    await waitFor(
      () => {
        expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled();
      },
      { timeout: 10_000 },
    );
    const checksum = require("node:crypto")
      .createHash("sha256")
      .update(receiptBytes)
      .digest("base64");
    expect(calls).toEqual([
      `upload ${JSON.stringify({ purpose: "transfer_receipt", mediaType: "image/jpeg", byteSize: 8, checksum })}`,
      "put image/jpeg",
      "finalize",
      `attach ${JSON.stringify({ imageAssetId: "asset-1" })}`,
    ]);
    expect(screen.getByLabelText("Comprobante adjunto")).toBeOnTheScreen();
    // Walkthrough n.º 23 (C10b): «Cambiar» is its own button now.
    expect(screen.getByRole("button", { name: "Cambiar" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));

    await waitFor(() => {
      expect(screen.getByText("Tu pago está en revisión")).toBeOnTheScreen();
    });
    expect(calls.at(-1)).toBe("submit");
    // Review of FIX-043: the Plans screen under the payment must not open a
    // second Estado del pago when the payment turns pending.
    // Round 2 (C11): one short line, with the facts and «Listo».
    expect(screen.getAllByText("Suele tomar unos minutos en horario de atención.")).toHaveLength(1);
    expect(screen.queryByText(/Nuestro equipo está revisando/)).toBeNull();
    expect(screen.getByTestId("payment-status-facts")).toBeOnTheScreen();
    expect(screen.getByText("Monto")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Listo" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    // Walkthrough n.º 22: Inicio says the payment is in review, never «Comprar un plan».
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Ver estado del pago" })).toBeOnTheScreen();
    });
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
  });

  it("never buys with Credit, even when an older API reports enough of it (PAY-005)", async () => {
    const purchased = jest.fn();
    const fetcher = routeFetcher({
      ...baseRoutes(60_000),
      "POST /api/v1/credit-purchases": () => {
        purchased();
        return jsonResponse({}, 409);
      },
      "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
    });
    const screen = await openPlanDetail(fetcher);

    expect(screen.queryByText("−Bs 560")).toBeNull();
    expect(screen.queryByText("Bs 0")).toBeNull();
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));

    await waitFor(() => {
      expect(screen.getByText("Monto exacto")).toBeOnTheScreen();
    });
    expect(purchased).not.toHaveBeenCalled();
  });

  it("explains a start before her booked guest class (FIX-019)", async () => {
    const fetcher = routeFetcher({
      ...baseRoutes(0),
      "POST /api/v1/purchase-intents": () =>
        jsonResponse({ code: "start_date_before_booked_class" }, 409),
    });
    const screen = await openPlanDetail(fetcher);

    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));

    expect(
      await screen.findByText("Elige un inicio después de tu clase reservada."),
    ).toBeOnTheScreen();
  });

  // Audit 4-35 (ADR-0019): she never owes an amount she did not see.
  it("asks about a price that changed before sending another receipt", async () => {
    const sent: unknown[] = [];
    const fetcher = routeFetcher({
      ...baseRoutes(0),
      "/api/v1/plans/plan-8": () => jsonResponse(plan),
      "/api/v1/payments/current": () =>
        jsonResponse({ ...payment, state: "rejected", amountDueCentavos: 47_600 }),
      "POST /api/v1/purchase-intents": (init) => {
        sent.push(JSON.parse(String(init?.body)));
        return sent.length === 1
          ? jsonResponse(
              {
                code: "price_changed",
                amountDueCentavos: 56_000,
                listPriceCentavos: 56_000,
                reason: "founder_places_gone",
              },
              409,
            )
          : jsonResponse(intent, 201);
      },
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Subir otro comprobante" }, { timeout: 10_000 }),
    );

    expect(await screen.findByText("El precio cambió")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("price-changed-confirm"));
    expect(await screen.findByText("Monto exacto")).toBeOnTheScreen();
    expect(sent).toEqual([
      expect.objectContaining({ expectedAmountCentavos: 47_600 }),
      expect.objectContaining({ expectedAmountCentavos: 56_000 }),
    ]);
  });

  it("explains a rejected transfer and offers a new receipt", async () => {
    const fetcher = routeFetcher({
      ...baseRoutes(0),
      "/api/v1/payments/current": () =>
        jsonResponse({
          ...payment,
          state: "rejected",
          decidedAt: "2026-09-21T17:00:00.000Z",
          rejectionReason: "El monto no coincide con el plan.",
        }),
      "/api/v1/notifications?limit=50": () =>
        jsonResponse({
          items: [
            {
              id: "n1",
              category: "subscription_payment",
              type: "payment_rejected",
              title: "Comprobante rechazado",
              message:
                "Motivo: El monto no coincide con el plan. Sube uno nuevo para activar tu plan.",
              destinationType: "payment",
              destinationId: "payment-1",
              createdAt: "2026-09-21T17:00:00.000Z",
              readAt: null,
            },
          ],
          hasMore: false,
          nextCursor: null,
        }),
      "POST /api/v1/notifications/n1/read": () => jsonResponse({ marked: 1 }),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await waitFor(
      () => {
        expect(screen.getByRole("tab", { name: /Perfil/ })).toBeOnTheScreen();
      },
      { timeout: 10_000 },
    );
    await fireEvent.press(screen.getByRole("tab", { name: /Perfil/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Notificaciones" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Notificaciones" }));
    await waitFor(() => {
      expect(screen.getByText(/Motivo: El monto/)).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByText(/Motivo: El monto/));

    await waitFor(() => {
      expect(screen.getByText("No pudimos confirmar tu pago")).toBeOnTheScreen();
    });
    // Round 2 (C11c): the reason alone, no «Sube uno nuevo…».
    expect(screen.getByText("El monto no coincide con el plan.")).toBeOnTheScreen();
    expect(screen.queryByText(/Sube uno nuevo/)).toBeNull();
    expect(screen.getByRole("button", { name: "Ir al inicio" })).toBeOnTheScreen();
    expect(screen.getByText("Monto esperado")).toBeOnTheScreen();
    expect(screen.queryByText(/crédito/)).toBeNull();
    expect(screen.getByRole("button", { name: "Subir otro comprobante" })).toBeOnTheScreen();
    expect(
      screen.getByTestId("payment-status-icon-alert", { includeHiddenElements: true }),
    ).toHaveProp("stroke", "#4A4A4A");
  });
});
