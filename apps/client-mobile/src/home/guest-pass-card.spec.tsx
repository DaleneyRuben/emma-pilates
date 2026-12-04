import { render } from "@testing-library/react-native";

import { GuestPassCard } from "./home-plan-card";

const pass = (usedClassStartsAt: string | null) => ({
  id: "subscription-guest",
  planName: "Pase de invitada",
  originalClassAllowance: 1,
  remainingClassAllowance: 0,
  startsOn: "2026-11-07",
  endsOn: "2026-12-07",
  guestPass: { usedClassStartsAt },
});
const nextPlan = {
  id: "subscription-next",
  planName: "12 clases",
  originalClassAllowance: 12,
  remainingClassAllowance: 12,
  startsOn: "2026-11-17",
  endsOn: "2026-12-17",
};

const draw = (view: Parameters<typeof GuestPassCard>[0]["view"]) =>
  render(
    <GuestPassCard onBook={jest.fn()} onDetail={jest.fn()} onPurchase={jest.fn()} view={view} />,
  );

// Audit CB-13 (C02f–C02f3): the guest card keeps the empty 44 pt foot row 4 pt
// under its line, and C02f3 draws a smaller drawing further right.
describe("GuestPassCard", () => {
  it.each([
    ["C02f", { status: "active", subscription: pass(null), nextSubscription: null }],
    [
      "C02f2",
      { status: "active", subscription: pass("2026-11-16T20:00:00.000Z"), nextSubscription: null },
    ],
  ] as const)("keeps the empty foot row on %s", async (_board, view) => {
    const screen = await draw(view as Parameters<typeof GuestPassCard>[0]["view"]);

    expect(screen.getByTestId("home-guest-main-footer")).toHaveStyle({
      marginTop: 4,
      minHeight: 44,
    });
    expect(
      screen.getByTestId("home-guest-main-figure", { includeHiddenElements: true }),
    ).toHaveStyle({
      bottom: 10,
      right: -46,
      width: 180,
    });
  });

  it("draws the smaller figure when the bought plan is about to start (C02f3)", async () => {
    const screen = await draw({
      status: "expiring_soon",
      subscription: pass("2026-11-16T20:00:00.000Z"),
      nextSubscription: nextPlan,
    } as Parameters<typeof GuestPassCard>[0]["view"]);

    expect(screen.getByTestId("home-guest-main-footer")).toHaveStyle({ marginTop: 4 });
    expect(
      screen.getByTestId("home-guest-main-figure", { includeHiddenElements: true }),
    ).toHaveStyle({
      bottom: 6,
      right: -70,
      width: 160,
    });
  });
});
