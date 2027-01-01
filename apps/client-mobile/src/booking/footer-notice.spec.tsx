import { render } from "@testing-library/react-native";

import { FooterNotice, placeFreedLine } from "./footer-notice";

const hidden = { includeHiddenElements: true };

// UI audit, CLI-031: a place that freed up is news, not a mistake.
describe("the class detail's notice", () => {
  it("says a freed place as an ordinary notice", async () => {
    const screen = await render(<FooterNotice>{placeFreedLine}</FooterNotice>);

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByTestId("glyph-info", hidden)).toBeTruthy();
  });

  it("keeps a refusal in Destructivo, with its alert", async () => {
    const screen = await render(<FooterNotice>La clase ya empezó.</FooterNotice>);

    expect(screen.getByRole("alert")).toHaveStyle({ color: "#A04640" });
    expect(screen.getByTestId("glyph-alert", hidden)).toBeTruthy();
  });
});
