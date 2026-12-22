import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { fieldClass, fieldStateClass } from "./field";

// Native select: the platform already gives it keyboard and screen-reader
// behavior (ADR-0040 prefers semantic HTML where it suffices).
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        fieldClass,
        fieldStateClass,
        "select-chevron h-[52px] pr-11",
        className,
      )}
      {...props}
    />
  );
}
