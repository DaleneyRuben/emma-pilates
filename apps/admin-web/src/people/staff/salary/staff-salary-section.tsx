import type { StaffSalariesDto } from "@pilates/api-contracts";
import { useId, useState } from "react";
import { fieldMessageClass } from "../../../components/form/form";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Select } from "../../../components/ui/select";
import { Button } from "../../../components/ui/button";
import { IconDisc } from "../../../components/ui/icon-disc";
import { Banknote, Pencil } from "../../../components/ui/icons";
import { InlineError } from "../../../components/ui/inline-error";
import { NeutralNotice } from "../../../components/ui/neutral-notice";
import { addMonths, monthName } from "../../../lib/bolivia-time";
import { formatBolivianos } from "../../../lib/money";
import type { StaffRole } from "../../people-search";
import { PanelBlock } from "../../../components/panel/summary-rows";
import {
  fromMonths,
  longMonth,
  salaryOn,
  salarySpan,
  shortMonth,
} from "./salary-months";
import type { StaffSalaryDraft } from "./use-staff-salary-draft";

type Words = {
  title: string;
  field: string;
  example: string;
  missing: string;
  footnote?: string;
};

// RW-personal-sueldo, -coordinadora and -nutricionista.
const words: Record<string, Words> = {
  assistant: {
    title: "Sueldo mensual",
    field: "Nuevo sueldo mensual",
    example: "2.800,00",
    missing: "Todavía no tiene sueldo mensual.",
    footnote:
      "Con este sueldo calculamos lo que se le debe en Sueldos › Personal. Al pagar, puedes ajustar el monto.",
  },
  coordinator: {
    title: "Sueldo base",
    field: "Nuevo sueldo base",
    example: "3.500,00",
    missing: "Todavía no tiene sueldo base.",
  },
  nutritionist: {
    title: "Pago por evaluación",
    field: "Nuevo pago por evaluación",
    example: "50,00",
    missing: "Todavía no tiene pago por evaluación.",
    footnote:
      "Su pago del mes es este monto por cada evaluación. Cuenta también cuando la clienta faltó y no avisó. Al pagar, puedes ajustar el monto.",
  },
};

const capitalized = (text: string) =>
  text.charAt(0).toLocaleUpperCase("es") + text.slice(1);

// «Noviembre y los meses anteriores se siguen pagando con Bs 2.800.», or only
// «Noviembre: Bs 2.800.» when an earlier month had another amount (R12, W24).
function keptLine(data: StaffSalariesDto, from: string): string | null {
  const before = addMonths(from, -1);
  const kept = salaryOn(data.history, before);
  if (kept === undefined) return null;
  const amount = formatBolivianos(kept.amountCentavos);
  if (
    data.history.some(
      (salary) =>
        salary.effectiveFrom < kept.effectiveFrom &&
        salary.amountCentavos !== kept.amountCentavos,
    )
  ) {
    const line = `${capitalized(monthName(before))}: ${amount}`;
    return data.kind === "per_evaluation"
      ? `${line} por evaluación.`
      : `${line}.`;
  }
  return data.kind === "per_evaluation"
    ? `Las evaluaciones de ${monthName(before)} y de antes se siguen pagando a ${amount}.`
    : `${capitalized(monthName(before))} y los meses anteriores se siguen pagando con ${amount}.`;
}

