import { cn } from "../../lib/cn";
import { X } from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type ReactNode,
} from "react";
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
  const section = useRef<HTMLElement>(null);
  useEffect(() => heading.current?.focus(), []);
  // Esc typed in the list or its search is not the column's. A dialog takes
  // its own (it prevents the default) and then leaves the focus on the body.
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const { target } = event;
      if (
        target === document.body ||
        (target instanceof Node && section.current?.contains(target))
      ) {
        close();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <section
      ref={section}
      aria-labelledby={titleId}
      // A click on its text keeps the focus here, so Esc still closes it.
      tabIndex={-1}
      data-presentation="detail-column"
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
