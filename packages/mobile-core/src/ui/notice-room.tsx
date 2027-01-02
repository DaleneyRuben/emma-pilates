import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  GestureResponderEvent,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  ScrollViewProps,
} from "react-native";

import { spacing } from "./tokens";

type Room = { height: number; setHeight: (height: number) => void };

const NoticeRoomContext = createContext<Room | null>(null);

/** Around a screen's content: how tall the notice over its foot is now (UI audit, STA-036). */
export function NoticeRoom({ children }: { children: ReactNode }) {
  const outer = useContext(NoticeRoomContext);
  const [height, setHeight] = useState(0);
  const own = useMemo(() => ({ height, setHeight }), [height]);
  // A panel's notice stands on the screen around it, over both columns.
  return <NoticeRoomContext.Provider value={outer ?? own}>{children}</NoticeRoomContext.Provider>;
}

/** What a scroll adds at its end so a notice covers none of it. */
export function useNoticeRoom(): number {
  const height = useContext(NoticeRoomContext)?.height ?? 0;
  return height === 0 ? 0 : height + spacing.lg;
}

/** For a floating notice: `onLayout` says its height; leaving gives the room back. */
export function useTakeNoticeRoom(): (event: LayoutChangeEvent) => void {
  const setHeight = useContext(NoticeRoomContext)?.setHeight;
  useEffect(() => () => setHeight?.(0), [setHeight]);
  return useCallback(
    (event: LayoutChangeEvent) => setHeight?.(event.nativeEvent.layout.height),
    [setHeight],
  );
}

/** The scroll views asked to go to their top, until someone touches or moves them. */
const goingToTop = new WeakSet<ScrollView>();

/**
 * Takes a screen to its top, where it stays if a notice comes up with it. An
 * iPhone tells the notice's room before the move, so the request counts, not
 * the position (`useEndOverNotice`).
 */
export function scrollToTop(scroller: ScrollView | null, { animated }: { animated: boolean }) {
  if (scroller === null) return;
  goingToTop.add(scroller);
  scroller.scrollTo({ animated, y: 0 });
}

/**
 * For a scroll view that ends with the notice's room (`useNoticeRoom`): when a
 * notice comes up over its last row or button, it scrolls to its new end, so
 * they stand clear (UI audit, STA-036). Someone reading further up is not
 * moved, nor is a screen that went back to its top as the notice came
 * (`scrollToTop`). Spread the returned handlers on the scroll view, over its own.
 * `enabled` is false where the scroll does not take the room.
 */
export function useEndOverNotice(
  scrollerRef: RefObject<ScrollView | null>,
  {
    onContentSizeChange,
    onLayout,
    onScroll,
    onTouchStart,
    scrollEventThrottle,
  }: ScrollViewProps = {},
  enabled = true,
) {
  const room = useNoticeRoom();
  const content = useRef(0);
  const offset = useRef(0);
  const viewport = useRef(0);
  /** It went back up to its top: there it stays, even where the top is less than the room from the end. */
  const backAtTop = useRef(false);
  /** The content's height before the notice, while its end waits for the new room. */
  const covered = useRef<number | null>(null);

  /** It counts where all of it fitted too: the notice's own room is what makes it scroll. */
  const askedToTop = () => scrollerRef.current !== null && goingToTop.has(scrollerRef.current);
  const forgetTop = () => {
    if (scrollerRef.current !== null) goingToTop.delete(scrollerRef.current);
  };

  /** Where all of it fits now, as once the keyboard leaves, there is no top to stay at. */
  const staysAtTop = () => backAtTop.current && content.current > viewport.current + 1;

  useEffect(() => {
    const atEnd = offset.current + viewport.current >= content.current - room;
    covered.current =
      enabled && room > 0 && viewport.current > 0 && atEnd && !staysAtTop()
        ? content.current
        : null;
  }, [enabled, room]);

  return {
    onContentSizeChange: (width: number, height: number) => {
      const before = askedToTop() ? null : covered.current;
      covered.current = null;
      content.current = height;
      // More than the room is something else that came in, such as new rows.
      if (before !== null && height <= before + room + 1) {
        scrollerRef.current?.scrollToEnd({ animated: true });
      }
      onContentSizeChange?.(width, height);
    },
    onLayout: (event: LayoutChangeEvent) => {
      viewport.current = event.nativeEvent.layout.height;
      onLayout?.(event);
    },
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { y } = event.nativeEvent.contentOffset;
      if (y > offset.current) forgetTop();
      // Where all of it fits there is no top to go back to: the iPhone's bounce ends at 0 too.
      if (y > 0) backAtTop.current = false;
      else if (offset.current > 0) backAtTop.current = content.current > viewport.current + 1;
      offset.current = y;
      // The screen moved itself away, as to its top after saving: that wins.
      if (staysAtTop() || y + viewport.current < content.current - room) {
        covered.current = null;
      }
      onScroll?.(event);
    },
    // What comes after a touch, such as «Guardar», is another notice.
    onTouchStart: (event: GestureResponderEvent) => {
      forgetTop();
      backAtTop.current = false;
      onTouchStart?.(event);
    },
    scrollEventThrottle: scrollEventThrottle ?? 16,
  };
}
