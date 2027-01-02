import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, formatTimeRange } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia, sessionDetail } from "./assistant-fixtures";

jest.setTimeout(20_000);

// WEB-027 (booking ADR-0004): a Session owns its duration, so S08 shows the
// minutes between its start and end, not the deprecated Class Type field.
// Redesign E-R03: the time range says them; the «N minutos» value is gone.
describe("Assistant Session detail duration", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the Session's own end, with no minutes value", async () => {
    const startsAt = new Date(sessionDetail.startsAt);
    const endsAt = new Date(startsAt.getTime() + 75 * 60_000).toISOString();
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/sessions/session-1": () =>
        jsonResponse({
          ...sessionDetail,
          classType: { ...sessionDetail.classType, durationMinutes: 60 },
          endsAt,
        }),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));

    expect(
      // Its row, and its words inside.
      await screen.findAllByLabelText(formatTimeRange(sessionDetail.startsAt, endsAt)),
    ).not.toHaveLength(0);
    expect(screen.queryByText(/minutos$/)).toBeNull();
  });
});
