import { formatMoney } from "@pilates/api-contracts";
import {
  Chevron,
  EmphasisCard,
  figureOnRose,
  illustrationAspect,
  illustrations,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { totalCard } from "../../ui/card-pieces";
import { useIsTablet } from "../../ui/use-is-tablet";

/** E-D01: the payments waiting for her; a tablet also draws the reformer (E-D01T, audit 2-64). */
export function ToConfirmCard({
  count,
  onPress,
  total,
}: {
  count: number;
  onPress: () => void;
  total: number;
}) {
  const tablet = useIsTablet();
  return (
    <Pressable
      accessibilityLabel={`Por confirmar · ${count} · ${formatMoney(total)}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
      testID="administrator-home-to-confirm"
    >
      <EmphasisCard
        eyebrow={`Por confirmar · ${count}`}
        // Under the words: the first child is drawn before them.
        lead={
          tablet ? (
            <Image
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              resizeMode="contain"
              source={illustrations.reformer}
              style={styles.figure}
              testID="to-confirm-figure"
            />
          ) : undefined
        }
        style={[totalCard, tablet && styles.withFigure]}
      >
        <Text tone="onRose" variant="cifra-grande">
          {formatMoney(total)}
        </Text>
        {/* Redesign round 2 (E-D01): «Confirmar ›» bottom right. */}
        <View style={[styles.review, tablet && styles.reviewTablet]}>
          <Text tone="onRose" variant="boton-chico">
            Confirmar
          </Text>
          <Chevron size={16} strokeWidth={1.7} tone="onRose" />
        </View>
      </EmphasisCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // It leaves by the card's right edge, which clips it.
  figure: {
    ...figureOnRose,
    bottom: 60,
    height: 220 / illustrationAspect.reformer,
    position: "absolute",
    right: -60,
    width: 220,
  },
  pressed: { opacity: 0.85 },
  review: {
    alignItems: "center",
    alignSelf: "flex-end",
    flexDirection: "row",
    gap: spacing.xxs,
    minHeight: 44,
  },
  reviewTablet: { marginTop: 30 },
  withFigure: { overflow: "hidden" },
});
