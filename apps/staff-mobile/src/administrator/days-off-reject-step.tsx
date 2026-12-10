import { Text } from "@pilates/mobile-core";

/** E-D44a: «Rechazar el pedido» with its reason. A stub from P0C; ST-ADMIN-REVIEWS builds it. */
export function DaysOffRejectStep({ dayOffId }: { dayOffId: string; onDone: () => void }) {
  return (
    <Text testID={`stub-days-off-reject-step-${dayOffId}`} variant="compacto">
      Paso en preparación.
    </Text>
  );
}
