import { CircleAlert } from "./icons";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * An error about a page, a list or an action (R07): no box, its glyph on a
 * pink circle and its words in red. A field's own error is FormMessage.
 */
export function InlineError({
  children,
  className,
  id,
  still = false,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  /** Part of the page at rest: read in its place, never announced. */
  still?: boolean;
}) {
  return (
    <div
      role={still ? undefined : "alert"}
      id={id}
      className={cn(
        "flex items-center gap-2.5 tipo-cuerpo text-peligro",
        className,
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-suave">
        <CircleAlert size={18} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </div>
  );
}
