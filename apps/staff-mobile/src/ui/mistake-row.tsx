import { formatListDate } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  Chevron,
  colors,
  formatStartTime,
  Glyph,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

const question = "¿Te equivocaste?";
const action = "Avisar a administración";

/**
 * The way to report one's own mistake (design principles §1.6, option A;
 * E-P06, E-P09b): a small row at the bottom of the summary card, after a
 * hairline, «¿Te equivocaste?» on the left and «Avisar a administración ›».
 */
export function MistakeRow({ onPress, testID }: { onPress: () => void; testID?: string }) {
  return (
    <>
      <View style={styles.hairline} />
      <Pressable
        accessibilityLabel={`${question} ${action}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        testID={testID}
      >
        <Text style={styles.question} variant="compacto">
          {question}
        </Text>
        <View style={styles.action}>
          <Text variant="compacto-600">{action}</Text>
          <Chevron size={18} strokeWidth={1.8} />
        </View>
      </Pressable>
    </>
  );
}

/** «Avisaste a administración hoy, 10:15», or «… el 3 nov» on another day (E-P08a, E-C15). */
export function mistakeReportedTitle(reportedAt: string, now: Date): string {
  const sent = new Date(reportedAt);
  if (boliviaCivilDate(sent) === boliviaCivilDate(now))
    return `Avisaste a administración hoy, ${formatStartTime(reportedAt)}`;
  return `Avisaste a administración el ${formatListDate(sent).split(" ").slice(1).join(" ")}`;
}

/**
 * Once reported (E-P08a): a notice under the actions with when it was sent
 * and, quoted, what she wrote.
 */
export function MistakeReported({
  now,
  reason,
  reportedAt,
  testID,
}: {
  now: Date;
  reason?: string | null;
  reportedAt: string;
  testID?: string;
}) {
  const title = mistakeReportedTitle(reportedAt, now);
  const quote = reason === undefined || reason === null || reason === "" ? null : `«${reason}»`;
  return (
    <View
      accessibilityLabel={[title, quote].filter(Boolean).join(". ")}
      accessibilityRole="text"
      accessible
      style={styles.notice}
      testID={testID}
    >
      <Glyph color={colors.text} name="info" size={18} strokeWidth={1.7} />
      <View style={styles.noticeText}>
        <Text variant="compacto-600">{title}</Text>
        {quote === null ? null : <Text variant="compacto">{quote}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  action: { alignItems: "center", flexDirection: "row", gap: spacing.xxs },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.mdLg },
  notice: {
    alignItems: "flex-start",
    backgroundColor: colors.background,
    borderColor: colors.borderSoft,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  noticeText: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  pressed: { opacity: 0.7 },
  question: { flexShrink: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
});
