import type { MonthKpisDto } from "@pilates/api-contracts";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { monthName } from "../lib/bolivia-time";
import { classesWords, type MonthWords } from "./month-words";

const tallest = 101;

const shortMonth = (month: string) => {
  const name = monthName(month);
  return `${name.charAt(0).toLocaleUpperCase("es")}${name.slice(1, 3)}`;
};

type Point = { month: string; sessionsHeld: number | null };

/** The classes of the month and of the two before it, as bars. */
function ClassBars({ points }: { points: readonly Point[] }) {
  // 3-A10-12: a month still loading has no bar, not a zero.
  const known = points.filter(
    (point): point is { month: string; sessionsHeld: number } =>
      point.sessionsHeld !== null,
  );
  const most = Math.max(1, ...known.map((point) => point.sessionsHeld));
  return (
    <ul
      aria-label="Clases dadas"
      className="flex h-[176px] shrink-0 items-end justify-center gap-[26px] text-center tipo-cuerpo md:gap-[22px] md:px-1.5 min-[1280px]:gap-[34px]"
    >
      {known.map(({ month, sessionsHeld }) => (
        <li key={month} className="flex flex-col items-center gap-1.5">
          <span className="tipo-titulo-bloque">{sessionsHeld}</span>
          <span
            aria-hidden="true"
            style={{ height: Math.round((sessionsHeld / most) * tallest) }}
            className={cn(
              "w-[58px] rounded-t-[8px] min-[1280px]:w-[74px]",
              month === points.at(-1)?.month ? "bg-primario" : "bg-destacado",
            )}
          />
          <span>{shortMonth(month)}</span>
        </li>
      ))}
    </ul>
  );
}

/** 9F: the month's classes in words, with the question under them. */
export function MonthClasses({
  kpis,
  words,
  points,
  children,
}: {
  kpis: MonthKpisDto;
  words: MonthWords;
  points: readonly Point[];
  children?: ReactNode;
}) {
  const { held, cancelled } = classesWords(kpis, words);
  return (
    <div className="flex flex-col gap-5 rounded-tarjeta border border-borde bg-superficie px-[18px] py-5 text-texto md:flex-row md:items-center md:gap-[34px] md:px-[26px] md:py-[22px] min-[1280px]:gap-14">
      {kpis.sessionsHeld === 0 ? null : <ClassBars points={points} />}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="tipo-frase">{held}</p>
        {cancelled === null ? null : <p className="tipo-cuerpo">{cancelled}</p>}
        {children}
      </div>
    </div>
  );
}
