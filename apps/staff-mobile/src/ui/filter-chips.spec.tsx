import { fireEvent, render } from "@testing-library/react-native";
import { ScrollView } from "react-native";

import { FilterChips } from "./filter-chips";

const options = [
  { id: "follow-up", label: "Seguimiento · 9" },
  { id: "purchases", label: "Compras sin terminar · 2" },
  { id: "first-class", label: "Primera clase · 3" },
];
const layout = (x: number, width: number) => ({
  nativeEvent: { layout: { height: 38, width, x, y: 0 } },
});

// Round 1.7.0: the row of Para contactar on an iPhone 16 Pro, and in a card.
describe("FilterChips", () => {
  it.each([undefined, 16])("shows the chosen chip whole (card inset %s)", async (cardInset) => {
    const scrollTo = jest
      .spyOn(ScrollView.prototype as { scrollTo: () => void }, "scrollTo")
      .mockImplementation(() => undefined);
    scrollTo.mockClear();
    const row = (selected: string) => (
      <FilterChips
        cardInset={cardInset}
        onSelect={() => undefined}
        options={options}
        role="tab"
        selected={selected}
        testID="row"
      />
    );
    const screen = await render(row("follow-up"));
    const chip = (name: string) => screen.getByRole("tab", { name });
    await fireEvent(chip("Seguimiento · 9"), "layout", layout(0, 115));
    await fireEvent(chip("Compras sin terminar · 2"), "layout", layout(123, 163));
    await fireEvent(chip("Primera clase · 3"), "layout", layout(294, 126));
    await fireEvent(screen.getByTestId("row"), "contentSizeChange", 420, 44);
    await fireEvent(screen.getByTestId("row"), "layout", layout(0, 370));

    await screen.rerender(row("first-class"));

    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, x: 50 });
  });
});
