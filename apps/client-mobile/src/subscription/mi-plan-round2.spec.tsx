import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { expectButtonBlock } from "../block-test-support";
import { formatCivilDate } from "../home/home-format";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(20_000);

const today = boliviaCivilDate(new Date());

const expired = {
  status: "expired",
  subscription: {
    id: "subscription-1",
    planName: "8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 0,
    startsOn: addCivilDays(today, -40),
    endsOn: addCivilDays(today, -10),
  },
  nextSubscription: null,
  freeze: null,
  canRequestFreeze: false,
};

const guestPass = (usedClassStartsAt: string | null) => ({
  status: "active",
  subscription: {
    id: "subscription-guest",
    planName: "Clase de invitada",
    originalClassAllowance: 1,
    remainingClassAllowance: usedClassStartsAt === null ? 1 : 0,
    startsOn: addCivilDays(today, -2),
    endsOn: addCivilDays(today, 27),
    guestPass: { usedClassStartsAt },
  },
  nextSubscription: null,
  freeze: null,
  canRequestFreeze: false,
});

async function openMiPlan(view: unknown, plansFromPriceCentavos: number | null = 56_000) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({ id: "client-1", name: "Carla Ríos", email: "carla@example.com" }),
          "/api/v1/clients/current/subscription": () => jsonResponse(view),
          "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, plansFromPriceCentavos }),
          "/api/v1/plans": () => jsonResponse([]),
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByRole("tab", { name: /^Perfil/ })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("tab", { name: /^Perfil/ }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
  await waitFor(() => expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen());
  return screen;
}

// Round 2 (C12a, C12b, C12b2, C12k, C12k2): one fact once, no loose lines.
describe("Mi plan, round 2", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows only the title and the button without a plan (C12a, 12Ta)", async () => {
    const screen = await openMiPlan({ status: "none", subscription: null });

    expect(screen.getByText("Aún no tienes un plan.")).toBeOnTheScreen();
    expect(screen.queryByText("Elige el paquete que mejor te acomode.")).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    // Follow-up 344s: the button is as wide as a card.
    expect(screen.getByTestId("subscription-none")).toHaveStyle({
      alignSelf: "stretch",
      paddingHorizontal: 0,
    });
    expect(screen.getByTestId("state-screen-actions")).toHaveStyle({ alignSelf: "stretch" });
  });

  // Follow-up 338b (C12v, 12Tv): while no Plan is visible there is nothing to
  // buy, so Mi plan says the plans are coming and opens the coming-soon page.
  it("says the plans are coming while none is visible (C12v)", async () => {
    const screen = await openMiPlan({ status: "none", subscription: null }, null);

    expect(await screen.findByText("Los planes llegan muy pronto.")).toBeOnTheScreen();
    expect(screen.queryByText("Aún no tienes un plan.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    expect(screen.getByTestId("subscription-none")).toHaveStyle({
      alignSelf: "stretch",
      paddingHorizontal: 0,
    });
    expect(screen.getByRole("button", { name: "Ver lo que viene" }).parent).toHaveStyle({
      alignSelf: "stretch",
      marginTop: 8,
    });

    await fireEvent.press(screen.getByRole("button", { name: "Ver lo que viene" }));
    await waitFor(() => {
      expect(
        screen.getByRole("header", { name: "Muy pronto abrimos Emma Pilates Studio" }),
      ).toBeOnTheScreen();
    });
  });

  it("prices the next plan in one sentence (C12b)", async () => {
    const screen = await openMiPlan(expired);

    const purchase = within(await screen.findByTestId("subscription-purchase"));
    await waitFor(() => expect(purchase.getByText("Paquetes desde Bs 560.")).toBeOnTheScreen());
    expect(screen.queryByText(/Puedes pagar en el estudio/)).toBeNull();
    expectButtonBlock(screen.getByTestId("subscription-purchase"));
  });

  it("drops the line when the lowest price is unknown (C12b2)", async () => {
    const screen = await openMiPlan(expired, null);

    const purchase = within(await screen.findByTestId("subscription-purchase"));
    expect(purchase.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    expect(screen.queryByText(/Paquetes desde/)).toBeNull();
    expect(screen.queryByText(/Puedes pagar en el estudio/)).toBeNull();
  });

  it("leaves the end out of Detalles while the guest card says it (C12k)", async () => {
    const screen = await openMiPlan(guestPass(null));

    const details = within(await screen.findByTestId("detail-rows-Detalles"));
    expect(details.getByText("Empezó")).toBeOnTheScreen();
    expect(details.queryByText("Vence")).toBeNull();
  });

  it("keeps the end in Detalles once the guest class is used (C12k2)", async () => {
    const screen = await openMiPlan(guestPass(`${addCivilDays(today, -1)}T14:00:00.000Z`));

    const details = within(await screen.findByTestId("detail-rows-Detalles"));
    expect(details.getByText("Vence")).toBeOnTheScreen();
    expect(details.getByText(formatCivilDate(addCivilDays(today, 27)))).toBeOnTheScreen();
  });
});
