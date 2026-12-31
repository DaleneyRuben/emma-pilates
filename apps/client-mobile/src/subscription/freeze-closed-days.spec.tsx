import { cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { dayMonth } from "./freeze-window";

// Booking ADR-0024: the days the studio closed and already gave back add
// nothing when a pause covers them. The dates are the server's own.
const closedDays = ["2026-10-05", "2026-10-06", "2026-10-07"];
const view = (extra: Record<string, unknown>) => ({
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral 36 clases",
    originalClassAllowance: 36,
    remainingClassAllowance: 36,
    startsOn: "2026-09-10",
    endsOn: "2026-12-11",
    extraClassesLine: null,
  },
  nextSubscription: null,
  founderRenewalDeadline: null,
  freeze: null,
  canRequestFreeze: true,
  ...extra,
});

const openMyPlan = async (body: unknown) => {
  await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({ id: "client-1", name: "Valeria Quiroga", email: "v@example.com" }),
          "/api/v1/clients/current/subscription": () => jsonResponse(body),
        }),
      )}
    />,
  );
  await fireEvent.press(await screen.findByRole("button", { name: /^Mi plan/ }));
  await screen.findByTestId("subscription-hero");
};

const chooseTenDays = async (body: unknown) => {
  await openMyPlan(body);
  await fireEvent.press(await screen.findByRole("button", { name: /^Pausar plan/ }));
  await screen.findByRole("header", { name: "Pausar plan" });
  await fireEvent.press(screen.getByRole("button", { name: "Mes siguiente" }));
  await fireEvent.press(screen.getByRole("button", { name: /^\S+ 2 de octubre/ }));
  await fireEvent.press(screen.getByRole("button", { name: /^\S+ 11 de octubre/ }));
  await screen.findByText("10 días");
};

describe("a pause over days the studio already gave back", () => {
  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date("2026-09-21T15:00:00.000Z"),
      doNotFake: [
        "hrtime",
        "nextTick",
        "performance",
        "queueMicrotask",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "setImmediate",
        "clearImmediate",
        "setInterval",
        "clearInterval",
        "setTimeout",
        "clearTimeout",
      ],
    });
  });
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.useRealTimers();
  });

  it("adds only the open days to the plan and the next one while she chooses", async () => {
    await chooseTenDays(
      view({ closedDays, freezeMovesNextPlan: true, queuedPlanStartsOn: "2026-12-12" }),
    );

    expect(screen.getByText(dayMonth("2026-12-18"))).toBeOnTheScreen();
    expect(screen.queryByText(dayMonth("2026-12-21"))).toBeNull();
    expect(screen.getByText(new RegExp(dayMonth("2026-12-19")))).toBeOnTheScreen();
  });

  it("adds every day when the studio closed none", async () => {
    await chooseTenDays(view({}));

    expect(screen.getByText(dayMonth("2026-12-21"))).toBeOnTheScreen();
  });

  it("says the server's end while the request waits", async () => {
    await openMyPlan(
      view({
        canRequestFreeze: false,
        freeze: {
          id: "freeze-1",
          state: "requested",
          startsOn: "2026-10-02",
          endsOn: "2026-10-11",
          planEndsOnAfter: "2026-12-18",
        },
      }),
    );
    await fireEvent.press(screen.getAllByRole("button", { name: /Del vie 2 al dom 11 oct/ })[0]!);

    expect(await screen.findByText("Tu plan vencería el")).toBeOnTheScreen();
    expect(screen.getByText(dayMonth("2026-12-18"))).toBeOnTheScreen();
  });
});
