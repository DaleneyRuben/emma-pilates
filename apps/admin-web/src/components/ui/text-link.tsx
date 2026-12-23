import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

/**
 * A link (follow-up 345): Rosa profundo, never underlined. On its own («Ver
 * en grande») its touch area is 44 px tall; inside a sentence or a row
 * (`inline`) it takes the size of the text around it. `danger` is a link
 * that ends something, in red. `asChild` styles a router Link.
 */
export function TextLink({
  asChild = false,
  inline = false,
  danger = false,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & {
  asChild?: boolean;
  inline?: boolean;
  danger?: boolean;
}) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      type={asChild ? undefined : type}
      className={cn(
        inline
          ? "tipo-enlace-en-linea"
          : "inline-flex min-h-[44px] items-center tipo-enlace",
        danger ? "text-peligro" : "text-primario",
        // On the solid row of the open record it takes that row's light text.
        "in-data-selected:text-sobre-primario",
        "cursor-pointer rounded-[6px] text-left focus-visible:shadow-foco disabled:cursor-default disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}
