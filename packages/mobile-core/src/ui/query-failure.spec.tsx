import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { QueryFailure } from "./query-failure";
import { textVariants } from "./type-scale";

// Redesign (kit `states.cjs` error): a load failure stands on the ground, the
// glyph on a white 64 pt disc, the sentence in cuerpo, centred, and
// «Reintentar» as the solid button every screen board draws (C02i2, E-F13a).
describe("QueryFailure", () => {
  it("says the failure on the ground and retries from the solid button", async () => {
    const onRetry = jest.fn();
    const screen = await render(
      <QueryFailure label="No pudimos cargar tu agenda." onRetry={onRetry} />,
    );

    const block = screen.getByTestId("query-failure");
    expect(StyleSheet.flatten(block.props.style)).not.toHaveProperty("backgroundColor");
    expect(screen.getByTestId("query-failure-disc")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      height: 64,
      width: 64,
    });
    expect(screen.getByRole("alert")).toHaveStyle({ ...textVariants.cuerpo, textAlign: "center" });
    const retry = screen.getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveStyle({ backgroundColor: "#93615D" });
    await fireEvent.press(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
