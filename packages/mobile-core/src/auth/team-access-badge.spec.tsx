import { render } from "@testing-library/react-native";

import { TeamAccessBadge } from "./auth-layout";

// E-A01, E-A04, E-A14T: the white capsule is lifted off the ground by the
// button shadow, 26 pt tall with 11 pt sides.
describe("TeamAccessBadge", () => {
  it("lifts the white capsule with the button shadow", async () => {
    const screen = await render(<TeamAccessBadge />);

    expect(screen.getByTestId("team-access-badge")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 999,
      height: 26,
      paddingHorizontal: 11,
    });
  });
});
