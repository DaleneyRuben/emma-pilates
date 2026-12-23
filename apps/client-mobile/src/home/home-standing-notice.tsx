import type { ClientPauseDto } from "@pilates/api-contracts";

import type { PaymentStanding } from "../payments/payment-standing";
import { useResendReceipt } from "../payments/use-resend-receipt";
import { PaymentInReviewCard, PaymentRejectedCard } from "./home-payment-card";
import { HomePauseNotice } from "./home-pause-notice";

/**
 * Inicio's one notice about her Payment: an observed payment holding the Plan
 * (follow-up 331, C2), a receipt in review (C02c) or a rejected one (C02d).
 */
export function HomeStandingNotice({
  closed,
  hasActivePlan,
  onOpenPayment,
  onOpenSubscription,
  onRegularize,
  pause,
  planName,
  standing,
}: {
  /** The studio has not opened booking. */
  closed: boolean;
  hasActivePlan: boolean;
  onOpenPayment: () => void;
  onOpenSubscription: () => void;
  onRegularize: () => void;
  pause: ClientPauseDto | undefined;
  planName: string;
  standing: PaymentStanding;
}) {
  const resendReceipt = useResendReceipt();
  if (pause !== undefined) {
    return (
      // C5: Mi plan says where the new receipt stands.
      <HomePauseNotice
        closed={closed}
        onOpenStatus={onOpenSubscription}
        onRegularize={onRegularize}
        pause={pause}
        planName={planName}
      />
    );
  }
  if (standing.kind === "in_review") {
    return (
      <PaymentInReviewCard
        hasActivePlan={hasActivePlan}
        onOpen={onOpenPayment}
        payment={standing.payment}
      />
    );
  }
  if (standing.kind === "rejected") {
    return (
      <PaymentRejectedCard
        busy={resendReceipt.busy}
        error={resendReceipt.error}
        hasActivePlan={hasActivePlan}
        onResend={() => void resendReceipt.resend(standing.payment)}
        payment={standing.payment}
      />
    );
  }
  return null;
}
