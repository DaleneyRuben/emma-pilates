import type { AdminClientDto } from "@pilates/api-contracts";
import { StatusPill } from "../../components/ui/status-pill";
import { endsSoon } from "./client-ends-soon";
import { isPaused } from "./client-pause";

/**
 * The state of her Plan as one tag. The table marks a Plan about to end on
 * its date, so there it stays «Activa»; a row and the file have no such
 * column and say «Por vencer» (`soon`).
 */
export function ClientStatus({
  client,
  soon = false,
  plain = false,
}: {
  client: AdminClientDto;
  soon?: boolean;
  /** On the solid row of the open file. */
  plain?: boolean;
}) {
  if (isPaused(client)) {
    return (
      <StatusPill tone="neutral" plain={plain}>
        En pausa
      </StatusPill>
    );
  }
  if (client.planStartsOn != null) {
    return (
      <StatusPill tone="neutral" plain={plain}>
        Por empezar
      </StatusPill>
    );
  }
  switch (client.subscriptionStatus) {
    case "active":
      return soon && endsSoon(client) ? (
        <StatusPill tone="accion" plain={plain}>
          Por vencer
        </StatusPill>
      ) : (
        <StatusPill tone="exito" plain={plain}>
          Activa
        </StatusPill>
      );
    case "expired":
      return (
        <StatusPill tone="neutral" plain={plain}>
          Plan vencido
        </StatusPill>
      );
    default:
      // RW-clientas-ficha-pendiente: a row says what her account waits for.
      if (soon && client.accountStatus === "pending") {
        return (
          <StatusPill tone="accion" plain={plain}>
            Pendiente
          </StatusPill>
        );
      }
      // Never bought a Plan: nothing expired (follow-up 54).
      return (
        <StatusPill tone="neutral" plain={plain}>
          Sin plan
        </StatusPill>
      );
  }
}
