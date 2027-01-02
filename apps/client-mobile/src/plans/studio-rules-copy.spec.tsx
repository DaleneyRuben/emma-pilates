import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(20_000);

// BKM-004 (ADR-0101): the rules the Client app shows come from
// GET /studio-rules, so a change on the admin web reaches it without a build.
const profile = {
  id: "client-1",
  name: "Mariana Peña",
  email: "mariana@example.com",
  phone: null,
  referralCode: "REF-MARIANA",
};
const plan = {
  id: "plan-8",
  name: "8 clases",
  durationDays: 30,
  weeklyClassCap: null,
  durationMonths: 1,
  classAllowance: 8,
  priceCentavos: 59_000,
};
const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
  },
};
const hour = 60 * 60 * 1_000;
const startsAt = new Date(Date.now() + 26 * hour);
const booking = {
  kind: "booking",
  bookingId: "booking-1",
  sessionId: "session-1",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  branchName: "Centro",
  startsAt: startsAt.toISOString(),
  endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
};

const withoutPlan = (rules: () => Response, plans: () => Response = () => jsonResponse([plan])) =>
  routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "none", subscription: null }),
    "/api/v1/plans": plans,
    "/api/v1/plans/plan-8": () => jsonResponse(plan),
    "/api/v1/studio-rules": rules,
  });

describe("Client copy from the Studio Settings", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Device round 5-15: the single class is no package, and the list already
  // carries the price this client pays while the launch discount holds.
  const single = {
    ...plan,
    id: "plan-1",
    name: "1 clase",
    classAllowance: 1,
    priceCentavos: 9_000,
  };

  it.each([
    ["the cheapest package, never the single class", [single, plan], "Desde Bs 590"],
    [
      "her launch price",
      [single, { ...plan, listPriceCentavos: 59_000, priceCentavos: 50_200 }],
      "Desde Bs 502",
    ],
    ["nothing with only the single class", [single], null],
    ["nothing while the plans cannot be read", null, null],
  ])("prices Inicio from %s", async (_, plans, line) => {
    const screen = await render(
      <App
        runtime={createClientRuntime(
          withoutPlan(
            () => jsonResponse({ ...studioRules, plansFromPriceCentavos: 9_000 }),
            () => (plans === null ? jsonResponse({}, 503) : jsonResponse(plans)),
          ),
        )}
      />,
    );

    expect(await screen.findByText("Elige tu plan y empieza a moverte")).toBeOnTheScreen();
    if (line === null) {
      // Time for the answer to arrive and draw the wrong price.
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(screen.queryByText(/^Desde Bs/)).toBeNull();
    } else {
      expect(await screen.findByText(line)).toBeOnTheScreen();
    }
  });

  it("writes the configured Cancellation Window in the Plan detail", async () => {
    const screen = await render(
      <App
        runtime={createClientRuntime(
          withoutPlan(() => jsonResponse({ ...studioRules, cancellationWindowMinutes: 180 })),
        )}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^8 clases,/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^8 clases,/ }));

    await waitFor(() => {
      expect(screen.getByText("Puedes cancelar hasta 3 h antes")).toBeOnTheScreen();
    });
  });

  it("offers Cambiar clase and Cancelar reserva for a booking inside a longer window", async () => {
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(active),
      "/api/v1/bookings": () => jsonResponse([booking]),
      "/api/v1/studio-rules": () =>
        jsonResponse({ ...studioRules, cancellationWindowMinutes: 30 * 60 }),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);

    await waitFor(
      () => {
        expect(screen.getByRole("tab", { name: /^Mis reservas$/ })).toBeOnTheScreen();
      },
      { timeout: 10_000 },
    );
    await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));

    await waitFor(() => {
      expect(screen.getByText(/ · faltan menos de 30 h$/)).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Cambiar clase" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
  });
});
