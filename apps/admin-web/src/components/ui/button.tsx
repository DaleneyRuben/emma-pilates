import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

// The Brand Book's buttons (follow-up 345, P2). Primary is the one solid
// fill, Rosa profundo; every other box is outlined in Plomo, and an action
// that ends something in red. 44 px tall on the laptop, 52 on the phone. A
// small button is a pill with a fine rose line, 44 px at both sizes. Off is
// the same button at 40 %, beside its reason; hover never changes a colour.
const quiet =
  "bg-superficie text-texto border-[1.5px] border-texto hover:bg-superficie-hundida";
const boxed: (
  "primary" | "secondary" | "neutral" | "outline" | "destructive" | "ghost"
)[] = ["primary", "secondary", "neutral", "outline", "destructive", "ghost"];

const variants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-boton transition-[background-color,box-shadow] focus-visible:shadow-foco disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:stroke-[1.7]",
  {
    variants: {
      variant: {
        primary: "bg-primario text-blanco focus-visible:shadow-foco-solido",
        secondary: quiet,
        neutral: quiet,
        outline: quiet,
        destructive:
          "bg-superficie text-peligro border-[1.5px] border-peligro hover:bg-superficie-hundida",
        link: "min-h-[44px] px-0 text-primario",
        ghost: "text-texto hover:bg-superficie-hundida",
      },
      size: {
        sm: "h-[44px] px-3.5",
        md: "h-[52px] px-5 md:h-[44px]",
        lg: "h-[52px] px-5 md:h-[44px]",
        icon: "size-[44px] p-0",
      },
    },
    compoundVariants: [
      { variant: "link", class: "tipo-enlace" },
      { variant: "primary", size: ["md", "lg", "icon"], class: "tipo-boton" },
      {
        variant: ["secondary", "neutral", "outline", "destructive", "ghost"],
        size: ["md", "lg", "icon"],
        class: "tipo-boton-borde",
      },
      {
        variant: boxed,
        size: "sm",
        class: "gap-1.5 rounded-full tipo-boton-chico [&_svg]:size-4",
      },
      {
        variant: ["secondary", "neutral", "outline"],
        size: "sm",
        class: "border border-borde-fuerte",
      },
      {
        variant: "destructive",
        size: "sm",
        class: "border border-peligro",
      },
    ],
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

// Merged, so that a small button keeps its own border on a link too.
export const buttonVariants = (props?: Parameters<typeof variants>[0]) =>
  cn(variants(props));

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof variants> & {
    asChild?: boolean;
    /** Follow-up 93: a request this button sent is in flight. */
    busy?: boolean;
    /** Said beside the ring, where what is sent takes a while (W15). */
    busyLabel?: string;
  };

// Busy (follow-up 93): fill, border, and size stay; a 16 px ring in the
// label's colour turns where the label was (kept invisibly for width);
// clicks and Enter are swallowed so the request is never sent twice. It is
// not `disabled` (even when the caller also disables it), whose grey reads
// as unavailable.
export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = "button",
  busy,
  busyLabel,
  disabled,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  const working = busy === true && !asChild;

  return (
    <Component
      data-slot="button"
      data-solid={
        variant === undefined || variant === "primary" ? "" : undefined
      }
      type={asChild ? undefined : type}
      className={cn(
        buttonVariants({ variant, size, className }),
        working && "relative",
      )}
      disabled={working ? false : disabled}
      aria-busy={working ? true : undefined}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        // The second click of a double one comes before the page draws the
        // first one's request (6-05).
        const repeated = busy !== undefined && event.detail > 1;
        if (working || repeated) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      {...props}
    >
      {working && busyLabel !== undefined ? (
        <>
          <span
            data-slot="spinner"
            aria-hidden="true"
            className="size-[16px] shrink-0 animate-[spin_0.8s_linear_infinite] rounded-full border-2 border-current/35 border-t-current"
          />
          {busyLabel}
        </>
      ) : working ? (
        <>
          <span className="invisible inline-flex items-center gap-2">
            {children}
          </span>
          <span
            data-slot="spinner"
            aria-hidden="true"
            className="absolute inset-0 m-auto size-[16px] animate-[spin_0.8s_linear_infinite] rounded-full border-2 border-current/35 border-t-current"
          />
        </>
      ) : (
        children
      )}
    </Component>
  );
}
