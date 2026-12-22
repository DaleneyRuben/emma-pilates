import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

// FIX-091 (W7 B): a panel's actions gathered at its end, one row each with a
// chevron, under the same title and frame as SummaryBlock.
export function ActionList({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="tipo-titulo-bloque text-texto">{title}</h3>
      <ul
        aria-label={title}
        className="flex flex-col divide-y divide-borde overflow-hidden border-y border-borde md:rounded-tarjeta md:border md:bg-superficie"
      >
        {children}
      </ul>
    </section>
  );
}

/** One action of an ActionList; the dialog it opens renders beside it. */
export function ActionRow({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left md:px-4 tipo-compacto text-texto hover:bg-superficie-hundida focus-visible:shadow-foco"
      >
        {label}
        <ChevronRight size={16} strokeWidth={1.7} aria-hidden="true" />
      </button>
      {children}
    </li>
  );
}
