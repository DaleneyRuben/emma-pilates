import { type Ref, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type ScrollViewProps,
  StyleSheet,
  View,
} from "react-native";

import { colors, spacing } from "./tokens";

/** How far a strip's end fades, and how far the strip stops from the card's border. */
export const cardStripFade = 34;
const edge = spacing.sm;

/**
 * A strip of days or filters that scrolls inside a closed card (344u): it
 * starts with the card's content, stops 8 pt before its right border and
 * fades there, so the border never cuts a day. A side fades only while there
 * is more to scroll to on it, and the fades never take a touch.
 */
export function CardStrip({
  inset = spacing.lg,
  onContentSizeChange,
  onLayout,
  onScroll,
  style,
  ...props
}: Omit<ScrollViewProps, "horizontal"> & {
  /** The card's side padding, which the strip runs into. */
  inset?: number;
  ref?: Ref<ScrollView>;
}) {
  const [content, setContent] = useState(0);
  const [width, setWidth] = useState(0);
  const [offset, setOffset] = useState(0);
  const before = offset > 1;
  const after = width > 0 && content - offset - width > 1;
  return (
    <View style={[styles.strip, { marginRight: edge - inset }, style]}>
      <ScrollView
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        {...props}
        horizontal
        onContentSizeChange={(contentWidth, contentHeight) => {
          setContent(contentWidth);
          onContentSizeChange?.(contentWidth, contentHeight);
        }}
        onLayout={(event) => {
          setWidth(event.nativeEvent.layout.width);
          onLayout?.(event);
        }}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
          setOffset(event.nativeEvent.contentOffset.x);
          onScroll?.(event);
        }}
      />
      {before ? (
        <View
          pointerEvents="none"
          style={[styles.fade, styles.before]}
          testID="card-strip-fade-before"
        />
      ) : null}
      {after ? (
        <View
          pointerEvents="none"
          style={[styles.fade, styles.after]}
          testID="card-strip-fade-after"
        />
      ) : null}
    </View>
  );
}

const clear = `${colors.card}00`;

const styles = StyleSheet.create({
  after: {
    experimental_backgroundImage: `linear-gradient(to right, ${clear}, ${colors.card})`,
    right: 0,
  },
  before: {
    experimental_backgroundImage: `linear-gradient(to left, ${clear}, ${colors.card})`,
    left: 0,
  },
  fade: { bottom: 0, position: "absolute", top: 0, width: cardStripFade },
  strip: { flexGrow: 0, flexShrink: 0 },
});
