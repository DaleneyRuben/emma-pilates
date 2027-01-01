import {
  EmphasisCard,
  illustrations,
  LoadingState,
  QueryFailure,
  Screen,
  ScreenHeader,
  spacing,
  StateScreen,
  Text,
  useIsTablet,
  WideScreens,
} from "@pilates/mobile-core";
import { formatMoney } from "@pilates/api-contracts";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { FootColumn, FootColumnScrollView } from "../ui/foot-column";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";
import { evaluationCount, monthTitle } from "./earnings/earnings-text";
import { PayRows } from "./pay-history";
import {
  type PaidPeriod,
  paidEvaluationEntries,
  paidEvaluations,
  weekTitle,
} from "./pay-history-entries";
import { useOwnPay } from "./use-own-pay";

type PaidNavigation = {
  goBack: () => void;
  navigate: (screen: "PayStatement", params: { statementId: string }) => void;
};

/**
 * EP-semana and EP-mes (audit 2-193): a Nutritionist's paid Evaluations of an
 * earlier week, from «Historial», or of a month, from «Lo que ganaste». Each
 * opens its payment. On a tablet it stands in the 560 column of E-M10nT.
 */
export function PaidEvaluationsScreen({ route }: { route: { params: PaidPeriod } }) {
  const period = route.params;
  const navigation = useNavigation<PaidNavigation>();
  const backLabel = usePreviousScreenLabel();
  const tablet = useIsTablet();
  const pay = useOwnPay();
  const members = pay.loaded === null ? [] : paidEvaluations(pay.loaded.statements, period);
  const entries = paidEvaluationEntries(members, pay.loaded?.payments ?? []);
  const amounts = entries.map(({ centavos }) => centavos);
  const total = amounts.reduce((sum, centavos) => sum + centavos, 0);

  return (
    <WideScreens>
      <Screen style={styles.screen}>
        <FootColumn style={styles.body}>
          <ScreenHeader
            backLabel={backLabel}
            eyebrow="Evaluaciones pagadas"
            onBack={() => navigation.goBack()}
            tabletWidth={560}
            title={"week" in period ? weekTitle(members, period.week) : monthTitle(period.month)}
          />
          {pay.pending ? (
            <LoadingState label="Cargando tus pagos" />
          ) : pay.loaded === null ? (
            <QueryFailure label="No pudimos cargar tus pagos." onRetry={pay.retry} />
          ) : (
            <FootColumnScrollView
              contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
              refreshControl={pay.refreshControl}
              style={bodyScroll.scroll}
              testID="paid-evaluations"
            >
              {entries.length === 0 ? (
                <StateScreen
                  icon="leaf"
                  illustration={illustrations.empty}
                  layout="inList"
                  title="Todavía no hay evaluaciones pagadas."
                />
              ) : (
                <>
                  <EmphasisCard eyebrow="Total pagado" testID="paid-evaluations-total">
                    <Text tone="onRose" variant="cifra-grande">
                      {formatMoney(total)}
                    </Text>
                    <Text tone="onRose" variant="titulo-fila">
                      {evaluationCount(entries.length, total, amounts)}
                    </Text>
                  </EmphasisCard>
                  <PayRows
                    entries={entries}
                    onOpen={({ statementId }) => {
                      if (statementId !== null)
                        navigation.navigate("PayStatement", { statementId });
                    }}
                  />
                </>
              )}
            </FootColumnScrollView>
          )}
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
