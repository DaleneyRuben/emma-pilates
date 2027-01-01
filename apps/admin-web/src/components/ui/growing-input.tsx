import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Textarea } from "./textarea";

/**
 * A field of one line that grows with a long text, so that all of it can be
 * read. It never holds two lines: Enter sends instead.
 */
export function GrowingInput({
  className,
  onText,
  onEnter,
  ...props
}: Omit<ComponentProps<"textarea">, "rows" | "onChange" | "onKeyDown"> & {
  onText: (text: string) => void;
  onEnter: () => void;
}) {
  return (
    <Textarea
      rows={1}
      className={cn("min-h-[52px]", className)}
      {...props}
      onChange={(event) => onText(event.target.value.replace(/\s*\n\s*/g, " "))}
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        onEnter();
      }}
    />
  );
}
