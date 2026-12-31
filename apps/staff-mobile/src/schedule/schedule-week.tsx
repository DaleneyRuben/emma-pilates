import { OtherDateSheet, spacing, surfaces } from "@pilates/mobile-core";
import { type ComponentProps, useState } from "react";
import { StyleSheet, View } from "react-native";

import { BranchField } from "../ui/branch-field";
import { DayStrip, DayStripAction } from "../ui/day-strip";
import type { ScheduleDays } from "./use-schedule-days";

/**
 * Horario's Branch and days, the same on both sides (tester BUG10). «Otra»
 * ends the strip while there are days past it (V13-9), and shows the number
 * of the one chosen there.
 */
export function ScheduleWeek({
  branch,
  days,
}: {
  /** Null with one Branch: there is none to pick. */
  branch: Pick<
    ComponentProps<typeof BranchField>,
    "onSelect" | "options" | "selectedId" | "selectedName"
  > | null;
  days: ScheduleDays;
}) {
  const { daysAhead, later, selectedDate, setSelectedDate, strip, today } = days;
  const [choosingDate, setChoosingDate] = useState(false);
  const outlined = branch !== null;
  const pickedLater = later.includes(selectedDate);
  return (
    <View style={[styles.week, outlined && styles.weekCard]} testID="schedule-week">
      {branch === null ? null : (
        <View style={styles.branch}>
          <BranchField cardInset={spacing.md} {...branch} />
        </View>
      )}
      <DayStrip
        dates={strip}
        onSelect={setSelectedDate}
        outlined={outlined}
        selected={selectedDate}
        testIDPrefix="schedule-day"
        today={today}
        trailing={
          later.length === 0 ? undefined : (
            <DayStripAction
              accessibilityLabel={`Elegir otra fecha, hasta ${daysAhead} días`}
              label={pickedLater ? String(Number(selectedDate.slice(8, 10))) : "Otra"}
              onPress={() => setChoosingDate(true)}
              outlined={outlined}
              selected={pickedLater}
              testID="schedule-day-other"
            />
          )
        }
      />
      <OtherDateSheet
        columns={4}
        dates={later}
        onClose={() => setChoosingDate(false)}
        onSelect={(date) => {
          setSelectedDate(date);
          setChoosingDate(false);
        }}
        selected={selectedDate}
        testIDPrefix="schedule-other"
        visible={choosingDate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  branch: { justifyContent: "center", minHeight: 44 },
  // Redesign E-H01: with one Branch the day tiles stand on the ground.
  week: { gap: spacing.smLg },
  // Board E-H03 (`semanaCon`, audit E23): with a Branch to pick, the Branch
  // and the days share one closed card (344u).
  weekCard: {
    ...surfaces.outlined,
    gap: spacing.smd,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
});
