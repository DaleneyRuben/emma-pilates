import { staffRoleLabel, type SessionAvailabilityDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  classFigureWhite,
  FootScrollView,
  formatTimeRange,
  Screen,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { CapacitySummary } from "../assistant/capacity-summary";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { PersonRow } from "../ui/person-row";
import { PlainRow } from "../ui/plain-rows";
import { dayHeading, minutesLabel, startTime } from "../ui/session-time";

/**
 * Board H01T (decision 7): the class chosen in Horario, beside the list on a
 * tablet. Read-only like the list: how full it is, then who gives it, where
 * and when. A phone keeps Horario's rows closed (they open nothing there).
 */
export function ScheduleClassPanel({ session }: { session: SessionAvailabilityDto }) {
  const day = boliviaCivilDate(new Date(session.startsAt));
  return (
    <Screen style={styles.screen} testID="schedule-class-panel">
      <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        <CapacitySummary
          availableSeats={session.availableSeats}
          capacity={session.capacity}
          // Audit SF-08 (E-H01T): the class's white drawing on the card.
          figure={classFigureWhite(session.classTypeName)}
          full={session.availableSeats === 0}
          title={session.classTypeName}
          waitlistCount={session.waitlistCount}
          when={`${dayHeading(day)} · ${startTime(session.startsAt, session.endsAt)}`}
        />
        <RowCard>
          <PersonRow
            name={session.trainerName}
            trailing={<Text variant="compacto">{staffRoleLabel("trainer", undefined)}</Text>}
          />
          <PlainRow icon="pin" label={`Sucursal ${session.branchName}`} />
          <PlainRow
            icon="clock"
            label={formatTimeRange(session.startsAt, session.endsAt)}
            value={minutesLabel(session.startsAt, session.endsAt)}
          />
        </RowCard>
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
});
