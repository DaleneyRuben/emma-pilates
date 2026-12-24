import type {
  ClientSubscriptionDto,
  ClientSubscriptionSummaryDto,
  PaymentDto,
  PurchaseIntentDto,
} from "@pilates/api-contracts";

import type { PaymentStanding } from "../payments/payment-standing";
import { guestClassAhead, guestPassCopy, type GuestPassCopy } from "./guest-pass-copy";
import type { StageContent } from "./home-stage-layout";

/** What Inicio's big drawing says (follow-up 360). */
export type HomeStageCase =
  | { kind: "ahead"; open: boolean; opensOn: string | null; plan: ClientSubscriptionSummaryDto }
  | { kind: "buy" }
  | { kind: "guest"; copy: GuestPassCopy }
  | { kind: "rejected"; payment: PaymentDto }
  | { kind: "review"; payment: PaymentDto }
  | { kind: "soon" }
  | { kind: "unsent"; purchase: PurchaseIntentDto };

/**
 * Whether Inicio shows the big drawing, and which. Null keeps the cards: an
 * active Plan, a booked class, an ended Plan, or a second matter (a payment, a
 * purchase or a pause) beside the Plan that starts later or the free class.
 */
export function homeStageCase({
  ahead,
  hasActivePlan,
  now,
  planOnTheWay,
  purchase,
  quiet,
  standing,
  view,
}: {
  /** The Plan that starts later, while its day leads Inicio. */
  ahead: { open: boolean; opensOn: string | null; plan: ClientSubscriptionSummaryDto } | null;
  hasActivePlan: boolean;
  now: Date;
  planOnTheWay: boolean;
  purchase: PurchaseIntentDto | null;
  /** No pause, no booked class and nothing failed to load. */
  quiet: boolean;
  standing: PaymentStanding;
  view: ClientSubscriptionDto;
}): HomeStageCase | null {
  const nothingBought = standing.kind === "none" && purchase === null;
  if (ahead !== null) return quiet && nothingBought ? { kind: "ahead", ...ahead } : null;
  if (hasActivePlan) {
    const copy = quiet && nothingBought ? guestPassCopy(view) : null;
    return copy === null || guestClassAhead(view, now) ? null : { copy, kind: "guest" };
  }
  if (planOnTheWay) return { kind: "soon" };
  if (view.status === "expired") return null;
  if (standing.kind === "in_review") return { kind: "review", payment: standing.payment };
  if (standing.kind === "rejected") return { kind: "rejected", payment: standing.payment };
  if (purchase !== null) return { kind: "unsent", purchase };
  return standing.kind === "none" ? { kind: "buy" } : null;
}

/** The room its words take, which sets the drawing's size. */
export function stageContent(
  stage: HomeStageCase,
  { invite, offline, promotion }: { invite: boolean; offline: boolean; promotion: boolean },
): StageContent {
  const most = stage.kind === "rejected" || stage.kind === "unsent" || invite;
  const more =
    stage.kind === "review" ||
    stage.kind === "soon" ||
    (stage.kind === "ahead" && stage.open) ||
    promotion;
  return {
    guest: stage.kind === "guest",
    notice: invite || offline,
    promotion,
    words: most ? 2 : more ? 1 : 0,
  };
}
