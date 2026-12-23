import type { AdminPaymentDtoState } from "@pilates/api-contracts";
import { StatusPill } from "../components/ui/status-pill";
import { stateLabels } from "./payment-text";

const tones = {
  pending: "accion",
  confirmed: "exito",
  rejected: "error",
  voided: "error",
} as const;

export function PaymentStatePill({
  state,
  plain,
}: {
  state: AdminPaymentDtoState;
  /** On the row whose panel is open. */
  plain?: boolean;
}) {
  return (
    <StatusPill tone={tones[state]} plain={plain}>
      {stateLabels[state]}
    </StatusPill>
  );
}
