import { formatMoney } from "@pilates/api-contracts";
import {
  FootScrollView,
  LoadingState,
  Screen,
  ScreenHeader,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../../ui/card-pieces";
import { salaryLinesRow } from "./salary-format";
import { useStaffPay } from "./use-staff-pay";
import { usePreviousScreenLabel } from "../../ui/previous-screen-label";

/**
 * Not drawn on E-D32: «Evaluaciones · 8 hechas · 1 no vino» (or the
 * Trainer's classes, the Coordinator's new Clients) opens the statement's
 * lines, each with what it pays, in the statement's order.
 */
export function SalaryLinesScreen({ route }: { route: { params: { statementId: string } } }) {
  const navigation = useNavigation();
  const backLabel = usePreviousScreenLabel();
  const pay = useStaffPay();
  const row =
    pay.data?.status === 200
      ? pay.data.data.rows.find((item) => item.statement.id === route.params.statementId)
      : undefined;
  return (
    <Screen style={styles.screen}>
      <ScreenHeader
        backLabel={backLabel}
        eyebrow={row?.statement.staffMemberName}
        onBack={() => navigation.goBack()}
        title={(row === undefined ? null : salaryLinesRow(row))?.label ?? "Detalle"}
      />
      {row === undefined ? (
        <LoadingState label="Cargando el detalle" />
      ) : (
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <RowCard testID="salary-lines">
            {row.statement.lines.map((line, index) => (
              // Lines have no identity of their own; their order is the statement's.
              <View key={index} style={styles.row}>
                <Text style={styles.detail} variant="cuerpo">
                  {line.detail}
                </Text>
                <Text variant="titulo-fila">{formatMoney(line.amountCentavos)}</Text>
              </View>
            ))}
          </RowCard>
        </FootScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  detail: { flex: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  screen: { paddingHorizontal: spacing.lg },
});
