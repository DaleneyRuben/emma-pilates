import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { formatTitleDate } from "@pilates/api-contracts";
import { StyleSheet } from "react-native";

import App from "../../App";
import { payment } from "../payments/purchase-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { dayMonth } from "../subscription/freeze-window";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

const today = boliviaCivilDate(new Date());
const profile = {
  id: "client-1",
  name: "Valeria Quispe",
  email: "valeria@example.com",
  phone: "+59170000000",
  referralCode: "REF-VALERIA",
};
const subscription = {
  id: "subscription-1",
  planName: "8 clases",
  originalClassAllowance: 8,
  remainingClassAllowance: 6,
  startsOn: addCivilDays(today, -5),
  endsOn: addCivilDays(today, 25),
};
const active = { status: "active", subscription };
const booking = {
  kind: "booking",
  bookingId: "booking-1",
  sessionId: "session-1",
  branchId: "branch-1",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  trainerPhoto: null,
  branchName: "Norte",
  startsAt: "2099-11-03T23:00:00.000Z",
  endsAt: "2099-11-03T23:50:00.000Z",
  capacity: 8,
  bookedCount: 3,
  attendeeInitials: ["LM", "SP"],
};

async function openHome(routes: Parameters<typeof routeFetcher>[0]) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () => jsonResponse(profile),
          "/api/v1/clients/current/subscription": () => jsonResponse(active),
          "/api/v1/promotions": () =>
            jsonResponse([
              {
                id: "promotion-1",
                headline: "Trae a una amiga en diciembre",
                description: "Su primera clase es gratis.",
                image: {
                  sources: [
                    {
                      url: "/api/v1/promotion-images/asset-1/promotion_960/version-1",
                      mediaType: "image/webp",
                      width: 960,
                      height: 540,
                    },
                  ],
                },
              },
            ]),
          ...routes,
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByText("Hola, Valeria")).toBeOnTheScreen());
  return screen;
}

type Json = { props?: Record<string, unknown>; children?: (Json | string)[] | null };

/** The test IDs among `ids` in screen order, top to bottom. */
function order(screen: Awaited<ReturnType<typeof openHome>>, ids: string[]) {
  const found: string[] = [];
  const walk = (node: Json | Json[] | string | null) => {
    if (node === null || typeof node === "string") return;
    if (Array.isArray(node)) return node.forEach(walk);
    const id = node.props?.testID as string | undefined;
    if (id !== undefined && ids.includes(id) && !found.includes(id)) found.push(id);
    (node.children ?? []).forEach(walk);
  };
  walk(screen.toJSON() as Json | Json[] | null);
  return found;
}

