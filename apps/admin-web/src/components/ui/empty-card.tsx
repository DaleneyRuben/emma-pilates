import type { ReactNode } from "react";

/** One line in a closed card, where a part of a page has nothing to show. */
export function EmptyCard({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-tarjeta border border-borde bg-superficie p-6 text-center tipo-cuerpo text-texto">
      {children}
    </p>
  );
}
