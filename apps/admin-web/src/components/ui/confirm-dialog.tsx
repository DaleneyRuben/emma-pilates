import { X, type Icon } from "./icons";
import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";
import { BodyScrollLock } from "./body-scroll-lock";
import { cn } from "../../lib/cn";
import { Button } from "./button";
import { useFocusReturn } from "./use-focus-return";
import { closeButtonClass, SheetHandle } from "./sheet";

/**
 * An action that asks first (AW03 "pide confirmación antes de ejecutarse"):
 * a centred card, a bottom sheet on the phone. The × closes it without doing
 * anything (345, P5). An action that ends something is the red outlined
 * button; any other, the solid one.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  confirmIcon: ConfirmIcon,
  pending = false,
  busy = false,
  tone = "destructive",
  wide = false,
  confirmDescribedBy,
  blockedAction,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  confirmIcon?: Icon;
  /** Not available for another reason; the confirming button is grey. */
  pending?: boolean;
  /** The confirmation's own request is in flight (follow-up 93). */
  busy?: boolean;
  tone?: "destructive" | "primary";
  /** Room for the payout QR and its links (FIX-072). */
  wide?: boolean;
  /** The id of what explains a grey confirming button. */
  confirmDescribedBy?: string;
  /**
   * Follow-up 337i (Option A): the action cannot happen for a reason the
   * dialog says once; this one next step takes the confirming button's
   * place, so no grey button is shown. Null when there is no next step.
   */
  blockedAction?: ReactNode;
  onConfirm: () => void;
}) {
  const focus = useFocusReturn({});
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-scrim" />
        <AlertDialog.Content
          {...focus}
          className={cn(
            "fixed z-50 flex flex-col gap-3 bg-superficie text-texto",
            "max-[699.98px]:inset-x-0 max-[699.98px]:bottom-0 max-[699.98px]:max-h-[90svh] max-[699.98px]:overflow-y-auto max-[699.98px]:rounded-t-[28px] max-[699.98px]:px-5 max-[699.98px]:pt-2.5 max-[699.98px]:pb-[34px]",
            "min-[700px]:top-1/2 min-[700px]:left-1/2 min-[700px]:max-h-[calc(100svh-32px)] min-[700px]:-translate-x-1/2 min-[700px]:-translate-y-1/2 min-[700px]:overflow-y-auto min-[700px]:rounded-hero min-[700px]:p-6",
            wide
              ? "min-[700px]:w-[min(560px,calc(100vw-32px))]"
              : "min-[700px]:w-[min(480px,calc(100vw-32px))]",
          )}
        >
          <BodyScrollLock />
          <SheetHandle />
          <AlertDialog.Title className="pr-10 tipo-titulo-seccion">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="flex flex-col gap-3 tipo-cuerpo">{children}</div>
          </AlertDialog.Description>
          {blockedAction === null ? null : (
            <div className="mt-2 flex flex-col gap-2 min-[700px]:flex-row min-[700px]:flex-wrap min-[700px]:items-center min-[700px]:gap-2.5">
              {blockedAction ?? (
                <Button
                  variant={tone}
                  busy={busy}
                  disabled={pending}
                  aria-describedby={confirmDescribedBy}
                  onClick={onConfirm}
                >
                  {ConfirmIcon === undefined ? null : (
                    <ConfirmIcon aria-hidden="true" />
                  )}
                  {confirmLabel}
                </Button>
              )}
            </div>
          )}
          <AlertDialog.Cancel
            aria-label="Cerrar"
            className={cn(
              closeButtonClass,
              "absolute top-1.5 right-2 min-[700px]:top-3 min-[700px]:right-3",
            )}
          >
            <X size={22} aria-hidden="true" />
          </AlertDialog.Cancel>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
