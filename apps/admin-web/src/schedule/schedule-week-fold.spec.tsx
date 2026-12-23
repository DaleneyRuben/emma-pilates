import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  dayOfNextWeek,
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
  wednesdayMat,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";

const longDay = new Intl.DateTimeFormat("es-BO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const slotName = (date: string, time: string) =>
  `Nueva clase el ${longDay.format(new Date(`${date}T12:00:00Z`)).replace(",", "")} a las ${time}`;

// Follow-up 311, owner's decision 4 (RW-horario, RW-horario-desplegado; owner
// 2026-12-17): two or more hours with no class all week fold into one strip
// that opens the full day; the open week offers «Plegar las horas sin clases».
describe("Horario: the hours with no class fold", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
  });

  it("folds each run of empty hours into a strip and opens and folds them again", async () => {
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([mondayReformer, wednesdayMat]),
      ),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    const week = await screen.findByRole("table", { name: "Semana" });
    await within(week).findByRole("button", {
      name: /^Reformer Pilates, 07:00/,
    });

    expect(
      within(week)
        .getAllByRole("button", { name: /sin clases esta semana$/ })
        .map((strip) => strip.textContent),
    ).toEqual([
      "Ver de 08:00 a 16:00 · sin clases esta semana",
      "Ver de 17:00 a 22:00 · sin clases esta semana",
    ]);
    // One empty hour alone stays open.
    expect(
      within(week).getByRole("button", {
        name: slotName(dayOfNextWeek(1), "06:00"),
      }),
    ).toBeInTheDocument();
    expect(
      within(week).queryByRole("button", {
        name: slotName(dayOfNextWeek(1), "10:00"),
      }),
    ).not.toBeInTheDocument();
    expect(
      within(week).getByRole("button", { name: /^Mat Pilates, 16:00/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Plegar las horas sin clases" }),
    ).not.toBeInTheDocument();

    await user.click(
      within(week).getByRole("button", {
        name: "Ver de 08:00 a 16:00 · sin clases esta semana",
      }),
    );
    expect(
      within(week).getByRole("button", {
        name: slotName(dayOfNextWeek(1), "10:00"),
      }),
    ).toBeInTheDocument();
    expect(
      within(week).getByRole("button", {
        name: slotName(dayOfNextWeek(4), "20:00"),
      }),
    ).toBeInTheDocument();
    expect(
      within(week).queryByRole("button", { name: /sin clases esta semana$/ }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Plegar las horas sin clases" }),
    );
    expect(
      within(week).getAllByRole("button", { name: /sin clases esta semana$/ }),
    ).toHaveLength(2);
  });

  it("folds only the middle of the day in a week with no class", async () => {
    server.use(http.get(apiUrl(sessionsPath), () => jsonResponse([])));
    renderAdmin(`/horario?week=${nextMonday}`);
    const week = await screen.findByRole("table", { name: "Semana" });

    expect(
      await within(week).findByRole("button", {
        name: "Ver de 11:00 a 18:00 · sin clases esta semana",
      }),
    ).toBeInTheDocument();
  });

  it("keeps the hour labels in step with the folded week", async () => {
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([mondayReformer, wednesdayMat]),
      ),
    );
    renderAdmin(`/horario?week=${nextMonday}`);
    const week = await screen.findByRole("table", { name: "Semana" });
    await within(week).findByRole("button", { name: /^Mat Pilates, 16:00/ });

    expect(
      within(week)
        .getAllByText(/^\d\d:00$/, { selector: "[data-hour-label]" })
        .map((label) => label.textContent),
    ).toEqual(["06:00", "07:00", "16:00"]);
  });

  // Independent review: the strip is a cell of the week that says it is
  // folded, focus follows the toggles, and a new week starts folded again.
  it("keeps the focus on the toggles and folds each new week again", async () => {
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([mondayReformer, wednesdayMat]),
      ),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    const week = await screen.findByRole("table", { name: "Semana" });
    await within(week).findByRole("button", { name: /^Mat Pilates, 16:00/ });
    const [strip] = within(week).getAllByRole("button", {
      name: /sin clases esta semana$/,
    });

    expect(strip).toHaveAttribute("aria-expanded", "false");
    expect(strip?.closest('[role="cell"]')).not.toBeNull();
    await user.click(strip as HTMLElement);
    expect(
      screen.getByRole("button", { name: "Plegar las horas sin clases" }),
    ).toHaveFocus();
    await user.click(
      screen.getByRole("button", { name: "Plegar las horas sin clases" }),
    );
    expect(
      within(week).getByRole("button", {
        name: "Ver de 08:00 a 16:00 · sin clases esta semana",
      }),
    ).toHaveFocus();

    await user.click(
      within(week).getByRole("button", {
        name: "Ver de 08:00 a 16:00 · sin clases esta semana",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Semana siguiente" }));
    expect(
      (
        await screen.findAllByRole("button", {
          name: /sin clases esta semana$/,
        })
      ).length,
    ).toBeGreaterThan(0);
  });
});
