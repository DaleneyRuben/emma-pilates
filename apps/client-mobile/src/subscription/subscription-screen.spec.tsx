import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

const profile = {
  id: "client-1",
  name: "Valeria Quiroga",
  email: "valeria@example.com",
  phone: null,
  referralCode: "REF-VALERIA",
};

const subscription = (
  status: string,
  remaining: number,
  extraClassesLine: string | null = null,
  // The tests' day is jue 8 oct.
  endsOn = "2026-10-24",
) => ({
  status,
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 12 clases",
    originalClassAllowance: 12,
    remainingClassAllowance: remaining,
    startsOn: "2026-09-25",
    endsOn,
    extraClassesLine,
  },
});

async function openSubscription(view: unknown) {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(view),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);

  await waitFor(() => {
    expect(screen.getByRole("button", { name: /^Mi plan/ })).toBeOnTheScreen();
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Mi plan/ }));
  await waitFor(() => {
    expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen();
  });

  return screen;
}

describe("Client Subscription detail", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws «sin plan» as the side figure inside the white card", async () => {
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await waitFor(() => expect(screen.getByRole("tab", { name: /^Perfil/ })).toBeOnTheScreen());
    await fireEvent.press(screen.getByRole("tab", { name: /^Perfil/ }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
    await waitFor(() => expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen());

    expect(screen.getByText("Aún no tienes un plan.")).toBeOnTheScreen();
    // Boards C12a/12Ta: the side drawing in its 148 pt disc, straight on the ground.
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({ height: 148 });
  });

  it("shows the active Plan with allowance and dates", async () => {
    const screen = await openSubscription(subscription("active", 5));

    // C12 (follow-up 361): the name in the middle, the ring under it, then «Detalles» as rows.
    expect(screen.getByRole("header", { name: "Paquete de 12 clases" })).toBeOnTheScreen();
    expect(screen.getByText("Mi plan · Activo")).toBeOnTheScreen();
    expect(screen.getByText("5")).toBeOnTheScreen();
    expect(screen.getByText("de 12")).toBeOnTheScreen();
    expect(screen.getByText("clases restantes")).toBeOnTheScreen();
    expect(screen.getByText("Empezó")).toBeOnTheScreen();
    expect(screen.getByText("vie 25 sept")).toBeOnTheScreen();
    // Audit CF-02 (C12 datos): the key in compacto, the value in compacto-600.
    expect(screen.getByText("Empezó")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getByText("vie 25 sept")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    // Round 2 C12 (one fact once): the end is said under the name only.
    expect(screen.getByText("Vence el sáb 24 oct")).toBeOnTheScreen();
    expect(screen.queryByText("Vence")).toBeNull();
    expect(screen.queryByText("sáb 24 oct")).toBeNull();
    // Owner, 2026-12-24: with classes and time left, booking is the one solid button.
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
    expect(screen.queryByText("Clases extra: 1 · Regalo de bienvenida")).toBeNull();
    expect(screen.queryByText("Pagado hasta")).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).not.toBeOnTheScreen();
  });

  // FIX-082: the origin stands on the line of the gift classes.
  it("shows the gift class with its origin", async () => {
    const screen = await openSubscription({
      ...subscription("active", 5, "Clases extra: 1 · Regalo de bienvenida"),
      subscription: {
        ...subscription("active", 5).subscription,
        extraClasses: 1,
        extraClassesLine: "Clases extra: 1 · Regalo de bienvenida",
      },
    });

    expect(screen.getByText("5 del plan + 1 de regalo (regalo de bienvenida)")).toBeOnTheScreen();
    expect(screen.getByText("Vence el sáb 24 oct")).toBeOnTheScreen();
    expect(screen.queryByText("Clases extra: 1 · Regalo de bienvenida")).toBeNull();
  });

  it("warns about the paid-through date when expiring soon", async () => {
    // Five days, which the server still calls active.
    const screen = await openSubscription(subscription("active", 2, null, "2026-10-13"));

    expect(screen.getByText("Mi plan · Por vencer")).toBeOnTheScreen();
    expect(screen.getByText("Termina en 5 días")).toBeOnTheScreen();
    // The day itself goes under booking, now a row.
    expect(screen.getByText("Hasta el mar 13 oct")).toBeOnTheScreen();
  });

  it("tells the Client when no classes remain, and renews", async () => {
    const screen = await openSubscription(subscription("active", 0));

    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();
    expect(screen.getByRole("button", { name: "Renovar mi plan" })).toBeOnTheScreen();

    expect(screen.getByText("0")).toBeOnTheScreen();
    expect(screen.getByText("de 12")).toBeOnTheScreen();
    expect(screen.getByText("clases restantes")).toBeOnTheScreen();
  });
});

