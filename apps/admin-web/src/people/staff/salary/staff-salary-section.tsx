import type { StaffSalariesDto } from "@pilates/api-contracts";
import { useId, useState } from "react";
import { ExampleHint } from "../../../components/form/example-hint";
import { fieldMessageClass } from "../../../components/form/form";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Select } from "../../../components/ui/select";
import { TextLink } from "../../../components/ui/text-link";
import { addMonths, monthName } from "../../../lib/bolivia-time";
import { formatBolivianos } from "../../../lib/money";
import type { StaffRole } from "../../people-search";
import { StaffFormSection } from "../staff-form-section";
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
      "Su pago del mes es este monto por cada evaluación. Cuenta también cuando la clienta no vino y no avisó. Al pagar, puedes ajustar el monto.",
  },
};

const capitalized = (text: string) =>
  text.charAt(0).toLocaleUpperCase("es") + text.slice(1);

// «Noviembre y los meses anteriores se siguen pagando con Bs 2.800.»
function keptLine(data: StaffSalariesDto, from: string): string | null {
  const before = addMonths(from, -1);
  const kept = salaryOn(data.history, before);
  if (kept === undefined) return null;
  const amount = formatBolivianos(kept.amountCentavos);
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
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-amount`}>{text.field}</Label>
          <Input
            id={`${id}-amount`}
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={draft.error !== null}
            aria-describedby={`${id}-example`}
            value={draft.amount}
            onChange={(event) => draft.changeAmount(event.target.value)}
          />
          <p id={`${id}-example`} className="tipo-secundario text-texto">
            <ExampleHint example={text.example} />
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-from`}>Desde</Label>
          <Select
            id={`${id}-from`}
            value={draft.from}
            onChange={(event) => draft.changeFrom(event.target.value)}
          >
            {fromMonths(draft.current).map((month) => (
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
      {draft.error === null ? null : (
        <p role="alert" className={fieldMessageClass}>
          {draft.error}
        </p>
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
    <StaffFormSection title="Sueldo">
      {data === undefined ? (
        draft.query.isError ? (
          <p className={fieldMessageClass}>No pudimos leer su sueldo.</p>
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
    </StaffFormSection>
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
        <p className="tipo-cuerpo text-texto">
          {`${text.missing} Escríbelo para que Sueldos › Personal calcule lo que se le debe.`}
        </p>
      ) : (
        <div className="flex flex-col gap-0.5 rounded-tarjeta bg-superficie-hundida px-4 py-3 text-texto">
          <span className="tipo-compacto-600">{text.title}</span>
          <span className="flex flex-wrap items-baseline gap-x-3">
            <span className="tipo-cifra-grande">
              {formatBolivianos(now.amountCentavos)}
            </span>
            <span className="tipo-secundario">{`Desde ${shortMonth(now.effectiveFrom)}`}</span>
          </span>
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
        <TextLink className="self-start rounded-control" onClick={onChange}>
          Cambiar sueldo base
        </TextLink>
      )}
      {data.history.length === 0 ? null : (
        <div className="flex flex-col gap-1.5">
          <h4 id={historyId} className="tipo-compacto-600 text-texto">
            Historial
          </h4>
          <ul aria-labelledby={historyId} className="flex flex-col text-texto">
            {data.history.map((salary) => (
              <li
                key={salary.effectiveFrom}
                className="flex items-baseline justify-between gap-3 border-b border-borde py-2 last:border-b-0"
              >
                <span className="tipo-titulo-fila">
                  {perEvaluation
                    ? `${formatBolivianos(salary.amountCentavos)} por evaluación`
                    : formatBolivianos(salary.amountCentavos)}
                </span>
                <span className="tipo-secundario">{salarySpan(salary)}</span>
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
