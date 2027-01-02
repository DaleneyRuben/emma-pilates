import type { PlanDto } from "@pilates/api-contracts";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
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

const plan = (overrides: Partial<PlanDto>): PlanDto => ({
  id: "plan-8",
  name: "8 clases",
  classAllowance: 8,
  durationDays: 30,
  durationMonths: 1,
  priceCentavos: 56_000,
  weeklyClassCap: null,
  ...overrides,
});
const single = plan({ id: "plan-1", name: "1 clase", classAllowance: 1, priceCentavos: 9_000 });

async function openMiPlan(view: unknown, plans: PlanDto[] = [single, plan({})]) {
  const plansFromPriceCentavos =
    plans.length === 0 ? null : Math.min(...plans.map((sold) => sold.priceCentavos));
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({ id: "client-1", name: "Carla Ríos", email: "carla@example.com" }),
          "/api/v1/clients/current/subscription": () => jsonResponse(view),
          "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, plansFromPriceCentavos }),
          "/api/v1/plans": () => jsonResponse(plans),
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByRole("tab", { name: /^Perfil/ })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("tab", { name: /^Perfil/ }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
  await screen.findAllByText(/^(Mi plan|Último plan)/);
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
    // Follow-up 344s: the button is as wide as a card, 400 at most on a tablet (rule R02).
    expect(screen.getByTestId("subscription-none")).toHaveStyle({
      alignSelf: "stretch",
      paddingHorizontal: 0,
    });
    expect(screen.getByTestId("state-screen-actions")).toHaveStyle({
      maxWidth: 400,
      width: "100%",
    });
  });

  // Follow-up 338b (C12v, 12Tv): while no Plan is visible there is nothing to
  // buy, so Mi plan says the plans are coming and opens the coming-soon page.
  it("says the plans are coming while none is visible (C12v)", async () => {
    const screen = await openMiPlan({ status: "none", subscription: null }, []);

    expect(await screen.findByText("Los planes llegan muy pronto.")).toBeOnTheScreen();
    expect(screen.queryByText("Aún no tienes un plan.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    expect(screen.getByTestId("subscription-none")).toHaveStyle({
      alignSelf: "stretch",
      paddingHorizontal: 0,
    });
    expect(screen.getByRole("button", { name: "Ver lo que viene" }).parent).toHaveStyle({
      maxWidth: 400,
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

    expect(await screen.findByText("Paquetes desde Bs 560.")).toBeOnTheScreen();
    expect(screen.queryByText(/Puedes pagar en el estudio/)).toBeNull();
  });

  it("prices a guest's packages without the single class (5-15)", async () => {
    const screen = await openMiPlan(guestPass(`${addCivilDays(today, -1)}T14:00:00.000Z`));

    expect(await screen.findByText("Paquetes desde Bs 560.")).toBeOnTheScreen();
  });

  it("drops the line when only the single class is sold (C12b2)", async () => {
    const screen = await openMiPlan(expired, [single]);

    const purchase = within(await screen.findByTestId("subscription-purchase"));
    expect(purchase.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    expect(screen.queryByText(/Paquetes desde/)).toBeNull();
    expect(screen.queryByText(/Puedes pagar en el estudio/)).toBeNull();
  });

  it("reads the price again on a pull", async () => {
    const plans = [single];
    const screen = await openMiPlan(expired, plans);
    await screen.findByTestId("subscription-purchase");
    expect(screen.queryByText(/Paquetes desde/)).toBeNull();

    plans.push(plan({}));
    const [refreshControl] = screen.getByTestId("mi-plan-scroll").children;
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    expect(await screen.findByText("Paquetes desde Bs 560.")).toBeOnTheScreen();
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

// Rule R20 (UI audit, CLI-028, CLI-016): «Mi plan» starts at one left edge, with a
// Plan, without one and before any is on sale, right under the way back.
describe("Mi plan's left edge on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  const active = {
    status: "active",
    subscription: {
      id: "subscription-1",
      planName: "Trimestral 36 clases",
      originalClassAllowance: 36,
      remainingClassAllowance: 27,
      startsOn: addCivilDays(today, -6),
      endsOn: addCivilDays(today, 83),
    },
    nextSubscription: null,
    freeze: null,
    canRequestFreeze: true,
  };
  const none = { status: "none", subscription: null };
  const states: [string, unknown, PlanDto[] | undefined][] = [
    ["a Plan", active, undefined],
    ["no Plan", none, undefined],
    ["nothing on sale", none, []],
  ];
  const useWindow = (width: number, height: number) =>
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });

  it.each(states)("is the page's own margin on its side, with %s", async (_name, view, plans) => {
    useWindow(1194, 834);
    const screen = await openMiPlan(view, plans);

    expect(screen.queryByTestId("screen-top-bar-content")).toBeNull();
    const columns = screen.queryByTestId("mi-plan-columns");
    if (columns !== null) expect(columns).not.toHaveStyle({ paddingHorizontal: 40 });
    expect(columns !== null).toBe(view === active);
  });

  it.each(states)("is the centred 520 pt column upright, with %s", async (_name, view, plans) => {
    useWindow(834, 1194);
    const screen = await openMiPlan(view, plans);

    expect(screen.getByTestId("screen-top-bar-content")).toHaveStyle({ maxWidth: 520 });
  });
});
