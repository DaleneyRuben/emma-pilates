import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { useIsNarrowViewport } from "../shell/use-media-query";

type PlainRow = {
  key: string;
  name: string;
  /** One for each column; `null` when there is none. */
  figures: readonly (string | null)[];
  /** A sum, heavier than the rows it adds up. */
  total?: boolean;
};

const rowClass = "border-b border-borde last:border-b-0 max-md:border-linea";

/** «Noviembre Bs 630 · Octubre Bs 490», leaving out what there is not. */
function JoinedFigures({
  columns,
  figures,
}: {
  columns: readonly string[];
  figures: PlainRow["figures"];
}) {
  const parts = columns.flatMap((column, index) => {
    const figure = figures[index] ?? null;
    return figure === null ? [] : [`${column} ${figure}`];
  });
  return parts.map((part, index) => (
    <span key={part}>
      <span className="whitespace-nowrap">
        {part}
        {index < parts.length - 1 ? " ·" : ""}
      </span>{" "}
    </span>
  ));
}

/**
 * 9F: what each figure is and how much. On the phone a row of several
 * figures says them in a line under its name.
 */
export function PlainTable({
  label,
  first,
  columns,
  rows,
  width = "180px",
}: {
  label: string;
  /** What the rows are, for a screen reader: the first column has no title. */
  first: string;
  columns: readonly string[];
  rows: readonly PlainRow[];
  width?: string;
}) {
  const narrow = useIsNarrowViewport();
  const joined = narrow && columns.length > 1;
  const cell = (children: ReactNode, index: number) => (
    <td
      key={columns[index]}
      className={cn(
        "py-[11px] whitespace-nowrap tabular",
        narrow && "text-right",
      )}
    >
      {children}
    </td>
  );
  return (
    <div className="rounded-tarjeta border border-borde bg-superficie px-4 py-1 md:px-5">
      <table aria-label={label} className="w-full tipo-cuerpo text-texto">
        <thead className={cn(joined && "sr-only")}>
          <tr className="border-b border-borde">
            <th scope="col">
              <span className="sr-only">{first}</span>
            </th>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                style={{ width: narrow ? undefined : width }}
                className={cn(
                  "py-[11px] tipo-titulo-fila",
                  narrow ? "text-right" : "text-left",
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, name, figures, total = false }) =>
            joined ? (
              <tr key={key} className={rowClass}>
                <td className="py-[11px]">
                  <p className="tipo-titulo-fila">{name}</p>
                  <p className={cn(total && "tipo-compacto-500")}>
                    <JoinedFigures columns={columns} figures={figures} />
                  </p>
                </td>
              </tr>
            ) : (
              <tr
                key={key}
                className={cn(rowClass, total && "tipo-titulo-fila")}
              >
                <td className="py-[11px] pr-4 wrap-break-word">{name}</td>
                {figures.map((figure, index) => cell(figure ?? "—", index))}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}
