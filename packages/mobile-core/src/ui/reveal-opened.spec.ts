import { renderHook } from "@testing-library/react-native";
import type { ScrollView, View } from "react-native";

import { useRevealOpened } from "./reveal-opened";

const blockAt = (y: number, height: number) =>
  ({
    measureLayout: (_frame: unknown, done: (x: number, y: number, w: number, h: number) => void) =>
      done(0, y, 300, height),
  }) as unknown as View;

async function setUp() {
  const scrollTo = jest.fn();
  const scroller = {
    current: { getNativeScrollRef: () => ({}), scrollTo } as unknown as ScrollView,
  };
  const opened: { current: View | null } = { current: null };
  const { result } = await renderHook(() => useRevealOpened(scroller, opened));
  return { opened, result, scrollTo };
}

describe("useRevealOpened", () => {
  it("scrolls down just enough to show the block, once", async () => {
    const { opened, result, scrollTo } = await setUp();
    opened.current = blockAt(900, 120);

    result.current.onContentSizeChange(700);
    result.current.onContentSizeChange(700);

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({ animated: true, y: 336 });
  });

  it("stays where it is when the block already shows", async () => {
    const { opened, result, scrollTo } = await setUp();
    result.current.onScroll({ nativeEvent: { contentOffset: { y: 400 } } } as never);
    opened.current = blockAt(900, 120);

    result.current.onContentSizeChange(700);

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("scrolls again when the block closes and opens", async () => {
    const { opened, result, scrollTo } = await setUp();
    opened.current = blockAt(900, 120);
    result.current.onContentSizeChange(700);
    opened.current = null;
    result.current.onContentSizeChange(700);
    opened.current = blockAt(900, 120);
    result.current.onContentSizeChange(700);

    expect(scrollTo).toHaveBeenCalledTimes(2);
  });
});
