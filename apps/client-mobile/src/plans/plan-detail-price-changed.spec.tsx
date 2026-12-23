import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { baseRoutes, intent, openPlanDetail, plan } from "../payments/purchase-test-support";
import { jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(30_000);

const discounted = { ...plan, priceCentavos: 47_600, listPriceCentavos: 56_000 };
const refused = (amountDueCentavos: number, reason = "founder_places_gone") =>
  jsonResponse(
    { code: "price_changed", amountDueCentavos, listPriceCentavos: 56_000, reason },
    409,
  );

const openDiscounted = async (answers: (() => Response)[]) => {
  const sent: { expectedAmountCentavos: number }[] = [];
  const screen = await openPlanDetail(
    routeFetcher({
      ...baseRoutes(0),
      "/api/v1/plans": () => jsonResponse([discounted]),
      "/api/v1/plans/plan-8": () => jsonResponse(discounted),
      "POST /api/v1/purchase-intents": (init) => {
        sent.push(JSON.parse(String(init?.body)));
        return (answers[sent.length - 1] ?? (() => refused(0)))();
      },
    }),
  );
  return { screen, amounts: () => sent.map((body) => body.expectedAmountCentavos) };
};

// Owner, 2026-12-23 (ADR-0019): she never owes an amount she did not see.
describe("a price that changes before she pays", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("asks again and pays the new price", async () => {
    const { amounts, screen } = await openDiscounted([
      () => refused(56_000),
      () => jsonResponse(intent, 201),
    ]);

    await fireEvent.press(screen.getByRole("button", { name: "Pagar Bs 476" }));
    expect(await screen.findByText("El precio cambió")).toBeOnTheScreen();
    expect(screen.getByText("Ya no quedan lugares con 15 % de descuento.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("price-changed-confirm"));

    expect(await screen.findByText("Pago por transferencia")).toBeOnTheScreen();
    expect(amounts()).toEqual([47_600, 56_000]);
  });

  it("leaves the new price on the screen on «Volver»", async () => {
    const { amounts, screen } = await openDiscounted([() => refused(56_000)]);

    await fireEvent.press(screen.getByRole("button", { name: "Pagar Bs 476" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Volver" }));

    expect(await screen.findByRole("button", { name: "Pagar Bs 560" })).toBeOnTheScreen();
    expect(screen.queryByText("El precio cambió")).toBeNull();
    // Only the total is left: there is no discount to break down.
    expect(screen.queryByText("Desglose")).toBeNull();
    expect(amounts()).toEqual([47_600]);
  });

  it("shows the newest amount in the same sheet when it changes again", async () => {
    const { screen } = await openDiscounted([
      () => refused(56_000),
      () => refused(60_000, "price_updated"),
    ]);

    await fireEvent.press(screen.getByRole("button", { name: "Pagar Bs 476" }));
    await fireEvent.press(await screen.findByTestId("price-changed-confirm"));

    await waitFor(() => expect(screen.getByText("Bs 600")).toBeOnTheScreen());
    expect(screen.getByText("El precio de este plan se actualizó.")).toBeOnTheScreen();
  });
});

describe("the start date before the opening (ADR-0018)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("starts on the opening day and says when the studio opens", async () => {
    const sent = jest.fn();
    const screen = await openPlanDetail(
      routeFetcher({
        ...baseRoutes(0),
        "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, openingDate: "2099-12-07" }),
        "POST /api/v1/purchase-intents": (init) => {
          sent(JSON.parse(String(init?.body)));
          return jsonResponse(intent, 201);
        },
      }),
    );

    expect(await screen.findByText("Abrimos el lun 7 dic.")).toBeOnTheScreen();
    expect(screen.getByTestId("start-date-2099-12-07")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(screen.queryByText("Hoy")).toBeNull();
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    await waitFor(() =>
      expect(sent).toHaveBeenCalledWith(expect.objectContaining({ startsOn: "2099-12-07" })),
    );
  });
});
