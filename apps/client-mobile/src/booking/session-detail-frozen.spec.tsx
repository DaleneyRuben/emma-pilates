import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import { formatCivilDate } from "../home/home-format";
import { jsonResponse } from "../test-support";
import { expectNeutralReason, expectNoCancelRow } from "./blocked-footer-test-support";
import { openDetail, startsAt, subscription } from "./session-detail-test-support";

jest.setTimeout(20_000);

// Walkthrough finding 53 (owner 2026-11-08): on a day the Client's plan is
// frozen, the class detail turns Reservar off and says so before she taps;
// the waitlist too. FIX-082 (design audit 2026-11-18, option B): the button
// itself says why, over the frozen days and the first day she can book,
// under a neutral header without the cancellation line.
const classDay = boliviaCivilDate(startsAt);
// C1 (owner 2026-11-19): Reservar no longer lists a frozen day's classes, so
// the detail says it when the Freeze is approved while she is already there.
function openFrozen(
  startsOn: string,
  endsOn: string,
  routes: Parameters<typeof openDetail>[0] = {},
  availableSeats = 3,
  onOpen: () => void = () => undefined,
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
      onOpen();
    },
  );
}

describe("Client Session detail on a frozen day", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Follow-up 337h (Option A, C04j): one neutral line says until when the
  // plan is frozen, the outlined «Elegir otro día» follows; no off button.
  it("says until when the plan is frozen in one neutral line", async () => {
    const endsOn = addCivilDays(classDay, 2);
    const { screen } = await openFrozen(addCivilDays(classDay, -1), endsOn);

    expectNeutralReason(screen, `Tu plan está en pausa hasta el ${formatCivilDate(endsOn)}.`);
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.queryByText(/^En pausa hasta/)).toBeNull();
    expect(screen.queryByText(/^Usarás/)).toBeNull();
    expectNoCancelRow(screen);
  });

  // The server's `otherPauses` (ADR-0017): another approved pause blocks its days too.
  it.each([
    ["alone", undefined, 2],
    ["followed by another with no free day between", 5, 5],
  ])("says until when with her other pause %s", async (_name, freezeEnds, ends) => {
    const other = { startsOn: addCivilDays(classDay, -1), endsOn: addCivilDays(classDay, 2) };
    let approved = false;
    const { screen } = await openFrozen(
      classDay,
      classDay,
      {
        "/api/v1/clients/current/subscription": () =>
          jsonResponse(
            approved
              ? {
                  ...subscription(5),
                  freeze:
                    freezeEnds === undefined
                      ? null
                      : {
                          id: "freeze-1",
                          state: "approved",
                          startsOn: addCivilDays(classDay, 3),
                          endsOn: addCivilDays(classDay, freezeEnds),
                        },
                  otherPauses: [other],
                }
              : subscription(5),
          ),
      },
      3,
      () => {
        approved = true;
      },
    );

    const until = formatCivilDate(addCivilDays(classDay, ends));
    expectNeutralReason(screen, `Tu plan está en pausa hasta el ${until}.`);
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
  });

  // Follow-up 337j: C04j's hero is the dark card every other C04 board has.
  it("keeps the usual hero and drops the cancellation line", async () => {
    const { screen } = await openFrozen(classDay, classDay);

    expect(screen.getByTestId("session-hero")).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(
      within(screen.getByTestId("session-fact-places")).getByText("3 lugares"),
    ).toBeOnTheScreen();
    expectNoCancelRow(screen);
  });

  it("offers another day, back on the class list", async () => {
    const { screen } = await openFrozen(classDay, classDay);

    await fireEvent.press(screen.getByRole("button", { name: "Elegir otro día" }));

    await waitFor(() => expect(screen.queryByText("Sobre la clase")).toBeNull());
    expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen();
  });

  it("closes the waitlist of a full class on a frozen day", async () => {
    const { screen } = await openFrozen(classDay, classDay, {}, 0);

    expectNeutralReason(screen, `Tu plan está en pausa hasta el ${formatCivilDate(classDay)}.`);
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unirme a la lista de espera" })).toBeNull();
  });

  it("books as usual outside the frozen days", async () => {
    const { screen } = await openFrozen(addCivilDays(classDay, 1), addCivilDays(classDay, 3));

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByText(/en pausa/)).toBeNull();
  });
});
