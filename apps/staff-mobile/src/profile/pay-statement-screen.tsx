import { formatMoney } from "@pilates/api-contracts";
import {
  DetailPanel,
  EmphasisCard,
  ListDetail,
  Screen,
  ScreenHeader,
  spacing,
  Text,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";
import { PayGroupRows } from "./pay-group-rows";
import { PayGroupScreen } from "./pay-group-screen";
import type { PayGroupKey } from "./pay-groups";
import { payGroups } from "./pay-groups";
import { statementStatus, totalStateLine } from "./pay-ledger";
import { payPeriodHeading } from "./pay-period-heading";
import { PaymentStrip } from "./pay-statement-card";
import { AttendanceNoticeRow } from "./attendance-notice-row";
import { attendanceNotice } from "./pay-attendance-notice";
import { StatementGate } from "./statement-gate";
import { useReceiptViewer } from "./receipt-viewer";
import { useOwnPay } from "./use-own-pay";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";
import { FootColumn, FootColumnScrollView } from "../ui/foot-column";

type StatementNavigation = {
  goBack: () => void;
  navigate: (
    ...args:
      ["AgendaTab"] | ["PayGroup" | "PayStatement", { statementId: string; group: PayGroupKey }]
  ) => void;
};

export type PayStatementParams = { statementId: string; group?: PayGroupKey };

// Finding 111 and E2 B: one statement, opened from «Historial». The total and
// its state lead in Palo de rosa; each concept is a row that opens by day.
export function PayStatementScreen({ route }: { route: { params: PayStatementParams } }) {
  const navigation = useNavigation<StatementNavigation>();
  // Audit E7 (rule 1): «‹ Mis pagos» or «‹ Liquidación», the screen under it.
  const backLabel = usePreviousScreenLabel();
  // Its own 560 pt column, except beside Mis pagos (M06T), where it fills the panel.
  const inPanel = useInDetailPanel();
  const tablet = useIsTablet();
  // E-M07T: pushed on a tablet, the statement is the list and its concept by
  // day the panel beside it.
  const split = tablet && !inPanel;
  const [picked, setPicked] = useState<PayGroupKey | null>(route.params.group ?? null);
  const pay = useOwnPay();
  const receipts = useReceiptViewer();

  const header = <BackBar back="Mis pagos" onBack={() => navigation.goBack()} />;
  return (
    <StatementGate header={header} pay={pay} statementId={route.params.statementId}>
      {(statement, payments) => {
        const { heading } = payPeriodHeading(statement);
        const status = statementStatus(statement, payments);
        const groups = payGroups(statement.lines);
        // The waiting classes open in the agenda, not by day (E-M12 → E-I14).
        const byDay = groups.filter((group) => group.key !== "attendance_pending");
        const chosen = byDay.find((group) => group.key === picked)?.key ?? byDay[0]?.key ?? null;
        const notice = attendanceNotice(statement);
        const open = (group: PayGroupKey) => {
          if (group === "attendance_pending") navigation.navigate("AgendaTab");
          else if (split) setPicked(group);
          // Beside Mis pagos the concept opens on the statement split of its own.
          else if (tablet)
            navigation.navigate("PayStatement", { statementId: statement.id, group });
          else navigation.navigate("PayGroup", { statementId: statement.id, group });
        };
        const body = (
          <FootColumn style={styles.body} testID="pay-statement">
            {/* E-M06 (decision 1.4): the period is the title under its «Tu pago» capsule. */}
            <ScreenHeader
              eyebrow="Tu pago"
              backLabel={backLabel}
              onBack={() => navigation.goBack()}
              title={heading}
            />
            <FootColumnScrollView
              contentContainerStyle={[
                bodyScroll.content,
                split && chosen === null && styles.tablet,
              ]}
              refreshControl={pay.refreshControl}
              style={bodyScroll.scroll}
            >
              <EmphasisCard eyebrow="Total" testID="pay-statement-total">
                <Text tone="onDark" variant="cifra-grande">
                  {formatMoney(statement.totalCentavos)}
                </Text>
                <Text tone="onDark" variant="titulo-fila">
                  {totalStateLine(statement, status)}
                </Text>
              </EmphasisCard>
              {/* E-M01T beside Mis pagos says what waits; alone (E-M12) the reminder. */}
              {notice === null ? null : <AttendanceNoticeRow notice={notice} reminder={!inPanel} />}
              <PaymentStrip onReceipt={receipts.show} status={status} />
              {receipts.error}
              <PayGroupRows groups={groups} onOpen={open} selectedKey={split ? chosen : null} />
            </FootColumnScrollView>
          </FootColumn>
        );
        return (
          <Screen style={styles.screen}>
            {split && chosen !== null ? (
              <ListDetail
                detail={
                  <DetailPanel onClose={() => setPicked(null)}>
                    <PayGroupScreen
                      key={chosen}
                      route={{ params: { statementId: statement.id, group: chosen } }}
                    />
                  </DetailPanel>
                }
                list={body}
                testID="pay-statement-split"
              />
            ) : (
              body
            )}
            {receipts.viewer}
          </Screen>
        );
      }}
    </StatementGate>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
});
