import { Text } from "@pilates/mobile-core";

/**
 * E-D40: «Pago confirmado», she asked for an invoice: upload it now or later.
 * A step of Confirmar pago, not a route. A stub from P0C; ST-ADMIN-PAY builds it.
 */
export function PaymentInvoiceStep({ paymentId }: { paymentId: string; onDone: () => void }) {
  return (
    <Text testID={`stub-payment-invoice-step-${paymentId}`} variant="compacto">
      Paso en preparación.
    </Text>
  );
}
