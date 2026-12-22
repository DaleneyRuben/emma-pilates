import { cn } from "../../lib/cn";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { closeButtonClass } from "../ui/sheet";
import { InColumnContext } from "./in-column-context";

export type DetailHead = {
  avatar?: ReactNode;
  /** One short line under the name. */
  line?: ReactNode;
  status?: ReactNode;
};

/**
 * The open record beside its list (follow-up 345, P1). It is a region, not a
 * dialog: the list stays usable, so nothing traps the focus or locks the
 * page. The × and Esc close it and discard what was typed, as the panel
 * over the page does.
 */
export function DetailColumn({
  title,
  head = {},
  onClose,
  children,
}: {
  title: string;
  head?: DetailHead;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <section
      aria-labelledby={titleId}
      // A click on its text keeps the focus here, so Esc still closes it.
      tabIndex={-1}
      data-presentation="detail-column"
      onKeyDown={(event) => {
        // Not the Esc of a dialog opened from here: React bubbles it through
        // its portal, though it is not inside this section.
        if (
          event.key === "Escape" &&
          !event.defaultPrevented &&
          event.target instanceof Node &&
          event.currentTarget.contains(event.target)
        ) {
          onClose();
        }
      }}
      className="flex min-w-0 flex-col gap-3.5 rounded-tarjeta border border-borde bg-superficie p-5 text-texto outline-none"
    >
      <div className="flex items-center gap-3.5">
        {head.avatar}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2
            id={titleId}
            ref={heading}
            tabIndex={-1}
            className="tipo-titulo-seccion break-words outline-none focus-visible:shadow-none"
          >
            {title}
          </h2>
          {head.line === undefined ? null : (
            <p className="tipo-secundario">{head.line}</p>
          )}
        </div>
        {head.status}
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className={cn(closeButtonClass, "-mr-2 shrink-0")}
        >
          <X size={22} strokeWidth={1.7} aria-hidden="true" />
        </button>
      </div>
      <InColumnContext value={true}>{children}</InColumnContext>
    </section>
  );
}
