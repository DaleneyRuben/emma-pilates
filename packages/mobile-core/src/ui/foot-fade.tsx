import { useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  type LayoutRectangle,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  StyleSheet,
  View,
} from "react-native";

import { cardStripFade } from "./card-strip";
import { colors } from "./tokens";

/**
 * The soft bottom edge of a scroll view over fixed buttons or a sheet's
 * margin (follow-up 379): the day strips' fade, at the foot. With no scroll
 * bar, content that ends on a whole line there looks finished, so its last
 * points fade while there is more below, and only then. The fade never takes a
 * touch. Spread `handlers` on the scroll view and render `fade` beside it:
 * absolute, it adds no room and no gap to the layout. `ground` is the colour
 * the scroll view stands on.
 */
export function useFootFade(
  { onContentSizeChange, onLayout, onScroll, scrollEventThrottle }: ScrollViewProps = {},
  { enabled = true, ground = "background" }: { enabled?: boolean; ground?: FootFadeGround } = {},
) {
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);
  const [more, setMore] = useState(false);
  const sizes = useRef({ content: 0, offset: 0, viewport: 0 });
  const update = (changed: Partial<typeof sizes.current>) => {
    const next = { ...sizes.current, ...changed };
    const end = Math.max(0, next.content - next.viewport);
    // Content that got shorter moves the scroll back, not always with an event.
    // Pulled down past its top, the content has not moved.
    next.offset = Math.max(0, changed.offset ?? Math.min(next.offset, end));
    sizes.current = next;
    setMore(next.viewport > 0 && end - next.offset > 1);
  };
  if (!enabled)
    return {
      fade: null,
      handlers: { onContentSizeChange, onLayout, onScroll, scrollEventThrottle },
    };
  return {
    fade:
      more && frame !== null ? (
        <View
          pointerEvents="none"
          style={[
            styles.fade,
            styles[ground],
            { left: frame.x, top: frame.y + frame.height - cardStripFade, width: frame.width },
          ]}
          testID="foot-fade"
        />
      ) : null,
    handlers: {
      onContentSizeChange: (width: number, height: number) => {
        update({ content: height });
        onContentSizeChange?.(width, height);
      },
      onLayout: (event: LayoutChangeEvent) => {
        const { layout } = event.nativeEvent;
        setFrame(layout);
        update({ viewport: layout.height });
        onLayout?.(event);
      },
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        update({ offset: event.nativeEvent.contentOffset.y });
        onScroll?.(event);
      },
      scrollEventThrottle: scrollEventThrottle ?? 16,
    },
  };
}

/** A page's ground or a sheet's white. */
export type FootFadeGround = "background" | "card";

const styles = StyleSheet.create({
  background: {
    experimental_backgroundImage: `linear-gradient(to bottom, ${colors.background}00, ${colors.background})`,
  },
  card: {
    experimental_backgroundImage: `linear-gradient(to bottom, ${colors.card}00, ${colors.card})`,
  },
  fade: { height: cardStripFade, position: "absolute" },
});
