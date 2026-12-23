import { fireEvent, render } from "@testing-library/react-native";
import { ScrollView } from "react-native";

import { Chip } from "./chip";
import { useChosenInView } from "./chosen-in-view";

const ids = ["one", "two", "three"];
const layout = (x: number, width: number) => ({
  nativeEvent: { layout: { height: 38, width, x, y: 0 } },
});

function Row({ selected }: { selected: string }) {
  const { onChipLayout, strip } = useChosenInView(selected, 24);
  return (
    <ScrollView horizontal {...strip} testID="row">
      {ids.map((id) => (
        <Chip
          key={id}
          label={id}
          onLayout={onChipLayout(id)}
          onPress={() => undefined}
          selected={id === selected}
          testID={id}
        />
      ))}
    </ScrollView>
  );
}

// Round 1.7.0: «Primera clase», the third of Para contactar, stayed cut with
// its count hidden after she tapped it.
describe("the chosen chip of a row", () => {
  let scrollTo: jest.SpyInstance;

  beforeEach(() => {
    scrollTo = jest
      .spyOn(ScrollView.prototype as { scrollTo: () => void }, "scrollTo")
      .mockImplementation(() => undefined);
    scrollTo.mockClear();
  });

  // Three chips of 150 in a row 370 wide: the third runs from 320 to 470.
  const open = async (selected: string) => {
    const screen = await render(<Row selected={selected} />);
    for (const [index, id] of ids.entries()) {
      await fireEvent(screen.getByTestId(id), "layout", layout(index * 160, 150));
    }
    await fireEvent(screen.getByTestId("row"), "contentSizeChange", 470, 38);
    await fireEvent(screen.getByTestId("row"), "layout", layout(0, 370));
    return screen;
  };

  it("comes whole into view when she taps it", async () => {
    const screen = await open("one");
    expect(scrollTo).not.toHaveBeenCalled();

    await screen.rerender(<Row selected="three" />);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({ animated: true, x: 100 });

    await screen.rerender(<Row selected="one" />);
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, x: 0 });
  });

  it("is in view when the screen opens on it", async () => {
    await open("three");
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: false, x: 100 });
  });

  it("follows its count when it arrives and widens it", async () => {
    const screen = await open("three");
    await fireEvent(screen.getByTestId("row"), "contentSizeChange", 490, 38);
    await fireEvent(screen.getByTestId("three"), "layout", layout(320, 170));
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: false, x: 120 });
  });

  it("stays put for a chip already whole, and while she scrolls by herself", async () => {
    const screen = await open("one");
    await screen.rerender(<Row selected="two" />);
    await fireEvent.scroll(screen.getByTestId("row"), {
      nativeEvent: { contentOffset: { x: 100, y: 0 } },
    });
    await fireEvent(screen.getByTestId("one"), "layout", layout(0, 150));
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
