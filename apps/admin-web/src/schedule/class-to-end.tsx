import type { ReactNode } from "react";
import type { Icon } from "../components/ui/icons";

/**
 * 16B: the class, or the weekly series, a dialog is about to end. Its day
 * is recognised before anything is read; what follows goes in short rows.
 */
export function ClassToEnd({
  day: { above, large, below },
  name,
  hours,
  trainer,
}: {
  day: { above: string; large: string; below?: string };
  name: string;
  hours: string;
  trainer?: string;
}) {
  return (
    <div className="mt-1.5 flex items-center gap-[18px]">
      <p className="flex min-h-[104px] w-[100px] shrink-0 flex-col items-center justify-center rounded-[22px] bg-destacado py-2 text-sobre-destacado">
        <span className="tipo-columna">{above}</span>{" "}
        <span className="tipo-dia">{large}</span>{" "}
        {below === undefined ? null : (
          <span className="tipo-columna">{below}</span>
        )}
      </p>
      <div className="flex min-w-0 flex-col gap-1 wrap-break-word">
        <p className="tipo-titulo-seccion">{name}</p>
        <div>
          <p className="tabular">{hours}</p>
          {trainer === undefined ? null : <p>{trainer}</p>}
        </div>
      </div>
    </div>
  );
}

/** What ending it does, one fact a row. */
export function Consequences({
  rows,
}: {
  rows: readonly { icon: Icon; text: ReactNode }[];
}) {
  return (
    <ul className="mt-1 flex flex-col divide-y divide-borde border-t border-borde">
      {rows.map(({ icon: RowIcon, text }, index) => (
        <li key={index} className="flex gap-3 py-[11px]">
          <RowIcon size={20} aria-hidden="true" className="shrink-0" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}
