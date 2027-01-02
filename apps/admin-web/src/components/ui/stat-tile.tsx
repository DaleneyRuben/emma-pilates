import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { IconDisc } from "./icon-disc";
import type { Icon } from "./icons";

const tones = {
  destacado: "border border-destacado bg-destacado text-sobre-destacado",
  tarjeta: "border border-borde bg-superficie text-texto",
} as const;

/**
 * A figure (follow-up 345): a closed card with its small capitals, the
 * number and one line under it. `destacado` is the one that leads, on Rosa
 * empolvado, where everything is cacao. On the phone the number is smaller
 * and sits at the foot of the card, level with its neighbours.
 */
export function StatTile({
  label,
  figure,
  line,
  tone = "tarjeta",
  bigLabel = false,
  size = "auto",
  icon: Glyph,
  children,
}: {
  label: string;
  figure: string;
  tone?: keyof typeof tones;
  /** The larger capitals, over a figure of the month (Sueldos). */
  bigLabel?: boolean;
  /** The large figure on the phone too, or the small one on the laptop too. */
  size?: "auto" | "large" | "small";
  /** A glyph in a soft disc before the label, on the laptop. */
  icon?: Icon;
  line?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-tarjeta p-4",
        // Three across a narrow phone; the larger capitals have the full row.
        !bigLabel && "max-[374.98px]:px-2",
        tones[tone],
      )}
    >
      <h2
        className={cn(
          bigLabel ? "tipo-etiqueta" : "tipo-etiqueta-cifra",
          Glyph !== undefined && "flex items-center gap-2",
        )}
      >
        {Glyph === undefined ? null : (
          <IconDisc className="size-9 max-md:hidden">
            <Glyph size={18} aria-hidden="true" />
          </IconDisc>
        )}
        {label}
      </h2>
      <p
        className={cn(
          "whitespace-nowrap",
          size === "large"
            ? "tipo-cifra-grande"
            : size === "small"
              ? "tipo-titulo-seccion"
              : "tipo-titulo-seccion max-md:mt-auto md:tipo-cifra-grande",
        )}
      >
        {figure}
      </p>
      {line === undefined ? null : (
        <div className="flex flex-col gap-1 tipo-secundario">{line}</div>
      )}
      {children}
    </section>
  );
}

/**
 * Lays the tiles side by side from md up, stacked at phone width. Names,
 * figures and lines stand in the same three rows, whatever name wraps.
 */
export function StatTiles({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 md:*:row-span-3 md:*:grid md:*:grid-rows-subgrid md:*:gap-y-1 md:auto-cols-fr md:grid-flow-col md:grid-cols-none md:gap-x-4 md:gap-y-1",
        className,
      )}
    >
      {children}
    </div>
  );
}
