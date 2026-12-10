import { formatMoney, type PaymentDto } from "@pilates/api-contracts";
import { NoticeRow, spacing } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { HomeNotice } from "./home-notice";

/** A renewal: she keeps booking with the current Plan meanwhile. */
const meanwhileLine = "Mientras, sigues usando tu plan actual.";

/** C8 A: the receipt is sent and the studio has not decided yet. */
export function PaymentInReviewCard({
  hasActivePlan,
  onOpen,
  payment,
}: {
  /** A renewal: she keeps booking with the current Plan meanwhile. */
  hasActivePlan: boolean;
  onOpen: () => void;
  payment: PaymentDto;
}) {
  return (
    <HomeNotice
      corner={formatMoney(payment.amountDueCentavos)}
      eyebrow="Tu pago está en revisión"
      // Round 2 (C02c2): a renewal says only that she keeps her Plan; C02c keeps its line.
      lines={[hasActivePlan ? meanwhileLine : "Te avisamos apenas el estudio lo confirme."]}
      link={{ label: "Ver estado del pago", onPress: onOpen, testID: "home-payment-status" }}
      onPress={onOpen}
      testID="home-payment-card"
      title={payment.planName}
    />
  );
}

/** C8 C: the receipt was rejected; she sends another for the same Plan. */
export function PaymentRejectedCard({
  busy,
  error,
  hasActivePlan,
  onResend,
  payment,
}: {
  busy: boolean;
  error: string | null;
  /** A renewal: she keeps booking with the current Plan meanwhile. */
  hasActivePlan: boolean;
  onResend: () => void;
  payment: PaymentDto;
}) {
  return (
    <View style={styles.stack}>
      <HomeNotice
        action={{
          busy,
          // Board C02d (audit row 15): the upload icon before the words.
          icon: "upload",
          label: "Subir otro comprobante",
          onPress: onResend,
          testID: "home-payment-resend",
        }}
        corner={formatMoney(payment.amountDueCentavos)}
        eyebrow="No pudimos confirmar tu pago"
        // Round 2 (C02d, C02d2): the reason, and for a renewal the meanwhile line.
        lines={[
          ...(payment.rejectionReason ? [payment.rejectionReason] : []),
          ...(hasActivePlan ? [meanwhileLine] : []),
        ]}
        testID="home-payment-card"
        title={payment.planName}
      />
      {/* C02d3: the flat white aviso strip, no border or shadow. */}
      {error === null ? null : <NoticeRow danger message={error} testID="home-payment-error" />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.sm },
});
