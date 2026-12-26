import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, studioRules } from "../test-support";
import { assistantRoutes, expiredOverview, openLucia, planQuotes } from "./assistant-fixtures";

jest.setTimeout(30_000);

jest.mock("./load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: async () => ({ imageAssetId: "asset-1" }),
  }),
}));

const base = "/api/v1/assistant/clients/client-lucia";
const discounted = {
  ...planQuotes,
  plans: [{ ...planQuotes.plans[0], priceCentavos: 47_600, listPriceCentavos: 56_000 }],
};
const refused = () =>
  jsonResponse(
    {
      code: "price_changed",
      amountDueCentavos: 56_000,
      listPriceCentavos: 56_000,
      reason: "founder_places_gone",
    },
    409,
  );
const held = (amountDueCentavos: number) => () =>
  jsonResponse({ amountDueCentavos, heldUntil: "2099-01-01T12:15:00.000Z" });
const recorded = () =>
  jsonResponse(
    {
      payment: { id: "payment-1", amountDueCentavos: 56_000, classAllowance: 8 },
      subscription: null,
    },
    201,
  );

type Answer = () => Response;

/** «Registrar pago» for Lucía at Bs 476, with what was asked in order. */
async function openAtDiscount(
  answers: { cash?: Answer[]; hold?: Answer[]; transfer?: Answer[] },
  extra: Parameters<typeof openLucia>[0] = {},
) {
  const calls: string[] = [];
  const answer = (name: string, list: Answer[] | undefined) => {
    let next = 0;
    return (init?: RequestInit) => {
      const { expectedAmountCentavos, startsOn } = JSON.parse(String(init?.body)) as {
        expectedAmountCentavos: number;
        startsOn?: string;
      };
      calls.push(`${name} ${expectedAmountCentavos / 100}`);
      starts.push(startsOn);
      return (list?.[next++] ?? refused)();
    };
  };
  const starts: (string | undefined)[] = [];
  const screen = await openLucia({
    ...assistantRoutes(),
    [base]: () => jsonResponse(expiredOverview),
    [`${base}/plan-quotes`]: () => jsonResponse(discounted),
    [`POST ${base}/cash-payments`]: answer("cash", answers.cash),
    [`POST ${base}/transfer-payments`]: answer("transfer", answers.transfer),
    [`POST ${base}/qr-hold`]: answer("hold", answers.hold),
    [`DELETE ${base}/qr-hold`]: () => {
      calls.push("release");
      return new Response(null, { status: 204 });
    },
    ...extra,
  });
  await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
  await screen.findByText("A cobrar");
  const qr = () => fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
  return { calls, qr, screen, starts };
}

