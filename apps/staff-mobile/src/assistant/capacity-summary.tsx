import { colors, EmphasisCard, spacing, StatePill, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * S08's hero (E-R03): when, the class in Lora, the free seats in `cifra-grande`
 * with «de» in `destacado`, and
 * a white bar of the booked share on a 500 track; a full class wears
 * «Completa» on the white state label (E-R04).
 */
export function CapacitySummary({
  availableSeats,
  capacity,
  full,
  title,
  waitlistCount,
  when,
}: {
  availableSeats: number;
  capacity: number;
  full: boolean;
  title: string;
  waitlistCount: number;
  when: string;
}) {
  const free = full ? 0 : availableSeats;
  const booked = Math.min(1, Math.max(0, (capacity - free) / Math.max(capacity, 1)));
  return (
    <EmphasisCard eyebrow={when} testID="capacity-summary" title={title}>
      {full ? (
        <StatePill testID="capacity-full" tone="white">
          Completa
        </StatePill>
      ) : null}
      <View style={styles.count}>
        <Text tone="onDark" variant="cifra-grande">
          {String(free)}
        </Text>
        <Text style={styles.of} tone="onDark" variant="destacado">
          {full && waitlistCount > 0
            ? `lugares libres de ${capacity} · ${waitlistCount} en espera`
            : `lugares libres de ${capacity}`}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.bar, { width: `${booked * 100}%` }]} testID="capacity-bar" />
      </View>
    </EmphasisCard>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.onEmphasis, height: "100%" },
  count: { alignItems: "baseline", flexDirection: "row", flexWrap: "wrap", gap: spacing.smLg },
  of: { flexShrink: 1 },
  track: {
    backgroundColor: colors.medio,
    borderRadius: spacing.xs,
    height: spacing.sm,
    marginTop: spacing.sm,
    overflow: "hidden",
  },
});
