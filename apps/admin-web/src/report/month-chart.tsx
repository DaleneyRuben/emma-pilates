import { cn } from "../lib/cn";
import { formatMonth, monthName } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";
import type { ReportMonth } from "./report-range";

const shortMonth = (month: string) => {
  const name = monthName(month);
  return `${name.charAt(0).toLocaleUpperCase("es")}${name.slice(1, 3)}`;
};

const describe = (month: ReportMonth) =>
  `${formatMonth(month.month)}: entró ${formatBolivianos(month.incomeCentavos)}, salió ${formatBolivianos(month.expensesCentavos)}`;

const tones = { income: "bg-primario", expenses: "bg-destacado" } as const;

function Key({ tone, children }: { tone: string; children: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={cn("size-3.5 shrink-0 rounded-[4px]", tone)}
      />
      {children}
    </li>
  );
}

/**
 * AW16's "Mes por mes" (9F): what came in and went out each Bolivia month,
 * side by side, never red. The table under it has the exact figures.
 */
export function MonthChart({ months }: { months: readonly ReportMonth[] }) {
  const most = Math.max(
    1,
    ...months.flatMap((month) => [
      month.incomeCentavos,
      month.expensesCentavos,
    ]),
  );
  const bar = (tone: string, centavos: number) => (
    <span
      className={cn("w-full max-w-[56px] min-w-0 rounded-t-[8px]", tone)}
      style={{ height: `${(centavos / most) * 100}%` }}
    />
  );
  return (
    <figure
      aria-label="Mes por mes"
      className="m-0 flex flex-col gap-4 rounded-tarjeta border border-borde bg-superficie px-[18px] py-4 tipo-cuerpo text-texto md:px-6"
    >
      <ul className="flex items-center gap-[18px]">
        <Key tone={tones.income}>Entró</Key>
        <Key tone={tones.expenses}>Salió</Key>
      </ul>
      <div className="flex gap-1">
        {months.map((month) => (
          <div
            key={month.month}
            role="img"
            aria-label={describe(month)}
            className="min-w-0 flex-1 text-center"
          >
            <div className="flex h-[124px] items-end justify-center gap-1 px-1 min-[700px]:gap-2.5">
              {bar(tones.income, month.incomeCentavos)}
              {bar(tones.expenses, month.expensesCentavos)}
            </div>
            <p className="mt-2">{shortMonth(month.month)}</p>
          </div>
        ))}
      </div>
    </figure>
  );
}
