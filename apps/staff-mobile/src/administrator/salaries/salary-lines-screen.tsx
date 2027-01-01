import { formatMoney } from "@pilates/api-contracts";
import {
  FootScrollView,
  LoadingState,
  QueryFailure,
  Screen,
  ScreenHeader,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { SoftNote, bodyScroll, RowCard } from "../../ui/card-pieces";
import {
  salaryLineDetail,
  salaryLinesNote,
  salaryLinesRow,
  shownSalaryLines,
} from "./salary-format";
import { useStaffPay } from "./use-staff-pay";
import { usePreviousScreenLabel } from "../../ui/previous-screen-label";
import { ReviewColumn, useColumnWidth } from "../../ui/review-column";

/**
 * E-D35: «Evaluaciones · 13 hechas · 1 faltó» (or the Trainer's classes, the
 * Coordinator's new Clients) opens the statement's lines, each with what it
 * pays, in the statement's order; a Bs 0 cancellation is not listed.
 */
export function SalaryLinesScreen({ route }: { route: { params: { statementId: string } } }) {
  const navigation = useNavigation();
  const columnWidth = useColumnWidth();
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
        eyebrowBare
        onBack={() => navigation.goBack()}
        tabletWidth={columnWidth}
        title={(row === undefined ? null : salaryLinesRow(row))?.label ?? "Detalle"}
      />
      {row === undefined ? (
        pay.isPending ? (
          <LoadingState label="Cargando el detalle" />
        ) : (
          <QueryFailure label="No pudimos cargar el sueldo." onRetry={() => void pay.refetch()} />
        )
      ) : (
        <ReviewColumn>
          {" "}
          <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
            <RowCard inset={"fact"} testID="salary-lines">
              {shownSalaryLines(row).map((line, index) => (
                // Lines have no identity of their own; their order is the statement's.
                <View key={index} style={styles.row}>
                  <Text style={styles.detail} variant="cuerpo">
                    {salaryLineDetail(line)}
                  </Text>
                  <Text variant="titulo-fila">{formatMoney(line.amountCentavos)}</Text>
                </View>
              ))}
            </RowCard>
            {salaryLinesNote(row) === null ? null : (
              <SoftNote icon="info" message={salaryLinesNote(row) ?? ""} />
            )}
          </FootScrollView>
        </ReviewColumn>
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
    paddingVertical: spacing.sm,
  },
  screen: { paddingHorizontal: spacing.lg },
});
