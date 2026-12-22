import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/** The 40 px soft circle around a row's or a card's glyph. */
export function IconDisc({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-suave text-texto",
        className,
      )}
    >
      {children}
    </span>
  );
}
