import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { expectNeutralReason } from "../booking/blocked-footer-test-support";
import { openDetail } from "../booking/session-detail-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

// The Guest Pass as the API serves it: a hidden one-class Plan whose class is
// a courtesy extra, so its own allowance reads 0 (open-guest-pass.ts).
const guestPass = (usedClassStartsAt: string | null) => ({
  status: "active",
  subscription: {
    id: "subscription-guest",
    planName: "Pase de invitada",
    originalClassAllowance: 1,
    remainingClassAllowance: 0,
    startsOn: "2026-11-07",
    endsOn: "2026-12-07",
    extraClassesLine: usedClassStartsAt === null ? "Clases extra: 1 · Cortesía" : null,
    guestPass: { usedClassStartsAt },
  },
});
// The class is over: vie 25 sept, 16:00 in La Paz.
const usedOn = "2026-09-25T20:00:00.000Z";

async function openHome(view: ReturnType<typeof guestPass>, block = "home-guest-pass-card") {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Elena Rojas",
        email: "elena@example.com",
        phone: null,
        referralCode: "REF-ELENA",
      }),
    "/api/v1/clients/current/subscription": () => jsonResponse(view),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByTestId(block)).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return screen;
}

// Walkthrough n.º 56 and 57: the Guest Pass reads as one free class, never as
// a Plan with 0 classes left.
describe("Guest Pass copy", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers the unused free class on Inicio and in Mi plan", async () => {
    const screen = await openHome(guestPass(null));

    const card = within(screen.getByTestId("home-guest-pass-card"));
    expect(card.getByText("Tu clase gratis de invitada")).toBeOnTheScreen();
    expect(card.getByText("Úsala antes del lun 7 dic")).toBeOnTheScreen();
    expect(screen.queryByText(/clases? restantes?/)).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();

    // C02f: the card books the class; Mi plan is reached from Perfil.
    expect(card.getByRole("button", { name: "Reservar mi clase gratis" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("tab", { name: /^Perfil$/ }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
    await waitFor(() => expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen());

    const hero = within(screen.getByTestId("subscription-guest-pass"));
    expect(hero.getByText("Tu clase gratis de invitada")).toBeOnTheScreen();
    expect(hero.getByText("Úsala antes del lun 7 dic")).toBeOnTheScreen();
    expect(screen.queryByText(/clases restantes/)).toBeNull();
    expect(screen.queryByText("Clases extra: 1 · Cortesía")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Renovar mi plan/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });

  it("says when the class was used and offers a plan", async () => {
    const screen = await openHome(guestPass(usedOn));

    const card = within(screen.getByTestId("home-guest-pass-card"));
    expect(card.getByText("Clase de invitada usada")).toBeOnTheScreen();
    expect(card.getByText("Vie 25, 16:00")).toBeOnTheScreen();
    expect(card.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    expect(screen.queryByText(/clases? restantes?/)).toBeNull();

    await fireEvent.press(screen.getByRole("tab", { name: /^Perfil$/ }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
    await waitFor(() => expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen());

    const hero = within(screen.getByTestId("subscription-guest-pass"));
    expect(hero.getByText("Clase de invitada usada")).toBeOnTheScreen();
    expect(hero.getByTestId("glyph-clock", { includeHiddenElements: true })).toBeTruthy();
    expect(hero.getByText("Vie 25, 16:00")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });

  // Decided 2026-12-24: booked is not used, in Mi plan as on Inicio.
  it.each([
    ["alone", {}, null],
    [
      "with a Plan bought",
      {
        nextSubscription: {
          id: "subscription-12",
          planName: "12 clases",
          originalClassAllowance: 12,
          remainingClassAllowance: 12,
          startsOn: "2026-11-17",
          endsOn: "2026-12-16",
        },
      },
      "Tu próximo plan empieza el mar 17 nov.",
    ],
  ])("says in Mi plan that her free class is booked, %s", async (_name, more, starts) => {
    // Lun 16 nov, 16:00 in La Paz, still ahead.
    const screen = await openHome(
      { ...guestPass("2026-11-16T20:00:00.000Z"), ...more },
      "home-scroll",
    );
    expect(screen.queryByTestId("home-guest-pass-card")).toBeNull();

    await fireEvent.press(screen.getByRole("tab", { name: /^Perfil$/ }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
    const hero = within(await screen.findByTestId("subscription-guest-pass"));
    expect(hero.getByText("Tu clase gratis está reservada")).toBeOnTheScreen();
    expect(hero.getByText("Lun 16, 16:00")).toBeOnTheScreen();
    expect(hero.getByTestId("glyph-calendar", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText("Clase de invitada usada")).toBeNull();
    expect(screen.queryByText("Tu clase de invitada ya se usó.")).toBeNull();
    if (starts !== null) expect(screen.getByText(starts)).toBeOnTheScreen();
  });

  it("calls the class the free guest class on its detail", async () => {
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () => jsonResponse(guestPass(null)),
    });

    expect(screen.getByText("Es tu clase gratis de invitada")).toBeOnTheScreen();
    expect(screen.queryByText("Se descuenta 1 clase de tu plan")).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
  });

  it("asks for a plan on a class detail once the pass is used", async () => {
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () => jsonResponse(guestPass(usedOn)),
    });

    // Review of PR 455: a spent pass reads as C04k6, before she taps too.
    expectNeutralReason(screen, "Ya usaste tu pase de invitada.");
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });
});
