import { render } from "@testing-library/react-native";

import { BranchPickerPill } from "./branch-picker-pill";
import { Chip } from "./chip";
import { textVariants } from "./type-scale";

// Audit row 21 (kit `chips`): a chip's label is `pastilla`, Work Sans 12/700,
// and the Branch capsule says its name in `compacto-600`, 14/600.
describe("chip and branch capsule type", () => {
  it.each([true, false])("draws a chip's label in pastilla (selected: %s)", async (selected) => {
    const screen = await render(
      <Chip label="Mat Pilates" onPress={jest.fn()} selected={selected} />,
    );

    expect(screen.getByText("Mat Pilates")).toHaveStyle(textVariants.pastilla);
  });

  it("names the Branch in compacto-600", async () => {
    const screen = await render(
      <BranchPickerPill name="Achumani" onPress={jest.fn()} open={false} />,
    );

    expect(screen.getByText("Sucursal: Achumani")).toHaveStyle(textVariants["compacto-600"]);
  });
});
