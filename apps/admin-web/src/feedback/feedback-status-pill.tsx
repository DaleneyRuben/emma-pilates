import type { AdminFeedbackDtoStatus } from "@pilates/api-contracts";
import { StatusPill } from "../components/ui/status-pill";
import { statusLabels } from "./feedback-format";

/** AW38 (345): solid while nobody read it, a fine outline after. */
export function FeedbackStatusPill({
  status,
  plain = false,
}: {
  status: AdminFeedbackDtoStatus;
  /** On the row whose comment is open. */
  plain?: boolean;
}) {
  return (
    <StatusPill tone={status === "new" ? "accion" : "neutral"} plain={plain}>
      {statusLabels[status]}
    </StatusPill>
  );
}
