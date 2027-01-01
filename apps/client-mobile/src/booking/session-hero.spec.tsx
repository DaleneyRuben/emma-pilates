import { render } from "@testing-library/react-native";

import { measureCard, normalType, restoreType } from "../ui/measure-card-test-support";
import { SessionHero } from "./session-hero";

const detail = {
  classType: { name: "Barre" },
  endsAt: "2026-12-28T13:50:00.000Z",
  startsAt: "2026-12-28T13:00:00.000Z",
};
const hidden = { includeHiddenElements: true } as const;

// Rule R06: the class drawing stands whole beside the words, or is not there.
describe("SessionHero", () => {
  afterEach(restoreType);

  it("draws the class beside short words", async () => {
    await normalType();
    const screen = await render(<SessionHero detail={detail} showDay />);
    await measureCard("session-hero", "Barre", 120);

    expect(screen.getByTestId("session-hero-figure", hidden)).toHaveStyle({
      position: "absolute",
    });
  });

  it("draws nothing where the words leave no room", async () => {
    await normalType();
    const screen = await render(<SessionHero detail={detail} showDay />);
    await measureCard("session-hero", "Barre", 300, 140);

    expect(screen.queryByTestId("session-hero-figure", hidden)).toBeNull();
  });
});
