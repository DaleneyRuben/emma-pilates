import { useCallback, useEffect, useRef } from "react";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
} from "react-native";

import { spacing } from "./tokens";

type Range = { width: number; x: number };

/**
 * Keeps the chosen chip of a horizontal row whole in view, with a glimpse of
 * the next one: when the row opens, when she chooses another chip, and when
 * the chosen one or the row changes size. It scrolls only as far as needed and
 * leaves her own scrolling alone. Spread `strip` on the scroll view and give
 * each chip `onChipLayout(id)`.
 */
export function useChosenInView(selected: string, glimpse: number = spacing.xl) {
  const scroller = useRef<ScrollView>(null);
  const chips = useRef(new Map<string, Range>());
  const row = useRef({ content: 0, offset: 0, width: 0 });
  const chosen = useRef(selected);

  const reveal = useCallback(
    (animated: boolean) => {
      const chip = chips.current.get(chosen.current);
      const { content, offset, width } = row.current;
      if (chip === undefined || width === 0 || content === 0) return;
      const end = chip.x + chip.width;
      if (chip.x >= offset && end <= offset + width) return;
      // A chip wider than the row shows its start.
      const wanted =
        chip.x < offset || chip.width > width
          ? chip.x - glimpse
          : Math.min(end + glimpse - width, chip.x);
      const x = Math.max(0, Math.min(wanted, content - width));
      row.current.offset = x;
      scroller.current?.scrollTo({ animated, x });
    },
    [glimpse],
  );

  useEffect(() => {
    if (chosen.current === selected) return;
    chosen.current = selected;
    reveal(true);
  }, [reveal, selected]);

  return {
    onChipLayout: (id: string) => (event: LayoutChangeEvent) => {
      const { width, x } = event.nativeEvent.layout;
      chips.current.set(id, { width, x });
      if (id === chosen.current) reveal(false);
    },
    strip: {
      onContentSizeChange: (width: number) => {
        row.current.content = width;
        reveal(false);
      },
      onLayout: (event: LayoutChangeEvent) => {
        row.current.width = event.nativeEvent.layout.width;
        reveal(false);
      },
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        row.current.offset = event.nativeEvent.contentOffset.x;
      },
      ref: scroller,
      scrollEventThrottle: 16,
    },
  };
}