// Owner, 2026-12-23 (ADR-0019): the desk never charges an amount it did not say.
describe("a price that changes at the desk", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("asks again before a cash sale at another price", async () => {
    const { calls, screen } = await openAtDiscount({ cash: [refused, recorded] });

    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 476 en efectivo" }));
    expect(await screen.findByText("El precio cambió")).toBeOnTheScreen();
    expect(screen.getByText("Avísale a Lucía antes de cobrar.")).toBeOnTheScreen();
    const again = screen.getByTestId("price-changed-confirm");
    expect(again).toHaveAccessibleName("Confirmar Bs 560 en efectivo");
    await fireEvent.press(again);

    expect(await screen.findByText("¡Pago registrado!")).toBeOnTheScreen();
    expect(calls).toEqual(["cash 476", "cash 560"]);
  });

  it("keeps the new price on the form after «Volver»", async () => {
    const { screen } = await openAtDiscount({ cash: [refused] });

    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 476 en efectivo" }));
    await fireEvent.press(await screen.findByTestId("price-changed-back"));

    expect(
      await screen.findByRole("button", { name: "Confirmar Bs 560 en efectivo" }),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/^Descuento/)).toBeNull();
  });

  it("asks for the price before the QR shows, and shows it at the new one", async () => {
    const { calls, qr, screen } = await openAtDiscount({ hold: [refused, held(56_000)] });

    await qr();
    expect(await screen.findByText("Avísale a Lucía antes de mostrar el QR.")).toBeOnTheScreen();
    expect(screen.queryByTestId("studio-qr-card")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Mostrar QR por Bs 560" }));

    expect(await screen.findByTestId("studio-qr-card")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeOnTheScreen();
    expect(calls).toEqual(["hold 476", "hold 560"]);
  });

  it("does not show the QR when its price could not be asked", async () => {
    const { qr, screen } = await openAtDiscount({
      hold: [() => jsonResponse({ code: "internal_error" }, 500)],
    });

    await qr();
    expect(
      await screen.findByText("No pudimos mostrar el QR. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("studio-qr-card")).toBeNull();
    // 15A: neither way stays chosen; she touches QR again.
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    expect(screen.getByRole("button", { name: "Elige cómo paga" })).toBeDisabled();
  });

  it("leaves neither way chosen when the QR fails after cash", async () => {
    const { calls, qr, screen } = await openAtDiscount({
      hold: [() => jsonResponse({ code: "internal_error" }, 500)],
    });

    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await qr();
    await screen.findByText("No pudimos mostrar el QR. Inténtalo de nuevo.");
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    // The hold may have been written although its reply was lost.
    await waitFor(() => expect(calls).toEqual(["hold 476", "release"]));
  });

  it("leaves neither way chosen when the QR's new price is closed, and keeps the day", async () => {
    const { calls, qr, screen } = await openAtDiscount(
      { hold: [refused] },
      { "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, openingDate: "2099-12-07" }) },
    );
    await fireEvent.press(await screen.findByTestId("start-date-2099-12-09"));

    await qr();
    await fireEvent.press(await screen.findByTestId("price-changed-back"));

    expect(await screen.findByRole("button", { name: "Elige cómo paga" })).toBeDisabled();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    expect(screen.queryByText("Por confirmar")).toBeNull();
    expect(screen.getByTestId("start-date-2099-12-09")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(calls).toEqual(["hold 476", "release"]);
  });

  it("gives the held place back on cash and on leaving, never after the sale", async () => {
    const { calls, qr, screen } = await openAtDiscount({
      hold: [held(47_600), held(47_600)],
    });

    await qr();
    await screen.findByTestId("studio-qr-card");
    await fireEvent.press(screen.getByRole("radio", { name: /^Efectivo/ }));
    await waitFor(() => expect(calls).toEqual(["hold 476", "release"]));

    await qr();
    await screen.findByTestId("studio-qr-card");
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Elige un plan" }));
    await waitFor(() => expect(calls).toEqual(["hold 476", "release", "hold 476", "release"]));
  });

  it("asks about the receipt too when the 15 minutes went by", async () => {
    const { calls, qr, screen } = await openAtDiscount({
      hold: [held(47_600)],
      transfer: [refused, () => jsonResponse({ id: "payment-1", state: "pending" }, 201)],
    });

    await qr();
    await fireEvent.press(await screen.findByRole("button", { name: "Fotografiar comprobante" }));
    await screen.findByText("Comprobante listo");
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 476 por QR" }));
    await fireEvent.press(await screen.findByTestId("price-changed-confirm"));

    expect(await screen.findByText("Comprobante enviado")).toBeOnTheScreen();
    expect(calls).toEqual(["hold 476", "transfer 476", "transfer 560"]);
  });

  it("starts on the opening day while it is ahead, and asks again for another day's QR", async () => {
    const { qr, screen, starts } = await openAtDiscount(
      { hold: [held(47_600), held(47_600)] },
      { "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, openingDate: "2099-12-07" }) },
    );

    expect(await screen.findByText("El estudio abre el lun 7 dic.")).toBeOnTheScreen();
    expect(screen.queryByText("Hoy")).toBeNull();
    expect(screen.getByTestId("start-date-2099-12-07")).toHaveProp("accessibilityState", {
      selected: true,
    });
    await qr();
    await screen.findByTestId("studio-qr-card");
    await fireEvent.press(screen.getByTestId("start-date-2099-12-09"));
    await waitFor(() => expect(starts).toEqual(["2099-12-07", "2099-12-09"]));
    expect(screen.getByText("El estudio abre el lun 7 dic.")).toBeOnTheScreen();
  });
});