describe("Refreshed Mi plan (Client 12)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // The owner flagged «Podrás comprar otro plan cuando este termine» as wrong:
  // Mi plan offers an early renewal (follow-up 227); FIX-082 (Mi plan option
  // A) makes it the solid button under the card with one line under it.
  it("offers an early renewal as a row with no line under it", async () => {
    const screen = await openSubscription(subscription("active", 5));

    // Round 2 C12: the renewal window is said on the plan detail, not here.
    expect(screen.queryByText(/^Eliges cuándo empieza el nuevo/)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Renovar mi plan" }));
    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Elige tu plan" })).toBeOnTheScreen();
    });
  });

  it("names the next Plan when a future Subscription exists", async () => {
    const screen = await openSubscription({
      ...subscription("active", 5),
      nextSubscription: {
        id: "subscription-2",
        planName: "Paquete de 8 clases",
        originalClassAllowance: 8,
        remainingClassAllowance: 8,
        startsOn: "2026-10-25",
        endsOn: "2026-11-24",
      },
    });

    // C12n: the notice names it, so the «Siguiente plan» row goes.
    expect(screen.getByText("Tu próximo plan empieza el dom 25 oct.")).toBeOnTheScreen();
    expect(screen.getByText("Paquete de 8 clases · ya está pagado.")).toBeOnTheScreen();
    expect(screen.queryByText("Siguiente plan")).toBeNull();
  });

  // Walkthrough finding 98: she already renewed, so the discount is kept.
  it("drops the founder renewal deadline once the next Plan is paid", async () => {
    const screen = await openSubscription({
      ...subscription("active", 5),
      founderRenewalDeadline: "2026-10-01",
      nextSubscription: {
        id: "subscription-2",
        planName: "Paquete de 8 clases",
        originalClassAllowance: 8,
        remainingClassAllowance: 8,
        startsOn: "2026-10-25",
        endsOn: "2026-11-24",
      },
    });

    expect(screen.queryByText(/Renueva antes del/)).toBeNull();
    expect(screen.getByText("Tu próximo plan empieza el dom 25 oct.")).toBeOnTheScreen();
  });

  it("names the founder renewal deadline from the current Subscription", async () => {
    const screen = await openSubscription({
      ...subscription("active", 5),
      founderRenewalDeadline: "2026-10-01",
    });

    // Walkthrough finding 49: the deadline says why, without «fundadora».
    expect(
      screen.getByText("Renueva antes del jue 1 oct y mantienes tu 15 % de descuento."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/fundadora/i)).toBeNull();
  });

  it("invites renewal while expiring soon", async () => {
    const screen = await openSubscription({
      ...subscription("expiring_soon", 2, null, "2026-10-11"),
      founderRenewalDeadline: "2026-10-19",
    });

    const action = within(screen.getByTestId("subscription-action"));
    expect(action.getByRole("button", { name: "Renovar mi plan" })).toBeOnTheScreen();
    expect(
      action.getByText("Renueva antes del lun 19 oct y mantienes tu 15 % de descuento."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Reservar una clase" }));
    await waitFor(() => expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen());
  });

  it("shows the last Plan as expired with its end date and the only purchase action", async () => {
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({
          ...subscription("expired", 3, null, "2026-09-24"),
          founderRenewalDeadline: "2026-12-03",
        }),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await waitFor(() => {
      expect(screen.getByRole("tab", { name: "Perfil" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("tab", { name: "Perfil" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Plan actual/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Plan actual/ }));
    await waitFor(() => {
      expect(screen.getByText("Último plan · Paquete de 12 clases")).toBeOnTheScreen();
    });

    // Round 2 C12b: no «Plan vencido» tag; «Venció el …» already says it.
    expect(within(screen.getByTestId("subscription-hero")).queryByText("Plan vencido")).toBeNull();
    // C12b: a closed white card.
    expect(screen.getByTestId("subscription-hero")).toHaveStyle({
      borderColor: "#DABDB8",
      borderRadius: 20,
      borderWidth: 1,
    });
    expect(screen.getByText("Venció el jue 24 sept")).toBeOnTheScreen();
    expect(screen.queryByText("Venció")).toBeNull();
    expect(screen.getByText("clases disponibles")).toBeOnTheScreen();
    expect(screen.getByText("Elige tu próximo plan")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Renovar mi plan" })).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    // Owner, 2026-12-23 (idea 9): the line stays once the plan ended.
    expect(
      screen.getByText(
        "Tu próximo plan debe empezar el jue 3 dic o antes para mantener tu 15 % de descuento.",
      ),
    ).toBeOnTheScreen();
  });
});
