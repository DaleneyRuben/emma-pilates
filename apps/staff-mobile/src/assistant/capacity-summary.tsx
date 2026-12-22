import { colors, EmphasisCard, spacing, StatePill, Text, figureOnRose } from "@pilates/mobile-core";
import { Image, StyleSheet, View } from "react-native";

import { fullLabel } from "../ui/capacity-text";

/**
 * S08's hero (E-R03, redesign round 2): when, the class in Lora, the booked
 * share «5/8» in `cifra-grande` over «reservas» in `destacado`, and a white bar
 * of the booked share on a 500 track; a full class wears «Llena» on the white
 * state label and reads «8/8 reservas · 2 en espera» (E-R04). Beside Horario on
 * a tablet it also carries the class's white drawing (audit SF-08, E-H01T).
 */
export function CapacitySummary({
  availableSeats,
  capacity,
  figure,
  full,
  title,
  waitlistCount,
  when,
}: {
  availableSeats: number;
  capacity: number;
  /** The class's white drawing, 96 pt on the right (`classFigureWhite`). */
  figure?: number;
  full: boolean;
  title: string;
  waitlistCount: number;
  when: string;
}) {
  const free = full ? 0 : Math.max(0, availableSeats);
  const bookedCount = Math.max(0, capacity - free);
  const booked = Math.min(1, bookedCount / Math.max(capacity, 1));
  return (
    <EmphasisCard
      eyebrow={when}
      lead={
        figure === undefined ? undefined : (
          <Image
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            resizeMode="contain"
            source={figure}
            style={styles.figure}
            testID="capacity-summary-figure"
          />
        )
      }
      testID="capacity-summary"
      title={title}
    >
      {full ? (
        <StatePill testID="capacity-full" tone="onRose">
          {fullLabel}
        </StatePill>
      ) : null}
      <View style={styles.count}>
        <Text tone="onRose" variant="cifra-grande">
          {`${bookedCount}/${capacity}`}
        </Text>
        <Text style={styles.of} tone="onRose" variant="destacado">
          {waitlistCount > 0 ? `reservas · ${waitlistCount} en espera` : "reservas"}
        </Text>
      </View>
      <View style={styles.track} testID="capacity-track">
        <View style={[styles.bar, { width: `${booked * 100}%` }]} testID="capacity-bar" />
      </View>
    </EmphasisCard>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.onEmphasis, height: "100%" },
  count: { alignItems: "baseline", flexDirection: "row", flexWrap: "wrap", gap: spacing.smLg },
  figure: {
    height: 96 / 1.07,
    ...figureOnRose,
    position: "absolute",
    right: 10,
    top: 30,
    width: 96,
  },
  of: { flexShrink: 1 },
  track: {
    backgroundColor: colors.secondaryTint,
    borderRadius: spacing.xs,
    height: spacing.sm,
    marginTop: spacing.sm,
    overflow: "hidden",
  },
});
