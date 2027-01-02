import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";
import {
  illustrations,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ReactElement } from "react";
import { StyleSheet } from "react-native";

import { BackBar } from "../ui/back-bar";
import type { useOwnPay } from "./use-own-pay";
import { useSamePeriodStatement } from "./use-same-period-statement";

/**
 * A statement's screens (S29 and a concept by day) open from the cached «Mis
 * pagos» lists; this draws their loading, failure and gone states.
 */
export function StatementGate({
  back,
  children,
  pay,
  statementId,
}: {
  /** The screen it returns to. */
  back: string;
  children: (statement: PayStatementDto, payments: OwnSalaryPaymentDto[]) => ReactElement;
  pay: ReturnType<typeof useOwnPay>;
  statementId: string;
}) {
  const navigation = useNavigation();
  const statement = useSamePeriodStatement(pay.loaded?.statements, statementId);
  // Alone in the middle it starts where the centred column does (R01, STA-034);
  // while it loads, at the left, where a statement with its concepts beside it does.
  const header = <BackBar back={back} column={!pay.pending} onBack={() => navigation.goBack()} />;
  if (pay.pending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando tu pago" />
      </Screen>
    );
  }
  if (pay.loaded === null) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar tu pago." onRetry={pay.retry} />
      </Screen>
    );
  }
  if (statement === undefined) {
    return (
      <Screen style={styles.screen}>
        {header}
        <StateScreen
          icon="card"
          illustration={illustrations.empty}
          // E-M06h (decision 1.4): «Este pago ya no está» and «Listo», no note.
          primaryAction={{ label: "Listo", onPress: () => navigation.goBack() }}
          title="Este pago ya no está"
        />
      </Screen>
    );
  }
  return children(statement, pay.loaded.payments);
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
});
