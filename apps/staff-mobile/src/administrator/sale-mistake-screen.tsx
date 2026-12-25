import {
  formatDateTime,
  formatMoney,
  type PaymentReviewDto,
  useGetPaymentReview,
  useReadSaleMistakeReport,
} from "@pilates/api-contracts";
import {
  FootScrollView,
  joinedCard,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import type { SaleMistakeParams } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, CardLabel } from "../ui/card-pieces";
import { DataCard, PersonHero, ReviewColumn } from "./review-pieces";

/** «Cobrado en efectivo» (E-D43), or how else the sale was charged. */
const chargedLabel = (method: PaymentReviewDto["method"]) =>
  method === "cash"
    ? "Cobrado en efectivo"
    : method === "transfer"
      ? "Cobrado por transferencia"
      : "Cobrado";

/**
 * E-D43/D43T «Venta con error»: who sold it and when she reported it, the
 * sale, and what she wrote. No action here: voiding stays on the web (Q14).
 * «Vendido» names the Branch that collected a cash sale; a transfer has none.
 */
export function SaleMistakeScreen({ route }: { route: { params: SaleMistakeParams } }) {
  const { paymentId } = route.params;
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useStaffFetcher();
  const report = useReadSaleMistakeReport(paymentId, { fetcher });
  const payment = useGetPaymentReview(paymentId, { fetcher });

  const frame = (body: ReactNode) => (
    <Screen style={styles.screen} testID="sale-mistake">
      <BackBar onBack={() => navigation.goBack()} title="Venta con error" />
      <ReviewColumn>{body}</ReviewColumn>
    </Screen>
  );
  if (report.isPending || payment.isPending) {
    return frame(<LoadingState label="Cargando la venta" />);
  }
  const mistake = report.data?.status === 200 ? report.data.data.report : undefined;
  const sale = payment.data?.status === 200 ? payment.data.data : undefined;
  if (mistake === undefined || mistake === null || sale === undefined) {
    return frame(
      <QueryFailure
        label="No pudimos cargar la venta."
        onRetry={() => {
          void report.refetch();
          void payment.refetch();
        }}
      />,
    );
  }
  const seller = mistake.soldByName ?? mistake.reportedByName ?? undefined;

  return frame(
    <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
      <PersonHero
        large
        line={`Avisó el ${formatDateTime(mistake.reportedAt)}`}
        name={seller === null ? undefined : seller}
        testID="sale-mistake-hero"
      />
      <DataCard
        rows={[
          { label: "Clienta", value: sale.clientName },
          { label: "Plan", value: sale.planName },
          { label: chargedLabel(sale.method), value: formatMoney(sale.amountDueCentavos) },
          {
            label: "Vendido",
            value: [formatDateTime(sale.submittedAt), mistake.branchName]
              .filter(Boolean)
              .join(" · "),
          },
        ]}
        testID="sale-mistake-data"
      />
      <View style={styles.reason} testID="sale-mistake-reason">
        <CardLabel>Lo que escribió</CardLabel>
        <Text variant="cuerpo">{mistake.reason}</Text>
      </View>
    </FootScrollView>,
  );
}

const styles = StyleSheet.create({
  // E-D43: right under the sale's facts, one line between the two (344u).
  reason: {
    ...surfaces.card,
    ...joinedCard(),
    gap: spacing.sm,
    paddingVertical: spacing.mdLg,
  },
  screen: { paddingHorizontal: spacing.lg },
});
