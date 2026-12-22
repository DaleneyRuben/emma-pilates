import type { LucideIcon } from "lucide-react";
import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { avisoClass } from "../components/ui/aviso";
import { cn } from "../lib/cn";

/** Information the page was opened with, such as «Tu sesión terminó». */
export function InfoRow({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <p role="status" className={cn(avisoClass, "flex items-start gap-2")}>
      <Icon
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="mt-px flex-none"
      />
      <span>{children}</span>
    </p>
  );
}

/** A request that failed or must wait: red words after their glyph. */
export function WarningRow({
  children,
  role = "alert",
}: {
  children: ReactNode;
  /** `null` when the block around it is already announced. */
  role?: "alert" | null;
}) {
  return (
    <p
      role={role ?? undefined}
      className="flex items-start gap-2 tipo-compacto text-peligro"
    >
      <CircleAlert
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="mt-px flex-none"
      />
      <span>{children}</span>
    </p>
  );
}