// C7 (owner 2026-11-19, pick A): the next class leads Inicio, with who is
// coming as Crema initials circles and the free places, then the promotion
// and «Reservar otra clase»; the bell, the avatar and the Plan row stay.
describe("Client Inicio with a booked class (C7 A)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("puts the next class first, then «Reservar otra clase», then the promotion (C02p)", async () => {
    const screen = await openHome({ "/api/v1/bookings": () => jsonResponse([booking]) });

    await waitFor(() => expect(screen.getByTestId("home-next-class")).toBeOnTheScreen());
    expect(
      order(screen, ["home-next-class", "home-book", "promotions-carousel", "home-plan-card"]),
    ).toEqual(["home-next-class", "home-book", "promotions-carousel", "home-plan-card"]);
    expect(screen.getByRole("button", { name: "Reservar otra clase" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^Notificaciones/ })).toBeOnTheScreen();
  });

  // Audit CB-17 (C02p vs C02): with promotions on screen the next class is
  // the compact card, its drawing 170 pt and its foot row 4 pt under the line.
  it("draws the compact next-class card beside promotions", async () => {
    const withPromotions = await openHome({ "/api/v1/bookings": () => jsonResponse([booking]) });
    await waitFor(() =>
      expect(withPromotions.getByTestId("promotions-carousel")).toBeOnTheScreen(),
    );
    expect(withPromotions.getByTestId("home-next-class-footer")).toHaveStyle({ marginTop: 4 });
    // C02p's column is 10 pt between blocks, against C02's 12.
    expect(
      StyleSheet.flatten(withPromotions.getByTestId("home-scroll").props.contentContainerStyle),
    ).toMatchObject({ gap: 10 });
    expect(withPromotions.getByTestId("home-next-class-figure", hidden)).toHaveStyle({
      bottom: 50,
      right: -30,
      width: 170,
    });
    await cleanup();
    clearMobileQueryCache();

    const without = await openHome({
      "/api/v1/bookings": () => jsonResponse([booking]),
      "/api/v1/promotions": () => jsonResponse([]),
    });
    await waitFor(() => expect(without.getByTestId("home-next-class")).toBeOnTheScreen());
    expect(without.getByTestId("home-next-class-footer")).toHaveStyle({ marginTop: 30 });
    expect(without.getByTestId("home-next-class-figure", hidden)).toHaveStyle({ width: 200 });
    expect(
      StyleSheet.flatten(without.getByTestId("home-scroll").props.contentContainerStyle),
    ).toMatchObject({ gap: 12 });
  });

  // Owner decisions 1 and 6 (2026-12-01): the card says how far the class is
  // and never shows other clients' initials (rule 34).
  it("says how far the class is and shows no other client", async () => {
    const screen = await openHome({ "/api/v1/bookings": () => jsonResponse([booking]) });

    const hero = await screen.findByTestId("home-next-class");
    expect(within(hero).getByTestId("home-next-class-pill")).toBeOnTheScreen();
    expect(within(hero).queryByTestId("hero-attendee")).toBeNull();
    expect(within(hero).queryByText("5 de 8 libres")).toBeNull();
    expect(within(hero).getByRole("link", { name: "Ver mi reserva" })).toBeOnTheScreen();
  });

  it("keeps «Reservar una clase» when nothing is booked", async () => {
    const screen = await openHome({ "/api/v1/bookings": () => jsonResponse([]) });

    expect(await screen.findByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
    expect(screen.queryByTestId("home-next-class")).toBeNull();
  });
});

// C8 (owner 2026-11-19, A + C): a payment in review or rejected sits in one
// Palo de rosa block at the top, also while a Plan is active (a renewal).
describe("Client Inicio with a payment in review or rejected (C8 A + C)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("puts a renewal in review on top and keeps booking with the current Plan", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () => jsonResponse({ ...payment, planName: "Trimestral 24" }),
    });

    const notice = await screen.findByTestId("home-payment-card");
    expect(notice).toHaveStyle({ backgroundColor: "#DABDB8" });
    expect(within(notice).getByText("Tu pago está en revisión")).toBeOnTheScreen();
    expect(within(notice).getByText("Trimestral 24")).toBeOnTheScreen();
    expect(
      // Round 2 (C02c2): only the meanwhile line.
      within(notice).getByText("Mientras, sigues usando tu plan actual."),
    ).toBeOnTheScreen();
    expect(order(screen, ["home-payment-card", "promotions-carousel", "home-book"])).toEqual([
      "home-payment-card",
      "home-book",
      "promotions-carousel",
    ]);
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeEnabled();
    expect(screen.getByTestId("home-plan-card")).toBeOnTheScreen();
  });

  // Redesign (lote 2): the resend is the screen's one solid button, under the card.
  it("puts a rejected receipt on top with its reason and the resend button under it", async () => {
    const screen = await openHome({
      "/api/v1/payments/current": () =>
        jsonResponse({
          ...payment,
          state: "rejected",
          planName: "Trimestral 24",
          rejectionReason: "El comprobante no corresponde al monto.",
        }),
    });

    const notice = await screen.findByTestId("home-payment-card");
    expect(within(notice).getByText("No pudimos confirmar tu pago")).toBeOnTheScreen();
    expect(within(notice).getByText("El comprobante no corresponde al monto.")).toBeOnTheScreen();
    // A renewal: she keeps her current plan meanwhile (round 2, C02d2).
    expect(within(notice).getByText("Mientras, sigues usando tu plan actual.")).toBeOnTheScreen();
    expect(within(notice).queryByText(/^Sube uno nuevo/)).toBeNull();
    expect(screen.getByRole("button", { name: "Subir otro comprobante" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    // The block holds the one solid action, so booking turns secondary.
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
    });
  });
});

