import {
  DetailPanel,
  FootScrollView,
  IconRowGroup,
  illustrations,
  joinedCard,
  ListDetail,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
  useListDetail,
  useMobileIdentity,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { BackBar } from "../ui/back-bar";
import { RootHeader } from "../ui/root-header";
import { useIsStackRoot } from "../ui/use-is-stack-root";
import { useIsTablet } from "../ui/use-is-tablet";
import { OtherPayments } from "./other-payments";
import { PayHistory } from "./pay-history";
import type { PaidPeriod } from "./pay-history-entries";
import { PayStatementScreen } from "./pay-statement-screen";
import { useSamePeriodStatement } from "./use-same-period-statement";
import { otherPayments, paySummary, statementStatus } from "./pay-ledger";
import { periodKind } from "./pay-period-heading";
import { PaySummaryCard } from "./pay-summary-card";
import { PayoutQrRow } from "./payout-qr/payout-qr-row";
import { HeldPeriodNotice } from "./held-period-notice";
import { ProfileRow } from "./profile-row";
import { UnpaidWorkLinks } from "./unpaid-work-link";
import { latestUnpaidWork } from "./pay-unpaid-work";
import { useOwnPay } from "./use-own-pay";

type PayNavigation = {
  goBack: () => void;
  navigate: (
    ...args:
      | ["AgendaTab"]
      | ["PayoutQr"]
      | ["MonthEarnings"]
      | ["PayStatement", { statementId: string }]
      | ["PaidEvaluations", PaidPeriod]
  ) => void;
};

// Finding 111, proposal B: what matters now on top, then «Historial» with one
// row per statement, then any payment that has no statement. E8 (ADR-0111):
// a tab for the Trainer, the Coordinator and the Nutritionist, with «Mi QR de
// cobro» last; the Assistant opens it from Perfil, where her QR already is.
export function StaffPayScreen() {
  const navigation = useNavigation<PayNavigation>();
  const tablet = useIsTablet();
  const pay = useOwnPay();
  // Audit E1 (decision 7, M01T/M06T): on a tablet the chosen statement stands beside Mis pagos.
  const panel = useListDetail((pay.loaded?.statements ?? []).map((statement) => statement.id));
  // E-M01T: only a Trainer's running month opens beside the list by itself.
  // Every other board (E-M01pT to E-M01rT, E-M01dT) keeps one 560 column with
  // the card, its aviso and «Guardar asistencia» until she taps a statement.
  const [tapped, setTapped] = useState(false);
  const [latest] = pay.loaded?.statements ?? [];
  const role = useMobileIdentity().session?.role;
  const summary =
    pay.loaded === null ? null : paySummary(pay.loaded.statements, pay.loaded.payments);
  const running =
    role === "trainer" &&
    latest !== undefined &&
    periodKind(latest) === "month" &&
    statementStatus(latest, pay.loaded?.payments ?? []).kind === "open" &&
    // What is owed, or an earlier month a missing attendance holds, keeps its card.
    summary?.statementId === latest.id;
  const split = tablet && panel.chosenId !== null && (running || tapped);
  // Tester iPad R-2b: a statement recreated under a new id keeps its row filled.
  const shownId =
    useSamePeriodStatement(pay.loaded?.statements, panel.chosenId)?.id ?? panel.chosenId;
  const tab = useIsStackRoot();
  // Only the Trainer and the Nutritionist have an agenda to go back to.
  const agenda = role === "trainer" || role === "nutritionist";

  // 10A: over its one column the title keeps its edges; over the list beside a statement, the list's.
  const headerWidth = split ? undefined : 560;
  const header = tab ? (
    <RootHeader tabletWidth={headerWidth} title="Mis pagos" />
  ) : (
    <BackBar onBack={() => navigation.goBack()} tabletWidth={headerWidth} title="Mis pagos" />
  );
  // «Mis pagos» ends in one list: her months and her QR share the lines of
  // the block over them (E-M01, 344u).
  const qrRow = (joined: boolean) =>
    tab ? (
      <IconRowGroup style={joined && joinedCard()} testID="pay-qr-group">
        <PayoutQrRow label="Mi QR de cobro" onPress={() => navigation.navigate("PayoutQr")} />
      </IconRowGroup>
    ) : null;
  // Follow-up 339a (E-M01p, E-M02p, E-M03p): over her QR.
  // «The Assistant gets the same entry» (339a), though she opens Mis pagos from Perfil.
  const monthsRow = (
    <IconRowGroup style={joinedCard()} testID="pay-months-group">
      <ProfileRow
        icon="bars"
        label="Lo que ganaste por mes"
        onPress={() => navigation.navigate("MonthEarnings")}
        testID="pay-month-earnings"
      />
    </IconRowGroup>
  );
  if (pay.pending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <View style={[styles.fill, tablet && styles.tablet]}>
          <LoadingState label="Cargando tus pagos" />
        </View>
      </Screen>
    );
  }
  if (pay.loaded === null) {
    return (
      <Screen style={styles.screen}>
        {header}
        <View style={[styles.fill, tablet && styles.tablet]}>
          <QueryFailure label="No pudimos cargar tus pagos." onRetry={pay.retry} />
        </View>
      </Screen>
    );
  }

  const { statements, payments } = pay.loaded;
  if (statements.length === 0 && payments.length === 0) {
    return (
      <Screen style={styles.screen}>
        {header}
        <FootScrollView
          contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
          style={bodyScroll.scroll}
        >
          <StateScreen
            figureSize={112}
            icon="card"
            illustration={illustrations.side}
            layout="card"
            primaryAction={
              agenda
                ? { label: "Ver mi agenda", onPress: () => navigation.navigate("AgendaTab") }
                : undefined
            }
            title="Todavía no tienes pagos"
          />
          {/* E-M04: with «Ver mi agenda» over it the block has its own line. */}
          {qrRow(!agenda)}
        </FootScrollView>
      </Screen>
    );
  }
  const others = otherPayments(statements, payments);
  const unpaid = latestUnpaidWork(statements, role);
  const list = (
    <FootScrollView
      contentContainerStyle={[bodyScroll.content, tablet && !split && styles.tablet]}
      refreshControl={pay.refreshControl}
      style={bodyScroll.scroll}
    >
      {/* E-M01T: beside the statement the panel shows the total; the list holds no summary. */}
      {summary === null || split ? null : <PaySummaryCard summary={summary} />}
      {/* AFT-027 (E-M01q, option A): the aviso and the outlined way to save it. */}
      {summary?.blocked === undefined || split ? null : (
        <HeldPeriodNotice
          onSave={() => navigation.navigate("AgendaTab")}
          text={summary.blocked.text}
        />
      )}
      {/* E-M01, E-M01f: under the card; beside the statement (M01T) the panel carries it. */}
      {split || summary?.blocked !== undefined ? null : (
        <UnpaidWorkLinks lines={unpaid} onPress={() => navigation.navigate("AgendaTab")} />
      )}
      {statements.length === 0 ? null : (
        <PayHistory
          onOpen={(statementId) => {
            if (tablet) {
              setTapped(true);
              panel.choose(statementId);
            } else navigation.navigate("PayStatement", { statementId });
          }}
          onOpenWeek={(week) => navigation.navigate("PaidEvaluations", { week })}
          payments={payments}
          selectedId={split ? shownId : null}
          statements={statements}
          summaryId={split ? shownId : (summary?.statementId ?? null)}
        />
      )}
      {others.length === 0 ? null : (
        <OtherPayments
          payments={others}
          title={statements.length === 0 ? "Pagos" : "Otros pagos"}
        />
      )}
      {monthsRow}
      {qrRow(true)}
    </FootScrollView>
  );
  if (split && panel.chosenId !== null) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel
              onClose={() => {
                setTapped(false);
                panel.close();
              }}
            >
              <PayStatementScreen
                key={panel.chosenId}
                route={{ params: { statementId: panel.chosenId } }}
              />
            </DetailPanel>
          }
          list={
            <>
              {header}
              {list}
            </>
          }
        />
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      {list}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  // The column takes its 560 whole, as the title over it (10A, tester 5-25).
  tablet: { alignSelf: "center", maxWidth: 560, paddingHorizontal: 0, width: "100%" },
});
