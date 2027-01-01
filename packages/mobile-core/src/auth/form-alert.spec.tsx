import { render } from "@testing-library/react-native";

import { FormAlert } from "./auth-parts";

// Rule R07: a form's failure is the one failure notice of both apps, with no box on any ground.
describe("FormAlert", () => {
  it("draws the red glyph and words with no box", async () => {
    const screen = await render(<FormAlert>No pudimos entrar. Revisa tu conexión.</FormAlert>);

    expect(screen.getByTestId("form-alert")).toHaveStyle({ backgroundColor: "transparent" });
    expect(screen.getByRole("alert")).toHaveStyle({ color: "#A04640" });
    expect(screen.getByTestId("glyph-alert", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      "#A04640",
    );
  });
});
