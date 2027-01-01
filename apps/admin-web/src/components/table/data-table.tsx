import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table";
import { EmptyState } from "../ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import {
  narrowViewportQuery,
  useMediaQuery,
} from "../../shell/use-media-query";
import { CompactRow } from "./compact-row";
import type { PageWindow } from "./pagination";
import { ListRow, type RowCard } from "./list-row";
import { TablePagination, type RangeLabel } from "./table-pagination";

declare module "@tanstack/react-table" {
  // Money and dates sit on the right (design system → Table convention).
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the interface must keep TanStack's type parameters.
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: "right";
    /**
     * FIX-088 (Tablas en celular A): the column's place in the phone card.
     * By default the first column is the title, «Estado» the status, a
     * column without a header the actions, and the rest the detail line.
     */
    card?: CardPart;
    /** Order inside the detail line; column order by default. */
    cardOrder?: number;
    /** A word before a figure that reads ambiguously alone («Contado»). */
    cardLabel?: string;
  }
}

export type CardPart = "title" | "detail" | "status" | "actions" | "hidden";

type DataTableProps<Row> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- TanStack's accessor columns carry their own value type per column.
  columns: ColumnDef<Row, any>[];
  rows: Row[];
  rowId: (row: Row) => string;
  emptyMessage?: ReactNode;
  /** The whole row opens the record (design system → Table convention). */
  onRowClick?: (row: Row) => void;
  /** Rows the click opens; the others stay plain (every row by default). */
  canClickRow?: (row: Row) => boolean;
  /** FIX-089 (ListaC): a person list's 40 px circle in the phone card. */
  avatar?: (row: Row) => ReactNode;
  /** The row drawn by hand, where its columns would not say it well. */
  card?: (row: Row) => RowCard;
  /** The columns' widths as a CSS grid; the browser shares them otherwise. */
  template?: string;
  /** Pixels between a `template`'s columns; 12 by default. */
  columnGap?: number;
  /** Rows instead of the table, whatever the width. */
  asRows?: boolean;
  /** Where the columns do not fit; the phone by default. */
  rowsQuery?: string;
  /** The row whose record is open beside the list. */
  selectedId?: string;
  /** Extra attributes for a row, such as AW151's tint for a difference. */
  rowProps?: (row: Row) => ComponentProps<"tr">;
  /** A month view (AW151) shows every row and its own summary instead. */
  pagination?: PageWindow & {
    onPageChange: (page: number) => void;
    rangeLabel?: RangeLabel;
  };
};

// The columns of a `template` are the grid's, so its cells keep no sides.
const gridRow = "grid items-center px-4";
const gridCell = "block h-auto p-0 first:pl-0 last:pr-0";

/**
 * A list (design system → List pages): TanStack Table owns the row model,
 * the caller owns the page window (from the route search) and the data (from
 * TanStack Query). It is a table where its columns fit and rows (ListRow)
 * where they do not: on the phone, and beside an open record.
 */
