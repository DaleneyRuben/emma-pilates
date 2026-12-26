import {
  EmphasisCard,
  LoadingState,
  QueryFailure,
  Screen,
  ScreenHeader,
  spacing,
  Text,
  useIsTablet,
  WideScreens,
} from "@pilates/mobile-core";
import type { OwnMonthEarningsDto } from "@pilates/api-contracts";
import { formatMoney } from "@pilates/api-contracts";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { bodyScroll, RowCard } from "../../ui/card-pieces";
import { FootColumn, FootColumnScrollView } from "../../ui/foot-column";
import { usePreviousScreenLabel } from "../../ui/previous-screen-label";
import { EarlierMonths, EarningRows } from "./earning-rows";
import {
  conceptLines,
  currentMonth,
  evaluationLines,
  monthTitle,
  periodLines,
  totalEyebrow,
  totalNote,
} from "./earnings-text";
import { useMonthEarnings } from "./use-month-earnings";

/** No month opens the current Bolivia month (Mis pagos' entry row). */
export type MonthEarningsParams = { month?: string };

type EarningsNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "PaidEvaluations", params: { month: string }): void;
    (screen: "PayStatement", params: { statementId: string }): void;
  };
  replace: (screen: "MonthEarnings", params: MonthEarningsParams) => void;
};

/** Each role's way the month is made up: periods, the Coordinator's concepts, the Nutritionist's evaluations. */
function MonthMakeUp({
  earnings,
  onOpen,
  onOpenPaid,
  opensPaid,
  prices,
}: {
  earnings: OwnMonthEarningsDto;
  onOpen: (statementId: string) => void;
  onOpenPaid: () => void;
  opensPaid: boolean;
  prices: ReturnType<typeof useMonthEarnings>["prices"];
}) {
  const { concepts, evaluations, periods } = earnings;
  if (concepts !== null) {
    return (
      <EarningRows
        label="Cómo se compone"
        lines={conceptLines(concepts, periods[0]?.statementId ?? null)}
        onOpen={onOpen}
      />
    );
  }
  return (
    <>
      {evaluations === null ? null : (
        <EarningRows
          label="Tus evaluaciones del mes"
          lines={evaluationLines(evaluations, prices, opensPaid)}
          onOpen={onOpen}
          onOpenPaid={onOpenPaid}
        />
      )}
      {periods.length === 0 ? null : (
        <EarningRows
          label="Tus pagos del mes"
          lines={periodLines(periods, evaluations !== null)}
          onOpen={onOpen}
        />
      )}
    </>
  );
}

// Follow-up 339a «Lo que ganaste por mes» (E-M10p, E-M10q, E-M10c, E-M10n),
// built from E-M06e: the month's total with what is paid and what is to
// collect, how it is made up, and on the current month the earlier months,
// each of which opens in its place (E-M10q returns to Mis pagos). On a tablet
// the whole screen, header included, stands in one 560 column (M10pT, M10pTH,
// M10pT2 and twins): `WideScreens` centres the header band's content at 560,
// and the body drops its side padding so the cards share that edge.
export function MonthEarningsScreen({
  route,
}: {
  route: { params?: MonthEarningsParams | undefined };
}) {
  const navigation = useNavigation<EarningsNavigation>();
  const backLabel = usePreviousScreenLabel();
  const tablet = useIsTablet();
  // Every tablet board (E-M10cT to E-M10qT) draws the branch, the phone's do not.
  const decoration = tablet ? "rama" : "none";
  const [today] = useState(() => currentMonth(new Date()));
  const month = route.params?.month ?? today;
  const earnings = useMonthEarnings(month, month === today);

  const header = (
    <ScreenHeader
      backLabel={backLabel}
      eyebrow="Lo que ganaste"
      onBack={() => navigation.goBack()}
      tabletWidth={560}
      title={monthTitle(month)}
    />
  );
  if (earnings.pending) {
    return (
      <WideScreens>
        <Screen decoration={decoration} style={styles.screen}>
          {header}
          <LoadingState label="Cargando lo que ganaste" />
        </Screen>
      </WideScreens>
    );
  }
  if (earnings.loaded === null) {
    return (
      <WideScreens>
        <Screen decoration={decoration} style={styles.screen}>
          {header}
          <QueryFailure label="No pudimos cargar lo que ganaste." onRetry={earnings.retry} />
        </Screen>
      </WideScreens>
    );
  }
  const loaded = earnings.loaded;
  const note = totalNote(loaded);
  const openStatement = (statementId: string) =>
    navigation.navigate("PayStatement", { statementId });
  return (
    <WideScreens>
      <Screen decoration={decoration} style={styles.screen}>
        <FootColumn style={styles.body}>
          {header}
          <FootColumnScrollView
            contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
            refreshControl={earnings.refreshControl}
            style={bodyScroll.scroll}
            testID="month-earnings"
          >
            <EmphasisCard eyebrow={totalEyebrow(loaded)} testID="month-earnings-total">
              <Text tone="onRose" variant="cifra-grande">
                {formatMoney(loaded.totalCentavos)}
              </Text>
              {note === null ? null : (
                <Text tone="onRose" variant="titulo-fila">
                  {note}
                </Text>
              )}
            </EmphasisCard>
            <MonthMakeUp
              earnings={loaded}
              onOpen={openStatement}
              onOpenPaid={() => navigation.navigate("PaidEvaluations", { month })}
              opensPaid={earnings.opensPaid}
              prices={earnings.prices}
            />
            {earnings.monthsFailed ? (
              <RowCard label="Meses anteriores">
                <QueryFailure
                  label="No pudimos cargar lo que ganaste."
                  onRetry={earnings.retry}
                  variant="inCard"
                />
              </RowCard>
            ) : earnings.months.length === 0 ? null : (
              <EarlierMonths
                months={earnings.months}
                onOpen={(earlier) =>
                  // E-M10c: the Coordinator's earlier month opens her liquidación (E-M06e).
                  earlier.statementId === null
                    ? navigation.replace("MonthEarnings", { month: earlier.month })
                    : openStatement(earlier.statementId)
                }
              />
            )}
          </FootColumnScrollView>
        </FootColumn>
      </Screen>
    </WideScreens>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, paddingHorizontal: 0, width: "100%" },
});
