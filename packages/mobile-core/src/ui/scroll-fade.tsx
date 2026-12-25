import { useState } from "react";
import {
  type LayoutChangeEvent,
  type LayoutRectangle,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type ScrollViewProps,
  StyleSheet,
  View,
} from "react-native";

import { useScrollBar } from "./tablet-layout";
import { colors } from "./tokens";

/** The boards fade the content over the last 4 pt under the fixed title. */
export const scrollFadeHeight = 4;

/**
 * The soft top edge of a scroll view under a fixed title (344u): once its
 * content has moved, a strip of the ground covers its first points, so it
 * fades out instead of being cut. At rest there is nothing to fade, and the
 * strip never takes a touch. Spread `handlers` on the scroll view and render
 * `fade` beside it: absolute, it adds no room and no gap to the layout.
 */
export function useScrollFade(
  { onLayout, onScroll, scrollEventThrottle }: ScrollViewProps = {},
  enabled = true,
) {
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);
  const [scrolled, setScrolled] = useState(false);
  if (!enabled) return { fade: null, handlers: { onLayout, onScroll, scrollEventThrottle } };
  return {
    fade:
      scrolled && frame !== null ? (
        <View
          pointerEvents="none"
          style={[styles.fade, { left: frame.x, top: frame.y, width: frame.width }]}
          testID="scroll-fade"
        />
      ) : null,
    handlers: {
      onLayout: (event: LayoutChangeEvent) => {
        setFrame(event.nativeEvent.layout);
        onLayout?.(event);
      },
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const moved = event.nativeEvent.contentOffset.y > 0;
        if (moved !== scrolled) setScrolled(moved);
        onScroll?.(event);
      },
      scrollEventThrottle: scrollEventThrottle ?? 16,
    },
  };
}

/** A plain scroll view under a fixed title, for a task whose foot is pinned under it. */
export function FadeScrollView(props: ScrollViewProps) {
  const { fade, handlers } = useScrollFade(props);
  const scrollBar = useScrollBar();
  return (
    <>
      <ScrollView showsVerticalScrollIndicator={scrollBar} {...props} {...handlers} />
      {fade}
    </>
  );
}

const styles = StyleSheet.create({
  fade: {
    experimental_backgroundImage: `linear-gradient(to bottom, ${colors.background}, ${colors.background}00)`,
    height: scrollFadeHeight,
    position: "absolute",
    zIndex: 1,
  },
});
