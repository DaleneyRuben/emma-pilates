import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { openDetail, startsAt, subscription } from "./session-detail-test-support";

jest.setTimeout(20_000);

// Walkthrough finding 53 (owner 2026-11-08): on a day the Client's plan is
// frozen, the class detail turns Reservar off and says so before she taps;
// the waitlist too. FIX-082 (design audit 2026-11-18, option B): the button
// itself says why, over the frozen days and the first day she can book,
// under a neutral header without the cancellation line.
const classDay = boliviaCivilDate(startsAt);
const weekdays = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
/** «jue 3», as C04j writes the last frozen day. */
const weekdayDay = (civil: string) => {
  const day = new Date(`${civil}T12:00:00.000Z`);
  return `${weekdays[day.getUTCDay()]} ${day.getUTCDate()}`;
};
// C1 (owner 2026-11-19): Reservar no longer lists a frozen day's classes, so
// the detail says it when the Freeze is approved while she is already there.
function openFrozen(
  startsOn: string,
  endsOn: string,
  routes: Parameters<typeof openDetail>[0] = {},
  availableSeats = 3,
) {
  let approved = false;
  return openDetail(
    {
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          approved
            ? {
                ...subscription(5),
                freeze: { id: "freeze-1", state: "approved", startsOn, endsOn },
                canRequestFreeze: false,
              }
            : subscription(5),
        ),
      ...routes,
    },
    5,
    availableSeats,
    {},
    startsAt,
    () => {
      approved = true;
    },
  );
}

describe("Client Session detail on a frozen day", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // C04j (round 2): the off button's label is «Congelado hasta el jue 3»,
  // with no frozen-days title over it and no reason line under it.
  it("lets the off button say until when the plan is frozen", async () => {
    const endsOn = addCivilDays(classDay, 2);
    const { screen } = await openFrozen(addCivilDays(classDay, -1), endsOn);

    const button = screen.getByRole("button", { name: "Reservar esta clase" });
    expect(button).toBeDisabled();
    // The redesign's disabled look (white with a dashed 400 outline).
    expect(button).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#CDA697",
      borderStyle: "dashed",
    });
    const label = `Congelado hasta el ${weekdayDay(endsOn)}`;
    expect(within(button).getByText(label)).toBeOnTheScreen();
    expect(button).toHaveProp("accessibilityHint", label);
    expect(screen.queryByText(/^Tu plan está congelado/)).toBeNull();
    expect(screen.queryByText(/^Podrás reservar desde/)).toBeNull();
    expect(screen.queryByText("No disponible durante el congelamiento")).toBeNull();
    expect(screen.queryByText(/^Usarás/)).toBeNull();
  });

  it("draws a neutral header and drops the free cancellation line", async () => {
    const { screen } = await openFrozen(classDay, classDay);

    expect(screen.getByTestId("session-hero")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 20,
    });
    expect(
      within(screen.getByTestId("session-fact-places")).getByText("3 lugares"),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Cancela y vuelve a tu plan hasta")).toBeNull();
    // FIX-082: the facts' icons stand alone, no tinted disc.
    expect(screen.queryByTestId("icon-row-disc", { includeHiddenElements: true })).toBeNull();
  });

  it("offers another day, back on the class list", async () => {
    const { screen } = await openFrozen(classDay, classDay);

    await fireEvent.press(screen.getByRole("button", { name: "Elegir otro día" }));

    await waitFor(() => expect(screen.queryByText("Sobre la clase")).toBeNull());
    expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen();
  });

  it("closes the waitlist of a full class on a frozen day", async () => {
    const { screen } = await openFrozen(classDay, classDay, {}, 0);

    expect(screen.getByText(`Congelado hasta el ${weekdayDay(classDay)}`)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Unirme a la lista de espera" })).toBeNull();
  });

  it("books as usual outside the frozen days", async () => {
    const { screen } = await openFrozen(addCivilDays(classDay, 1), addCivilDays(classDay, 3));

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByText(/congelado/)).toBeNull();
  });
});
