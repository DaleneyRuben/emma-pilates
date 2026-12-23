import type { FreezeReviewDto } from "@pilates/api-contracts";
import { StatusPill } from "../../components/ui/status-pill";

/** What became of a request, or that the pause was given for her health. */
export function FreezeResult({ freeze }: { freeze: FreezeReviewDto }) {
  if (freeze.kind === "health") {
    return <StatusPill tone="neutral">Por salud</StatusPill>;
  }
  switch (freeze.state) {
    case "approved":
      return <StatusPill tone="exito">Aprobada</StatusPill>;
    case "withdrawn":
      return <StatusPill tone="neutral">Retirada</StatusPill>;
    default:
      return <StatusPill tone="error">Rechazada</StatusPill>;
  }
}
