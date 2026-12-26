import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { CountryPicker } from "./country-picker";
import { FormScrollView } from "./form-scroll-view";
import { FormSheet } from "./form-sheet";
import { phoneCountries } from "../account/phone-number";
import { Text } from "./text";
import { colors } from "./tokens";

type Screen = Awaited<ReturnType<typeof render>>;

const frame = (height: number) => ({
  nativeEvent: { layout: { height, width: 358, x: 16, y: 120 } },
  persist: () => undefined,
});
const scrollTo = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } });

async function size(screen: Screen, testID: string, viewport: number, content: number) {
  await fireEvent(screen.getByTestId(testID), "layout", frame(viewport));
  await fireEvent(screen.getByTestId(testID), "contentSizeChange", 358, content);
}

const form = () =>
  render(
    <FormScrollView footFade footer={<Text variant="cuerpo">Cerrar mi cuenta</Text>} testID="form">
      <Text variant="cuerpo">Contenido</Text>
    </FormScrollView>,
  );

// Follow-up 379: with no scroll bar, a scroll that ends on a whole line looked finished.
describe("the fade at the foot of a scroll", () => {
  it("covers its last 34 points while there is more below, without taking touches", async () => {
    const screen = await form();
    await size(screen, "form-scroll", 400, 700);

    const fade = screen.getByTestId("foot-fade");
    expect(fade).toHaveStyle({
      height: 34,
      left: 16,
      position: "absolute",
      top: 120 + 400 - 34,
      width: 358,
    });
    expect(fade).toHaveProp("pointerEvents", "none");
  });

  it("goes at the end of the scroll and comes back on the way up", async () => {
    const screen = await form();
    await size(screen, "form-scroll", 400, 700);

    await fireEvent.scroll(screen.getByTestId("form-scroll"), scrollTo(300));
    expect(screen.queryByTestId("foot-fade")).toBeNull();
    // iOS pulls past the end.
    await fireEvent.scroll(screen.getByTestId("form-scroll"), scrollTo(340));
    expect(screen.queryByTestId("foot-fade")).toBeNull();

    await fireEvent.scroll(screen.getByTestId("form-scroll"), scrollTo(120));
    expect(screen.getByTestId("foot-fade")).toBeOnTheScreen();
  });

  it("never shows when everything fits, until larger type makes it longer", async () => {
    const screen = await form();
    await size(screen, "form-scroll", 400, 400);
    expect(screen.queryByTestId("foot-fade")).toBeNull();
    // iOS lets go of a form that fits after pulling it down.
    await fireEvent.scroll(screen.getByTestId("form-scroll"), scrollTo(-30));
    expect(screen.queryByTestId("foot-fade")).toBeNull();

    await fireEvent(screen.getByTestId("form-scroll"), "contentSizeChange", 358, 560);
    expect(screen.getByTestId("foot-fade")).toBeOnTheScreen();
  });

  it("follows the room the open keyboard leaves", async () => {
    const screen = await form();
    await size(screen, "form-scroll", 600, 580);
    expect(screen.queryByTestId("foot-fade")).toBeNull();

    await fireEvent(screen.getByTestId("form-scroll"), "layout", frame(300));
    expect(screen.getByTestId("foot-fade")).toHaveStyle({ top: 120 + 300 - 34 });

    await fireEvent(screen.getByTestId("form-scroll"), "layout", frame(600));
    expect(screen.queryByTestId("foot-fade")).toBeNull();
  });

  it("shows again when a short list grows after a long scroll", async () => {
    const screen = await form();
    await size(screen, "form-scroll", 400, 1400);
    await fireEvent.scroll(screen.getByTestId("form-scroll"), scrollTo(1000));
    // A search leaves two results, which move the scroll back to its top.
    await fireEvent(screen.getByTestId("form-scroll"), "contentSizeChange", 358, 200);
    expect(screen.queryByTestId("foot-fade")).toBeNull();

    await fireEvent(screen.getByTestId("form-scroll"), "contentSizeChange", 358, 900);
    expect(screen.getByTestId("foot-fade")).toBeOnTheScreen();
  });

  // Solid at its end, so nothing shows through it with «Reducir transparencia» on or off.
  it("ends solid in the page's ground, or in the sheet's", async () => {
    const page = await form();
    await size(page, "form-scroll", 400, 700);
    expect(gradient(page)).toBe(
      `linear-gradient(to bottom, ${colors.background}00, ${colors.background})`,
    );

    const sheet = await render(
      <FormSheet footFade onClose={jest.fn()} testID="sheet" visible>
        <Text variant="cuerpo">Contenido</Text>
      </FormSheet>,
    );
    await size(sheet, "sheet-scroll", 400, 700);
    expect(gradient(sheet)).toBe(`linear-gradient(to bottom, ${colors.card}00, ${colors.card})`);
  });

  it("stands only where it was asked for", async () => {
    const plain = await render(<FormScrollView testID="form" />);
    await size(plain, "form-scroll", 400, 700);
    expect(plain.queryByTestId("foot-fade")).toBeNull();

    const sheet = await render(<FormSheet onClose={jest.fn()} testID="sheet" visible />);
    await size(sheet, "sheet-scroll", 400, 700);
    expect(sheet.queryByTestId("foot-fade")).toBeNull();
  });

  it("ends the country list, in the sheet's white", async () => {
    const screen = await render(
      <CountryPicker
        onClose={jest.fn()}
        onPick={jest.fn()}
        selected={phoneCountries[0]!}
        visible
      />,
    );
    await size(screen, "country-list", 500, 11000);

    expect(gradient(screen)).toContain(colors.card);
    await fireEvent.scroll(screen.getByTestId("country-list"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 10500 },
        contentSize: { height: 11000, width: 358 },
        layoutMeasurement: { height: 500, width: 358 },
      },
    });
    expect(screen.queryByTestId("foot-fade")).toBeNull();
  });
});

function gradient(screen: Screen) {
  const style = StyleSheet.flatten(screen.getByTestId("foot-fade").props.style) as {
    experimental_backgroundImage?: string;
  };
  return style.experimental_backgroundImage;
}
