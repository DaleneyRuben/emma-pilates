import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { fieldClass, fieldStateClass } from "./field";

export function Input({
  className,
  type = "text",
  icon: Icon,
  ...props
}: ComponentProps<"input"> & {
  /** A small glyph inside the field's left end (mail, lock). */
  icon?: LucideIcon;
}) {
  const field = (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClass,
        fieldStateClass,
        "h-[52px] tabular",
        Icon !== undefined && "pl-[42px]",
        className,
      )}
      {...props}
    />
  );
  if (Icon === undefined) return field;
  return (
    <span className="relative block">
      <Icon
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-texto"
      />
      {field}
    </span>
  );
}
