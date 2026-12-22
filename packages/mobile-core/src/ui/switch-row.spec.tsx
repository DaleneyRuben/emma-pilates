import { render } from "@testing-library/react-native";

import { SwitchTrack } from "./switch-row";
import { colors } from "./tokens";

const hidden = { includeHiddenElements: true };

// C10, C18, E-F01: every board draws the switch in Rosa profundo, on or off.
describe("SwitchTrack", () => {
  it("outlines the off state with a knob of the same colour", async () => {
    const screen = await render(<SwitchTrack on={false} />);

    expect(screen.getByTestId("switch-track", hidden)).toHaveStyle({
      backgroundColor: colors.card,
      borderColor: colors.primary,
    });
    expect(screen.getByTestId("switch-thumb", hidden)).toHaveStyle({
      backgroundColor: colors.primary,
    });
  });

  it("fills the on state behind a white knob", async () => {
    const screen = await render(<SwitchTrack on />);

    expect(screen.getByTestId("switch-track", hidden)).toHaveStyle({
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    });
    expect(screen.getByTestId("switch-thumb", hidden)).toHaveStyle({
      backgroundColor: colors.onPrimary,
    });
  });
});
