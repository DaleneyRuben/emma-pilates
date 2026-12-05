import { formatDateTime, type PaymentReviewDto } from "@pilates/api-contracts";
import { PersonAvatar } from "@pilates/mobile-core";

import { PlainRow } from "../ui/plain-rows";

// Follow-up 329 (board `C-ficha-quien-aprobo`): who decided it, by full
// name, and when; a voided sale also says who voided it.
export function decisionRows(payment: PaymentReviewDto) {
  const rows = [];
  const decidedAt = payment.decidedAt;
  if (decidedAt != null && payment.state !== "pending") {
    const verb = payment.state === "rejected" ? "Rechazado" : "Aprobado";
    const name = payment.decidedByName ?? "";
    rows.push(
      <PlainRow
        detail={formatDateTime(decidedAt)}
        face={name === "" ? undefined : <PersonAvatar name={name} photoUri={null} size={40} />}
        icon={payment.state === "rejected" ? "cross" : "check"}
        key="decided"
        label={name === "" ? verb : `${verb} por ${name}`}
        testID="review-decided-by"
      />,
    );
  }
  const voidedAt = payment.voidedAt;
  if (voidedAt !== undefined) {
    const name = payment.voidedByName ?? "";
    rows.push(
      <PlainRow
        detail={formatDateTime(voidedAt)}
        face={name === "" ? undefined : <PersonAvatar name={name} photoUri={null} size={40} />}
        icon="cross"
        key="voided"
        label={name === "" ? "Anulado" : `Anulado por ${name}`}
        testID="review-voided-by"
      />,
    );
  }
  return rows;
}
