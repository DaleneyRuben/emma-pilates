import { fireEvent, render } from "@testing-library/react-native";
import { createRef, type PropsWithChildren } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { FootScrollView } from "./foot-scroll";
import { FormScrollView } from "./form-scroll-view";
import { scrollToTop } from "./notice-room";
import { BandScrollView, Screen } from "./screen";
import { UndoToast } from "./undo-toast";

function Page({ notice }: { notice: boolean }) {
  return (
    <Screen>
      <FootScrollView testID="list">{null}</FootScrollView>
      {notice ? (
        <UndoToast onAction={jest.fn()} onExpire={jest.fn()} title="Factura quitada" />
      ) : null}
    </Screen>
  );
}

const endOf = (screen: Awaited<ReturnType<typeof render>>) =>
  StyleSheet.flatten(screen.getByTestId("list").props.contentContainerStyle).paddingBottom;

// UI audit, STA-036: a notice covered the last rows and buttons of a screen at its end.
describe("a notice over the foot", () => {
  it("leaves room for itself at the end of the scroll while it shows", async () => {
    const screen = await render(<Page notice />);
    const before = endOf(screen);
    await fireEvent(screen.getByTestId("undo-toast"), "layout", {
      nativeEvent: { layout: { height: 52, width: 358, x: 16, y: 700 } },
    });
    expect(endOf(screen)).toBe(before + 52 + 16);

    await screen.rerender(<Page notice={false} />);
    expect(endOf(screen)).toBe(before);
  });
});

const scroller = createRef<ScrollView>();

const scrolls = {
  BandScrollView: (notice: boolean) => (
    <Shown notice={notice}>
      <BandScrollView ref={scroller} testID="list">
        {null}
      </BandScrollView>
    </Shown>
  ),
  FootScrollView: (notice: boolean) => (
    <Shown notice={notice}>
      <FootScrollView ref={scroller} testID="list">
        {null}
      </FootScrollView>
    </Shown>
  ),
  FormScrollView: (notice: boolean) => (
    <Shown notice={notice}>
      <FormScrollView scrollRef={scroller} testID="list">
        {null}
      </FormScrollView>
    </Shown>
  ),
};

function Shown({ children, notice }: PropsWithChildren<{ notice: boolean }>) {
  return (
    <Screen>
      {children}
      {notice ? <UndoToast onAction={jest.fn()} onExpire={jest.fn()} title="Guardado" /> : null}
    </Screen>
  );
}

