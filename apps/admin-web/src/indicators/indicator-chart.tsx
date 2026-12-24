import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { formatMonth } from "../lib/bolivia-time";

// Recharts paints SVG attributes, which read the theme's own colours.
const bars = "var(--color-primario)";
const words = "var(--color-texto)";
const ground = "var(--color-borde)";

const shortMonth = (month: string) => {
  const name = formatMonth(month);
  return `${name.charAt(0).toLocaleUpperCase("es")}${name.slice(1, 3)}`;
};

export function IndicatorChart({
  points,
}: {
  points: readonly { month: string; sessionsHeld: number | null }[];
}) {
  return (
    <figure
      aria-label="Clases dictadas"
      className="m-0 flex min-w-0 flex-col gap-3.5 rounded-tarjeta border border-borde bg-superficie px-5 py-4"
    >
      <h2 className="tipo-titulo-seccion text-texto">Clases dictadas</h2>
      <div className="h-[214px] w-full min-w-0 tipo-secundario">
        <ResponsiveContainer
          width="100%"
          height={214}
          initialDimension={{ width: 480, height: 214 }}
        >
          <BarChart
            data={points.map((point) => ({
              month: shortMonth(point.month),
              sessionsHeld: point.sessionsHeld,
            }))}
            accessibilityLayer
            barCategoryGap="28%"
            margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
          >
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: ground }}
              tick={{ fill: words }}
            />
            <YAxis
              allowDecimals={false}
              width={36}
              tickLine={false}
              axisLine={false}
              tick={{ fill: words }}
            />
            <Bar
              dataKey="sessionsHeld"
              fill={bars}
              maxBarSize={104}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
