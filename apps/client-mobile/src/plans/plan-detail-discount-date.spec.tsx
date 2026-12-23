import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { formatListDate } from "@pilates/api-contracts";

import { baseRoutes, intent, openPlanDetail, plan } from "../payments/purchase-test-support";
import { jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

// Owner, 2026-12-23 (idea 9): the button said Bs 502 and the QR asked Bs 590.
describe("the price of the chosen start date", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("drops the discount past the last day, and gives it back on a day in time", async () => {
    const lastDay = addCivilDays(boliviaCivilDate(new Date()), 2);
    const dated = {
      ...plan,
      priceCentavos: 50_200,
      listPriceCentavos: 59_000,
      discountStartsBy: lastDay,
    };
    const sent = jest.fn();
    const screen = await openPlanDetail(
      routeFetcher({
        ...baseRoutes(0),
        "/api/v1/plans": () => jsonResponse([dated]),
        "/api/v1/plans/plan-8": () => jsonResponse(dated),
        "POST /api/v1/purchase-intents": (init) => {
          sent(JSON.parse(String(init?.body)));
          return jsonResponse(intent, 201);
        },
      }),
    );

    expect(
      await screen.findByText(
        `Para mantener tu 15 % de descuento, elige el ${formatListDate(lastDay)} o antes.`,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Pagar Bs 502" })).toBeOnTheScreen();

    const late = addCivilDays(lastDay, 1);
    await fireEvent.press(await screen.findByTestId(`start-date-${late}`));
    expect(screen.getByRole("button", { name: "Pagar Bs 590" })).toBeOnTheScreen();
    expect(screen.queryByText("Desglose")).toBeNull();
    expect(screen.getByText(/^Para mantener tu 15 %/)).toBeOnTheScreen();
    // The rule's own line is the one over the total: never two together.
    expect(screen.getByTestId("plan-total")).toHaveStyle({ borderTopWidth: 0, marginTop: -8 });

    await fireEvent.press(screen.getByTestId(`start-date-${lastDay}`));
    expect(screen.getByText("Desglose")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(`start-date-${late}`));
    await fireEvent.press(screen.getByRole("button", { name: "Pagar Bs 590" }));
    await waitFor(() =>
      expect(sent).toHaveBeenCalledWith(
        expect.objectContaining({ startsOn: late, expectedAmountCentavos: 59_000 }),
      ),
    );
  });

  // A price refused for a late day says nothing about a day in time.
  it("does not carry a late day's new price to a day that keeps the discount", async () => {
    const lastDay = addCivilDays(boliviaCivilDate(new Date()), 2);
    let list = 59_000;
    const dated = () => ({
      ...plan,
      priceCentavos: list === 59_000 ? 50_200 : 51_000,
      listPriceCentavos: list,
      discountStartsBy: lastDay,
    });
    const screen = await openPlanDetail(
      routeFetcher({
        ...baseRoutes(0),
        "/api/v1/plans": () => jsonResponse([dated()]),
        "/api/v1/plans/plan-8": () => jsonResponse(dated()),
        "POST /api/v1/purchase-intents": () => {
          list = 60_000;
          return jsonResponse(
            {
              code: "price_changed",
              amountDueCentavos: 60_000,
              listPriceCentavos: 60_000,
              reason: "price_updated",
            },
            409,
          );
        },
      }),
    );

    await fireEvent.press(await screen.findByTestId(`start-date-${addCivilDays(lastDay, 1)}`));
    await fireEvent.press(screen.getByRole("button", { name: "Pagar Bs 590" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Volver" }));
    expect(await screen.findByRole("button", { name: "Pagar Bs 600" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(`start-date-${lastDay}`));
    expect(await screen.findByRole("button", { name: "Pagar Bs 510" })).toBeOnTheScreen();
  });
});
