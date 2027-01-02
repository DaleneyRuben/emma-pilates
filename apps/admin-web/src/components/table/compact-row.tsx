import { flexRender, type Cell, type Row } from "@tanstack/react-table";
import type { ComponentProps, ReactNode } from "react";
import type { CardPart } from "./data-table";
import { ListRow } from "./list-row";

const statusHeaders = new Set(["Estado", "Resultado"]);

// The default place of a column in the card (see `ColumnMeta.card`).
function partOf<Data>(cell: Cell<Data, unknown>, index: number): CardPart {
  const { meta, header } = cell.column.columnDef;
  if (meta?.card !== undefined) return meta.card;
  if (index === 0) return "title";
  if (typeof header === "string" && statusHeaders.has(header)) {
    return "status";
  }
  if (header === "" || header === undefined) return "actions";
  return "detail";
}

const render = <Data,>(cell: Cell<Data, unknown>) =>
  flexRender(cell.column.columnDef.cell, cell.getContext());

/**
 * FIX-088 (Tablas en celular A): a table's row as a list row, from its
 * columns: the first one is the title, the details join in one line with
 * « · », «Estado» is the tag and a column with no name the row's actions.
 */
export function CompactRow<Data>({
  row,
  extra,
  avatar,
  selected,
  onClick,
  "data-row-id": rowId,
}: {
  row: Row<Data>;
  extra: ComponentProps<"tr">;
  /** A person list's circle; the title's own small photo then hides. */
  avatar?: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  "data-row-id"?: string;
}) {
  const cells = row.getVisibleCells().map((cell, index) => ({
    cell,
    part: partOf(cell, index),
    order: cell.column.columnDef.meta?.cardOrder ?? 100 + index,
  }));
  const of = (part: CardPart) => {
    const found = cells
      .filter((entry) => entry.part === part)
      .sort((a, b) => a.order - b.order);
    return found.length === 0 ? undefined : found;
  };
  const drawn = (part: CardPart) =>
    of(part)?.map(({ cell }) => <span key={cell.id}>{render(cell)}</span>);
  return (
    <ListRow
      {...extra}
      data-row-id={rowId}
      avatar={avatar}
      title={drawn("title")}
      status={drawn("status")}
      actions={drawn("actions")}
      selected={selected}
      onClick={onClick}
      detail={
        of("detail") === undefined ? undefined : (
          <span className="datos [&>span>span:not(:empty)~span:not(:empty)]:before:absolute [&>span>span:not(:empty)~span:not(:empty)]:before:left-0 [&>span>span:not(:empty)~span:not(:empty)]:before:w-(--punto) [&>span>span:not(:empty)~span:not(:empty)]:before:text-center [&>span>span:not(:empty)~span:not(:empty)]:before:content-['·'] [&>span>span>*]:inline [&>span>span>*>*]:inline [&>span>span>*>*+*]:before:content-['_·_']">
            <span>
              {of("detail")?.map(({ cell }) => {
                const label = cell.column.columnDef.meta?.cardLabel;
                return (
                  <span key={cell.id} className="empty:hidden">
                    {label === undefined ? null : (
                      <span data-card-label="">{`${label} `}</span>
                    )}
                    {render(cell)}
                  </span>
                );
              })}
            </span>
          </span>
        )
      }
    />
  );
}