// C1 C (owner 2026-11-19): an approved Freeze that starts within a week, or
// is running, is said on Inicio with the day she is back.
describe("Client Inicio with a frozen plan (C1 C)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const frozen = (startsOn: string, endsOn: string) => ({
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({
        ...active,
        freeze: { id: "freeze-1", state: "approved", startsOn, endsOn },
      }),
  });

  it("says the frozen days and the day she is back", async () => {
    const back = addCivilDays(today, 4);
    const screen = await openHome(frozen(addCivilDays(today, 1), addCivilDays(today, 3)));

    const notice = await screen.findByTestId("home-freeze-notice");
    expect(notice).toHaveStyle({ backgroundColor: "#DABDB8" });
    expect(within(notice).getByText("Plan en pausa")).toBeOnTheScreen();
    expect(within(notice).getByText(/^Del /)).toBeOnTheScreen();
    // Round 2 (C02g): the range only, no «No puedes reservar…» line.
    const backDay = formatTitleDate(back).split(" de ")[0]!.toLowerCase();
    expect(within(notice).queryByText(new RegExp(`Vuelves el ${backDay}`))).toBeNull();
    expect(within(notice).queryByText(/^No puedes reservar/)).toBeNull();

    await fireEvent.press(notice);
    expect(await screen.findByTestId("subscription-hero")).toBeOnTheScreen();
  });

  // Owner, 2026-12-22 (C02g, C02w): once it started, only until when, for either pause.
  it("says only until when once the pause started", async () => {
    const last = addCivilDays(today, 3);
    const screen = await openHome(frozen(today, last));

    const notice = await screen.findByTestId("home-freeze-notice");
    expect(within(notice).getByText(`Hasta el ${dayMonth(last)}`)).toBeOnTheScreen();
    expect(within(notice).queryByText(/^Del /)).toBeNull();
  });

  it("stays quiet for a Freeze more than a week away or already over", async () => {
    const far = await openHome(frozen(addCivilDays(today, 10), addCivilDays(today, 12)));
    expect(far.queryByTestId("home-freeze-notice")).toBeNull();
    await cleanup();
    clearMobileQueryCache();

    const over = await openHome(frozen(addCivilDays(today, -5), addCivilDays(today, -1)));
    expect(over.queryByTestId("home-freeze-notice")).toBeNull();
  });

  // Follow-up 361 (19A): the button shows only when some day can be booked.
  it("offers no booking while the pause covers every day she could book", async () => {
    const screen = await openHome(frozen(today, addCivilDays(today, 6)));

    await screen.findByTestId("home-freeze-notice");
    expect(screen.queryByTestId("home-book")).toBeNull();
    expect(screen.getByTestId("home-plan-card")).toBeOnTheScreen();
  });

  it("offers it on the days before the pause", async () => {
    const screen = await openHome(frozen(addCivilDays(today, 1), addCivilDays(today, 20)));

    await screen.findByTestId("home-freeze-notice");
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
  });

  it("opens Reservar on the day she is back", async () => {
    const back = addCivilDays(today, 6);
    const screen = await openHome({
      ...frozen(today, addCivilDays(today, 5)),
      "/api/v1/branches": () =>
        jsonResponse([{ id: "branch-1", name: "Norte", address: "Calle 1" }]),
      "/api/v1/class-types": () => jsonResponse([]),
    });

    await fireEvent.press(await screen.findByTestId("home-book"));

    expect(await screen.findByTestId(`browse-day-${back}`)).toBeSelected();
    expect(screen.getByTestId(`browse-day-${today}`)).not.toBeSelected();
  });

  it("keeps «Renovar mi plan» without classes left, also in a pause", async () => {
    const screen = await openHome({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({
          ...active,
          classesRanOut: true,
          freeze: {
            id: "freeze-1",
            state: "approved",
            startsOn: today,
            endsOn: addCivilDays(today, 20),
          },
          subscription: { ...subscription, remainingClassAllowance: 0 },
        }),
    });

    expect(await screen.findByRole("button", { name: "Renovar mi plan" })).toBeOnTheScreen();
  });
});
