import { fireEvent, type render } from "@testing-library/react-native";

// Days off fixtures for the availability specs (ST-NUTRI-AVAIL). The shared
// nutritionist-test-support.tsx stays as phase 0C left it.
export const dayOff = (overrides: Record<string, unknown> = {}) => ({
  dayOffId: "day-off-trip",
  nutritionistStaffMemberId: "staff-gabriela",
  nutritionistName: "Gabriela Rojas",
  startsOn: "2099-12-14",
  endsOn: "2099-12-16",
  reason: "Viaje",
  state: "approved",
  bookedEvaluations: 0,
  rejectionReason: null,
  decidedAt: "2099-12-01T12:00:00.000Z",
  ...overrides,
});

export const congress = (overrides: Record<string, unknown> = {}) =>
  dayOff({
    dayOffId: "day-off-congress",
    startsOn: "2099-12-21",
    endsOn: "2099-12-21",
    reason: "Congreso",
    state: "pending",
    bookedEvaluations: 2,
    decidedAt: null,
    ...overrides,
  });

export const daysOffList = (items: unknown[]) => ({ items });

type Screen = Awaited<ReturnType<typeof render>>;

/** Presses a day in the open calendar sheet, moving months forward until it shows. */
export async function pickCalendarDay(screen: Screen, civilDate: string) {
  for (
    let step = 0;
    step < 3 && screen.queryByTestId(`calendar-day-${civilDate}`) === null;
    step++
  ) {
    await fireEvent.press(screen.getByRole("button", { name: "Mes siguiente" }));
  }
  await fireEvent.press(screen.getByTestId(`calendar-day-${civilDate}`));
}
