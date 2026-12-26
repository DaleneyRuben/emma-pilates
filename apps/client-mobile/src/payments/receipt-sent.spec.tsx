import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import {
  baseRoutes,
  intent,
  openPlanDetail,
  payment,
  pickReceiptPhoto,
  uploadRoutes,
} from "./purchase-test-support";

jest.setTimeout(30_000);

// 1.7.0, seen on both phones: the purchase is over once its receipt is sent,
// and the screen said «No encontramos un pago pendiente» before the result.
describe("the moment the Client sends her receipt", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("goes from the payment to its result with nothing in between", async () => {
    pickReceiptPhoto();
    let sent = false;
    let answerPayment = () => undefined as void;
    const paymentAnswered = new Promise<void>((resolve) => {
      answerPayment = resolve;
    });
    const over = jest.fn(() => jsonResponse({ code: "purchase_intent_not_found" }, 404));
    const screen = await openPlanDetail(
      routeFetcher({
        ...baseRoutes(0),
        ...uploadRoutes,
        "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
        "/api/v1/purchase-intents/current": () => (sent ? over() : jsonResponse(intent)),
        "POST /api/v1/purchase-intents/intent-1/submit": () => {
          sent = true;
          return jsonResponse(payment, 201);
        },
        // The result arrives after the purchase is known to be over.
        "/api/v1/payments/current": (() =>
          sent
            ? paymentAnswered.then(() => jsonResponse(payment))
            : jsonResponse({ code: "payment_not_found" }, 404)) as () => Response,
      }),
    );
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    const wrong = /No encontramos|Se terminó el plazo/;
    expect(screen.queryByText(wrong, { includeHiddenElements: true })).toBeNull();
    await act(async () => answerPayment());
    expect(await screen.findByText("Tu pago está en revisión")).toBeOnTheScreen();
    await waitFor(() => expect(over).toHaveBeenCalled());
    expect(screen.queryByText(wrong, { includeHiddenElements: true })).toBeNull();
  });
});
