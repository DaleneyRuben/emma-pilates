import { SmallButton, spacing, surfaces } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { CardLabel } from "../ui/card-pieces";
import { DayStrip } from "../ui/day-strip";

/**
 * Decision 2.2 (E-N01, N04, N13): the trainer's week card, «Esta semana ·
 * evaluaciones» with «Hoy», each day's count from her agenda.
 */
export function AgendaWeek({
  counts,
  dates,
  onSelect,
  selected,
  today,
}: {
  counts: Readonly<Record<string, number>>;
  dates: readonly string[];
  onSelect: (date: string) => void;
  selected: string;
  today: string;
}) {
  return (
    <View style={styles.week} testID="agenda-week-card">
      <View style={styles.weekTitle}>
        <View style={styles.weekLabel}>
          <CardLabel title>Esta semana · evaluaciones</CardLabel>
        </View>
        <SmallButton label="Hoy" onPress={() => onSelect(today)} testID="agenda-week-today" />
      </View>
      <DayStrip
        counts={counts}
        dates={dates}
        onSelect={onSelect}
        outlined
        selected={selected}
        testIDPrefix="agenda-week"
        today={today}
        unit={["evaluación", "evaluaciones"]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The week is a closed card, its label inside (board N01, as I01; 344u).
  week: {
    ...surfaces.outlined,
    gap: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.mdLg,
  },
  weekTitle: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingLeft: spacing.xs,
  },
  weekLabel: { flex: 1 },
});
