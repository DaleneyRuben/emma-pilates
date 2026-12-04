import { render } from "@testing-library/react-native";

import { TeamAccessBadge } from "./auth-layout";

// E-A01, E-A04, E-A14T: the white capsule is lifted off the ground by the
// button shadow, 26 pt tall with 11 pt sides.
describe("TeamAccessBadge", () => {
  it("lifts the white capsule with the button shadow", async () => {
    const screen = await render(<TeamAccessBadge />);

    expect(screen.getByTestId("team-access-badge")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 999,
      boxShadow: "0 2px 6px rgba(147,97,93,0.14)",
      height: 26,
      paddingHorizontal: 11,
    });
  });
});
