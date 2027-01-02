import { type ClassHistoryEntryDto, formatDateTime } from "@pilates/api-contracts";
import type { ReactElement } from "react";
import { type RefreshControlProps, StyleSheet, View } from "react-native";

import { formatSessionDate, formatStartTime } from "../time/session-format";
import { CardDrawing, useCardWords } from "../ui/card-drawing";
import { FootScrollView } from "../ui/foot-scroll";
import { ClassThumb } from "../ui/redesign-pieces";
import { illustrations } from "../ui/illustrations";
import { SectionTitle } from "../ui/section-title";
import { TabletGrid, useWideScreen } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { brand, spacing, surfaces } from "../ui/tokens";
import { absentLabel, AbsentPill } from "./absent-pill";
import { RowLines } from "../ui/row-lines";
import {
  groupClassHistoryByMonth,
  isAbsence,
  monthCountLabel,
  summarizeClassHistory,
} from "./class-history-groups";

type ClassHistoryListProps = {
  /** Off, a tablet draws the phone's list stretched, as the staff app does (E-R10T). */
  monthCards?: boolean;
  /** Newest first, as the API lists them. */
  entries: ClassHistoryEntryDto[];
  /** «Has asistido a» on the Client's own history (07), «Ha asistido a» on S22. */
  lead: string;
  /** The staff read a Client's history: «su plan», «No asistió». */
  toStaff?: boolean;
  /** The pull-to-refresh control of the screen that owns the list (UX-004). */
  refreshControl?: ReactElement<RefreshControlProps>;
};

function HistoryRow({
  card = false,
  entry,
  toStaff,
}: {
  /** 07T: a tablet draws each class as its own card. */
  card?: boolean;
  entry: ClassHistoryEntryDto;
  toStaff: boolean;
}) {
  // Audit CD-02 (C05d, 07T, E-R10): «mié 25 nov · 09:00», the class, «trainer · branch».
  const when = formatDateTime(entry.startsAt);
  const detail = `${entry.trainerName} · ${entry.branchName}`;
  // Item 11: a no-show keeps its place, its disc muted and «No asististe» on the right.
  const absent = isAbsence(entry);
  return (
    <View
      accessibilityLabel={`${formatSessionDate(entry.startsAt)}, ${formatStartTime(entry.startsAt)}, ${entry.classTypeName}, ${detail}${absent ? `, ${absentLabel(toStaff)}` : ""}`}
      accessible
      style={[styles.row, card && styles.card]}
      testID="class-history-row"
    >
      <ClassThumb classType={entry.classTypeName} muted={absent} />
      <View style={styles.body}>
        <Text variant="titulo-seccion">{when}</Text>
        <Text variant="compacto-600">{entry.classTypeName}</Text>
        <Text variant="secundario">{detail}</Text>
      </View>
      {absent ? <AbsentPill toStaff={toStaff} /> : null}
    </View>
  );
}

/**
 * The attended classes of 07 and S22 (Rosa Emma C05d): the «N clases desde
 * <mes>» summary as the 600 hero, then each month's title above its
 * classes, a soft line between them.
 */
export function ClassHistoryList({
  entries,
  lead,
  monthCards = true,
  refreshControl,
  toStaff = false,
}: ClassHistoryListProps) {
  // 07T: on a tablet page each month is its header strip over its classes,
  // two cards to a row, 12 pt apart.
  const wide = useWideScreen();
  const { card, onCard, onText, onWords, words } = useCardWords();
  return (
    <FootScrollView contentContainerStyle={styles.content} refreshControl={refreshControl}>
      {/* Audit CD-04 (C05d, 07T, E-R10): the white cobra beside the words, where it fits (rule R06). */}
      <View
        onLayout={onCard}
        style={[styles.summary, wide && styles.wideSummary]}
        testID="class-history-summary"
      >
        <CardDrawing
          card={card}
          foot={spacing.smLg}
          source={illustrations.cobraWhite}
          testID="class-history-figure"
          top={spacing.smLg}
          words={words}
        />
        <View onLayout={onWords} style={styles.summaryWords} testID="class-history-words">
          <Text onTextLayout={onText("lead")} tone="onRose" variant="compacto">
            {lead}
          </Text>
          <Text
            onTextLayout={onText("count")}
            style={wide ? styles.wideCount : styles.count}
            tone="onRose"
            variant="titulo-seccion"
          >
            {summarizeClassHistory(entries)}
          </Text>
        </View>
      </View>
      {entries.some(isAbsence) ? (
        <Text style={styles.absenceNote} variant="secundario">
          {`Las faltas también descuentan una clase de ${toStaff ? "su" : "tu"} plan.`}
        </Text>
      ) : null}
      {groupClassHistoryByMonth(entries).map((group) => {
        const count = monthCountLabel(group.entries);
        if (wide && monthCards) {
          return (
            <View key={group.heading} style={styles.wideGroup} testID="class-history-month">
              <View style={styles.wideHeader}>
                <Text variant="titulo-seccion">{group.heading}</Text>
                <Text variant="pastilla">{count}</Text>
              </View>
              <TabletGrid gap={spacing.md} testID="class-history-grid">
                {group.entries.map((entry) => (
                  <HistoryRow card entry={entry} key={entry.bookingId} toStaff={toStaff} />
                ))}
              </TabletGrid>
            </View>
          );
        }
        // Audit CD-03 (C05d, E-R10): the month's title over its classes.
        return (
          <View key={group.heading}>
            <SectionTitle right={count}>{group.heading}</SectionTitle>
            <View style={styles.group} testID="class-history-card">
              <RowLines inset={48 + spacing.smLg} testID="class-history-line">
                {group.entries.map((entry) => (
                  <HistoryRow entry={entry} key={entry.bookingId} toStaff={toStaff} />
                ))}
              </RowLines>
            </View>
          </View>
        );
      })}
    </FootScrollView>
  );
}

// The frames' own step where the spacing scale has none: 1 inside a row.
const styles = StyleSheet.create({
  // Item 11 (A-etiqueta): 13 pt, centred under the hero, 8 pt in from the sides.
  absenceNote: { paddingHorizontal: spacing.sm, textAlign: "center" },
  body: { flex: 1, gap: 1, minWidth: 0 },
  // 07T: a class card is padded 12 all round.
  // 344q: a card in the tablet grid is closed, like the plan card.
  card: { ...surfaces.outlined, flex: 1, padding: spacing.md },
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  group: { ...surfaces.card, overflow: "hidden" },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.smLg,
  },
  // C05d, 07T: the count wraps before the drawing.
  count: { maxWidth: 210 },
  wideCount: { maxWidth: 420 },
  summary: {
    ...surfaces.emphasis,
    justifyContent: "center",
    minHeight: 92,
    overflow: "hidden",
    paddingBottom: spacing.xlSm,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lgXl,
  },
  summaryWords: { gap: spacing.xs },
  wideGroup: { gap: spacing.md },
  // 07T: the month's title and count over the class cards (audit CD-21).
  wideHeader: {
    ...surfaces.card,
    alignItems: "center",
    backgroundColor: brand.crema,
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.mdLg,
  },
  wideSummary: { paddingHorizontal: spacing.xl },
});
