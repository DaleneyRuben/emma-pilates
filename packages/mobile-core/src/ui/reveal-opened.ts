import { type RefObject, useCallback, useRef } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from "react-native";

import { spacing } from "./tokens";

/**
 * Scrolls down just enough to show a block that opened inside a form, such as
 * the code's under «Recomendación de una amiga» (follow-up 362, 12A). It moves
 * once per opening, never up, and leaves the keyboard as it was.
 */
export function useRevealOpened(
  scrollerRef: RefObject<ScrollView | null>,
  openedRef: RefObject<View | null> | undefined,
) {
  const offset = useRef(0);
  const shown = useRef<View | null>(null);

  const onContentSizeChange = useCallback(
    (viewport: number) => {
      const opened = openedRef?.current ?? null;
      if (opened === shown.current) return;
      shown.current = opened;
      const view = scrollerRef.current;
      const frame = view?.getNativeScrollRef();
      if (opened === null || viewport === 0 || !view || !frame) return;
      opened.measureLayout(frame, (_x, y, _width, height) => {
        const down = y + height + spacing.lg - viewport;
        if (down > offset.current) view.scrollTo({ animated: true, y: down });
      });
    },
    [openedRef, scrollerRef],
  );

  return {
    onContentSizeChange,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
    },
  };
}
