import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { expectNeutralReason } from "../booking/blocked-footer-test-support";
import { openDetail } from "../booking/session-detail-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { formatCivilDate } from "./home-format";

jest.setTimeout(30_000);

const today = boliviaCivilDate(new Date());
// The studio's window is 7 days, today included.
const soon = addCivilDays(today, 3);
const far = addCivilDays(today, 10);
const farOpens = addCivilDays(today, 4);

const toStart = (startsOn: string, extra: Record<string, unknown> = {}) => {
  const plan = {
    id: "subscription-8",
    planName: "8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 8,
    startsOn,
    endsOn: addCivilDays(startsOn, 29),
  };
  return {
    status: "active",
    startsLater: true,
    subscription: plan,
    nextSubscription: plan,
    ...extra,
  };
};
const booked = {
  kind: "booking",
  bookingId: "booking-1",
  sessionId: "session-1",
  branchId: "branch-1",
  trainerPhoto: null,
  capacity: 8,
  bookedCount: 3,
  attendeeInitials: [],
  branchName: "Achumani",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  startsAt: `${soon}T13:00:00.000Z`,
  endsAt: `${soon}T13:50:00.000Z`,
};

async function openHome(view: unknown, routes: Parameters<typeof routeFetcher>[0] = {}) {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Gilian Tejada",
        email: "gilian@example.com",
        phone: null,
        referralCode: "REF-GILIAN",
      }),
    "/api/v1/clients/current/subscription": () => jsonResponse(view),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    ...routes,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByText("Hola, Gilian")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return screen;
}

// Owner, 2026-12-23 (idea 1, boards I1): a paid Plan that starts later is
// never shown as ended, and says when she can book with it.
describe("a paid Plan that starts later", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("leads Inicio with its day and booking once its first classes are open", async () => {
    const screen = await openHome(toStart(soon));

    const card = within(screen.getByTestId("home-plan-to-start"));
    expect(card.getByText("Tu plan · 8 clases")).toBeOnTheScreen();
    expect(card.getByText(`Empieza el ${formatCivilDate(soon)}`)).toBeOnTheScreen();
    expect(card.getByText("Ya puedes reservar tu primera clase.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Evaluación nutricional" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Invita a una amiga" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Mi plan" }));
    await waitFor(() => expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen());
    const hero = within(screen.getByTestId("subscription-hero"));
    expect(hero.getByText("Mi plan · Por empezar")).toBeOnTheScreen();
    expect(screen.getByRole("image", { name: "8 clases restantes de 8" })).toBeOnTheScreen();
    expect(hero.getByText(`Empieza el ${formatCivilDate(soon)}`)).toBeOnTheScreen();
    const details = within(screen.getByTestId("detail-rows-Detalles"));
    expect(details.getByText("Empieza")).toBeOnTheScreen();
    expect(details.getByText("Vence")).toBeOnTheScreen();
    expect(screen.queryByText("Empezó")).toBeNull();
    expect(screen.queryByText("Último plan")).toBeNull();
    expect(screen.queryByText(/^Tu próximo plan empieza/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Renovar mi plan" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Reservar una clase" }));
    await waitFor(() => expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen());
  });

  it("says from which day she can book while its first classes are not open", async () => {
    const screen = await openHome(toStart(far));
    const opens = `Podrás reservar desde el ${formatCivilDate(farOpens)}.`;

    expect(screen.getByText(opens)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Mi plan" }));
    await waitFor(() => expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen());
    expect(within(screen.getByTestId("subscription-to-start")).getByText(opens)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();
  });

  it("calls it her next class and names the Plan that ended before it", async () => {
    const endsOn = addCivilDays(today, -2);
    const screen = await openHome(
      toStart(soon, { previousPlan: { planName: "4 clases", endsOn } }),
    );

    expect(screen.getByText("Ya puedes reservar tu próxima clase.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Mi plan" }));
    await waitFor(() => expect(screen.getByText("Último plan")).toBeOnTheScreen());
    const ended = within(screen.getByTestId("detail-rows-Último plan"));
    expect(ended.getByText("4 clases")).toBeOnTheScreen();
    expect(ended.getByText(`Venció el ${formatCivilDate(endsOn)}`)).toBeOnTheScreen();
  });

  it("names a guest class that ended before it as the rest of the app does", async () => {
    const endsOn = addCivilDays(today, -2);
    const screen = await openHome(
      toStart(soon, { previousPlan: { planName: "Pase de invitada", endsOn } }),
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Mi plan" }));
    const ended = within(await screen.findByTestId("detail-rows-Último plan"));
    expect(ended.getByText("Clase de invitada")).toBeOnTheScreen();
  });

  it("gives way to her first booked class, with its day beside the ring", async () => {
    const screen = await openHome(toStart(soon), {
      "/api/v1/bookings": () => jsonResponse([booked]),
    });

    await waitFor(() => expect(screen.getByTestId("home-plan-card")).toBeOnTheScreen());
    expect(screen.queryByTestId("home-plan-to-start")).toBeNull();
    const card = within(screen.getByTestId("home-plan-card"));
    expect(card.getByText("8 clases")).toBeOnTheScreen();
    expect(card.getByText(`Empieza el ${formatCivilDate(soon)}`)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reservar otra clase" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Invita a una amiga" })).toBeNull();
  });

  it("is her next plan in Perfil, yet to start", async () => {
    const screen = await openHome(toStart(soon));
    await fireEvent.press(screen.getByRole("tab", { name: /^Perfil/ }));

    await waitFor(() => expect(screen.getByTestId("profile-plan")).toBeOnTheScreen());
    const card = within(screen.getByTestId("profile-plan"));
    expect(card.getByText("Próximo plan")).toBeOnTheScreen();
    expect(card.getByText(`Empieza el ${formatCivilDate(soon)}`)).toBeOnTheScreen();
    expect(card.getByText("Por empezar")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Próximo plan, 8 clases, Por empezar" })).toBe(
      screen.getByTestId("profile-plan"),
    );
  });

  it.each([
    ["open", 3],
    ["full", 0],
  ])("says its day in an %s class before it, with nothing to tap", async (_, availableSeats) => {
    const { screen } = await openDetail(
      { "/api/v1/clients/current/subscription": () => jsonResponse(toStart(soon)) },
      8,
      availableSeats,
    );

    await screen.findByTestId("session-blocked-reason");
    expectNeutralReason(screen, `Tu plan empieza el ${formatCivilDate(soon)}.`);
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.queryByRole("button", { name: /lista de espera/ })).toBeNull();
    expect(screen.queryByText("Cancela y vuelve a tu plan hasta")).toBeNull();
  });

  it.each([
    [soon, "Reservar una clase"],
    [far, "Ver mi plan"],
  ])("offers what she can do from the payment notice (%s)", async (startsOn, action) => {
    const message = `Tu plan empieza el ${formatCivilDate(startsOn)}.`;
    const screen = await openHome(toStart(startsOn), {
      "/api/v1/notifications?limit=50": () =>
        jsonResponse({
          items: [
            {
              id: "notice-1",
              type: "payment_confirmed",
              category: "subscription_payment",
              title: "Pago confirmado",
              message,
              destinationType: "subscription",
              destinationId: "subscription-8",
              createdAt: new Date().toISOString(),
              readAt: null,
            },
          ],
          hasMore: false,
          nextCursor: null,
        }),
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Notificaciones/ }));

    await waitFor(() => expect(screen.getByText(message)).toBeOnTheScreen());
    expect(await screen.findByRole("button", { name: action })).toBeOnTheScreen();
  });
});
