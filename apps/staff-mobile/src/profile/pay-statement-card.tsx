import { formatListDate } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto } from "@pilates/api-contracts";
import { Chevron, colors, Glyph, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { statusTone } from "./pay-history";
import type { StatementStatus } from "./pay-ledger";
import { ReceiptThumbnail } from "./receipt-viewer";

/**
 * E-M06, E-M06d, E-M06f: a paid statement's payment and its receipt. Decision
 * 1.4: the state line under the total says the rest, so a statement not yet
 * paid draws no strip.
 */
export function PaymentStrip({
  onReceipt,
  status,
}: {
  onReceipt: (payment: OwnSalaryPaymentDto) => void;
  status: StatementStatus;
}) {
  if (status.kind !== "paid") return null;
  const { payment } = status;
  const title = payment === undefined ? "Pagado" : `Pagado el ${formatListDate(payment.paidOn)}`;
  const receiptUrl = payment?.receiptUrl ?? null;
  if (payment === undefined || receiptUrl === null) {
    return (
      <View style={styles.strip}>
        {/* Board E-M06a (`franja`, audit E26): the state's icon on a rosa 100 disc. */}
        <View style={styles.stripIcon} testID="pay-strip-disc">
          <Glyph color={colors.text} name={statusTone.paid.glyph} size={20} strokeWidth={1.6} />
        </View>
        <Text style={styles.stripBody} variant="titulo-fila">
          {title}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={`Ver el comprobante del pago del ${formatListDate(payment.paidOn)}`}
      accessibilityRole="button"
      onPress={() => onReceipt(payment)}
      style={({ pressed }) => [styles.strip, pressed && styles.pressed]}
    >
      <ReceiptThumbnail url={receiptUrl} />
      <View style={styles.stripBody}>
        <Text tone="link" variant="titulo-fila">
          {title}
        </Text>
        <Text variant="enlace-secundario">Ver comprobante</Text>
      </View>
      <Chevron flush size={16} strokeWidth={1.5} tone="primary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  // E-M06: between lines; its icon on a 50 tile with the 200 rule.
  strip: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 60,
    paddingVertical: spacing.md,
  },
  stripBody: { flex: 1, gap: 1 },
  stripIcon: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
});
