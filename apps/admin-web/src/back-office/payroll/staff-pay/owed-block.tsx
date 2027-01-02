import { Facts } from "../../../components/ui/facts";
import type {
  PayStatementLineDto,
  StaffPayRowDto,
} from "@pilates/api-contracts";
import { useId, useState } from "react";
import { IconDisc } from "../../../components/ui/icon-disc";
import { Banknote, Clock, Leaf, Users } from "../../../components/ui/icons";
import { TextLink } from "../../../components/ui/text-link";
import { formatBolivianos } from "../../../lib/money";
import { evaluationLine, owedSummary } from "./staff-pay-format";

const shownAtFirst = 3;

const glyphOf = (kind: PayStatementLineDto["kind"]) =>
  kind === "evaluation"
    ? Leaf
    : kind === "new_client"
      ? Users
      : kind === "base" || kind === "bonus" || kind === "commission"
        ? Banknote
        : Clock;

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
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 text-texto md:gap-3.5"
    >
      <div className="flex flex-col gap-0.5">
        <h3 id={headingId} className="tipo-etiqueta">
          Lo que se le debe
        </h3>
        <p className="tipo-cifra-grande whitespace-nowrap tabular">
          {formatBolivianos(row.statement.totalCentavos)}
        </p>
        <p className="tipo-secundario">
          <Facts>{owedSummary(row, { missed: true })}</Facts>
        </p>
      </div>
      {shown.length === 0 ? null : (
        <ul
          id={listId}
          className="flex flex-col lineas-suaves [--linea-desde:50px] md:rounded-tarjeta md:border md:border-borde md:px-4"
        >
          {shown.map((line, index) => {
            const Glyph = glyphOf(line.kind);
            // The Client and her mark over the day; any other line says what
            // it pays over its amount.
            const { who, day } =
              line.kind === "evaluation"
                ? evaluationLine(line.detail)
                : {
                    who: line.detail,
                    day: formatBolivianos(line.amountCentavos),
                  };
            return (
              // Lines have no identity of their own; their order is the statement's.
              <li key={index} className="flex items-center gap-2.5 py-1.5">
                <IconDisc>
                  <Glyph size={20} aria-hidden="true" />
                </IconDisc>
                <span className="flex min-w-0 flex-col gap-px">
                  <span className="tipo-titulo-fila break-words">
                    <Facts>{who}</Facts>
                  </span>
                  <span className="tipo-secundario tabular">{day}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {lines.length <= shownAtFirst ? null : (
        <TextLink
          aria-expanded={all}
          aria-controls={listId}
          className="-my-2 self-start"
          onClick={() => setAll((open) => !open)}
        >
          {all ? `Ocultar las ${noun}` : `Ver las ${lines.length} ${noun}`}
        </TextLink>
      )}
    </section>
  );
}
