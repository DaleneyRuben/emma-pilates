import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { BrandLogoImage } from "./brand-logo-image";

// The one logo image of the sign-in, the tablet auth sheet, the staff access
// sheet and the link pages: the owner's 1312 × 565 file, named for VoiceOver.
describe("BrandLogoImage", () => {
  it("keeps the logo's proportions at the width it is given, with its name", async () => {
    const screen = await render(<BrandLogoImage width={250} />);

    const logo = screen.getByRole("image", { name: "Emma Pilates Studio" });
    expect(StyleSheet.flatten(logo.props.style)).toMatchObject({ height: 108, width: 250 });
  });

  it("adds a caller's placement to the size", async () => {
    const screen = await render(<BrandLogoImage style={{ alignSelf: "flex-start" }} width={132} />);

    expect(
      StyleSheet.flatten(screen.getByRole("image", { name: "Emma Pilates Studio" }).props.style),
    ).toMatchObject({ alignSelf: "flex-start", height: 57, width: 132 });
  });
});
