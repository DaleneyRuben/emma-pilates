import { Facts } from "../components/ui/facts";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { LoadingCards } from "../components/page/loading-tiles";
import { PageHeader } from "../components/page/page-header";
import { QueryFailure } from "../components/page/query-failure";
import { InlineError } from "../components/ui/inline-error";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { EmptyCard } from "../components/ui/empty-card";
import { SummaryRow, SummaryRows } from "../components/panel/summary-rows";
import { boliviaMonth } from "../lib/bolivia-time";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import { monthResultQueryOptions } from "../report/finance-queries";
import { staffProfileQueryOptions } from "../session/staff-profile-query";
import { ProjectionSection } from "./projection-section";
import { simulateMonth, type SimulatorInput } from "./simulate-month";

const cardClass =
  "flex flex-col gap-3.5 rounded-tarjeta border border-borde bg-superficie p-6 text-texto";

// The owner's opening month: 33 classes a week, 4 students paying about Bs 70
// a class (diagnosis 3.4), Trainer pay of Bs 65 with up to 4 students and
// Bs 8 from the fifth (decisions section 8), fixed costs Bs 21,175, tax 16 %.
const opening = {
  classesPerWeek: "33",
  studentsPerClass: "4",
  clientPricePerClass: "70",
  trainerClassPay: "65",
  includedStudents: "4",
  extraStudentPay: "8",
  fixedCosts: "21175",
  taxRate: "16",
};

type Draft = typeof opening;

/** What the form says; the Nutritionist's cost comes from the month. */
type Assumptions = Omit<SimulatorInput, "nutritionistCostCentavos">;

const whole = (text: string): number | null =>
  /^\d+$/.test(text.trim()) ? Number(text) : null;

const amount = (text: string): number | null => {
  const value = whole(text);
  return value === null ? null : value * 100;
};

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    // A longer name beside it leaves the boxes level.
    <div className="flex flex-col justify-end gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

// The draft as the calculation's input, or null while a field is not a
// whole number or the tax is 100 % or more.
function parseDraft(draft: Draft): Assumptions | null {
  const classesPerWeek = whole(draft.classesPerWeek);
  const studentsPerClass = whole(draft.studentsPerClass);
  const clientPricePerClassCentavos = amount(draft.clientPricePerClass);
  const classCentavos = amount(draft.trainerClassPay);
  const includedStudents = whole(draft.includedStudents);
  const extraStudentCentavos = amount(draft.extraStudentPay);
  const fixedCostsCentavos = amount(draft.fixedCosts);
  const taxRatePercent = whole(draft.taxRate);
  if (
    classesPerWeek === null ||
    studentsPerClass === null ||
    clientPricePerClassCentavos === null ||
    classCentavos === null ||
    includedStudents === null ||
    extraStudentCentavos === null ||
    fixedCostsCentavos === null ||
    taxRatePercent === null ||
    taxRatePercent >= 100
  ) {
    return null;
  }
  return {
    classesPerWeek,
    studentsPerClass,
    clientPricePerClassCentavos,
    trainerPay: { classCentavos, includedStudents, extraStudentCentavos },
    fixedCostsCentavos,
    taxRatePercent,
  };
}

function Result({ input }: { input: SimulatorInput }) {
  const { fixedCostsCentavos, nutritionistCostCentavos, taxRatePercent } =
    input;
  const month = simulateMonth(input);
  const titleId = useId();
  const breakEvenId = useId();
  return (
    <section aria-labelledby={titleId} className={cardClass}>
      <h2 id={titleId} className="tipo-etiqueta">
        Quedaría al mes
      </h2>
      <p className="-mt-1.5 tipo-cifra-grande whitespace-nowrap">
        {formatSignedBolivianos(month.resultCentavos)}
      </p>
      <p className="-mt-1.5 tipo-secundario tabular">
        <Facts>{`${month.classes} clases · ingreso ${formatBolivianos(month.incomeCentavos)}`}</Facts>
      </p>
      {/* FIX-091 (W12 A): one row each under the result. */}
      <SummaryRows>
        <SummaryRow label="Entraría" figure>
          {formatBolivianos(month.incomeCentavos)}
        </SummaryRow>
        <SummaryRow label="Saldría" figure>
          {formatBolivianos(month.costCentavos)}
        </SummaryRow>
      </SummaryRows>
      <section
        aria-labelledby={breakEvenId}
        className="flex flex-col gap-1 rounded-tarjeta border border-borde bg-suave p-3.5"
      >
        <h3 id={breakEvenId} className="tipo-etiqueta">
          Necesitas
        </h3>
        <p className="tipo-titulo-seccion whitespace-nowrap">
          {formatBolivianos(month.breakEvenCentavos)}
        </p>
        <p className="tipo-secundario">
          Ingreso en caja que cubre los costos fijos, las instructoras, la
          nutricionista y el impuesto
        </p>
        {/* FIX-088: the owner's check in words and bolivianos. */}
        <p className="tipo-secundario tabular">
          {`(costos fijos ${formatBolivianos(fixedCostsCentavos)} + pago a instructoras ${formatBolivianos(month.trainersCostCentavos)} + nutricionista ${formatBolivianos(nutritionistCostCentavos)}) ÷ (1 − ${taxRatePercent} % de impuesto) = ${formatBolivianos(month.breakEvenCentavos)}`}
        </p>
      </section>
    </section>
  );
}

