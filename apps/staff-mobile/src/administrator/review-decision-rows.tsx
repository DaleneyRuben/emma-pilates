import { formatDateTime, type PaymentReviewDto } from "@pilates/api-contracts";
import { PersonAvatar } from "@pilates/mobile-core";

import { PlainRow } from "../ui/plain-rows";

// Follow-up 329 (board `C-ficha-quien-aprobo`, E-D06 «Confirmado por»): who decided it, by full
// name, and when; a voided sale also says who voided it, and follow-up 331
// who observed it and why.
export function decisionRows(payment: PaymentReviewDto) {
  const rows = [];
  const decidedAt = payment.decidedAt;
  if (decidedAt != null && payment.state !== "pending") {
    const verb = payment.state === "rejected" ? "Rechazado" : "Confirmado";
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
  // Follow-up 331 (S5): who observed a sale on hold, and the «Motivo» Staff
  // read: the void's once voided, else the Observation's while it holds.
  const observedAt = payment.observedAt;
  if (payment.paused === true && observedAt !== undefined) {
    const name = payment.observedByName ?? "";
    rows.push(
      <PlainRow
        detail={formatDateTime(observedAt)}
        face={name === "" ? undefined : <PersonAvatar name={name} photoUri={null} size={40} />}
        icon="pause"
        key="observed"
        // AFT-013 (decision 5.3): «Observado» reads as the action she took.
        label={name === "" ? "El dinero no llegó" : `El dinero no llegó · ${name}`}
        testID="review-observed-by"
      />,
    );
  }
  const reason =
    payment.state === "voided"
      ? payment.voidReason
      : payment.paused === true
        ? payment.observeReason
        : undefined;
  if (reason !== undefined && reason !== "") {
    rows.push(
      <PlainRow
        detail={reason}
        detailWhole
        icon="message"
        key="reason"
        label="Motivo"
        testID="review-reason"
      />,
    );
  }
  return rows;
}