// Device round, E-F19a: «Guardar» stayed under the notice that said it was saved.
describe.each(Object.keys(scrolls) as (keyof typeof scrolls)[])("the end of a %s", (kind) => {
  afterEach(() => jest.restoreAllMocks());

  /** A notice 52 pt high over a scroll 600 high with `content` in it, moved to `y`. */
  async function notify(
    content: number,
    y: number,
    grown = content + 68,
    movedTo?: number,
    asked = false,
    touched = false,
    keyboard = false,
  ) {
    const toEnd = jest
      .spyOn(ScrollView.prototype as unknown as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    toEnd.mockClear();
    const screen = await render(scrolls[kind](false));
    const list = () => screen.getByTestId(kind === "FormScrollView" ? "list-scroll" : "list");
    await fireEvent(list(), "layout", {
      nativeEvent: { layout: { height: 600, width: 358, x: 0, y: 0 } },
      persist: () => undefined,
    });
    await fireEvent(list(), "contentSizeChange", 358, content);
    const scrollTo = (to: number) =>
      fireEvent.scroll(list(), {
        nativeEvent: {
          contentOffset: { x: 0, y: to },
          contentSize: { height: content, width: 358 },
          layoutMeasurement: { height: 600, width: 358 },
        },
      });
    if (keyboard) {
      const room = (height: number) =>
        fireEvent(list(), "layout", {
          nativeEvent: { layout: { height, width: 358, x: 0, y: 0 } },
          persist: () => undefined,
        });
      await room(300);
      await scrollTo(200);
      await scrollTo(0);
      await room(600);
    }
    await scrollTo(y);
    if (asked) scrollToTop(scroller.current, { animated: false });
    if (touched) await fireEvent(list(), "touchStart", { nativeEvent: {} });
    await screen.rerender(scrolls[kind](true));
    await fireEvent(screen.getByTestId("undo-toast"), "layout", {
      nativeEvent: { layout: { height: 52, width: 358, x: 16, y: 700 } },
    });
    if (movedTo !== undefined) await scrollTo(movedTo);
    await fireEvent(list(), "contentSizeChange", 358, grown);
    return toEnd;
  }

  it("moves up over a notice that covers it", async () => {
    expect(await notify(900, 300)).toHaveBeenCalledWith({ animated: true });
  });

  it("moves up where all of it fitted without scrolling", async () => {
    expect(await notify(600, 0)).toHaveBeenCalledWith({ animated: true });
  });

  it("does not move someone reading further up", async () => {
    expect(await notify(900, 100)).not.toHaveBeenCalled();
  });

  // The assistant's pause: the page goes to its top in the update that shows the notice.
  it("leaves the screen at the top it went to as the notice came", async () => {
    expect(await notify(900, 300, 968, 0)).not.toHaveBeenCalled();
  });

  // iPhone 16 Pro: the client's page ran over by less than the notice's room, so its top counted as its end.
  it("leaves it there too where the page barely scrolls", async () => {
    expect(await notify(640, 40, 708, 0)).not.toHaveBeenCalled();
  });

  // Measured on the iPhone 16 Pro: the new height comes first, and only then the move to the top.
  it.each([
    { content: 704, found: "barely scrolls", y: 51 },
    { content: 900, found: "is long", y: 300 },
  ])("stays at the top it was asked to go to where the page $found", async ({ content, y }) => {
    expect(await notify(content, y, content + 68, undefined, true)).not.toHaveBeenCalled();
  });

  // Measured on a 914 pt Android: 711 of content in 731, until the notice's 64.
  it("stays at the top it was asked to go to where all of it fitted", async () => {
    expect(await notify(580, 0, 648, undefined, true)).not.toHaveBeenCalled();
  });

  // A form that showed its error at the top, and then «Guardar» pressed again.
  it("moves up once the person touches the page that was asked to go to its top", async () => {
    expect(await notify(580, 0, 648, undefined, true, true)).toHaveBeenCalledWith({
      animated: true,
    });
  });

  // «Comentario» (STB-017): «Guardar» ends the page, and the notice would cover it.
  it.each([
    { found: "nobody moved it", y: 0 },
    { found: "it was at its end", y: 40 },
  ])("moves up where the page barely scrolls and $found", async ({ y }) => {
    expect(await notify(640, y)).toHaveBeenCalledWith({ animated: true });
  });

  // She went back up with the keyboard open; without it all of the page fits.
  it("moves up where the page went to its top with the keyboard open", async () => {
    expect(await notify(580, 0, 648, undefined, false, false, true)).toHaveBeenCalledWith({
      animated: true,
    });
  });

  // Without the keyboard it still scrolls a little: «Guardar» is at its end.
  it("moves up over the last button she touches back at the top", async () => {
    expect(await notify(640, 0, 708, undefined, false, true, true)).toHaveBeenCalledWith({
      animated: true,
    });
  });

  it("does not follow rows that come in with the notice", async () => {
    expect(await notify(900, 300, 1400)).not.toHaveBeenCalled();
  });
});

describe("a form that gives the notice no room", () => {
  afterEach(() => jest.restoreAllMocks());

  it("does not move when its content grows later", async () => {
    const toEnd = jest
      .spyOn(ScrollView.prototype as unknown as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const page = (notice: boolean) => (
      <Shown notice={notice}>
        <FormScrollView footScroll={false} noticeRoom={false} testID="list">
          {null}
        </FormScrollView>
      </Shown>
    );
    const screen = await render(page(false));
    const list = () => screen.getByTestId("list-scroll");
    await fireEvent(list(), "layout", {
      nativeEvent: { layout: { height: 600, width: 358, x: 0, y: 0 } },
      persist: () => undefined,
    });
    await fireEvent(list(), "contentSizeChange", 358, 600);
    await screen.rerender(page(true));
    await fireEvent(screen.getByTestId("undo-toast"), "layout", {
      nativeEvent: { layout: { height: 52, width: 358, x: 16, y: 700 } },
    });
    toEnd.mockClear();
    await fireEvent(list(), "contentSizeChange", 358, 640);
    expect(toEnd).not.toHaveBeenCalled();
  });
});
