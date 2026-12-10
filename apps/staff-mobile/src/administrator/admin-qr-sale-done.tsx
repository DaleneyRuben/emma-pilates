import { Text } from "@pilates/mobile-core";

/**
 * E-D42: the Administrator's own QR sale, «Confirmar ahora». A result like
 * `PaymentDone`, not a route. A stub from P0C; ST-SALE-DONE builds it.
 */
export function AdminQrSaleDone({
  paymentId,
}: {
  firstName: string;
  onConfirm: () => void;
  paymentId: string;
}) {
  return (
    <Text testID={`stub-admin-qr-sale-done-${paymentId}`} variant="compacto">
      Resultado en preparación.
    </Text>
  );
}
