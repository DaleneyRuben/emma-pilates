import { useId, useState } from "react";
import { formatMonth } from "../lib/bolivia-time";
import { cn } from "../lib/cn";
import { formatBolivianos } from "../lib/money";
import { useIsNarrowViewport } from "../shell/use-media-query";
import { chartScale, type ReportMonth } from "./report-range";

const shortMonth = (month: string) => {
  const name = formatMonth(month);
  return `${name.charAt(0).toLocaleUpperCase("es")}${name.slice(1, 3)}`;
};

const describe = (month: ReportMonth) =>
  `${formatMonth(month.month)}: ingresos ${formatBolivianos(month.incomeCentavos)}, gastos ${formatBolivianos(month.expensesCentavos)}`;

function Key({ tone }: { tone: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-3 shrink-0 rounded-[3px]", tone)}
    />
  );
}

function Legend() {
  return (
    <ul className="flex items-center gap-4 tipo-secundario text-texto">
      <li className="flex items-center gap-1.5">
        <Key tone="bg-primario" />
        Ingresos
      </li>
      <li className="flex items-center gap-1.5">
        <Key tone="bg-destacado" />
        Gastos
      </li>
    </ul>
  );
}

/** Months whose figures fit over their bars; more read them on hover. */
const labelledMonths = { phone: 3, laptop: 6 };

function Bar({
  tone,
  height,
  width,
  figure,
  end = false,
}: {
  tone: string;
  height: string;
  width: string;
  /** Written over the bar when there is room. */
  figure: string | undefined;
  /** The second of a tight pair: its figure starts where it does. */
  end?: boolean;
}) {
  return (
    <span className={cn("relative w-full", width)} style={{ height }}>
      {figure === undefined ? null : (
        <span
          className={cn(
            "absolute bottom-full pb-1 tipo-pastilla whitespace-nowrap text-texto tabular",
            end ? "left-0" : "left-1/2 -translate-x-1/2",
          )}
        >
          {figure}
        </span>
      )}
      <span className={cn("block h-full min-h-0.5 rounded-t-[4px]", tone)} />
    </span>
  );
}

/**
 * AW16's "Mes por mes": paired flat bars per Bolivia month over the card's
 * whole width (owner, 2026-12-22), income in Rosa profundo and expenses in
 * Rosa empolvado, never red. The legend names them, each bar carries its
 * figure while there is room, every month also reads its figures on hover
 * or focus, and the month table below is the exact view.
 */
export function MonthChart({ months }: { months: readonly ReportMonth[] }) {
  const titleId = useId();
  const narrow = useIsNarrowViewport();
  const [active, setActive] = useState<string | null>(null);
  const { topCentavos, ticksCentavos } = chartScale(
    Math.max(
      ...months.flatMap((month) => [
        month.incomeCentavos,
        month.expensesCentavos,
      ]),
    ),
  );
  const height = (centavos: number) => `${(centavos / topCentavos) * 100}%`;
  const shownIndex = months.findIndex((month) => month.month === active);
  const shown = months[shownIndex];
  const tight = narrow && months.length > 1;
  const labelled =
    months.length <= (narrow ? labelledMonths.phone : labelledMonths.laptop);
  const figure = (centavos: number) => {
    if (!labelled) return undefined;
    const amount = formatBolivianos(centavos);
    return tight ? amount.replace(/^Bs\s/, "") : amount;
  };
  const width =
    months.length === 1
      ? "max-w-[60px] md:max-w-[140px]"
      : "max-w-[34px] md:max-w-[88px]";

  return (
    <figure
      aria-labelledby={titleId}
      className="m-0 flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie px-4 py-4 md:px-5"
    >
      <h2 id={titleId} className="tipo-titulo-seccion text-texto">
        Mes por mes
      </h2>
      <Legend />
      <div className="flex gap-3 pt-6">
        <div
          aria-hidden="true"
          className="relative h-[178px] w-[74px] shrink-0 tipo-secundario text-texto tabular"
        >
          {ticksCentavos.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 whitespace-nowrap"
              style={{ bottom: height(tick) }}
            >
              {formatBolivianos(tick)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="flex h-[178px] border-b border-borde">
            {months.map((month) => (
              <div
                key={month.month}
                role="img"
                aria-label={describe(month)}
                tabIndex={0}
                onMouseEnter={() => setActive(month.month)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(month.month)}
                onBlur={() => setActive(null)}
                className="flex min-w-0 flex-1 items-end justify-center gap-1 rounded-t-[8px] px-0.5 hover:bg-superficie-hundida focus-visible:shadow-foco md:gap-1.5"
              >
                <Bar
                  tone="bg-primario"
                  width={width}
                  height={height(month.incomeCentavos)}
                  figure={figure(month.incomeCentavos)}
                />
                <Bar
                  tone="bg-destacado"
                  width={width}
                  height={height(month.expensesCentavos)}
                  figure={figure(month.expensesCentavos)}
                  end={tight}
                />
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="flex pt-1.5">
            {months.map((month) => (
              <span
                key={month.month}
                className="min-w-0 flex-1 text-center tipo-secundario text-texto"
              >
                {shortMonth(month.month)}
              </span>
            ))}
          </div>
          {shown === undefined ? null : (
            <div
              role="tooltip"
              // Above the hovered month, kept inside the plot at the edges.
              style={{
                left: `${((shownIndex + 0.5) / months.length) * 100}%`,
                transform: `translateX(-${((shownIndex + 0.5) / months.length) * 100}%)`,
              }}
              className="pointer-events-none absolute top-0 z-10 flex flex-col gap-0.5 rounded-control border border-borde-fuerte bg-superficie px-3 py-2 tipo-secundario whitespace-nowrap text-texto tabular"
            >
              <span className="tipo-titulo-fila">
                {formatMonth(shown.month)}
              </span>
              <span className="flex items-center gap-1.5">
                <Key tone="bg-primario" />
                {`Ingresos ${formatBolivianos(shown.incomeCentavos)}`}
              </span>
              <span className="flex items-center gap-1.5">
                <Key tone="bg-destacado" />
                {`Gastos ${formatBolivianos(shown.expensesCentavos)}`}
              </span>
            </div>
          )}
        </div>
      </div>
    </figure>
  );
}
