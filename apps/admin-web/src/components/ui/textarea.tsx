import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { fieldClass, fieldStateClass } from "./field";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        fieldClass,
        fieldStateClass,
        "field-sizing-content min-h-[112px] p-3.5",
        className,
      )}
      {...props}
    />
  );
}
