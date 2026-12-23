import { cleanup, fireEvent } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

// E-R06a (owner, 2026-12-22): reception books for the Client, so the refusal
// speaks of her plan, never of «Tu plan».
describe("booking for a Client whose plan is frozen that day", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says until when her plan is «en pausa»", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse(
          {
            code: "booking_during_freeze",
            detail: "The Subscription is frozen until 2026-12-05",
            status: 409,
          },
          409,
        ),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));
    await fireEvent.press(await screen.findByRole("button", { name: "Reservar para Lucía" }));

    expect(await screen.findByText("Su plan está en pausa hasta el sáb 5 dic.")).toBeOnTheScreen();
    expect(screen.queryByText(/^Tu plan/)).toBeNull();
  });
});
