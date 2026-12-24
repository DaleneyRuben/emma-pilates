import { render } from "@testing-library/react-native";

import { UnreadCountPill } from "./unread-count-pill";

// UX-020: the digits are a picture of the count. The tab and the row already
// speak it, so the pill itself is not a second stop for the reader.
describe("UnreadCountPill", () => {
  it("hides its digits from the screen reader", async () => {
    const screen = await render(<UnreadCountPill count={2} />);

    const digits = screen.getByText("2", { includeHiddenElements: true });
    expect(digits).toBeOnTheScreen();
    expect(digits.parent).toHaveProp("importantForAccessibility", "no-hide-descendants");
    expect(digits.parent).toHaveProp("accessibilityElementsHidden", true);
  });

  // Board E-K01 (audit E29): the tab's count keeps a white ring on the bar;
  // on the open tab the white count has none (audit 2-67).
  it("rings the count in white on the bar and leaves it plain on the open tab", async () => {
    const hidden = { includeHiddenElements: true };
    const bar = await render(<UnreadCountPill count={3} ring testID="count" />);
    expect(bar.getByTestId("count", hidden)).toHaveStyle({
      backgroundColor: "#93615D",
      borderColor: "#FFFDFA",
      borderWidth: 2,
    });

    const open = await render(<UnreadCountPill count={3} inverted testID="open" />);
    const plain = open.getByTestId("open", hidden);
    expect(plain).toHaveStyle({ backgroundColor: "#FFFDFA", minHeight: 20 });
    expect(plain).not.toHaveStyle({ borderWidth: 1.5 });
  });
});
