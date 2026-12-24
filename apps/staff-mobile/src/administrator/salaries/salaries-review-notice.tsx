import { useListAttendanceReviews } from "@pilates/api-contracts";
import { colors, Glyph, radii, spacing, Text, TextButton } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";

/** How many classes still wait for her answer (E-D41's «En revisión»), or that it did not load. */
export function useOpenAttendanceReviews() {
  const fetcher = useStaffFetcher();
  const reviews = useListAttendanceReviews({ fetcher });
  const count =
    reviews.data?.status === 200
      ? reviews.data.data.items.filter((review) => review.answer === null).length
      : 0;
  return { count, failed: readFailed(reviews), retry: () => void reviews.refetch() };
}

/**
 * E-D31 [BE]: a Trainer's salary cannot be approved while one of her classes'
 * attendance is in review, so Sueldos says so first, with «Ver» to E-D41.
 * The kit's `aviso`: white strip, rosa 200 rule, the red alert, «Ver» at the end.
 */
export function SalariesReviewNotice({ count, onOpen }: { count: number; onOpen: () => void }) {
  if (count === 0) return null;
  return (
    <View accessibilityRole="alert" style={styles.notice} testID="salaries-review-notice">
      <Glyph color={colors.destructivo} name="alert" size={20} strokeWidth={1.7} />
      <Text style={styles.words} variant="titulo-regla">
        {`Resuelve ${count} ${count === 1 ? "asistencia" : "asistencias"} antes de aprobar`}
      </Text>
      <TextButton label="Ver" onPress={onOpen} style={styles.link} />
    </View>
  );
}

const styles = StyleSheet.create({
  link: { paddingHorizontal: 0 },
  notice: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderSoft,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
  words: { flex: 1 },
});
