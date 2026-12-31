import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { boliviaInstant } from "../lib/bolivia-time";
import { classPanelName, openPanelTab } from "../test/class-panel";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  dayOfNextWeek,
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";

const movedToTuesday = {
  ...mondayReformer,
  startsAt: boliviaInstant(dayOfNextWeek(1), "11:00"),
  endsAt: boliviaInstant(dayOfNextWeek(1), "11:50"),
  isException: true,
};

// ADR-0059: moving one class leaves its weekly series as it was.
describe("the day and time of a weekly series", () => {
  useMockServer();

  it.each([
    ["a class at its usual time", mondayReformer, /Reformer Pilates, 07:00/],
    ["a class moved alone", movedToTuesday, /Reformer Pilates, 11:00/],
  ])("are the series' own from %s", async (_case, session, block) => {
    server.use(...sessionFormHandlers(), ...signedInHandlers());
    server.use(http.get(apiUrl(sessionsPath), () => jsonResponse([session])));
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    await user.click(await screen.findByRole("button", { name: block }));
    const panel = await screen.findByRole("region", { name: classPanelName });
    await openPanelTab(user, panel, "Serie semanal");

    expect(
      await within(panel).findByText("Serie semanal · cada lunes 07:00"),
    ).toBeVisible();
  });
});
