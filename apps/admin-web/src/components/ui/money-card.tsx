import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * 9F: a figure of the month with its name over it and a sentence under it.
 * The `lead` card is the one that came in, on Rosa empolvado.
 */
export function MoneyCard({
  label,
  figure,
  lead = false,
  children,
}: {
  label: string;
  figure: string;
  lead?: boolean;
  /** What the figure counts, said as a sentence. */
  children?: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={cn(
        "min-w-0 rounded-tarjeta border p-[18px] md:px-5",
        lead
          ? "border-destacado bg-destacado text-sobre-destacado"
          : "border-borde bg-superficie text-texto",
      )}
    >
      <h2 className="tipo-titulo-fila">{label}</h2>
      <p className="tipo-cifra-grande whitespace-nowrap">{figure}</p>
      {children === undefined ? null : (
        <div className="mt-1 tipo-cuerpo">{children}</div>
      )}
    </section>
  );
}

/** Three across from the upright tablet, one under the other on the phone. */
export const moneyCardsClass =
  "grid gap-2.5 min-[700px]:auto-cols-fr min-[700px]:grid-flow-col md:gap-3.5";
