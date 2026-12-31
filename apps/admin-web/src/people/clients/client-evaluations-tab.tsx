import { formatDateTime } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Leaf } from "../../components/ui/icons";
import { useState } from "react";
import { IconDisc } from "../../components/ui/icon-disc";
import { StatusPill } from "../../components/ui/status-pill";
import { clientEvaluationsQueryOptions } from "./client-file-queries";
import { ClientFileItem, ClientFileSection } from "./client-file-list";

// P03 Evaluaciones: every Evaluation she booked, the one she missed too (V07-12), newest first, with no
// amount (ADR-0108 lets the Coordinator read them).
export function ClientEvaluationsTab({ clientId }: { clientId: string }) {
  const evaluations = useQuery(clientEvaluationsQueryOptions(clientId));
  // When the tab opened decides Próxima or Hecha.
  const [now] = useState(() => Date.now());
  return (
    <ClientFileSection
      title="Evaluaciones"
      query={evaluations}
      what="sus evaluaciones"
      loading="Cargando sus evaluaciones…"
      empty="Todavía no reservó ninguna evaluación."
    >
      {(page) =>
        page.items.map((evaluation) => (
          <ClientFileItem
            key={evaluation.evaluationId}
            lead={
              <IconDisc>
                <Leaf size={20} aria-hidden="true" />
              </IconDisc>
            }
            title={
              <span className="tipo-titulo-fila">
                {evaluation.kind === "first"
                  ? "Primera evaluación"
                  : "Seguimiento"}
              </span>
            }
            aside={
              evaluation.missed === true ? (
                <StatusPill tone="error">No asistió</StatusPill>
              ) : Date.parse(evaluation.startsAt) > now ? (
                <StatusPill tone="accion">Próxima</StatusPill>
              ) : undefined
            }
          >
            <span className="tipo-secundario tabular">
              {evaluation.nutritionistName} ·{" "}
              {formatDateTime(evaluation.startsAt)}
            </span>
          </ClientFileItem>
        ))
      }
    </ClientFileSection>
  );
}
