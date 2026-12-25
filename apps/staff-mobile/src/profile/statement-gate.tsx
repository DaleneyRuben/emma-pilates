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
import type { ReactElement, ReactNode } from "react";
import { StyleSheet } from "react-native";

import type { useOwnPay } from "./use-own-pay";
import { useSamePeriodStatement } from "./use-same-period-statement";

/**
 * A statement's screens (S29 and a concept by day) open from the cached «Mis
 * pagos» lists; this draws their loading, failure and gone states.
 */
export function StatementGate({
  children,
  header,
  pay,
  statementId,
}: {
  children: (statement: PayStatementDto, payments: OwnSalaryPaymentDto[]) => ReactElement;
  header: ReactNode;
  pay: ReturnType<typeof useOwnPay>;
  statementId: string;
}) {
  const navigation = useNavigation();
  const statement = useSamePeriodStatement(pay.loaded?.statements, statementId);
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
          illustration={illustrations.emptyGeneral}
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
