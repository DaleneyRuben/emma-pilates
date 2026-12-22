import { formatDateTime } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Leaf } from "lucide-react";
import { useState } from "react";
import { IconDisc } from "../../components/ui/icon-disc";
import { StatusPill } from "../../components/ui/status-pill";
import { clientEvaluationsQueryOptions } from "./client-file-queries";
import { ClientFileItem, ClientFileSection } from "./client-file-list";

// P03 Evaluaciones: every Evaluation she booked, newest first, with no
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
                <Leaf size={20} strokeWidth={1.7} aria-hidden="true" />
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
              Date.parse(evaluation.startsAt) > now ? (
                <StatusPill tone="accion">Próxima</StatusPill>
              ) : (
                <StatusPill tone="neutral">Hecha</StatusPill>
              )
            }
          >
            <span className="tipo-secundario tabular">
              {evaluation.nutritionistName} ·{" "}
              {formatDateTime(evaluation.startsAt)}
            </span>
            <span className="tipo-secundario">
              Sucursal {evaluation.branchName}
            </span>
          </ClientFileItem>
        ))
      }
    </ClientFileSection>
  );
}
