import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/** One line in a closed card, where a part of a page has nothing to show. */
export function EmptyCard({
  size = "auto",
  children,
}: {
  /** A line at the left of its section, or alone on the page. */
  size?: "small" | "auto" | "large";
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "rounded-tarjeta border border-borde bg-superficie text-texto",
        size === "small" ? "p-4 tipo-compacto" : "px-6 text-center tipo-cuerpo",
        size === "auto" && "py-6",
        size === "large" && "py-10",
      )}
    >
      {children}
    </p>
  );
}
