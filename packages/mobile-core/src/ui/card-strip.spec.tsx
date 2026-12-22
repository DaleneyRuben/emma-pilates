import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { CardStrip } from "./card-strip";
import { Text } from "./text";

const layout = (width: number) => ({
  nativeEvent: { layout: { height: 60, width, x: 0, y: 0 } },
});
const scrollTo = (x: number) => ({ nativeEvent: { contentOffset: { x, y: 0 } } });

async function strip(contentWidth: number) {
  const screen = await render(
    <CardStrip testID="days">
      <Text variant="pastilla">Hoy</Text>
    </CardStrip>,
  );
  await fireEvent(screen.getByTestId("days"), "layout", layout(300));
  await fireEvent(screen.getByTestId("days"), "contentSizeChange", contentWidth, 60);
  return screen;
}

// 344u: the owner saw the card's border cut a day of the strip.
describe("a strip that scrolls inside a closed card", () => {
  it("fades its end while there are more days, without taking touches", async () => {
    const screen = await strip(500);

    const after = screen.getByTestId("card-strip-fade-after");
    expect(after).toHaveStyle({ position: "absolute", right: 0, width: 34 });
    expect(after).toHaveProp("pointerEvents", "none");
    expect(screen.queryByTestId("card-strip-fade-before")).toBeNull();
  });

  it("fades both sides halfway and only the start at the last day", async () => {
    const screen = await strip(500);

    await fireEvent.scroll(screen.getByTestId("days"), scrollTo(100));
    expect(screen.getByTestId("card-strip-fade-before")).toBeOnTheScreen();
    expect(screen.getByTestId("card-strip-fade-after")).toBeOnTheScreen();

    await fireEvent.scroll(screen.getByTestId("days"), scrollTo(200));
    expect(screen.getByTestId("card-strip-fade-before")).toBeOnTheScreen();
    expect(screen.queryByTestId("card-strip-fade-after")).toBeNull();
  });

  it("fades nothing when every day fits", async () => {
    const screen = await strip(300);

    expect(screen.queryByTestId("card-strip-fade-after")).toBeNull();
  });

  it("stops 8 pt before the card's border", async () => {
    const screen = await render(<CardStrip inset={16} style={{ marginTop: 4 }} testID="days" />);

    const holder = StyleSheet.flatten(screen.toJSON()?.props.style);
    expect(holder).toMatchObject({ marginRight: -8, marginTop: 4 });
  });
});
