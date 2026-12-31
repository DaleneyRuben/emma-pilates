import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import { chooseReceipt, paid, qrRoute, uploadRoutes } from "./evaluation-receipt-test-support";
import {
  availability,
  baseRoutes,
  boliviaInstant,
  firstDay,
  openProfileRow,
  upcomingEvaluation,
} from "./evaluation-test-support";

jest.setTimeout(30_000);

const tejada = { taxId: "78228282", name: "Tejada" };

// Audit V09-22: a Plan's payment asks for an invoice and an Evaluation's could not.
describe("The invoice of a paid Evaluation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const open = async (included = false) => {
    chooseReceipt();
    const sent = jest.fn();
    const booked = upcomingEvaluation("evaluation-paid", boliviaInstant(firstDay, "09:45"), {
      ...paid,
      paymentId: "payment-1",
    });
    const fetcher = routeFetcher(
      baseRoutes({
        "/api/v1/evaluation-slots": () =>
          jsonResponse({
            ...availability,
            days: availability.days.map((day) => ({
              ...day,
              slots: day.slots.map((slot) => (included ? slot : { ...slot, ...paid })),
            })),
          }),
        ...uploadRoutes(),
        ...qrRoute,
        "/api/v1/clients/current/invoice-data": () =>
          jsonResponse({
            invoiceData: null,
            savedInvoiceData: tejada,
            invoiceEveryPayment: true,
          }),
        "POST /api/v1/evaluation-slots/slot-2/evaluation-payments": (init) => {
          sent(JSON.parse(String(init?.body)));
          return jsonResponse(booked, 201);
        },
        "POST /api/v1/evaluations/evaluation-paid/receipt": () =>
          new Response(null, { status: 204 }),
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");
    await fireEvent.press(await screen.findByRole("button", { name: /^Turno (.+ )?09:45$/ }));
    await screen.findByRole("button", { name: "Confirmar evaluación" });
    return { screen, sent };
  };

  const send = async (screen: Awaited<ReturnType<typeof open>>["screen"]) => {
    await fireEvent.press(
      screen.getByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );
    const confirm = () => screen.getByRole("button", { name: "Confirmar evaluación" });
    await waitFor(() => expect(confirm()).toBeEnabled());
    await fireEvent.press(confirm());
  };

  it("starts from her saved data and goes with the payment", async () => {
    const { screen, sent } = await open();

    expect(await screen.findByText("NIT 78228282 · Tejada")).toBeOnTheScreen();
    await send(screen);

    await waitFor(() => expect(sent).toHaveBeenCalledWith({ invoiceData: tejada }));
  });

  it("goes without one when she turns it off", async () => {
    const { screen, sent } = await open();
    await screen.findByText("NIT 78228282 · Tejada");

    await fireEvent.press(screen.getByTestId("payment-invoice-switch"));
    expect(screen.getByText("Sin factura en este pago")).toBeOnTheScreen();
    await send(screen);

    await waitFor(() => expect(sent).toHaveBeenCalledWith({ invoiceData: null }));
  });

  it("has no invoice row for a free one", async () => {
    const { screen } = await open(true);

    expect(screen.queryByTestId("payment-invoice-row")).toBeNull();
  });
});
