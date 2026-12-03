import { type ClassHistoryEntryDto, formatListDate } from "@pilates/api-contracts";
import type { ReactElement } from "react";
import { type RefreshControlProps, ScrollView, StyleSheet, View } from "react-native";

import { boliviaCivilDate, formatSessionDate, formatStartTime } from "../time/session-format";
import { ClassThumb } from "../ui/redesign-pieces";
import { TabletGrid, useWideScreen } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { colors, spacing, surfaces } from "../ui/tokens";
import {
  classCountLabel,
  groupClassHistoryByMonth,
  summarizeClassHistory,
} from "./class-history-groups";

type ClassHistoryListProps = {
  /** Newest first, as the API lists them. */
  entries: ClassHistoryEntryDto[];
  /** «Has asistido a» on the Client's own history (07), «Ha asistido a» on S22. */
  lead: string;
  /** The pull-to-refresh control of the screen that owns the list (UX-004). */
  refreshControl?: ReactElement<RefreshControlProps>;
};

function HistoryRow({
  card = false,
  entry,
  last,
}: {
  /** 07T: a tablet draws each class as its own card. */
  card?: boolean;
  entry: ClassHistoryEntryDto;
  last: boolean;
}) {
  // Audit CD-02 (C05d, 07T, E-R10): «mié 25 nov · 09:00», the class, «trainer · branch».
  const when = `${formatListDate(boliviaCivilDate(new Date(entry.startsAt)))} · ${formatStartTime(entry.startsAt)}`;
  const detail = `${entry.trainerName} · ${entry.branchName}`;
  return (
    <View
      accessibilityLabel={`${formatSessionDate(entry.startsAt)}, ${entry.classTypeName}, ${detail}`}
      accessible
      style={[styles.row, card ? styles.card : !last && styles.ruled]}
      testID="class-history-row"
    >
      <ClassThumb classType={entry.classTypeName} />
      <View style={styles.body}>
        <Text variant="titulo-lista">{when}</Text>
        <Text variant="compacto-600">{entry.classTypeName}</Text>
        <Text variant="secundario">{detail}</Text>
      </View>
    </View>
  );
}

/**
 * The attended classes of 07 and S22 (Rosa Emma C05d): the «N clases desde
 * <mes>» summary as the 600 hero, then one white card per month with its
 * header strip and the classes divided by hairlines.
 */
export function ClassHistoryList({ entries, lead, refreshControl }: ClassHistoryListProps) {
  // 07T: on a tablet page each month is its header strip over its classes,
  // two cards to a row, 12 pt apart.
  const wide = useWideScreen();
  return (
    <ScrollView contentContainerStyle={styles.content} refreshControl={refreshControl}>
      <View style={styles.summary} testID="class-history-summary">
        <Text tone="onDark" variant="cuerpo">
          {lead}
        </Text>
        <Text tone="onDark" variant="titulo-bloque">
          {summarizeClassHistory(entries)}
        </Text>
      </View>
      {groupClassHistoryByMonth(entries).map((group) => {
        const header = (
          <View style={[styles.groupHeader, wide && styles.wideHeader]}>
            <Text variant="etiqueta">{group.heading}</Text>
            <Text variant="pastilla">{classCountLabel(group.entries.length)}</Text>
          </View>
        );
        if (wide) {
          return (
            <View key={group.heading} style={styles.wideGroup} testID="class-history-month">
              {header}
              <TabletGrid gap={spacing.md} testID="class-history-grid">
                {group.entries.map((entry) => (
                  <HistoryRow card entry={entry} key={entry.bookingId} last />
                ))}
              </TabletGrid>
            </View>
          );
        }
        return (
          <View key={group.heading} style={styles.group}>
            {header}
            {group.entries.map((entry, index) => (
              <HistoryRow
                entry={entry}
                key={entry.bookingId}
                last={index === group.entries.length - 1}
              />
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

// The frames' own step where the spacing scale has none: 1 inside a row.
const styles = StyleSheet.create({
  body: { flex: 1, gap: 1, minWidth: 0 },
  // 07T: a class card is padded 12 all round.
  card: { ...surfaces.card, flex: 1, paddingVertical: spacing.md },
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  group: { ...surfaces.card, overflow: "hidden" },
  groupHeader: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.mdLg,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  ruled: { borderBottomColor: colors.hairline, borderBottomWidth: 1 },
  summary: { ...surfaces.emphasis, gap: spacing.xs, padding: spacing.xl },
  wideGroup: { gap: spacing.smLg },
  // The month's strip stands as its own card above the class cards.
  wideHeader: { ...surfaces.card, backgroundColor: colors.surfaceSubtle },
});
