import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";

// Follow-up 345: a list on a closed card with a fine line; its columns'
// names in small capitals over rows of at least 52 px (W25) divided by the
// same line. On the phone a table drawn by hand stacks each row's cells with their column
// name (`data-label`); DataTable's lists draw ListRow there instead.
export function Table({
  className,
  lead,
  footer,
  flat = false,
  ...props
}: ComponentProps<"table"> & {
  lead?: ReactNode;
  footer?: ReactNode;
  /** The phone's list of rows: no card, between two lines. */
  flat?: boolean;
}) {
  return (
    <div
      data-slot="table-container"
      className={
        flat
          ? "border-y border-borde md:overflow-hidden md:rounded-tarjeta md:border md:bg-superficie"
          : "w-full overflow-hidden rounded-tarjeta border border-borde bg-superficie"
      }
    >
      {lead === undefined ? null : (
        <div className="border-b border-borde px-4 py-3 tipo-compacto text-texto">
          {lead}
        </div>
      )}
      <table
        data-slot="table"
        className={cn(
          "w-full caption-bottom border-collapse tipo-compacto text-texto max-md:block",
          className,
        )}
        {...props}
      />
      {footer === undefined ? null : (
        <div className="border-t border-borde px-4 py-3">{footer}</div>
      )}
    </div>
  );
}

export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("border-b border-borde max-md:hidden", className)}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("max-md:flex max-md:flex-col", className)}
      {...props}
    />
  );
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-t border-borde transition-colors first:border-t-0 hover:bg-superficie-hundida max-md:block max-md:px-4 max-md:py-2.5",
        className,
      )}
      {...props}
    />
  );
}

// 12 px between columns and 16 at the card's edges.
const cellSides = "px-1.5 first:pl-4 last:pr-4";

export function TableHead({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        cellSides,
        "h-11 text-left align-middle tipo-columna whitespace-nowrap text-texto",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        cellSides,
        "h-[52px] py-2.5 align-middle max-md:flex max-md:h-auto max-md:empty:hidden max-md:justify-between max-md:gap-4 max-md:px-0! max-md:py-1.5 max-md:before:tipo-etiqueta max-md:before:text-texto max-md:before:content-[attr(data-label)]",
        className,
      )}
      {...props}
    />
  );
}
