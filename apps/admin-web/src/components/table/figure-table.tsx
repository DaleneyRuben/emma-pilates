import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { ListRow, type RowCard } from "./list-row";

export type FigureColumn = {
  label: string;
  /** Words sit on the left; figures, which most columns are, on the right. */
  text?: boolean;
  /** Its width, where the browser should not share it out. */
  width?: string;
};

export type FigureRow = {
  key: string;
  /** What a screen reader calls the row, when its first cell is not enough. */
  name?: string;
  cells: readonly ReactNode[];
  /** A sum, heavier than the rows it adds up. */
  total?: boolean;
  /** The same row on the phone. */
  card: Pick<RowCard, "avatar" | "title" | "lines" | "amount">;
};

/**
 * A report's figures (345): a table on the laptop, whose sums only weigh
 * more, and rows with a glyph on the phone.
 */
export function FigureTable({
  label,
  columns,
  rows,
}: {
  label: string;
  columns: readonly FigureColumn[];
  rows: readonly FigureRow[];
}) {
  const narrow = useIsNarrowViewport();
  if (narrow) {
    return (
      <Table flat aria-label={label} className="block">
        <TableBody className="flex flex-col">
          {rows.map((row) => (
            <ListRow key={row.key} aria-label={row.name} {...row.card} />
          ))}
        </TableBody>
      </Table>
    );
  }
  return (
    <Table aria-label={label}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => (
            <TableHead
              key={column.label}
              style={{ width: column.width }}
              className={cn(column.text !== true && "text-right")}
            >
              {column.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.key}
            aria-label={row.name}
            className={cn(row.total && "tipo-titulo-fila")}
          >
            {row.cells.map((cell, index) => (
              <TableCell
                key={columns[index]?.label}
                data-label={columns[index]?.label}
                className={cn(
                  columns[index]?.text !== true &&
                    "text-right whitespace-nowrap tabular",
                )}
              >
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
