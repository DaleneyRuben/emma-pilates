import { formatMoney } from "@pilates/api-contracts";
import type { PayStatementDto } from "@pilates/api-contracts";
import {
  ClassList,
  ClassRow,
  illustrations,
  Screen,
  ScreenHeader,
  spacing,
  StateScreen,
  surfaces,
  Text,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { BackBar } from "../ui/back-bar";
import { bodyScroll, CardLabel, RowCard } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";
import {
  classKinds,
  groupSummary,
  groupTitle,
  type PayGroupKey,
  payGroups,
  staffLines,
} from "./pay-groups";
import { type DatedPayLine, linesByDay, type UndatedPayLine } from "./pay-line-days";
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
    <RowCard inset="fact">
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

// E-M12a (owner, round 4): only classes with their attendance saved, each
// with its amount.
function DatedRow({ line }: { line: DatedPayLine }) {
  return (
    <ClassRow
      detail={line.extra === null ? line.branch : `${line.branch} · ${line.extra}`}
      places={formatMoney(line.amountCentavos)}
      time={line.time}
      title={line.classType}
    />
  );
}

/**
 * What the screen lists. A statement with a nobody-attended class shows all
 * its classes together by day (E-M12a, «Clases de noviembre»); otherwise the
 * one concept with its summary (E-M07, E-M07b).
 */
function groupView(statement: PayStatementDto, key: PayGroupKey) {
  const names = payPeriodHeading(statement);
  const lines = staffLines(statement.lines);
  const merged = classKinds.has(key) && lines.some((line) => line.kind === "nobody_attended");
  if (merged) {
    return {
      eyebrow: undefined,
      title: names.classes,
      subtitle: undefined,
      lines: lines.filter((line) => classKinds.has(line.kind)),
    };
  }
  const group = payGroups(statement.lines).find((candidate) => candidate.key === key);
  return {
    eyebrow: names.heading,
    title: group === undefined ? undefined : groupTitle(group),
    subtitle: group === undefined ? undefined : groupSummary(group),
    lines: group?.lines ?? [],
  };
}

// E2 C (E-M07): one concept of a statement by day. The band carries the
// period, the concept and its summary; each day is a strip with its
// count and sum over its class rows (hour, type, Branch and amount).
export function PayGroupScreen({ route }: { route: { params: PayGroupParams } }) {
  const navigation = useNavigation();
  // Its own 560 pt column, except beside its statement (M07T), where it fills the panel.
  const inPanel = useInDetailPanel();
  const previous = usePreviousScreenLabel();
  const tablet = useIsTablet() && !inPanel;
  const pay = useOwnPay();
  const back = <BackBar back="Tu pago" onBack={() => navigation.goBack()} />;

  return (
    <StatementGate header={back} pay={pay} statementId={route.params.statementId}>
      {(statement) => {
        const view = groupView(statement, route.params.group);
        const { days, undated } = linesByDay(view.lines);
        return (
          <Screen style={styles.screen}>
            <FootColumn style={styles.body} testID="pay-group">
              {/* Decision 1.4 (E-M07): «‹ Pago de octubre», the statement it returns to. */}
              <ScreenHeader
                eyebrow={view.eyebrow}
                backLabel={previous === undefined ? undefined : payPeriodHeading(statement).label}
                onBack={() => navigation.goBack()}
                subtitle={view.subtitle}
                tabletWidth={tablet ? 560 : undefined}
                title={view.title}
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
                {view.lines.length === 0 ? (
                  <StateScreen
                    icon="money"
                    illustration={illustrations.empty}
                    layout="inList"
                    title="No hay clases en este pago."
                  />
                ) : null}
                {days.map((day) => (
                  <View key={day.title}>
                    <View style={styles.dayStrip} testID="pay-day-strip">
                      <CardLabel end={`${day.lines.length} · ${formatMoney(day.centavos)}`} title>
                        {day.title}
                      </CardLabel>
                    </View>
                    <ClassList testID="pay-day">
                      {day.lines.map((line, index) => (
                        <DatedRow key={index} line={line} />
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
  // E-M07: the day over its classes.
  dayStrip: { ...surfaces.card, paddingVertical: spacing.md },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 60,
    paddingVertical: spacing.md,
  },
  rowBody: { flex: 1, gap: 2 },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, paddingHorizontal: 0, width: "100%" },
});
