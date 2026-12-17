import type { StaffPayRowDto } from "@pilates/api-contracts";
import { useId, useState } from "react";
import { TextLink } from "../../../components/ui/text-link";
import { formatBolivianos } from "../../../lib/money";
import { evaluationLine, owedSummary } from "./staff-pay-format";

const shownAtFirst = 3;

/**
 * RW-sueldos-personal-nutricionista «Lo que se le debe»: the total, what it
 * pays, its first lines and the rest on demand. A Nutritionist's lines are
 * evaluations; any other Role's, lines.
 */
export function OwedBlock({ row }: { row: StaffPayRowDto }) {
  const headingId = useId();
  const listId = useId();
  const [all, setAll] = useState(false);
  const lines = row.statement.lines;
  const shown = all ? lines : lines.slice(0, shownAtFirst);
  const noun = row.role === "nutritionist" ? "evaluaciones" : "líneas";
  // AFT-027 (RW-sueldos-por-periodo): one Evaluation, its Client and mark
  // beside its day.
  const perEvaluation = (row.statement.evaluationId ?? null) !== null;
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2 rounded-tarjeta bg-superficie-hundida px-[18px] py-3.5 text-texto"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={headingId} className="tipo-etiqueta">
          Lo que se le debe
        </h3>
        <p className="tipo-cifra-grande whitespace-nowrap">
          {formatBolivianos(row.statement.totalCentavos)}
        </p>
      </div>
      <p className="tipo-titulo-fila">{owedSummary(row, { missed: true })}</p>
      {shown.length === 0 ? null : (
        <ul
          id={listId}
          className="flex max-h-[320px] flex-col gap-0.5 overflow-y-auto tipo-secundario"
        >
          {shown.map((line, index) =>
            // Lines have no identity of their own; their order is the statement's.
            perEvaluation ? (
              <li key={index} className="flex justify-between gap-3">
                <span className="min-w-0">
                  {evaluationLine(line.detail).who}
                </span>
                <span className="whitespace-nowrap">
                  {evaluationLine(line.detail).day}
                </span>
              </li>
            ) : (
              <li key={index}>{line.detail}</li>
            ),
          )}
        </ul>
      )}
      {lines.length <= shownAtFirst ? null : (
        <TextLink
          aria-expanded={all}
          aria-controls={listId}
          className="self-start rounded-control"
          onClick={() => setAll((open) => !open)}
        >
          {all ? `Ocultar las ${noun}` : `Ver las ${lines.length} ${noun}`}
        </TextLink>
      )}
    </section>
  );
}
