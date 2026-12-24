import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { baseRoutes, intent, payment } from "../payments/purchase-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const pendingPayment = { ...payment, amountDueCentavos: 50_200 };
const rejectedPayment = {
  ...payment,
  state: "rejected",
  rejectionReason: "El monto del comprobante no coincide con el plan.",
};

async function openHome(routes: Parameters<typeof routeFetcher>[0]) {
  const fetcher = routeFetcher({ ...baseRoutes(0), ...routes });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(
    () => {
      expect(screen.getByText("Accesos rápidos")).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  return screen;
}

// Walkthrough n.º 22, follow-up 246 (C02c, C02d): a payment in review or a
// rejected receipt is Inicio's state of its own, never «Comprar un plan».
describe("Client Home with a payment in review or rejected", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the payment in review with its Plan and amount (C02c)", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse(pendingPayment),
    });

    // C8 A: the block's eyebrow, and the locked booking row's note.
    expect(screen.getAllByText("Tu pago está en revisión")).toHaveLength(2);
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.getByText("Bs 502")).toBeOnTheScreen();
    expect(screen.getByText("Te avisamos apenas el estudio lo confirme.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    expect(screen.queryByText("Elige tu plan y empieza a moverte")).toBeNull();
    expect(screen.getByTestId("home-payment-card")).toHaveStyle({ backgroundColor: "#DABDB8" });
    // The locked booking row says why.
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeDisabled();
    expect(screen.queryByText("Necesitas un plan activo")).toBeNull();

    await fireEvent.press(screen.getByRole("link", { name: "Ver estado del pago" }));
    await waitFor(() => {
      expect(
        screen.getByText("Suele tomar unos minutos en horario de atención."),
      ).toBeOnTheScreen();
    });
  });

  it("shows the rejected receipt with the reason (C02d)", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
    });

    // C8 C: one Palo de rosa block with the reason and what to do.
    expect(screen.getByText("No pudimos confirmar tu pago")).toBeOnTheScreen();
    expect(screen.getByText("El monto del comprobante no coincide con el plan.")).toBeOnTheScreen();
    // Round 2 (C02d): no «Sube uno nuevo…» line and no lock note repeating the eyebrow.
    expect(screen.queryByText("Sube uno nuevo para activar tu plan.")).toBeNull();
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.getByText("Bs 560")).toBeOnTheScreen();
    expect(screen.queryByText("Tu pago no se confirmó")).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeDisabled();
    // C02d keeps «Agenda tu cita» under the evaluation row.
    expect(screen.getByText("Agenda tu cita")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
  });

  it("starts another payment of the same Plan from the rejected card", async () => {
    const created = jest.fn();
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
      "POST /api/v1/purchase-intents": (init) => {
        created(JSON.parse(String(init?.body)));
        return jsonResponse(intent, 201);
      },
    });

    // Board C02d (audit row 15): the solid action leads with the upload icon.
    expect(
      within(screen.getByRole("button", { name: "Subir otro comprobante" })).getByTestId(
        "button-icon-upload",
        { includeHiddenElements: true },
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));

    await waitFor(() => {
      expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    });
    expect(created).toHaveBeenCalledWith({
      planId: payment.planId,
      expectedAmountCentavos: rejectedPayment.amountDueCentavos,
    });
  });

  // Follow-up 294 §3: «Subir otro comprobante» keeps the rejected payment's
  // invoice choice, whatever her saved default says.
  it.each([
    [{ taxId: "4567891", name: "Ana Pérez" }, true, "NIT 4567891 · Ana Pérez"],
    [null, false, "Sin factura en este pago"],
  ])("keeps the rejected payment's invoice %j", async (invoiceData, checked, line) => {
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse({ ...rejectedPayment, invoiceData }),
      "/api/v1/clients/current/invoice-data": () =>
        jsonResponse({
          invoiceData: null,
          savedInvoiceData: { taxId: "78228282", name: "Guzman" },
          invoiceEveryPayment: !checked,
        }),
      "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));

    await waitFor(() => {
      expect(screen.getByRole("switch", { name: "Factura" })).toHaveProp("accessibilityState", {
        checked,
      });
    });
    expect(screen.getByText(line)).toBeOnTheScreen();
  });

  // Isabella, 2026-11-27: a Plan bought over a Guest Pass starts after the
  // pass's booked class, so the new payment keeps the start already chosen.
  it("keeps the start date of the rejected payment", async () => {
    const created = jest.fn();
    const screen = await openHome({
      "/api/v1/payments/current": () =>
        jsonResponse({ ...rejectedPayment, startsOn: "2099-01-02" }),
      "POST /api/v1/purchase-intents": (init) => {
        created(JSON.parse(String(init?.body)));
        return jsonResponse(intent, 201);
      },
    });

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));

    await waitFor(() => {
      expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    });
    expect(created).toHaveBeenCalledWith({
      planId: payment.planId,
      startsOn: "2099-01-02",
      expectedAmountCentavos: rejectedPayment.amountDueCentavos,
    });
  });

  it("says a failed new payment on the flat Destructivo aviso strip (C02d3)", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
      "POST /api/v1/purchase-intents": () => jsonResponse({ code: "boom", status: 500 }, 500),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));

    const sentence = await screen.findByText(
      "No pudimos iniciar un nuevo pago. Inténtalo de nuevo.",
    );
    expect(sentence).toHaveStyle({ color: "#A04640", fontSize: 14 });
    expect(screen.getByTestId("home-payment-error")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
    });
  });

  it("opens the Plan to choose a start when that date is no longer allowed", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () =>
        jsonResponse({ ...rejectedPayment, startsOn: "2099-01-02" }),
      "POST /api/v1/purchase-intents": () =>
        jsonResponse({ code: "start_date_before_booked_class", status: 409 }, 409),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));

    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Paquete de 8 clases" })).toBeOnTheScreen();
    });
    expect(screen.queryByText("No pudimos iniciar un nuevo pago. Inténtalo de nuevo.")).toBeNull();
  });

  it("opens the Plan when the kept date falls outside the start window", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () =>
        jsonResponse({ ...rejectedPayment, startsOn: "2099-01-02" }),
      "POST /api/v1/purchase-intents": () =>
        jsonResponse({ code: "start_date_out_of_window", status: 400 }, 400),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));

    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Paquete de 8 clases" })).toBeOnTheScreen();
    });
  });

  it("ignores a second tap while the new payment is being prepared", async () => {
    const created = jest.fn();
    let answer: (response: Response) => void = () => undefined;
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
      // Held open until the second tap has landed.
      "POST /api/v1/purchase-intents": () => {
        created();
        return new Promise<Response>((resolve) => {
          answer = resolve;
        }) as unknown as Response;
      },
    });

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));
    await fireEvent.press(screen.getByRole("button", { name: "Preparando…" }));
    answer(jsonResponse(intent, 201));

    await waitFor(() => {
      expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    });
    expect(created).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText("2 · Sube tu comprobante")).toHaveLength(1);
  });

  it("resumes the payment she already started instead of failing", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
      "POST /api/v1/purchase-intents": () =>
        jsonResponse({ code: "purchase_intent_open_exists", status: 422 }, 422),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));

    await waitFor(() => {
      expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    });
  });

  // C8 A (owner 2026-11-19): the renewal in review is said on top as well.
  it("keeps the active Plan on Inicio while a renewal is in review", async () => {
    const screen = await openHome({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({
          status: "active",
          subscription: {
            id: "subscription-1",
            planName: "Paquete de 8 clases",
            originalClassAllowance: 8,
            remainingClassAllowance: 5,
            startsOn: "2026-09-11",
            endsOn: "2026-10-11",
          },
        }),
      "/api/v1/payments/current": () => jsonResponse(pendingPayment),
    });

    expect(screen.getByTestId("home-plan-card")).toBeOnTheScreen();
    expect(screen.getByTestId("home-payment-card")).toBeOnTheScreen();
    expect(screen.getByText(/Mientras, sigues usando tu plan actual\.$/)).toBeOnTheScreen();
  });
});
