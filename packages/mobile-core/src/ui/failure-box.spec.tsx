import { render } from "@testing-library/react-native";

import { FailureBox } from "./failure-box";

// Design principles §7b (C24e, C25g, E-F11d): a request's failure is red, the
// glyph, the words and the rule in Destructivo on a white box.
describe("FailureBox", () => {
  it("draws the glyph, the words and the rule in Destructivo on white", async () => {
    const screen = await render(
      <FailureBox message="No pudimos enviar tu comentario." testID="failure" />,
    );

    expect(screen.getByTestId("failure")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#A04640",
    });
    expect(screen.getByRole("alert")).toHaveStyle({ color: "#A04640" });
    expect(screen.getByTestId("glyph-alert", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      "#A04640",
    );
  });
});
