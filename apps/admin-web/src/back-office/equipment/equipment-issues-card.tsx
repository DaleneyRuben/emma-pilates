import { Facts } from "../../components/ui/facts";
import { formatListDate } from "@pilates/api-contracts";
import type { EquipmentIssueDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { SegmentedChoice } from "../../components/form/segmented-choice";
import { LoadingNotice } from "../../components/page/query-failure";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { IconDisc } from "../../components/ui/icon-disc";
import { Check, RefreshCw, Wrench, X } from "../../components/ui/icons";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { TextLink } from "../../components/ui/text-link";
import { StatusPill } from "../../components/ui/status-pill";
import { boliviaParts } from "../../lib/bolivia-time";
import { backOfficeProblem } from "../back-office-problems";
import { damagedLabel, issueSubject, issueTitle } from "./equipment-format";
import {
  branchIssuesQueryOptions,
  useEquipmentChange,
  type IssueStatus,
} from "./equipment-queries";

type Asking = { kind: "resolve" | "write-off"; issue: EquipmentIssueDto };

/** RW-equipos-resueltas-lista: the day alone, in Bolivia. */
const dayOf = (instant: string) => formatListDate(boliviaParts(instant).date);

const reportLine = (issue: EquipmentIssueDto) =>
  `Reportó ${issue.reportedByName} · ${dayOf(issue.reportedAt)}`;

/** 345 (RW-equipos): an open fault is a card with what can be done. */
function OpenIssue({
  issue,
  onAsk,
}: {
  issue: EquipmentIssueDto;
  onAsk: (asking: Asking) => void;
}) {
  return (
    <li className="flex items-start gap-2.5 rounded-tarjeta border border-borde bg-superficie p-3.5 text-texto">
      <IconDisc>
        <Wrench size={20} aria-hidden="true" />
      </IconDisc>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-col gap-0.5 break-words">
          <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1">
            <p className="min-w-0 tipo-titulo-fila">{issueTitle(issue)}</p>
            {issue.outOfService ? (
              <StatusPill tone="error">Fuera de servicio</StatusPill>
            ) : null}
          </div>
          <p className="tipo-compacto">{issue.description}</p>
          <p className="tipo-secundario tabular">
            <Facts>{reportLine(issue)}</Facts>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {issue.quantity === null ? null : (
            <TextLink
              danger
              onClick={() => onAsk({ kind: "write-off", issue })}
            >
              Dar de baja
            </TextLink>
          )}
          <Button
            variant="neutral"
            size="sm"
            onClick={() => onAsk({ kind: "resolve", issue })}
          >
            <Check size={16} aria-hidden="true" />
            Marcar resuelta
          </Button>
        </div>
      </div>
    </li>
  );
}

function ClosedIssue({ issue }: { issue: EquipmentIssueDto }) {
  const Glyph = issue.writtenOff ? X : Check;
  return (
    <li className="flex items-center gap-2.5 py-2.5 text-texto">
      <IconDisc>
        <Glyph size={20} aria-hidden="true" />
      </IconDisc>
      <div className="flex min-w-0 flex-1 flex-col gap-px break-words tipo-secundario tabular">
        <p className="tipo-titulo-fila">
          <Facts>{`${issueTitle(issue)} · ${issue.description}`}</Facts>
        </p>
        <p>
          <Facts>{reportLine(issue)}</Facts>
        </p>
        {issue.resolvedAt === null ? null : (
          <p>
            <Facts>{`${issue.writtenOff ? "Dada de baja" : "Resuelta"} por ${issue.resolvedByName ?? ""} · ${dayOf(issue.resolvedAt)}`}</Facts>
          </p>
        )}
      </div>
    </li>
  );
}

const confirmCopy = ({ kind, issue }: Asking) => {
  const subject = issueSubject(issue);
  if (kind === "write-off") {
    const damaged = damagedLabel(issue.quantity ?? 0);
    const leave = issue.quantity === 1 ? "Sale" : "Salen";
    return {
      title: `¿Dar de baja ${damaged} de ${subject}?`,
      body: `${leave} del total de ${subject} en esta sucursal. La falla queda en el historial.`,
      label: "Dar de baja",
      notice: `Dimos de baja ${damaged} de ${subject}.`,
    };
  }
  return {
    title: `¿Marcar resuelta la falla de ${subject}?`,
    body:
      issue.quantity === null
        ? `${subject} vuelve a contar como disponible si no tiene otra falla abierta que lo deje fuera de servicio.`
        : issue.quantity === 1
          ? "Vuelve a contar como que se puede usar."
          : "Vuelven a contar como que se pueden usar.",
    label: "Marcar resuelta",
    notice: `Marcamos resuelta la falla de ${subject}.`,
  };
};

// AW37's «Fallas abiertas» (FIX-067, first on the page since FIX-091 W10 A):
// a unit's faults and a stock's damage, newest first, or the resolved ones.
export function EquipmentIssuesCard({
  branchId,
  onNotice,
}: {
  branchId: string;
  onNotice: (notice: string) => void;
}) {
  const titleId = useId();
  const [status, setStatus] = useState<IssueStatus>("open");
  const [asking, setAsking] = useState<Asking | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const issues = useQuery(branchIssuesQueryOptions(branchId, status));
  const change = useEquipmentChange(branchId);
  const copy = asking === null ? null : confirmCopy(asking);

  const confirm = async () => {
    if (asking === null || copy === null) return;
    setFailure(null);
    try {
      await change.mutateAsync({ kind: asking.kind, issueId: asking.issue.id });
      onNotice(copy.notice);
      setAsking(null);
    } catch (error) {
      setFailure(backOfficeProblem(error).message);
    }
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2.5 min-[700px]:flex-row min-[700px]:items-center">
        <h2
          id={titleId}
          className="min-[700px]:flex-1 tipo-titulo-seccion text-texto"
        >
          Fallas{" "}
          <span className="whitespace-nowrap">
            {status === "resolved"
              ? "resueltas"
              : issues.data === undefined || issues.data.length === 0
                ? "abiertas"
                : `abiertas · ${issues.data.length}`}
          </span>
        </h2>
        <div className="min-[700px]:w-[240px] min-[700px]:shrink-0">
          <SegmentedChoice
            legend="Qué fallas mostrar"
            name="issue-status"
            value={status}
            options={[
              ["open", "Abiertas"],
              ["resolved", "Resueltas"],
            ]}
            onChange={setStatus}
          />
        </div>
      </div>
      {issues.isPending ? (
        <LoadingNotice rows={2} written>
          Cargando fallas…
        </LoadingNotice>
      ) : issues.isError ? (
        <div className="flex flex-col items-start gap-2.5">
          <InlineError>No pudimos cargar las fallas.</InlineError>
          <Button size="sm" onClick={() => void issues.refetch()}>
            <RefreshCw size={16} aria-hidden="true" />
            Reintentar
          </Button>
        </div>
      ) : issues.data.length === 0 ? (
        status === "open" ? (
          <NeutralNotice icon="check" still>
            No hay fallas abiertas.
          </NeutralNotice>
        ) : (
          <NeutralNotice icon="info" still>
            Todavía no hay fallas resueltas.
          </NeutralNotice>
        )
      ) : status === "open" ? (
        <ul className="flex flex-col gap-3">
          {issues.data.map((issue) => (
            <OpenIssue key={issue.id} issue={issue} onAsk={setAsking} />
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col lineas-suaves md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
          {issues.data.map((issue) => (
            <ClosedIssue key={issue.id} issue={issue} />
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (open) return;
          setAsking(null);
          setFailure(null);
        }}
        title={copy?.title ?? ""}
        confirmLabel={copy?.label ?? ""}
        tone={asking?.kind === "write-off" ? "destructive" : "primary"}
        busy={change.isPending}
        onConfirm={() => void confirm()}
      >
        <p>{copy?.body ?? ""}</p>
        {failure === null ? null : <InlineError>{failure}</InlineError>}
      </ConfirmDialog>
    </section>
  );
}
