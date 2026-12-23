import { fireEvent, render } from "@testing-library/react-native";

import { FootScrollView } from "./foot-scroll";
import { FormScrollView } from "./form-scroll-view";
import { Screen } from "./screen";
import { FadeScrollView } from "./scroll-fade";
import { Text } from "./text";

const layout = {
  nativeEvent: { layout: { height: 600, width: 358, x: 16, y: 120 } },
  persist: () => undefined,
};
const scrollTo = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } });

// 344u, detail 5: the boards fade the content under the fixed title.
describe("the fade under a fixed title", () => {
  it("shows over the scroll view's first points once its content moves", async () => {
    const screen = await render(
      <Screen>
        <FootScrollView testID="scroll">
          <Text variant="cuerpo">Contenido</Text>
        </FootScrollView>
      </Screen>,
    );
    const scroll = screen.getByTestId("scroll");
    await fireEvent(scroll, "layout", layout);
    expect(screen.queryByTestId("scroll-fade")).toBeNull();

    await fireEvent.scroll(scroll, scrollTo(30));
    const fade = screen.getByTestId("scroll-fade");
    // It starts where the scroll view does, so it never covers the title.
    expect(fade).toHaveStyle({ height: 4, left: 16, position: "absolute", top: 120, width: 358 });
    expect(fade).toHaveProp("pointerEvents", "none");

    await fireEvent.scroll(scroll, scrollTo(0));
    expect(screen.queryByTestId("scroll-fade")).toBeNull();
  });

  it("covers a task's own scroll view, which ends over a pinned foot", async () => {
    const screen = await render(<FadeScrollView testID="scroll" />);
    await fireEvent(screen.getByTestId("scroll"), "layout", layout);
    await fireEvent.scroll(screen.getByTestId("scroll"), scrollTo(30));

    expect(screen.getByTestId("scroll-fade")).toBeOnTheScreen();
  });

  it("stays away when the content is pulled down", async () => {
    const screen = await render(<FootScrollView testID="scroll" />);
    await fireEvent(screen.getByTestId("scroll"), "layout", layout);
    await fireEvent.scroll(screen.getByTestId("scroll"), scrollTo(-40));

    expect(screen.queryByTestId("scroll-fade")).toBeNull();
  });

  it("keeps the screen's own handlers", async () => {
    const onLayout = jest.fn();
    const onScroll = jest.fn();
    const screen = await render(
      <FootScrollView onLayout={onLayout} onScroll={onScroll} testID="scroll" />,
    );
    await fireEvent(screen.getByTestId("scroll"), "layout", layout);
    await fireEvent.scroll(screen.getByTestId("scroll"), scrollTo(30));

    expect(onLayout).toHaveBeenCalledTimes(1);
    expect(onScroll).toHaveBeenCalledTimes(1);
  });

  it("covers a form too, except where no title stands over it", async () => {
    const form = await render(<FormScrollView testID="form" />);
    await fireEvent(form.getByTestId("form-scroll"), "layout", layout);
    await fireEvent.scroll(form.getByTestId("form-scroll"), scrollTo(30));
    expect(form.getByTestId("scroll-fade")).toBeOnTheScreen();

    const sheet = await render(<FormScrollView fade={false} testID="form" />);
    await fireEvent(sheet.getByTestId("form-scroll"), "layout", layout);
    await fireEvent.scroll(sheet.getByTestId("form-scroll"), scrollTo(30));
    expect(sheet.queryByTestId("scroll-fade")).toBeNull();
  });
});
