import { X } from "../components/ui/icons";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { BodyScrollLock } from "../components/ui/body-scroll-lock";
import { closeButtonClass } from "../components/ui/sheet";
import { cn } from "../lib/cn";
import { useIsNarrowViewport } from "../shell/use-media-query";

/** From here on a whole photo is too thin to read on a laptop. */
const longRatio = 3;

/**
 * AW29's «Ver en grande»: the receipt full screen at a narrow width, centred
 * over a dark scrim on a desktop. Nómina opens the same viewer (BKO-008).
 */
export function ReceiptDialog({
  open,
  onOpenChange,
  src,
  alt,
  caption,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string;
  alt: string;
  caption: string;
}) {
  const narrow = useIsNarrowViewport();
  // 1A: a very long capture scrolls at a width that reads.
  const [long, setLong] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim-fuerte" />
        <Dialog.Content
          aria-describedby={undefined}
          data-presentation={narrow ? "full-screen" : "viewer"}
          // WEB-036: Radix closes the viewer on Escape only once its layer
          // is the highest, which happens in an effect after the viewer is
          // painted and focused; until then the sheet below ignores the
          // key (see SheetContent), so the viewer closes itself.
          onKeyDown={(event) => {
            if (event.key === "Escape") onOpenChange(false);
          }}
          className={cn(
            "fixed z-50 flex flex-col gap-3 outline-none",
            narrow
              ? "inset-0 bg-superficie-hundida px-4 pt-[22px] pb-[34px]"
              : "top-1/2 left-1/2 max-w-[min(900px,90vw)] -translate-x-1/2 -translate-y-1/2 items-center",
          )}
        >
          <BodyScrollLock />
          <Dialog.Title className="sr-only">Comprobante ampliado</Dialog.Title>
          {narrow ? (
            <div className="-mx-2 flex items-center gap-2 text-texto">
              <Dialog.Close aria-label="Cerrar" className={closeButtonClass}>
                <X size={22} aria-hidden="true" />
              </Dialog.Close>
              <p className="flex-1 pr-[52px] text-center tipo-titulo-fila">
                {caption}
              </p>
            </div>
          ) : null}
          <div
            // The keyboard scrolls it too.
            tabIndex={long ? 0 : undefined}
            className={cn(
              !narrow &&
                long &&
                "max-h-[calc(90vh-60px)] overflow-y-auto rounded-[16px] focus-visible:shadow-foco",
              narrow &&
                "min-h-0 flex-1 overflow-auto rounded-[8px] border border-borde-fuerte bg-superficie",
            )}
          >
            <img
              src={src}
              alt={alt}
              data-long={long ? "" : undefined}
              onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
                setLong(naturalHeight > naturalWidth * longRatio)
              }
              className={cn(
                narrow
                  ? "min-h-full w-full object-contain"
                  : long
                    ? "w-[420px] max-w-full bg-superficie"
                    : "max-h-[calc(90vh-60px)] max-w-full rounded-[16px] bg-superficie object-contain",
              )}
            />
          </div>
          {narrow ? null : (
            <div className="flex items-center gap-3 text-blanco">
              <p className="tipo-compacto-500">{caption}</p>
              <Dialog.Close
                aria-label="Cerrar"
                className={cn(
                  closeButtonClass,
                  "bg-superficie [&_svg]:opacity-100",
                )}
              >
                <X size={20} aria-hidden="true" />
              </Dialog.Close>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
