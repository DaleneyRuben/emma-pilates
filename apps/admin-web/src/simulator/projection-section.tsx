import {
  projectMonths,
  type ProjectionScenario,
} from "@pilates/studio-economics/project-months";
import { FigureTable } from "../components/table/figure-table";
import { RowGlyph } from "../components/ui/icon-disc";
import { ChartColumn } from "../components/ui/icons";
import { cn } from "../lib/cn";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import type { SimulatorInput } from "./simulate-month";

const scenarioLabel: Record<ProjectionScenario, string> = {
  low: "Bajo",
  base: "Base",
  high: "Alto",
};

// STU-005. Computed from the form in the browser. There is no request, so
// the section has no loading spinner and no network error of its own.
export function ProjectionSection({ input }: { input: SimulatorInput }) {
  const rows = projectMonths(input);
  return (
    <section aria-label="Proyección" className="flex flex-col gap-3">
      <h2 className="tipo-titulo-bloque text-texto">Proyección</h2>
      <p className="tipo-secundario text-texto">
        El mes de arriba se repite. Bajo es el 80 % de las clientas y Alto el
        120 %, con un tope de 12 por clase.
      </p>
      <FigureTable
        label="Proyección a 3, 6 y 12 meses"
        columns={[
          { label: "Meses", text: true, width: "80px" },
          { label: "Escenario", text: true, width: "110px" },
          { label: "Ingreso" },
          { label: "Costos" },
          { label: "Impuesto" },
          { label: "Resultado" },
        ]}
        rows={rows.map((row) => {
          const scenario = scenarioLabel[row.scenario];
          const income = formatBolivianos(row.revenueCentavos);
          const costs = formatBolivianos(row.costCentavos);
          const tax = formatBolivianos(row.taxCentavos);
          const loss = row.resultCentavos < 0 && "text-peligro";
          const result = formatSignedBolivianos(row.resultCentavos);
          return {
            key: `${row.months}-${row.scenario}`,
            name: `${row.months} meses ${scenario}`,
            cells: [
              row.months,
              <span key="scenario" className="tipo-compacto-500">
                {scenario}
              </span>,
              income,
              costs,
              tax,
              <span key="result" className={cn("tipo-compacto-500", loss)}>
                {result}
              </span>,
            ],
            card: {
              avatar: <RowGlyph icon={ChartColumn} />,
              title: `${row.months} meses · ${scenario}`,
              lines: [`Ingreso ${income} · costos ${costs}`, `Impuesto ${tax}`],
              amount: <span className={cn(loss)}>{result}</span>,
            },
          };
        })}
      />
    </section>
  );
}
