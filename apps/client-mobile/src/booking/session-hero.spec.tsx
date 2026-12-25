import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { SessionHero } from "./session-hero";

const detail = {
  classType: { name: "Barre" },
  endsAt: "2026-12-28T13:50:00.000Z",
  startsAt: "2026-12-28T13:00:00.000Z",
};

// 03T upright: only the panel beside Reservar's list, which has no day, takes the small drawing.
describe("SessionHero", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["its own screen", true, 127],
    ["the panel beside the list", false, 110],
  ])("sizes the class drawing for %s on an upright tablet", async (_, showDay, width) => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(<SessionHero detail={detail} showDay={showDay} />);

    expect(screen.getByTestId("session-hero-figure", { includeHiddenElements: true })).toHaveStyle({
      width,
    });
  });
});
