import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, waitFor } from "@testing-library/react-native";
import { Dimensions, Platform, StyleSheet } from "react-native";

import { jsonResponse } from "../../test-support";
import { pinPayDay } from "../staff-pay-test-support";
import {
  danielaDecember,
  danielaMonths,
  earningsFetcher,
  renderMonthEarnings,
} from "./month-earnings-test-support";

jest.setTimeout(20_000);

// Follow-up 339a, boards E-M10pT, E-M10pTH and E-M10pT2 (and the c, n and q
// twins): the whole screen, header included, stands in one 560 column.
describe.each([
  ["iPad portrait (T)", 834, 1194, "ios"],
  ["iPad landscape (TH)", 1194, 834, "ios"],
  ["Android tablet (T2)", 800, 1280, "android"],
] as const)("Lo que ganaste por mes on a %s", (_name, width, height, os) => {
  pinPayDay("2026-12-17");
  const platform = Platform.OS;
  beforeEach(() => {
    Platform.OS = os;
    jest.spyOn(Dimensions, "get").mockReturnValue({ width, height, scale: 2, fontScale: 1 });
  });
  afterEach(async () => {
    Platform.OS = platform;
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("keeps the header and the month in one centred 560 column", async () => {
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(danielaDecember) }, () =>
        jsonResponse(danielaMonths),
      ),
    );

    await waitFor(() => expect(screen.getByText("Meses anteriores")).toBeOnTheScreen());
    expect(screen.getByTestId("screen-header-content")).toHaveStyle({ maxWidth: 560 });
    const content = StyleSheet.flatten(
      screen.getByTestId("month-earnings").props.contentContainerStyle,
    );
    expect(content).toMatchObject({ alignSelf: "center", maxWidth: 560, width: "100%" });
    expect(screen.queryByTestId("list-detail")).toBeNull();
    // Every tablet board draws the branch; the phone's do not.
    expect(screen.getByTestId("ground-decoration-rama")).toBeOnTheScreen();
  });
});

describe("Lo que ganaste por mes on a phone", () => {
  pinPayDay("2026-12-17");
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("uses the screen's full width", async () => {
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(danielaDecember) }, () =>
        jsonResponse(danielaMonths),
      ),
    );

    await waitFor(() => expect(screen.getByText("Meses anteriores")).toBeOnTheScreen());
    const content = StyleSheet.flatten(
      screen.getByTestId("month-earnings").props.contentContainerStyle,
    );
    expect(content.maxWidth).toBeUndefined();
    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
  });
});
