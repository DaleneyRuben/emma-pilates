import type { ReactNode } from "react";
import { CircleAlert } from "../components/ui/icons";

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
