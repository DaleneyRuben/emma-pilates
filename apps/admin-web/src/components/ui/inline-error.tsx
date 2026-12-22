import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * An error about a page, a list or an action (follow-up 345): a box with a
 * red line, its glyph and its words. A field's own error is FormMessage.
 */
export function InlineError({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div
      role="alert"
      id={id}
      className={cn(
        "flex items-start gap-2 rounded-control bg-superficie px-3 py-2.5 tipo-compacto text-peligro inset-ring inset-ring-peligro",
        className,
      )}
    >
      <CircleAlert
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="mt-px shrink-0"
      />
      <span className="min-w-0 flex-1">{children}</span>
    </div>
  );
}
