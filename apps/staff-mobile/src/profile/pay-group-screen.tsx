import { formatMoney } from "@pilates/api-contracts";
import {
  ClassList,
  ClassRow,
  Screen,
  ScreenHeader,
  spacing,
  surfaces,
  Text,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { BackBar } from "../ui/back-bar";
import { bodyScroll, CardLabel, RowCard } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";
import { groupSummary, type PayGroupKey, payGroups } from "./pay-groups";
import { linesByDay, type UndatedPayLine } from "./pay-line-days";
import { payPeriodHeading } from "./pay-period-heading";
import { StatementGate } from "./statement-gate";
import { useOwnPay } from "./use-own-pay";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";
import { FootColumn, FootColumnScrollView } from "../ui/foot-column";

export type PayGroupParams = { statementId: string; group: PayGroupKey };

// «54 × Bs 25» for a row that stands for several identical lines.
function undatedNote(line: UndatedPayLine): string | null {
  const times = line.count > 1 ? `${line.count} × ${formatMoney(line.unitCentavos)}` : null;
  return [line.note, times].filter((part) => part !== null).join(" · ") || null;
}

function UndatedRows({ lines }: { lines: UndatedPayLine[] }) {
  return (
    <RowCard>
      {lines.map((line, index) => (
        // Lines have no identity of their own; their order is the statement's.
        <View key={index} style={styles.row}>
          <View style={styles.rowBody}>
            <Text variant="titulo-fila">{line.title}</Text>
            {undatedNote(line) === null ? null : (
              <Text variant="secundario">{undatedNote(line)}</Text>
            )}
          </View>
          {/* Board E-M07: a line's amount at the row end in `titulo-fila`. */}
          <Text variant="titulo-fila">{formatMoney(line.amountCentavos)}</Text>
        </View>
      ))}
    </RowCard>
  );
}

// E2 C (E-M07): one concept of a statement by day. The band carries the
// period, the concept and its summary; each day is a white strip with its
// count and sum over its class rows (hour, type, Branch and amount).
export function PayGroupScreen({ route }: { route: { params: PayGroupParams } }) {
  const navigation = useNavigation();
  // Audit E7 (rule 1): «‹ Mis pagos» or «‹ Liquidación», the screen under it.
  const backLabel = usePreviousScreenLabel();
  // Its own 560 pt column, except beside its statement (M07T), where it fills the panel.
  const inPanel = useInDetailPanel();
  const tablet = useIsTablet() && !inPanel;
  const pay = useOwnPay();
  const back = <BackBar back="Liquidación" onBack={() => navigation.goBack()} />;

  return (
    <StatementGate header={back} pay={pay} statementId={route.params.statementId}>
      {(statement) => {
        const group = payGroups(statement.lines).find(
          (candidate) => candidate.key === route.params.group,
        );
        const { days, undated } = linesByDay(group?.lines ?? []);
        return (
          <Screen style={styles.screen}>
            <FootColumn style={styles.body} testID="pay-group">
              <ScreenHeader
                eyebrow={payPeriodHeading(statement).heading}
                backLabel={backLabel}
                onBack={() => navigation.goBack()}
                subtitle={group === undefined ? undefined : groupSummary(group)}
                title={group?.label ?? "Sin líneas"}
              />
              <FootColumnScrollView
                contentContainerStyle={[
                  bodyScroll.content,
                  styles.content,
                  tablet && styles.tablet,
                ]}
                refreshControl={pay.refreshControl}
                style={bodyScroll.scroll}
              >
                {days.map((day) => (
                  <View key={day.title} style={styles.day}>
                    <View style={styles.dayStrip}>
                      <CardLabel end={`${day.lines.length} · ${formatMoney(day.centavos)}`}>
                        {day.title}
                      </CardLabel>
                    </View>
                    <ClassList testID="pay-day">
                      {day.lines.map((line, index) => (
                        <ClassRow
                          detail={
                            line.extra === null ? line.branch : `${line.branch} · ${line.extra}`
                          }
                          key={index}
                          places={formatMoney(line.amountCentavos)}
                          time={line.time}
                          title={line.classType}
                        />
                      ))}
                    </ClassList>
                  </View>
                ))}
                {undated.length === 0 ? null : <UndatedRows lines={undated} />}
              </FootColumnScrollView>
            </FootColumn>
          </Screen>
        );
      }}
    </StatementGate>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  content: { gap: spacing.sm },
  day: { gap: spacing.sm },
  // E-M07: the day's heading is a white strip of its own.
  dayStrip: { ...surfaces.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 60,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowBody: { flex: 1, gap: 2 },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
});
