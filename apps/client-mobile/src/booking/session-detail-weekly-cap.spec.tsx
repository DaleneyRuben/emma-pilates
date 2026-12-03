import { cleanup, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { detail, openDetail, startsAt, subscription } from "./session-detail-test-support";

jest.setTimeout(20_000);

/** The Monday after the class's Monday–Sunday week, walked day by day. */
function mondayAfterClassWeek(): string {
  let day = boliviaCivilDate(startsAt);
  do {
    const next = new Date(`${day}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    day = next.toISOString().slice(0, 10);
  } while (new Date(`${day}T12:00:00Z`).getUTCDay() !== 1);
  return day;
}

const weekUsed = (extraClasses: number) => ({
  "/api/v1/sessions/session-1": () => jsonResponse(detail(3, 0)),
  "/api/v1/clients/current/subscription": () => {
    const view = subscription(5);
    return jsonResponse({ ...view, subscription: { ...view.subscription, extraClasses } });
  },
});

// Follow-up 294 §1 (C04r): once she has booked every class of the class's
// week and has no extra class left, the detail stops offering the booking.
describe("the class detail when the week's classes are used", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("turns Reservar off and says when she can book again", async () => {
    const { screen } = await openDetail(weekUsed(0));

    // C04r: the white aviso strip, no border, an 18 pt alert and compacto Destructivo words.
    expect(screen.getByTestId("session-footer-notice")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
    });
    expect(screen.getByTestId("session-footer-notice")).not.toHaveStyle({ borderWidth: 1.5 });
    expect(screen.getByText("Ya usaste tus clases de esta semana.")).toHaveStyle({
      color: "#A04640",
      fontSize: 14,
    });
    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeDisabled();
    expect(
      screen.getByText(
        `Podrás reservar de nuevo desde el ${formatListDate(mondayAfterClassWeek())}.`,
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("session-week-notice")).toBeNull();
    expect(screen.queryByText(/Usarás 1 de tus/)).toBeNull();
  });

  it("says the week's classes left on the aviso strip with its calendar (C04)", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse(detail(3, 3)),
      "/api/v1/clients/current/subscription": () => jsonResponse(subscription(5)),
    });

    const notice = screen.getByTestId("session-week-notice");
    expect(notice).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
    });
    expect(notice).not.toHaveStyle({ borderWidth: 1 });
    expect(within(notice).getByTestId("glyph-calendar", { includeHiddenElements: true })).toHaveProp(
      "width",
      18,
    );
    expect(within(notice).getByText(/clases esta semana/)).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
  });

  it("keeps Reservar on while an extra class is left", async () => {
    const { screen } = await openDetail(weekUsed(1));

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByText("Ya usaste tus clases de esta semana.")).toBeNull();
    expect(screen.queryByText(/Podrás reservar de nuevo/)).toBeNull();
    // Test session: «Te quedan 0 clases esta semana» beside an active button
    // read as a contradiction; the extra class books, so the 0 says nothing.
    expect(screen.queryByTestId("session-week-notice")).toBeNull();
    expect(screen.queryByText(/Te quedan 0 clases/)).toBeNull();
  });
});
