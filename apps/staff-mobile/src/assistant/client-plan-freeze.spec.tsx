import { cleanup } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { freezeRange } from "../administrator/freeze-format";
import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia, overview, today } from "./assistant-fixtures";

jest.setTimeout(20_000);

const civilIn = (days: number) => {
  const date = new Date(`${today}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const withFreeze = (freeze: { state: string; startsOn: string; endsOn: string }) => ({
  ...assistantRoutes(),
  "/api/v1/assistant/clients/client-lucia": () =>
    jsonResponse({
      ...overview,
      subscription: { ...overview.subscription, freeze: { id: "freeze-1", ...freeze } },
    }),
});

// FIX-090 (audit C3): front desk sees why a day cannot be booked.
describe("the plan card names the plan's Freeze", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // E-C20b (follow-up 347): reception reads when she is back, whichever pause it is.
  it("names an approved Freeze that has not ended", async () => {
    const startsOn = civilIn(2);
    const endsOn = civilIn(4);
    const screen = await openLucia(withFreeze({ state: "approved", startsOn, endsOn }));

    // Staff pick E4 A: the Freeze on its own row.
    expect(screen.getByText(`En pausa del ${freezeRange(startsOn, endsOn)}`)).toBeOnTheScreen();
    expect(
      screen.getByText(`Puede reservar desde el ${formatListDate(civilIn(5))}`),
    ).toBeOnTheScreen();
  });

  it("names a Freeze still in review", async () => {
    const startsOn = civilIn(5);
    const endsOn = civilIn(7);
    const screen = await openLucia(withFreeze({ state: "requested", startsOn, endsOn }));

    expect(
      screen.getByText(`Pidió pausar del ${formatListDate(startsOn)} al ${formatListDate(endsOn)}`),
    ).toBeOnTheScreen();
    expect(screen.getByText("Por revisar")).toBeOnTheScreen();
  });

  it("says nothing of a Freeze that ended, was refused or was withdrawn", async () => {
    for (const freeze of [
      { state: "approved", startsOn: civilIn(-5), endsOn: civilIn(-3) },
      { state: "refused", startsOn: civilIn(2), endsOn: civilIn(4) },
      { state: "withdrawn", startsOn: civilIn(2), endsOn: civilIn(4) },
    ]) {
      const screen = await openLucia(withFreeze(freeze));
      expect(screen.queryByText(/^En pausa del|^Pidió pausar/)).toBeNull();
      await cleanup();
      clearMobileQueryCache();
    }
  });
});
