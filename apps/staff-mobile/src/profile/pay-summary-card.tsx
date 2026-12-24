import { formatMoney } from "@pilates/api-contracts";
import { Chevron, EmphasisCard, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet } from "react-native";

import type { PaySummary } from "./pay-ledger";
import { useReceiptViewer } from "./receipt-viewer";

/** Finding 111, proposal B: the screen's one Rosa profundo card. */
export function PaySummaryCard({ summary }: { summary: PaySummary }) {
  const receipts = useReceiptViewer();
  const { receipt } = summary;
  return (
    <>
      <EmphasisCard eyebrow={summary.eyebrow} testID="pay-summary">
        <Text tone="onRose" variant="cifra-grande">
          {formatMoney(summary.centavos)}
        </Text>
        {summary.note === null ? null : (
          <Text tone="onRose" variant="compacto">
            {summary.note}
          </Text>
        )}
        {/* E-M01d: a link inside the card, not a button under it. */}
        {receipt === null ? null : (
          <Pressable
            accessibilityLabel="Ver comprobante"
            accessibilityRole="button"
            onPress={() => receipts.show(receipt)}
            style={({ pressed }) => [styles.receipt, pressed && styles.pressed]}
          >
            <Text tone="onRose" variant="enlace-secundario">
              Ver comprobante
            </Text>
            <Chevron flush size={16} strokeWidth={1.7} />
          </Pressable>
        )}
      </EmphasisCard>
      {receipts.error}
      {receipts.viewer}
    </>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  // 44 to tap; the card's bottom padding gives back what the text does not need.
  receipt: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 2,
    marginBottom: -12,
    minHeight: 44,
  },
});
