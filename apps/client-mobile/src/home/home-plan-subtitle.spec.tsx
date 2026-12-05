import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const profile = {
  id: "client-1",
  name: "Gilian Torres",
  email: "gilian@example.com",
  phone: null,
  referralCode: "REF-GILIAN",
};

const trimestral = {
  id: "subscription-1",
  planName: "Trimestral 36 clases",
  originalClassAllowance: 36,
  remainingClassAllowance: 35,
  startsOn: "2026-11-05",
  endsOn: "2099-02-05",
};

const seasoned = { welcomeSeen: true, attendedThisWeek: 0, hasBooked: true, firstClass: null };

/** A civil date `days` after today's in La Paz. */
function daysFromToday(days: number): string {
  const date = new Date(`${boliviaCivilDate(new Date())}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function homeFetcher(subscription: unknown, home: (() => Response) | undefined) {
  return routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse({ status: "active", subscription }),
    ...(home === undefined ? {} : { "/api/v1/clients/current/home": home }),
  });
}

async function openHome(fetcher: typeof globalThis.fetch, line: string) {
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(
    () => expect(within(screen.getByTestId("home-plan-card")).getByText(line)).toBeOnTheScreen(),
    { timeout: 10_000 },
  );
  return { card: within(screen.getByTestId("home-plan-card")), screen };
}

// Follow-up 332 (C02o, C02o2, C02o3, C02o4, C02q): the plan card is titled with
// the plan's name and always carries one subtitle; the week has no cap.
describe("Inicio's plan card subtitle", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("counts this week's classes under the plan's name (C02o)", async () => {
    const { card, screen } = await openHome(
      homeFetcher(trimestral, () => jsonResponse({ ...seasoned, attendedThisWeek: 2 })),
      "¡Llevas 2 clases esta semana! 💪",
    );

    expect(card.getByText("Trimestral 36 clases")).toBeOnTheScreen();
    expect(card.getByText("35")).toBeOnTheScreen();
    expect(screen.queryByText(/vence el/i)).toBeNull();
    expect(screen.queryByText(/te quedan? \d+$|ya usaste/i)).toBeNull();
    expect(screen.queryByText(/recomendado/i)).toBeNull();
    expect(screen.queryByText("Por vencer")).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Mi plan, Trimestral 36 clases, 35 de 36 clases, ¡Llevas 2 clases esta semana! 💪",
      }),
    ).toBeOnTheScreen();
  });

  it("says the classes left with none attended this week (C02o2)", async () => {
    await openHome(
      homeFetcher(trimestral, () => jsonResponse(seasoned)),
      "Te quedan 35 clases",
    );
  });

  it("welcomes a client who never booked (C02o3)", async () => {
    await openHome(
      homeFetcher(trimestral, () => jsonResponse({ ...seasoned, hasBooked: false })),
      "¡Bienvenida! Reserva tu primera clase",
    );
  });

  it("names the day of her first class (C02o4)", async () => {
    const startsAt = `${daysFromToday(1)}T13:00:00.000Z`;
    await openHome(
      homeFetcher(trimestral, () =>
        jsonResponse({ ...seasoned, firstClass: { bookingId: "booking-1", startsAt } }),
      ),
      "¡Tu primera clase es mañana! ✨",
    );
  });

  it("says the classes left, gift classes included, when the summary fails", async () => {
    const { card } = await openHome(
      homeFetcher({ ...trimestral, extraClasses: 1 }, undefined),
      "Te quedan 36 clases",
    );

    expect(card.queryByText(/de regalo/)).toBeNull();
  });

  it("warns in the title when five days or fewer are left (C02q)", async () => {
    const { card } = await openHome(
      homeFetcher({ ...trimestral, remainingClassAllowance: 6, endsOn: daysFromToday(3) }, () =>
        jsonResponse({ ...seasoned, attendedThisWeek: 2 }),
      ),
      "Tu plan termina en 3 días",
    );

    expect(card.getByText("¡Llevas 2 clases esta semana! 💪")).toBeOnTheScreen();
    expect(card.queryByText("Trimestral 36 clases")).toBeNull();
  });

  it("asks for the summary again on a pull", async () => {
    let attended = 1;
    const { screen } = await openHome(
      homeFetcher(trimestral, () => jsonResponse({ ...seasoned, attendedThisWeek: attended })),
      "¡Llevas 1 clase esta semana! 💪",
    );

    attended = 3;
    const [refreshControl] = screen.getByTestId("home-scroll").children;
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    await waitFor(() =>
      expect(screen.getByText("¡Llevas 3 clases esta semana! 💪")).toBeOnTheScreen(),
    );
  });
});
