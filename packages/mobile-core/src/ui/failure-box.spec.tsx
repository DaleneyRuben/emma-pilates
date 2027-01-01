import { render } from "@testing-library/react-native";

import { FailureBox } from "./failure-box";

// Rule R07: a request's failure is the red glyph on its rose disc and the sentence, with no box.
describe("FailureBox", () => {
  it("draws the glyph and the words in Destructivo with no box", async () => {
    const screen = await render(
      <FailureBox message="No pudimos enviar tu comentario." testID="failure" />,
    );

    expect(screen.getByTestId("failure")).toHaveStyle({ backgroundColor: "transparent" });
    expect(screen.getByRole("alert")).toHaveStyle({ color: "#A04640" });
    expect(screen.getByTestId("glyph-alert", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      "#A04640",
    );
  });
});
