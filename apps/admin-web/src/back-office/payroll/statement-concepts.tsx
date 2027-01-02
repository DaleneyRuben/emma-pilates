import { Facts } from "../../components/ui/facts";
import type { PayStatementLineDto } from "@pilates/api-contracts";
import { SummaryRow, SummaryRows } from "../../components/panel/summary-rows";
import { formatBolivianos } from "../../lib/money";
import { conceptsOf, type PayConcept } from "./pay-statement-concepts";

// «Clases dictadas (1 × Bs 65,00)», «Comisiones de primer plan (2)», «Base
// mensual»: what each concept pays, in one short line.
const conceptName = (concept: PayConcept): string => {
  if (concept.key === "base" && concept.rate === "Mensual") {
    return "Base mensual";
  }
  if (concept.key === "bonus" && concept.rate === "Meta de renovación") {
    return concept.label;
  }
  if (concept.key === "commission") {
    return `${concept.label} (${concept.lines.length})`;
  }
  return `${concept.label} (${concept.rate})`;
};

// Follow-up 274, FIX-084 (Sueldos B): one line per concept with its
// subtotal; the card's «Ver las N líneas» opens every class or Client paid.
// AFT-027 (RW-sueldos-periodo-falta-asistencia): a last row may name what
// the statement is, «Período de pago · Quincenal».
export function ConceptRows({
  lines,
  extra,
}: {
  lines: PayStatementLineDto[];
  extra?: { label: string; value: string };
}) {
  return (
    <SummaryRows>
      {conceptsOf(lines).map((concept) => (
        <SummaryRow
          key={concept.key}
          label={conceptName(concept)}
          figure
          wideLabel
        >
          <span className="whitespace-nowrap">
            {formatBolivianos(concept.subtotalCentavos)}
          </span>
        </SummaryRow>
      ))}
      {extra === undefined ? null : (
        <SummaryRow label={extra.label}>{extra.value}</SummaryRow>
      )}
    </SummaryRows>
  );
}

/** Every line of a statement, grouped in the concepts' order. */
export function StatementLines({
  id,
  lines,
}: {
  id: string;
  lines: PayStatementLineDto[];
}) {
  return (
    // A long account of money: no line between its amounts (follow-up 370).
    <ul
      id={id}
      className="flex flex-col md:rounded-tarjeta md:border md:border-borde md:px-4"
    >
      {conceptsOf(lines).flatMap((concept) =>
        concept.lines.map((line, index) => (
          // Lines have no identity of their own; their order is the statement's.
          <li
            key={`${concept.key}-${index}`}
            className="flex items-center justify-between gap-3 py-3"
          >
            <span className="min-w-0 tipo-titulo-fila">
              <Facts>{line.detail}</Facts>
            </span>
            <span className="tipo-compacto-500 whitespace-nowrap tabular">
              {formatBolivianos(line.amountCentavos)}
            </span>
          </li>
        )),
      )}
    </ul>
  );
}
