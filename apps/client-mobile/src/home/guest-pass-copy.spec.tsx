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

async function openHome(
  view: ReturnType<typeof guestPass>,
  block: string | null = "home-guest-pass-card",
  routes: Parameters<typeof routeFetcher>[0] = {},
) {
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
    ...routes,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  if (block === null) return screen;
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
    const hero = within(await screen.findByTestId("subscription-hero"));
    expect(hero.getByRole("header", { name: "Tu clase gratis de invitada" })).toBeOnTheScreen();
    expect(hero.getByText("Úsala antes del lun 7 dic")).toBeOnTheScreen();
    expect(screen.queryByText(/clases restantes/)).toBeNull();
    expect(screen.queryByText("Clases extra: 1 · Cortesía")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Renovar mi plan/ })).toBeNull();
    // Follow-up 361: one free class in the ring, booking it as the button and buying as a row.
    expect(screen.getByRole("image", { name: "1 clase gratis" })).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("subscription-action")).getByText("Reservar mi clase gratis"),
    ).toBeOnTheScreen();
    const rows = within(screen.getByTestId("subscription-rows"));
    expect(rows.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Reservar mi clase gratis" }));
    await waitFor(() => expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen());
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
    const hero = within(await screen.findByTestId("subscription-hero"));
    expect(hero.getByText("Clase de invitada usada")).toBeOnTheScreen();
    expect(screen.getByRole("image", { name: "vie 25, 16:00" })).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-ring-arc")).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });

  // Decided 2026-12-24: booked is not used, in Mi plan as on Inicio.
  describe("in Mi plan, with the class still ahead", () => {
    // Lun 16 nov, 16:00 in La Paz.
    const startsAt = "2026-11-16T20:00:00.000Z";
    const booked = {
      id: "booking-1",
      kind: "booking",
      sessionId: "session-1",
      status: "booked",
      startsAt,
      endsAt: "2026-11-16T21:00:00.000Z",
      classTypeName: "Mat Pilates",
      trainerName: "Camila Rojas",
      branchName: "Centro",
    };
    const nextSubscription = {
      id: "subscription-12",
      planName: "12 clases",
      originalClassAllowance: 12,
      remainingClassAllowance: 12,
      startsOn: "2026-11-17",
      endsOn: "2026-12-16",
    };
    const starts = "Tu próximo plan empieza el mar 17 nov.";

    async function openPlan(more: object, bookings: () => Response) {
      const screen = await openHome({ ...guestPass(startsAt), ...more }, null, {
        "/api/v1/bookings": bookings,
      });
      await fireEvent.press(await screen.findByRole("tab", { name: /^Perfil$/ }));
      await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
      return screen;
    }

    it.each([
      ["alone", {}],
      ["with a Plan bought", { nextSubscription }],
    ])("says it is booked, %s", async (_name, more) => {
      const screen = await openPlan(more, () => jsonResponse([booked]));

      const hero = within(await screen.findByTestId("subscription-hero"));
      expect(hero.getByText("Tu clase gratis está reservada")).toBeOnTheScreen();
      expect(screen.getByRole("image", { name: "lun 16, 16:00" })).toBeOnTheScreen();
      expect(screen.queryByText("Clase de invitada usada")).toBeNull();
      expect(screen.queryByText("Tu clase de invitada ya se usó.")).toBeNull();
      if ("nextSubscription" in more) expect(screen.getByText(starts)).toBeOnTheScreen();
    });

    it.each([
      ["alone", {}, "Clase de invitada usada"],
      ["with a Plan bought", { nextSubscription }, "Tu clase de invitada ya se usó."],
    ])("says it was used once she cancelled it too late, %s", async (_name, more, words) => {
      const screen = await openPlan(more, () => jsonResponse([]));

      const hero = within(await screen.findByTestId("subscription-hero"));
      expect(hero.getByText(words)).toBeOnTheScreen();
      expect(screen.queryByText("Tu clase gratis está reservada")).toBeNull();
    });

    it.each([
      ["the server fails", () => jsonResponse({}, 500)],
      [
        "there is no connection",
        () => {
          throw new TypeError("Network request failed");
        },
      ],
    ])("says her bookings did not load when %s", async (_name, bookings) => {
      const screen = await openPlan({ nextSubscription }, bookings);

      expect(
        await screen.findByText("No pudimos cargar tus reservas.", {}, { timeout: 10_000 }),
      ).toBeOnTheScreen();
      expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen();
      expect(screen.queryByTestId("mi-plan-ring")).toBeNull();
      expect(screen.queryByText(/ya se usó|está reservada/)).toBeNull();
      expect(screen.getByText(starts)).toBeOnTheScreen();
    });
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
    expectNeutralReason(screen, "Ya usaste tu clase de invitada.");
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });
});
