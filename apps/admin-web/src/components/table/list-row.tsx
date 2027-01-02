import { Facts } from "../ui/facts";
import { ChevronRight } from "../ui/icons";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import {
  smallPhoneQuery,
  useIsNarrowViewport,
  useMediaQuery,
} from "../../shell/use-media-query";

export type RowCard = {
  /** The 40 px circle the row leads with. */
  avatar?: ReactNode;
  title: ReactNode;
  /** Each on its own line under the title. */
  lines?: ReactNode[];
  /** False where `aside` says what the row does. */
  chevron?: boolean;
  /** On the phone too, the tag at the right instead of under the lines. */
  tagBeside?: boolean;
  /** On the laptop too, the tag under the lines. */
  tagBelow?: boolean;
  /** Money at the right; the tag then stays beside it. */
  amount?: ReactNode;
  /** A tag; `selected` asks for the plain word on the solid row. */
  status?: (selected: boolean) => ReactNode;
  /** A link at the row's right end, for a row that opens nothing. */
  aside?: ReactNode;
  /** The row's own actions, under its text (the phone). */
  actions?: ReactNode;
  /** Buttons on a line of their own, from the row's left edge (the phone). */
  foot?: ReactNode;
};

// A soft line over every row but the first and the two that touch the solid
// one, from where its words start (follow-up 370).
const lineClass =
  "relative before:absolute before:top-0 before:right-0 before:left-(--linea-desde) before:h-px before:bg-linea before:content-[''] first:before:hidden data-selected:before:hidden md:before:right-4 md:before:left-[calc(16px+var(--linea-desde))] [[data-selected]+&]:before:hidden";

const cell = "block p-0";

/**
 * A row of a list (follow-up 345): the circle, a name with its lines, a tag
 * and a chevron when it opens something. The tag sits on the right on the
 * laptop and under the lines on the phone; the row whose record is open is
 * solid Rosa profundo.
 */
export function ListRow({
  avatar,
  title,
  lines = [],
  detail,
  amount,
  chevron = true,
  tagBeside = amount !== undefined,
  tagBelow = false,
  status,
  aside,
  actions,
  foot,
  selected = false,
  keepsChevron = false,
  onClick,
  className,
  ...props
}: Omit<ComponentProps<"tr">, "title" | "onClick"> &
  Omit<RowCard, "status"> & {
    status?: ReactNode;
    /** One line that joins several cells, instead of `lines`. */
    detail?: ReactNode;
    selected?: boolean;
    /** Opens nothing among rows that do: the chevron's place stays. */
    keepsChevron?: boolean;
    onClick?: () => void;
  }) {
  const narrow = useIsNarrowViewport();
  const small = useMediaQuery(smallPhoneQuery);
  const phone = small || tagBelow || (narrow && !tagBeside);
  const tag =
    status === undefined || status === null ? null : (
      <span data-part="status" className="shrink-0 tipo-secundario">
        {status}
      </span>
    );
  return (
    <tr
      data-slot="table-row"
      {...props}
      data-compact=""
      data-selected={selected ? "" : undefined}
      aria-current={selected ? "true" : undefined}
      onClick={onClick}
      className={cn(
        "flex min-h-12 items-center gap-2.5 py-2.5 tipo-secundario md:px-4",
        lineClass,
        avatar === undefined ? "[--linea-desde:0px]" : "[--linea-desde:50px]",
        foot !== undefined && "flex-wrap",
        onClick !== undefined && "cursor-pointer",
        selected &&
          "bg-primario text-sobre-primario md:m-1 md:rounded-[16px] md:p-3",
        className,
      )}
    >
      {avatar === undefined ? null : (
        <td data-part="avatar" className={cn(cell, "shrink-0")}>
          {avatar}
        </td>
      )}
      <td className={cn(cell, "min-w-0 flex-1")}>
        <span className="flex flex-col items-start gap-px">
          <span
            data-part="title"
            className={cn(
              "max-w-full tipo-titulo-fila break-words [&_button]:tipo-titulo-fila",
              avatar !== undefined && "[&_[data-photo]]:hidden",
            )}
          >
            <Facts>{title}</Facts>
          </span>
          {detail === undefined && lines.length === 0 ? null : (
            <span
              data-part="detail"
              className="flex max-w-full flex-col gap-px break-words"
            >
              {detail ??
                lines.map((line, index) => (
                  <span key={index}>
                    <Facts>{line}</Facts>
                  </span>
                ))}
            </span>
          )}
          {phone && tag !== null ? <span className="mt-1">{tag}</span> : null}
          {small && aside !== undefined ? <span>{aside}</span> : null}
          {actions === undefined ? null : (
            <span
              data-part="actions"
              className="mt-1 flex flex-wrap items-center gap-4"
            >
              {actions}
            </span>
          )}
        </span>
      </td>
      {amount === undefined ? null : (
        <td
          data-part="amount"
          className={cn(cell, "shrink-0 tipo-valor whitespace-nowrap tabular")}
        >
          {amount}
        </td>
      )}
      {!phone && tag !== null ? (
        <td className={cn(cell, "shrink-0")}>{tag}</td>
      ) : null}
      {aside === undefined || small ? null : (
        <td className={cn(cell, "shrink-0")}>{aside}</td>
      )}
      {!chevron || (onClick === undefined && !keepsChevron) ? null : (
        <td
          aria-hidden="true"
          data-part="chevron"
          className={cn(cell, "shrink-0", onClick === undefined && "invisible")}
        >
          <ChevronRight size={16} />
        </td>
      )}
      {foot === undefined ? null : (
        <td data-part="actions" className={cn(cell, "basis-full")}>
          {foot}
        </td>
      )}
    </tr>
  );
}
