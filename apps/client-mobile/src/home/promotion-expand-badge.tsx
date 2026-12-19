import { colors, LineIcon } from "@pilates/mobile-core";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet } from "react-native";
import { Path } from "react-native-svg";

const discSize = 30;

/**
 * Follow-up 319 (T2): the expand mark in a rosa 100 disc, in the promotion
 * card's top-right corner. When Inicio opens it grows to 1.25 and back twice,
 * then stays still; with Reduce Motion it never moves.
 */
export function PromotionExpandBadge() {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let cancelled = false;
    const beat = Animated.sequence([
      Animated.delay(600),
      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { duration: 700, toValue: 1.25, useNativeDriver: true }),
          Animated.timing(scale, { duration: 700, toValue: 1, useNativeDriver: true }),
        ]),
        { iterations: 2 },
      ),
    ]);
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (!cancelled && !reduceMotion) beat.start();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      beat.stop();
    };
  }, [scale]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.disc, { transform: [{ scale }] }]}
      testID="promotion-expand"
    >
      <LineIcon color={colors.primary} size={15} strokeWidth={1.8}>
        <Path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
      </LineIcon>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: discSize / 2,
    height: discSize,
    justifyContent: "center",
    position: "absolute",
    right: 10,
    top: 10,
    width: discSize,
  },
});
