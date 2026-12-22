import { useIsNarrowViewport } from "../../shell/use-media-query";
import { Button } from "../ui/button";
import {
  countFormat,
  pageCount,
  pageRangeLabel,
  type PageWindow,
} from "./pagination";

/** What the list says under it; nothing when it answers `undefined`. */
export type RangeLabel = (
  window: PageWindow & { shown: number },
) => string | undefined;

type TablePaginationProps = PageWindow & {
  onPageChange: (page: number) => void;
  /** Rows on this page; a list with its own counter wording needs it. */
  shown?: number;
  rangeLabel?: RangeLabel;
};

export function TablePagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  shown = 0,
  rangeLabel,
}: TablePaginationProps) {
  const phone = useIsNarrowViewport();
  const pages = pageCount(totalItems, pageSize);
  const steps = [
    { label: "Anterior", to: page - 1, off: page <= 1 },
    { label: "Siguiente", to: page + 1, off: page >= pages },
    // The phone draws only the step that can be taken.
  ].filter((step) => !(phone && step.off));
  // An empty list says so itself; only a caller's own count goes under it.
  const range =
    rangeLabel === undefined
      ? totalItems === 0
        ? undefined
        : pageRangeLabel({ page, pageSize, totalItems })
      : rangeLabel({ page, pageSize, totalItems, shown });
  if (range === undefined) return null;
  return (
    <nav
      aria-label="Paginación"
      className="flex flex-wrap items-center gap-2.5 tipo-secundario text-texto tabular"
    >
      <p className="flex min-w-0 flex-1 flex-col md:flex-row">
        <span>{range}</span>
        {/* FIX-090: an empty list has no page count («Página 2 de 1»). */}
        {totalItems === 0 || pages === 1 ? null : (
          <span>
            <span aria-hidden="true" className="whitespace-pre max-md:hidden">
              {" · "}
            </span>
            <span>
              página {countFormat.format(page)} de {countFormat.format(pages)}
            </span>
          </span>
        )}
      </p>
      {totalItems === 0
        ? null
        : steps.map((step) => (
            <Button
              key={step.label}
              variant="neutral"
              size="sm"
              disabled={step.off}
              onClick={() => onPageChange(step.to)}
            >
              {step.label}
            </Button>
          ))}
    </nav>
  );
}