// AW42 «Simulador» (STU-004, ADR-0103). AW37 is Equipos. The calculation lives in
// @pilates/studio-economics and nothing leaves the browser; the one figure it
// reads is the month's Nutritionist cost. The costs typed here are a what-if,
// so only the formula is Finanzas' own, not the number.
export function SimulatorPage() {
  const profile = useQuery(staffProfileQueryOptions());
  const [draft, setDraft] = useState(opening);
  const change = (key: keyof Draft) => (value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const assumptionsId = useId();
  const assumptions = parseDraft(draft);
  const finance = useQuery({
    ...monthResultQueryOptions(boliviaMonth()),
    enabled: profile.data?.role === "administrator",
  });
  const input: SimulatorInput | null =
    assumptions === null || finance.data === undefined
      ? null
      : {
          ...assumptions,
          nutritionistCostCentavos: finance.data.nutritionistCostCentavos,
        };

  if (profile.data !== undefined && profile.data.role !== "administrator") {
    return (
      <div className="flex flex-col gap-3 md:gap-5">
        <PageHeader title="Simulador" />
        <div role="alert">
          <EmptyCard size="large">
            No tienes permiso para ver esta sección.
          </EmptyCard>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <PageHeader
        title="Simulador"
        subtitle="Nada se guarda: es un cálculo de este momento."
      />
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby={assumptionsId} className={cardClass}>
          <h2 id={assumptionsId} className="tipo-titulo-seccion text-texto">
            Tus supuestos
          </h2>
          <div className="grid gap-3.5 md:grid-cols-2">
            <Field
              label="Clases por semana"
              value={draft.classesPerWeek}
              onChange={change("classesPerWeek")}
            />
            <Field
              label="Clientas por clase"
              value={draft.studentsPerClass}
              onChange={change("studentsPerClass")}
            />
            <Field
              label="Precio por clase para la clienta (Bs)"
              value={draft.clientPricePerClass}
              onChange={change("clientPricePerClass")}
            />
            <Field
              label="Pago por clase a la instructora (Bs)"
              value={draft.trainerClassPay}
              onChange={change("trainerClassPay")}
            />
            <Field
              label="Clientas incluidas en el pago"
              value={draft.includedStudents}
              onChange={change("includedStudents")}
            />
            <Field
              label="Pago por clienta extra (Bs)"
              value={draft.extraStudentPay}
              onChange={change("extraStudentPay")}
            />
            <Field
              label="Costos fijos (Bs)"
              value={draft.fixedCosts}
              onChange={change("fixedCosts")}
            />
            <Field
              label="Impuestos (%)"
              value={draft.taxRate}
              onChange={change("taxRate")}
            />
          </div>
        </section>
        {assumptions === null ? (
          <InlineError>
            Escribe números enteros. El impuesto tiene que ser menor que 100.
          </InlineError>
        ) : input !== null ? (
          <Result input={input} />
        ) : finance.isError ? (
          <QueryFailure
            error={finance.error}
            what="el costo de la nutricionista"
            onRetry={() => void finance.refetch()}
          />
        ) : (
          <LoadingCards count={1}>
            Cargando el costo de la nutricionista…
          </LoadingCards>
        )}
      </div>
      {input === null ? null : <ProjectionSection input={input} />}
    </div>
  );
}
