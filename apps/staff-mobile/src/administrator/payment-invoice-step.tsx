import { formatMoney, type PaymentReviewDto } from "@pilates/api-contracts";
import { OutlinedButton, PrimaryButton, StateScreen, spacing } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { firstName } from "../notifications/review-notices";
import { ActionBlock, RowCard } from "../ui/card-pieces";
import { ValueRow } from "../ui/value-row";
import { describeSale } from "./administrator-format";

type InvoicedPayment = Pick<
  PaymentReviewDto,
  | "amountDueCentavos"
  | "clientName"
  | "evaluationStartsAt"
  | "invoiceData"
  | "kind"
  | "method"
  | "nextPlan"
  | "planName"
>;

/**
 * E-D40 / E-D40T «Pago confirmado · pidió factura»: a step of Confirmar pago,
 * shown once a payment whose client asked for an invoice is confirmed.
 * «Subir factura ahora» opens the invoice upload; «Después» leaves it in
 * Facturas por subir. Either way the queue moves on.
 */
export function PaymentInvoiceStep({
  onLater,
  onUpload,
  payment,
}: {
  onLater: () => void;
  onUpload: () => void;
  payment: InvoicedPayment;
}) {
  const name = firstName(payment.clientName) || payment.clientName;
  const invoice = payment.invoiceData ?? null;
  const saleLabel =
    payment.kind === "evaluation"
      ? "Evaluación"
      : payment.nextPlan === true
        ? "Plan siguiente"
        : "Plan";
  return (
    <View style={styles.column}>
      <StateScreen
        discSize={56}
        icon="check"
        layout="result"
        note={`${name} pidió factura.`}
        testID="payment-invoice-result"
        title="Pago confirmado"
      />
      <View testID="payment-invoice-data">
        <RowCard>
          <ValueRow label={saleLabel} value={describeSale(payment)} />
          <ValueRow
            label={payment.method === "cash" ? "Efectivo" : "Transferencia"}
            value={formatMoney(payment.amountDueCentavos)}
          />
          {invoice === null ? null : (
            <ValueRow label="Factura" value={`NIT ${invoice.taxId} · ${invoice.name}`} />
          )}
        </RowCard>
      </View>
      <ActionBlock testID="payment-invoice-actions">
        <PrimaryButton
          label="Subir factura ahora"
          onPress={onUpload}
          testID="payment-invoice-upload"
        />
        <OutlinedButton label="Después" onPress={onLater} testID="payment-invoice-later" />
      </ActionBlock>
    </View>
  );
}

const styles = StyleSheet.create({ column: { gap: spacing.smLg } });
