import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { SafeAreaView } from "react-native-safe-area-context";

import App from "../../App";
import { createStaffRuntime, jsonResponse, openToConfirm, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

type RenderedNode = { parent: RenderedNode | null; type: unknown };

const isInsideSafeArea = (element: RenderedNode): boolean => {
  for (let current = element.parent; current !== null; current = current.parent) {
    if (current.type === SafeAreaView || current.type === "RNCSafeAreaView") return true;
  }
  return false;
};

const administrator = {
  id: "staff-2",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};

const minute = 60_000;
const yesterdayAt1940 = `${boliviaCivilDate(new Date(Date.now() - 24 * 60 * minute))}T23:40:00.000Z`;
const twentyMinutesAgo = new Date(Date.now() - 20 * minute).toISOString();

const carla = {
  id: "payment-1",
  clientName: "Carla Mendoza",
  planName: "Paquete de 8 clases",
  amountDueCentavos: 56_000,
  submittedAt: yesterdayAt1940,
  receiptAvailable: true,
};
const andrea = {
  id: "payment-2",
  clientName: "Andrea Roca",
  planName: "Paquete de 12 clases",
  amountDueCentavos: 78_000,
  submittedAt: twentyMinutesAgo,
  receiptAvailable: true,
};

const review = (payment: typeof carla, state = "pending") => ({
  id: payment.id,
  method: "transfer",
  state,
  planId: "plan-1",
  planName: payment.planName,
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 8,
  planPriceCentavos: payment.amountDueCentavos,
  creditAppliedCentavos: 0,
  amountDueCentavos: payment.amountDueCentavos,
  submittedAt: payment.submittedAt,
  decidedAt: null,
  rejectionReason: null,
  subscriptionId: null,
  clientName: payment.clientName,
  clientPhoto: null,
  receipt: { imageAssetId: "asset-1", mediaType: "image/png" },
  receiptUrl: `/api/v1/administrator/payments/${payment.id}/receipt`,
});

// A PNG signature followed by an IHDR chunk, so the thumbnail can read its own ratio.
function pngHeader(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

const receiptResponse = () =>
  new Response(pngHeader(420, 600), { headers: { "Content-Type": "image/png" }, status: 200 });

function paymentRoutes(pending: () => unknown[]) {
  return {
    "/api/v1/staff-members/current": () => jsonResponse(administrator),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse(pending()),
    "/api/v1/administrator/payments/payment-1": () => jsonResponse(review(carla)),
    "/api/v1/administrator/payments/payment-2": () => jsonResponse(review(andrea)),
    "/api/v1/administrator/payments/payment-1/receipt": receiptResponse,
    "/api/v1/administrator/payments/payment-2/receipt": receiptResponse,
  };
}

async function openPendingPayments(routes: Parameters<typeof routeFetcher>[0]) {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
  );
  await screen.findByRole("header", { name: "Inicio" }, { timeout: 10_000 });
  await openToConfirm(screen);
  return screen;
}

describe("Revisar pago, one payment after another", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Decision 5.1 (E-D02a, E-D04, E-D39, E-D39a): Pagos lists what to confirm;
  // confirming one opens the next in place, and the end of the queue says so.
  it("lists pending transfers, confirms one with its receipt, and walks to the end of the queue", async () => {
    let pending = [carla, andrea];
    const confirmed = jest.fn();
    const screen = await openPendingPayments({
      ...paymentRoutes(() => pending),
      "POST /api/v1/administrator/payments/payment-1/confirm": () => {
        confirmed("payment-1");
        pending = [andrea];
        return jsonResponse({ ...review(carla, "confirmed"), decidedAt: twentyMinutesAgo }, 201);
      },
      "POST /api/v1/administrator/payments/payment-2/confirm": () => {
        confirmed("payment-2");
        pending = [];
        return jsonResponse({ ...review(andrea, "confirmed"), decidedAt: twentyMinutesAgo }, 201);
      },
    });

    await waitFor(() => {
      expect(screen.getByText("Carla Mendoza")).toBeOnTheScreen();
    });
    // E-D02a: the count and the total are the screen's one hero, no «en total».
    expect(screen.getByLabelText("Por revisar · 2 · Bs 1.340")).toBeOnTheScreen();
    expect(screen.getByText("Por revisar · 2")).toBeOnTheScreen();
    expect(screen.queryByText("en total")).toBeNull();
    // Decision 5.3: the segment reads «Por revisar»; the list has no title or count.
    expect(screen.getByRole("tab", { name: "Por revisar" })).toBeOnTheScreen();
    expect(screen.queryByText("Por confirmar")).toBeNull();
    expect(screen.queryByText("2 pagos")).toBeNull();
    expect(screen.getByText("Bs 1.340")).toHaveStyle({
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 38,
    });
    // §4 and S10: one detail, the short time; a narrow phone may take a third line (STA-031, CRU-007).
    const detail = screen.getByText("Paquete de 8 clases · ayer, 19:40");
    expect(detail.props.numberOfLines).toBe(3);
    expect(screen.getByText("Bs 560")).toBeOnTheScreen();
    expect(screen.getByText("Andrea Roca")).toBeOnTheScreen();
    expect(screen.getByText("Paquete de 12 clases · hace 20 min")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Revisar pago de Carla Mendoza/ }));

    expect(await screen.findByRole("header", { name: "Revisar pago de Carla" })).toBeOnTheScreen();
    expect(screen.getByText("1 de 2 por revisar")).toBeOnTheScreen();
    expect(screen.getByText("Monto a verificar")).toBeOnTheScreen();
    expect(screen.getByText("Carla Mendoza · Paquete de 8 clases")).toBeOnTheScreen();
    // Audit E7 (rule 1): the back control names the list it opened from.
    expect(screen.getByRole("button", { name: "Volver a Pagos" })).toBeOnTheScreen();
    // E-D04: no state on the hero of a payment to confirm.
    expect(screen.queryByText("Pendiente")).toBeNull();
    expect(screen.getByText("Bs 560")).toHaveStyle({ fontSize: 38 });
    expect(screen.getByText("Transferencia")).toBeOnTheScreen();
    expect(screen.getByText(/^Enviado el \S+ \d+ \S+ · 19:40$/)).toBeOnTheScreen();
    expect(screen.getByText("Comprobante")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByLabelText("Comprobante de transferencia")).toBeOnTheScreen();
    });
    // Follow-ups 325 and 384: the receipt sits whole («contain») in its fixed 240 pt box,
    // so the screen does not move when it arrives.
    expect(screen.getByTestId("receipt-frame")).toHaveStyle({ height: 240, width: "100%" });
    expect(screen.getByLabelText("Comprobante de transferencia")).toHaveProp(
      "resizeMode",
      "contain",
    );
    expect(screen.getByTestId("review-receipt-card")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Ampliar" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Comprobante ampliado")).toBeOnTheScreen();
    });
    // R17: light, its short title beside «Cerrar».
    expect(screen.getByTestId("full-screen-image-page")).toHaveStyle({
      backgroundColor: "#FFFDFA",
    });
    expect(
      within(screen.getByTestId("full-screen-image-top")).getByText("Comprobante"),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("full-screen-image-zoom")).toBeOnTheScreen();
    expect(isInsideSafeArea(screen.getByRole("button", { name: "Cerrar" }))).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => {
      expect(screen.queryByLabelText("Comprobante ampliado")).not.toBeOnTheScreen();
    });

    await fireEvent.press(screen.getByRole("button", { name: "Confirmar pago" }));

    // E-D39: Andrea's opens in place, with a brief notice about Carla's.
    expect(await screen.findByRole("header", { name: "Revisar pago de Andrea" })).toBeOnTheScreen();
    expect(confirmed).toHaveBeenCalledWith("payment-1");
    expect(screen.getByText("Confirmaste el pago de Carla")).toBeOnTheScreen();
    // E-D39: under the header, never over «Rechazar» at the foot.
    expect(screen.getByTestId("review-decided-notice")).toHaveStyle({
      bottom: 0,
      left: 0,
      position: "relative",
      right: 0,
    });
    expect(screen.getByText("2 de 2 por revisar")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Volver a Pagos" })).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByLabelText("Comprobante de transferencia")).toBeOnTheScreen();
    });

    await fireEvent.press(screen.getByRole("button", { name: "Confirmar pago" }));

    // E-D39a: back on Pagos, all clear, and «Listo» goes to Inicio.
    expect(await screen.findByText("Confirmaste 2 pagos")).toBeOnTheScreen();
    expect(confirmed).toHaveBeenCalledWith("payment-2");
    expect(screen.getByRole("header", { name: "Pagos" })).toBeOnTheScreen();
    // Tester iPad 3b: the check glyph says it once, without a second ✓ (E-D39a).
    await waitFor(() => expect(screen.getByText("Todo al día")).toBeOnTheScreen());
    expect(screen.queryByText("Todo al día ✓")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    expect(await screen.findByRole("header", { name: "Inicio" })).toBeOnTheScreen();
  });

  // Decision 5.6 (E-D05, E-D05a): a reason chip fills in the message she reads.
  it("rejects with a reason chip and returns to Inicio when it was the only one", async () => {
    let pending = [andrea];
    const rejected = jest.fn();
    const screen = await openPendingPayments({
      ...paymentRoutes(() => pending),
      "POST /api/v1/administrator/payments/payment-2/reject": (init) => {
        rejected(JSON.parse(String(init?.body)));
        pending = [];
        return jsonResponse(
          {
            ...review(andrea, "rejected"),
            decidedAt: twentyMinutesAgo,
            rejectionReason: "No se ve bien.",
          },
          201,
        );
      },
    });

    await waitFor(() => {
      expect(screen.getByText("Andrea Roca")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Revisar pago de Andrea Roca/ }));
    await waitFor(() => {
      expect(screen.getByText("Monto a verificar")).toBeOnTheScreen();
    });

    expect(screen.queryByText("Motivo del rechazo")).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Rechazar" }));
    expect(
      await screen.findByRole("header", { name: "Rechazar pago de Andrea" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Motivo del rechazo")).toBeOnTheScreen();
    expect(screen.getByText("La clienta verá este mensaje.")).toBeOnTheScreen();
    // E-D05: no notice, no example and no «Volver» in the body.
    expect(
      screen.queryByText("El plan no se activa hasta que envíe un comprobante válido."),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    const message = screen.getByLabelText("Mensaje para la clienta");
    expect(message).toHaveProp("value", "");
    expect(screen.getByRole("button", { name: "Confirmar rechazo" })).toBeDisabled();

    await fireEvent.press(screen.getByRole("radio", { name: "El monto no coincide" }));
    expect(screen.getByLabelText("Mensaje para la clienta")).toHaveProp(
      "value",
      "El monto de la transferencia no coincide: el plan cuesta Bs 780. Envía el comprobante del monto completo.",
    );
    expect(screen.getByRole("button", { name: "Confirmar rechazo" })).toBeEnabled();
    // «Otro motivo» leaves the message to her.
    await fireEvent.press(screen.getByRole("radio", { name: "Otro motivo" }));
    expect(screen.getByLabelText("Mensaje para la clienta")).toHaveProp("value", "");
    expect(screen.getByRole("button", { name: "Confirmar rechazo" })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText("Mensaje para la clienta"), "No se ve bien.");
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar rechazo" }));

    await waitFor(() => {
      expect(rejected).toHaveBeenCalledWith({ reason: "No se ve bien." });
      expect(screen.getByText("Rechazaste el último pago")).toBeOnTheScreen();
    });
    // E-D01c: the only one of the queue returns to Inicio.
    await waitFor(() => {
      expect(screen.getByText("No hay pagos por revisar")).toBeOnTheScreen();
    });
  });

  // E-D40: confirming one whose client asked for an invoice offers to upload it.
  it("offers the invoice once confirmed, then opens the next payment", async () => {
    let pending = [carla, andrea];
    const screen = await openPendingPayments({
      ...paymentRoutes(() => pending),
      "/api/v1/administrator/payments/payment-1": () =>
        jsonResponse({
          ...review(carla),
          invoiceData: { name: "Carla Mendoza", taxId: "4512367" },
        }),
      "POST /api/v1/administrator/payments/payment-1/confirm": () => {
        pending = [andrea];
        return jsonResponse({ ...review(carla, "confirmed"), decidedAt: twentyMinutesAgo }, 201);
      },
    });

    await fireEvent.press(
      await screen.findByRole("button", { name: /^Revisar pago de Carla Mendoza/ }),
    );
    await waitFor(() => {
      expect(screen.getByLabelText("Comprobante de transferencia")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar pago" }));

    expect(await screen.findByText("Carla pidió factura.")).toBeOnTheScreen();
    expect(screen.getByText("NIT 4512367 · Carla Mendoza")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Después" }));

    expect(await screen.findByRole("header", { name: "Revisar pago de Andrea" })).toBeOnTheScreen();
    expect(screen.getByText("Confirmaste el pago de Carla")).toBeOnTheScreen();
  });
});
