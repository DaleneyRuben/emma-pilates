import { Facts } from "../ui/facts";
import { useContext, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { backClass, useBackName } from "../page/back";
import { BackLabel } from "../page/back-label";
import { InColumnContext } from "./in-column-context";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";

const keep = (event: Event) => event.preventDefault();

/**
 * A panel over the page (345, P1): a 480 px card at the laptop's right edge;
 * on the phone a screen of its own, with «‹» and the page's name on top.
 * Closing it (×, «‹», scrim, Esc) discards what was typed.
 */
export function SidePanel({
  open,
  onOpenChange,
  title,
  description,
  stays = false,
  receipt = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /** What it shows cannot be read again: the scrim and Esc leave it open. */
  stays?: boolean;
  /** 720 px on the laptop, with a receipt at its left (1A). */
  receipt?: boolean;
  children: ReactNode;
}) {
  const narrow = useIsNarrowViewport();
  const backName = useBackName();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {open ? (
        <SheetContent
          side={narrow ? "full" : "right"}
          data-presentation={narrow ? "full-screen" : "side-panel"}
          {...(description === undefined
            ? { "aria-describedby": undefined }
            : {})}
          hideClose={narrow}
          className={cn(
            "overflow-y-auto",
            receipt &&
              !narrow &&
              "w-[720px] pl-[378px] has-data-no-receipt:w-[480px] has-data-no-receipt:pl-0",
          )}
          {...(stays ? { onEscapeKeyDown: keep, onInteractOutside: keep } : {})}
          onOpenAutoFocus={(event) => {
            const panel = event.currentTarget;
            if (!(panel instanceof HTMLElement)) return;
            // A form opens on its first field; one that only reads, on its title.
            const fields = panel.querySelectorAll("input, select, textarea");
            if (
              [...fields].some((f) => f.closest("fieldset[disabled]") === null)
            )
              return;
            event.preventDefault();
            panel
              .querySelector<HTMLElement>("[data-slot=sheet-title]")
              ?.focus();
          }}
        >
          {narrow ? (
            <SheetClose aria-label={backName} className={backClass}>
              <BackLabel />
            </SheetClose>
          ) : null}
          <SheetHeader className="max-md:mt-1.5 max-md:min-h-0 max-md:p-0 md:pr-20">
            <SheetTitle className="max-md:tipo-titulo-pagina">
              <Facts>{title}</Facts>
            </SheetTitle>
            {description === undefined ? null : (
              <SheetDescription>
                <Facts>{description}</Facts>
              </SheetDescription>
            )}
          </SheetHeader>
          {children}
        </SheetContent>
      ) : null}
    </Sheet>
  );
}

export function SidePanelBody({ children }: { children: ReactNode }) {
  const inColumn = useContext(InColumnContext);
  return (
    <div
      className={cn(
        "flex flex-col gap-3 md:gap-3.5",
        inColumn ? undefined : "py-3.5 md:px-6",
      )}
    >
      {children}
    </div>
  );
}

/** The panel's action, right after its content; full width on the phone. */
export function SidePanelFooter({ children }: { children: ReactNode }) {
  const inColumn = useContext(InColumnContext);
  return (
    <div
      className={cn(
        "flex flex-col gap-2 min-[700px]:flex-row min-[700px]:flex-wrap min-[700px]:gap-2.5 min-[700px]:items-center min-[700px]:[&>:not(button,a)]:basis-full min-[700px]:[&>a]:w-auto min-[700px]:[&>button]:w-auto",
        // A form in the column has no gap of its own.
        inColumn ? "[form>&]:mt-3.5" : "md:px-6 md:pb-6",
      )}
    >
      {children}
    </div>
  );
}