function SalaryFields({
  draft,
  data,
  text,
}: {
  draft: StaffSalaryDraft;
  data: StaffSalariesDto;
  text: Words;
}) {
  const id = useId();
  const kept = keptLine(data, draft.from);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-amount`}>{text.field}</Label>
          <Input
            id={`${id}-amount`}
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={draft.error !== null}
            aria-describedby={draft.error === null ? undefined : `${id}-error`}
            placeholder={`Ej.: ${text.example}`}
            value={draft.amount}
            onChange={(event) => draft.changeAmount(event.target.value)}
          />
          {draft.error === null ? null : (
            <p id={`${id}-error`} role="alert" className={fieldMessageClass}>
              {draft.error}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-from`}>Desde</Label>
          <Select
            id={`${id}-from`}
            value={draft.from}
            onChange={(event) => draft.changeFrom(event.target.value)}
          >
            {fromMonths(draft.current, data).map((month) => (
              <option key={month} value={month}>
                {longMonth(month)}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {kept === null ? null : (
        <p className="tipo-secundario text-texto">{kept}</p>
      )}
    </div>
  );
}

/**
 * Owner, 2026-11-28 (RW-personal-sueldo*): «Sueldo» in «Editar miembro»
 * for an Assistant, a Coordinator and a Nutritionist: the amount paying
 * this month, a new one from a month on, and what she was paid before.
 */
export function StaffSalarySection({
  draft,
  role,
}: {
  draft: StaffSalaryDraft;
  role: StaffRole;
}) {
  const [changing, setChanging] = useState(false);
  const historyId = useId();
  const text = words[role];
  if (!draft.applies || text === undefined) return null;
  const data = draft.query.data;
  return (
    <PanelBlock title="Sueldo">
      {data === undefined ? (
        draft.query.isError ? (
          <InlineError still>No pudimos leer su sueldo.</InlineError>
        ) : null
      ) : (
        <SalaryBody
          draft={draft}
          data={data}
          text={text}
          coordinator={role === "coordinator"}
          changing={changing}
          onChange={() => setChanging(true)}
          historyId={historyId}
        />
      )}
    </PanelBlock>
  );
}

function SalaryBody({
  draft,
  data,
  text,
  coordinator,
  changing,
  onChange,
  historyId,
}: {
  draft: StaffSalaryDraft;
  data: StaffSalariesDto;
  text: Words;
  coordinator: boolean;
  changing: boolean;
  onChange: () => void;
  historyId: string;
}) {
  const now = salaryOn(data.history, draft.current);
  const perEvaluation = data.kind === "per_evaluation";
  const showFields = !coordinator || changing || now === undefined;
  return (
    <>
      {now === undefined ? (
        <NeutralNotice icon="info" still>
          {`${text.missing} Escríbelo para que Sueldos › Personal calcule lo que se le debe.`}
        </NeutralNotice>
      ) : (
        <div className="flex flex-col gap-1 rounded-tarjeta border border-borde bg-superficie p-3.5 text-texto">
          <span className="tipo-etiqueta">{text.title}</span>
          <span className="tipo-cifra-grande tabular">
            {formatBolivianos(now.amountCentavos)}
          </span>
          <span className="tipo-secundario">{`Desde ${shortMonth(now.effectiveFrom)}`}</span>
        </div>
      )}
      {coordinator ? (
        <p className="tipo-secundario text-texto">
          Además de la base, cada mes se suman Bs 50 u 80 por cada clienta nueva
          y el bono de Bs 400 si se cumple la meta de renovaciones.
        </p>
      ) : null}
      {showFields ? (
        <SalaryFields draft={draft} data={data} text={text} />
      ) : (
        <div>
          <Button variant="neutral" size="sm" onClick={onChange}>
            <Pencil size={16} aria-hidden="true" />
            Cambiar sueldo base
          </Button>
        </div>
      )}
      {data.history.length === 0 ? null : (
        <div className="flex flex-col gap-3 pt-1.5 text-texto">
          <h4 id={historyId} className="tipo-titulo-seccion">
            Historial
          </h4>
          <ul
            aria-labelledby={historyId}
            className="flex flex-col lineas-suaves [--linea-desde:50px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-3.5"
          >
            {data.history.map((salary) => (
              <li
                key={salary.effectiveFrom}
                className="flex items-center gap-2.5 py-1.5"
              >
                <IconDisc>
                  <Banknote size={20} aria-hidden="true" />
                </IconDisc>
                <span className="flex flex-col">
                  <span className="tipo-titulo-fila">
                    {perEvaluation
                      ? `${formatBolivianos(salary.amountCentavos)} por evaluación`
                      : formatBolivianos(salary.amountCentavos)}
                  </span>
                  <span className="tipo-secundario">{salarySpan(salary)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {text.footnote === undefined ? null : (
        <p className="tipo-secundario text-texto">{text.footnote}</p>
      )}
    </>
  );
}
