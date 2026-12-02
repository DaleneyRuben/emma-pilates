import { formatListDate, type ClassHistoryEntryDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  Chevron,
  ClassList,
  ClassThumb,
  formatStartTime,
  spacing,
  StatePill,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/** 05T: how many of her last classes stand beside Próximas. */
export const RECENT_CLASSES = 3;

/**
 * 05T's Historial column (redesign, owner decision 6; kit client-tablet
 * 20-b-reservas): her last classes as compact rows, each with its state
 * label, then «Ver todo el historial» to the whole list (07T). The history
 * lists only the classes she attended, so each row says «Asististe».
 */
export function RecentClassHistory({
  entries,
  onSeeAll,
}: {
  /** Newest first, as the API lists them. */
  entries: readonly ClassHistoryEntryDto[];
  onSeeAll: () => void;
}) {
  return (
    <View style={styles.column}>
      <ClassList testID="recent-class-history">
        {entries.slice(0, RECENT_CLASSES).map((entry) => (
          <RecentClassRow entry={entry} key={entry.bookingId} />
        ))}
      </ClassList>
      <Pressable
        accessibilityRole="button"
        hitSlop={spacing.xs}
        onPress={onSeeAll}
        style={styles.seeAll}
        testID="class-history-see-all"
      >
        <Text variant="enlace">Ver todo el historial</Text>
        <Chevron size={14} strokeWidth={1.7} />
      </Pressable>
    </View>
  );
}

function RecentClassRow({ entry }: { entry: ClassHistoryEntryDto }) {
  // Kit 05T: «mié 25 nov · 09:00», the class, «trainer · branch».
  const when = `${formatListDate(boliviaCivilDate(new Date(entry.startsAt)))} · ${formatStartTime(entry.startsAt)}`;
  const place = `${entry.trainerName} · ${entry.branchName}`;
  return (
    <View
      accessibilityLabel={`${when}, ${entry.classTypeName}, ${place}, Asististe`}
      accessible
      style={styles.row}
      testID="recent-class-row"
    >
      <ClassThumb classType={entry.classTypeName} />
      <View style={styles.texts}>
        <Text variant="titulo-lista">{when}</Text>
        <Text variant="compacto-600">{entry.classTypeName}</Text>
        <Text variant="secundario">{place}</Text>
        <StatePill style={styles.pill}>Asististe</StatePill>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Kit 05T: the link 12 pt under the list, as the column's other pieces.
  column: { gap: spacing.md },
  pill: { alignSelf: "flex-start", marginTop: spacing.xs },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  seeAll: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 44,
  },
  texts: { flex: 1, gap: 1, minWidth: 0 },
});
