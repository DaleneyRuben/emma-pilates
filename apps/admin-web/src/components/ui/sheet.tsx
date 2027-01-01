import { cva, type VariantProps } from "class-variance-authority";
import { X } from "./icons";
import { Dialog as SheetPrimitive } from "radix-ui";
import { useRef, type ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { ownEvents } from "../panel/own-events";
import { BodyScrollLock } from "./body-scroll-lock";
import { useFocusReturn } from "./use-focus-return";

// Side panels, the phone's full screens and its bottom sheets share the
// Dialog behavior: scrim, focus trap, Esc to close.
export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;

/** The × of a panel, a dialog or an inline form: 22 px in a 44 px area. */
export const closeButtonClass =
  "inline-flex size-[44px] shrink-0 items-center justify-center rounded-full text-texto hover:bg-superficie-hundida focus-visible:shadow-foco [&_svg]:opacity-70";

const sheetVariants = cva("fixed z-50 flex flex-col text-texto outline-none", {
  variants: {
    side: {
      right:
        "inset-y-4 right-4 w-[480px] max-w-full rounded-tarjeta bg-superficie",
      bottom:
        // Upright, a tablet has the computer's centred window (R19).
        "max-h-[85svh] overflow-y-auto bg-superficie max-[699.98px]:inset-x-0 max-[699.98px]:bottom-0 max-[699.98px]:rounded-t-[28px] max-[699.98px]:px-5 max-[699.98px]:pt-2.5 max-[699.98px]:pb-[34px] min-[700px]:top-1/2 min-[700px]:left-1/2 min-[700px]:w-[480px] min-[700px]:-translate-x-1/2 min-[700px]:-translate-y-1/2 min-[700px]:rounded-hero min-[700px]:p-6",
      full: "inset-0 *:shrink-0 fondo-marca px-columna pt-[22px] pb-[34px]",
    },
  },
  defaultVariants: {
    side: "right",
  },
});

type SheetContentProps = ComponentProps<typeof SheetPrimitive.Content> &
  VariantProps<typeof sheetVariants> & {
    closeLabel?: string;
    hideClose?: boolean;
  };

export function SheetContent({
  className,
  children,
  side,
  closeLabel = "Cerrar",
  hideClose = false,
  ...props
}: SheetContentProps) {
  const content = useRef<HTMLDivElement>(null);
  const focus = useFocusReturn(props);

  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim" />
      <SheetPrimitive.Content
        ref={content}
        data-slot="sheet-content"
        className={cn(sheetVariants({ side }), className)}
        // WEB-036: a dialog opened over the sheet (the enlarged receipt) is
        // portaled outside it and becomes Radix's highest layer only in an
        // effect after it is painted and focused; an Escape pressed inside it
        // in that window would otherwise close the sheet, and the dialog
        // with it. Escape then belongs to the dialog it was pressed in.
        onEscapeKeyDown={(event) => {
          const dialog =
            event.target instanceof Element
              ? event.target.closest('[role="dialog"]')
              : null;
          if (dialog !== null && dialog !== content.current) {
            event.preventDefault();
          }
        }}
        {...props}
        {...focus}
        onInteractOutside={(event) => {
          if (ownEvents.has(event.detail.originalEvent)) event.preventDefault();
          else props.onInteractOutside?.(event);
        }}
      >
        <BodyScrollLock />
        {children}
        {hideClose ? null : (
          <SheetPrimitive.Close
            className={cn(
              "absolute",
              side === "bottom"
                ? "top-1.5 right-2 min-[700px]:top-3 min-[700px]:right-3"
                : "top-4 right-4",
              closeButtonClass,
            )}
            aria-label={closeLabel}
          >
            <X size={22} aria-hidden="true" />
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

/** The handle at the top of a bottom sheet. */
export function SheetHandle() {
  return (
    <span
      aria-hidden="true"
      className="mb-1.5 h-1 w-10 shrink-0 self-center rounded-full bg-arena min-[700px]:hidden"
    />
  );
}

export function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        "flex min-h-[68px] shrink-0 flex-col justify-center gap-1 px-6 pt-6",
        className,
      )}
      {...props}
    />
  );
}

export function SheetTitle({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      tabIndex={-1}
      className={cn("tipo-titulo-seccion text-texto outline-none", className)}
      {...props}
    />
  );
}

export function SheetDescription({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      className={cn("tipo-compacto text-texto", className)}
      {...props}
    />
  );
}
