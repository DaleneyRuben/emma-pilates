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

  type Answer = () => Response | Promise<Response>;
  const open = async ({
    included = false,
    book,
    attach = () => new Response(null, { status: 204 }),
  }: { included?: boolean; book?: (body: unknown) => Response; attach?: Answer } = {}) => {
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
          const body = JSON.parse(String(init?.body));
          sent(body);
          return book?.(body) ?? jsonResponse(booked, 201);
        },
        "POST /api/v1/evaluations/evaluation-paid/receipt": attach,
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");
    await fireEvent.press(await screen.findByRole("button", { name: /^Horario (.+ )?09:45$/ }));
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

  // The booking is made: another one with its key and no invoice was refused.
  it("only attaches the receipt when that is what failed", async () => {
    let tries = 0;
    const { screen, sent } = await open({
      attach: () => {
        tries += 1;
        return tries === 1
          ? jsonResponse({ code: "service_unavailable" }, 503)
          : new Response(null, { status: 204 });
      },
    });
    await screen.findByText("NIT 78228282 · Tejada");
    await send(screen);

    expect(
      await screen.findByText("Reservamos la evaluación, pero no pudimos adjuntar el comprobante."),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("payment-invoice-row")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar evaluación" }));

    await waitFor(() => expect(tries).toBe(2));
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("finds the booking whose answer was lost, with the invoice it was made with", async () => {
    let first = true;
    const { screen, sent } = await open({
      book: (body) => {
        if (first) {
          first = false;
          throw new TypeError("Network request failed");
        }
        return (body as { invoiceData: unknown }).invoiceData === null
          ? jsonResponse({ code: "idempotency_key_reused" }, 409)
          : jsonResponse(
              upcomingEvaluation("evaluation-paid", boliviaInstant(firstDay, "09:45"), paid),
              201,
            );
      },
    });
    await screen.findByText("NIT 78228282 · Tejada");
    await send(screen);
    await screen.findByText("No pudimos reservar la evaluación. Inténtalo de nuevo.");

    await fireEvent.press(screen.getByTestId("payment-invoice-switch"));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar evaluación" }));

    expect(await screen.findByText("Comprobante enviado")).toBeOnTheScreen();
    expect(sent.mock.calls).toEqual([
      [{ invoiceData: tejada }],
      [{ invoiceData: null }],
      [{ invoiceData: tejada }],
    ]);
  });

  it("has no invoice row for a free one", async () => {
    const { screen } = await open({ included: true });

    expect(screen.queryByTestId("payment-invoice-row")).toBeNull();
  });
});
