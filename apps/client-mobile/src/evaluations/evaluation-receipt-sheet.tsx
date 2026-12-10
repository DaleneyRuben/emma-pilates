import type { ClientEvaluationDto } from "@pilates/api-contracts";
import {
  formatBolivianos,
  FormSheet,
  SectionTitle,
  SheetHeading,
  surfaces,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { ReceiptRow, receiptStateOf } from "../payments/receipt-row";
import { TransferQrCard } from "../payments/transfer-qr-card";

/**
 * C15c: «Sube tu comprobante» from C13's next Evaluation (follow-up 264),
 * with C14b's two steps, the studio QR and then the receipt (follow-up 262).
 * Choosing a receipt uploads it; the screen closes the sheet once attached.
 * The shared sheet with its X (round 2), no «Volver» link.
 */
export function EvaluationReceiptSheet({
  evaluation,
  fetcher,
  uploading,
  onAttach,
  onClose,
}: {
  evaluation: ClientEvaluationDto | null;
  fetcher: typeof globalThis.fetch;
  uploading: boolean;
  onAttach: () => void;
  onClose: () => void;
}) {
  const amount =
    evaluation !== null && evaluation.priceCentavos > 0
      ? formatBolivianos(evaluation.priceCentavos)
      : undefined;

  return (
    <FormSheet onClose={onClose} testID="evaluation-receipt-sheet" visible={evaluation !== null}>
      <SheetHeading>Sube tu comprobante</SheetHeading>
      <View>
        <SectionTitle>1 · Paga con el QR del estudio</SectionTitle>
        <TransferQrCard amount={amount} fetcher={fetcher} />
      </View>
      <View>
        <SectionTitle>2 · Sube tu comprobante</SectionTitle>
        <View style={styles.group}>
          <ReceiptRow
            onAttach={onAttach}
            onRemove={() => undefined}
            receipt={receiptStateOf(null, uploading)}
            testID="evaluation-receipt-sheet-row"
          />
        </View>
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  group: { ...surfaces.card },
});
