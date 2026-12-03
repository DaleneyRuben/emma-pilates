import { formatMoney } from "@pilates/api-contracts";
import {
  EmphasisCard,
  Screen,
  ScreenHeader,
  spacing,
  Text,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { ScrollView, StyleSheet, View } from "react-native";

import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";
import { PayGroupRows } from "./pay-group-rows";
import type { PayGroupKey } from "./pay-groups";
import { payGroups } from "./pay-groups";
import { statementStatus, totalStateLine } from "./pay-ledger";
import { payPeriodHeading } from "./pay-period-heading";
import { PaymentStrip } from "./pay-statement-card";
import { StatementGate } from "./statement-gate";
import { useReceiptViewer } from "./receipt-viewer";
import { useOwnPay } from "./use-own-pay";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";

type StatementNavigation = {
  goBack: () => void;
  navigate: (screen: "PayGroup", params: { statementId: string; group: PayGroupKey }) => void;
};

// Finding 111 and E2 B: one statement, opened from «Historial». The total and
// its state lead in Palo de rosa; each concept is a row that opens by day.
export function PayStatementScreen({ route }: { route: { params: { statementId: string } } }) {
  const navigation = useNavigation<StatementNavigation>();
  // Audit E7 (rule 1): «‹ Mis pagos» or «‹ Liquidación», the screen under it.
  const backLabel = usePreviousScreenLabel();
  // Its own 560 pt column, except beside Mis pagos (M06T), where it fills the panel.
  const inPanel = useInDetailPanel();
  const tablet = useIsTablet() && !inPanel;
  const pay = useOwnPay();
  const receipts = useReceiptViewer();

  const header = <BackBar back="Mis pagos" onBack={() => navigation.goBack()} />;
  return (
    <StatementGate header={header} pay={pay} statementId={route.params.statementId}>
      {(statement, payments) => {
        const { heading } = payPeriodHeading(statement);
        const status = statementStatus(statement, payments);
        return (
          <Screen style={styles.screen}>
            {/* E-M06: the period is the band's title under its «Liquidación» capsule. */}
            <View style={styles.body} testID="pay-statement">
              <ScreenHeader
                eyebrow={status.kind === "open" ? "Periodo en curso" : "Liquidación"}
                backLabel={backLabel}
                onBack={() => navigation.goBack()}
                title={heading}
              />
              <ScrollView
                contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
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
                <PaymentStrip onReceipt={receipts.show} status={status} />
                {receipts.error}
                <PayGroupRows
                  groups={payGroups(statement.lines)}
                  onOpen={(group) =>
                    navigation.navigate("PayGroup", { statementId: statement.id, group })
                  }
                />
              </ScrollView>
            </View>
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
