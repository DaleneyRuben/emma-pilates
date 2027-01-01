import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import App from "../../App";
import { formatCivilDate } from "../home/home-format";
import { PaymentStatusView } from "../payments/payment-status-view";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(30_000);

const today = boliviaCivilDate(new Date());
const opening = addCivilDays(today, 4);
const opens = `Abrimos el ${formatCivilDate(opening)}`;
const told = "Te avisaremos cuando puedas reservar.";
const plan = {
  id: "subscription-8",
  planName: "8 clases",
  originalClassAllowance: 8,
  remainingClassAllowance: 8,
  startsOn: opening,
  endsOn: addCivilDays(opening, 29),
};
const toStart = {
  status: "active",
  startsLater: true,
  subscription: plan,
  nextSubscription: plan,
};
const guest = {
  status: "active",
  subscription: {
    ...plan,
    planName: "Pase de invitada",
    startsOn: today,
    guestPass: { usedClassStartsAt: null, hostFirstName: "Lucía", hostInitials: "LF" },
  },
};
const none = { status: "no_subscription" };

async function openHome(view: unknown, routes: Parameters<typeof routeFetcher>[0] = {}) {
  const fetcher = routeFetcher({
    "/api/v1/studio-rules": () =>
      jsonResponse({ ...studioRules, openingDate: opening, bookingOpen: false }),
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
    "/api/v1/bookings": () => jsonResponse([]),
    ...routes,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  // The first time, the welcome greets her over Inicio.
  await waitFor(() => expect(screen.getAllByText("Hola, Gilian")[0]).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return { fetcher, screen };
}
const noBooking = (screen: Awaited<ReturnType<typeof render>>) =>
  expect(screen.queryByText(/^Reservar (una|otra|mi) clase/)).toBeNull();

// Owner, 2026-12-23 (boards AP): until the studio announces it, no day to
// book is promised and there are no classes to look through.
describe("before the studio opens booking", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says she will be told on Inicio and Mi plan, although her Plan starts this week", async () => {
    const { screen } = await openHome(toStart);

    expect(within(screen.getByTestId("home-plan-to-start")).getByText(told)).toBeOnTheScreen();
    expect(screen.queryByText(/^Ya puedes reservar|^Podrás reservar/)).toBeNull();
    noBooking(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Mi plan" }));
    await waitFor(() =>
      expect(within(screen.getByTestId("subscription-to-start")).getByText(told)).toBeOnTheScreen(),
    );
    noBooking(screen);
  });

  it("shows Reservar with the opening day only, and asks for no classes", async () => {
    const { fetcher, screen } = await openHome(toStart);
    await fireEvent.press(screen.getByTestId("tab-booking"));

    const page = within(await screen.findByTestId("browse-not-open"));
    expect(page.getByText(opens)).toBeOnTheScreen();
    expect(page.getByText(told)).toBeOnTheScreen();
    expect(page.queryByRole("button")).toBeNull();
    expect(screen.queryByTestId("browse-day-strip")).toBeNull();
    const asked = (fetcher as jest.Mock).mock.calls.map(([path]) => String(path));
    expect(asked.filter((path) => path.startsWith("/api/v1/sessions"))).toEqual([]);
  });

  it("sends her to choose a Plan from Reservar when she has none", async () => {
    const { screen } = await openHome(none);
    noBooking(screen);
    expect(screen.getByText("Evaluación nutricional")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("tab-booking"));

    const page = within(await screen.findByTestId("browse-not-open"));
    expect(page.getByText(opens)).toBeOnTheScreen();
    expect(
      await page.findByText("Elige tu plan y te avisaremos cuando puedas reservar."),
    ).toBeOnTheScreen();
    await fireEvent.press(page.getByRole("button", { name: "Ver los planes" }));
    await waitFor(() => expect(screen.queryByTestId("browse-not-open")).toBeNull());
  });

  it("tells the guest the same in place of her free class", async () => {
    const { screen } = await openHome(guest);

    const card = within(await screen.findByTestId("home-guest-pass-card"));
    expect(card.getByText(told)).toBeOnTheScreen();
    noBooking(screen);
  });

  it("does not ask her to book her first class while a free access runs", async () => {
    const running = { ...plan, planName: "Acceso de cortesía", startsOn: today };
    const { screen } = await openHome(
      { status: "active", subscription: running },
      {
        "/api/v1/clients/current/home": () =>
          jsonResponse({ hasBooked: false, firstClass: null, attendedThisWeek: 0 }),
      },
    );

    const card = await screen.findByTestId("home-plan-count");
    expect(await within(card).findByText(told)).toBeOnTheScreen();
    expect(screen.queryByText(/Reserva tu primera clase/)).toBeNull();
    noBooking(screen);
  });

  it("keeps a class booked before it, to cancel and not to change", async () => {
    const soon = new Date(Date.now() + 60 * 60_000);
    const { screen } = await openHome(toStart, {
      "/api/v1/bookings": () =>
        jsonResponse([
          {
            kind: "booking",
            bookingId: "booking-1",
            sessionId: "session-1",
            subscriptionId: plan.id,
            classTypeName: "Reformer",
            trainerName: "Camila Rojas",
            branchName: "Centro",
            startsAt: soon.toISOString(),
            endsAt: new Date(soon.getTime() + 50 * 60_000).toISOString(),
          },
        ]),
    });
    await fireEvent.press(screen.getByTestId("tab-bookings"));

    expect(await screen.findByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Cambiar clase" })).toBeNull();
  });

  it("leaves an empty Mis reservas without a button", async () => {
    const { screen } = await openHome(toStart);
    await fireEvent.press(screen.getByTestId("tab-bookings"));

    await waitFor(() => expect(screen.getByText("Aún no tienes reservas")).toBeOnTheScreen());
    noBooking(screen);
  });

  it("says it once her payment is confirmed, with «Listo»", async () => {
    const screen = await render(
      <SafeAreaInsetsContext.Provider value={{ bottom: 34, left: 0, right: 0, top: 47 }}>
        <PaymentStatusView
          booking={{ open: false, opensOn: null }}
          onHome={jest.fn()}
          onPrimary={jest.fn()}
          payment={{ planName: "8 clases", amountDueCentavos: 56_000 } as never}
          startsOn={opening}
          state="confirmed"
        />
      </SafeAreaInsetsContext.Provider>,
    );

    expect(screen.getByText(`Tu plan empieza el ${formatCivilDate(opening)}.`)).toBeOnTheScreen();
    expect(screen.getByText(told)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Listo" })).toBeOnTheScreen();
    noBooking(screen);
  });
});