export function DataTable<Row>({
  columns,
  rows,
  rowId,
  emptyMessage = "No hay registros.",
  onRowClick,
  canClickRow = () => true,
  avatar,
  card,
  template,
  columnGap = 12,
  asRows = false,
  rowsQuery = narrowViewportQuery,
  selectedId,
  rowProps,
  pagination,
}: DataTableProps<Row>) {
  // TanStack Table hands back functions the React Compiler cannot memoize;
  // this app does not use the compiler.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
    columns,
    getRowId: rowId,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount: pagination?.totalItems ?? rows.length,
  });

  const narrow = useMediaQuery(rowsQuery);
  const compact = narrow || asRows;
  const headerLabel = (columnId: string): string => {
    const header = table.getColumn(columnId)?.columnDef.header;
    return typeof header === "string" ? header : "";
  };
  const grid =
    template === undefined
      ? undefined
      : { gridTemplateColumns: template, columnGap };
  const clickOf = (row: Row) =>
    onRowClick !== undefined && canClickRow(row)
      ? () => onRowClick(row)
      : undefined;
  const pages =
    pagination === undefined ? null : (
      <TablePagination {...pagination} shown={rows.length} />
    );

  if (rows.length === 0) {
    return (
      <div className="flex flex-col gap-3.5">
        <EmptyState
          title={typeof emptyMessage === "string" ? emptyMessage : undefined}
        >
          {typeof emptyMessage === "string" ? undefined : (
            // A message of two lines leads with its first one as the title.
            <div
              data-titled=""
              className="[&>span:not(:has(span))]:tipo-titulo-seccion [&>span>span:first-child]:mb-1 [&>span>span:first-child]:tipo-titulo-seccion"
            >
              {emptyMessage}
            </div>
          )}
        </EmptyState>
        {pages}
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex flex-col gap-3.5">
        <Table flat className="block">
          <TableBody className="flex flex-col">
            {table.getRowModel().rows.map((row) => {
              const extra = rowProps?.(row.original) ?? {};
              const shown = card?.(row.original);
              const selected = row.id === selectedId;
              const shared = {
                "data-row-id": row.id,
                selected,
                onClick: clickOf(row.original),
              };
              const keepsChevron = onRowClick !== undefined;
              return shown === undefined ? (
                <CompactRow
                  key={row.id}
                  row={row}
                  extra={extra}
                  avatar={avatar?.(row.original)}
                  {...shared}
                />
              ) : (
                <ListRow
                  key={row.id}
                  {...extra}
                  {...shown}
                  {...shared}
                  keepsChevron={keepsChevron}
                  status={shown.status?.(selected)}
                />
              );
            })}
          </TableBody>
        </Table>
        {pages}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <Table className={grid === undefined ? undefined : "block"}>
        <TableHeader className={grid === undefined ? undefined : "block"}>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              style={grid}
              className={cn(
                "hover:bg-transparent",
                grid !== undefined && gridRow,
              )}
            >
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={cn(
                    header.column.columnDef.meta?.align === "right" &&
                      "text-right",
                    grid !== undefined &&
                      "flex items-center p-0 whitespace-normal first:pl-0 last:pr-0",
                    grid !== undefined &&
                      header.column.columnDef.meta?.align === "right" &&
                      "justify-end",
                  )}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody className={grid === undefined ? undefined : "block"}>
          {table.getRowModel().rows.map((row) => {
            const extra = rowProps?.(row.original) ?? {};
            const onClick = clickOf(row.original);
            return (
              <TableRow
                key={row.id}
                data-row-id={row.id}
                data-selected={row.id === selectedId ? "" : undefined}
                {...extra}
                style={grid}
                onClick={onClick}
                className={cn(
                  onClick === undefined ? undefined : "cursor-pointer",
                  grid !== undefined && [gridRow, "min-h-[52px] py-2.5"],
                  "data-selected:bg-primario data-selected:text-sobre-primario data-selected:hover:bg-primario",
                  // RW-pagos-menu: 4 px of air around it, corners of 16. The
                  // ring keeps the columns where they were.
                  grid !== undefined &&
                    "data-selected:rounded-[20px] data-selected:border-transparent data-selected:shadow-[inset_0_0_0_4px_var(--color-superficie)] has-[[aria-haspopup=menu][data-state=open]]:rounded-[20px] has-[[aria-haspopup=menu][data-state=open]]:border-transparent has-[[aria-haspopup=menu][data-state=open]]:shadow-[inset_0_0_0_4px_var(--color-superficie)]",
                  // The row whose «⋯» is open.
                  "group/fila has-[[aria-haspopup=menu][data-state=open]]:bg-primario has-[[aria-haspopup=menu][data-state=open]]:text-sobre-primario",
                  extra.className,
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      grid !== undefined && gridCell,
                      cell.column.columnDef.meta?.align === "right" &&
                        "md:text-right",
                    )}
                    data-label={headerLabel(cell.column.id)}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {pages}
    </div>
  );
}
