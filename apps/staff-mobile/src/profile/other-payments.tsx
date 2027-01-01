import { formatMoney, formatListDate } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto } from "@pilates/api-contracts";
import { Chevron, colors, Glyph, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { ReceiptThumbnail, useReceiptViewer } from "./receipt-viewer";

function PaymentText({ payment }: { payment: OwnSalaryPaymentDto }) {
  const receipt = (payment.receiptUrl ?? null) === null ? "sin comprobante" : "ver comprobante";
  return (
    <View style={styles.body}>
      <Text variant="titulo-fila">{formatMoney(payment.amountCentavos)}</Text>
      <Text variant="secundario">{`${formatListDate(payment.paidOn)} · ${receipt}`}</Text>
    </View>
  );
}

// Finding 111: a payment Nómina recorded without a statement, such as one
// paid by hand. A row with a receipt opens it; one without shows a payment
// icon and is inert.
export function OtherPayments({
  payments,
  title = "Otros pagos",
}: {
  payments: OwnSalaryPaymentDto[];
  /** «Pagos» when she has no statement at all (E8: the Assistant, the Nutritionist). */
  title?: string;
}) {
  const receipts = useReceiptViewer();
  return (
    <View accessibilityLabel={title} style={styles.block}>
      <RowCard label={title} inset={40 + spacing.md}>
        {payments.map((payment) => {
          const receiptUrl = payment.receiptUrl ?? null;
          if (receiptUrl === null) {
            return (
              <View key={payment.id} style={styles.row}>
                <View style={styles.icon}>
                  <Glyph color={colors.text} name="money" size={20} strokeWidth={1.7} />
                </View>
                <PaymentText payment={payment} />
              </View>
            );
          }
          return (
            <Pressable
              accessibilityLabel={`Ver el comprobante del pago del ${formatListDate(payment.paidOn)}, ${formatMoney(payment.amountCentavos)}`}
              accessibilityRole="button"
              key={payment.id}
              onPress={() => receipts.show(payment)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <ReceiptThumbnail url={receiptUrl} />
              <PaymentText payment={payment} />
              <Chevron flush size={16} tone="muted" />
            </Pressable>
          );
        })}
      </RowCard>
      {receipts.error}
      {receipts.viewer}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.smLg },
  body: { flex: 1, gap: 2 },
  // FIX-089: the icon stands alone, with no tinted box behind it.
  icon: { alignItems: "center", height: 40, justifyContent: "center", width: 40 },
  pressed: { backgroundColor: colors.surfaceSubtle },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 68,
    paddingVertical: spacing.md,
  },
});
