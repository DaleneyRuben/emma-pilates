import { Facts } from "../ui/facts";
import { cn } from "../../lib/cn";
import { X } from "../ui/icons";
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
  /** Capitals over the name, beside the ×: when a class is. */
  eyebrow?: string;
  avatar?: ReactNode;
  /** One short line under the name. */
  line?: ReactNode;
  status?: ReactNode;
  /** An action on the record («Revisar pago»): the title is a block's. */
  compact?: boolean;
  /** A receipt stands at its left, beside the title too (1A). */
  receipt?: boolean;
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
  const eyebrowId = useId();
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

  const name = (
    <h2
      id={titleId}
      ref={heading}
      // Focus lands here: say the line over it too («Clase cancelada»).
      aria-describedby={head.eyebrow === undefined ? undefined : eyebrowId}
      tabIndex={-1}
      className={cn(
        head.compact ? "tipo-titulo-seccion" : "tipo-titulo-seccion",
        "break-words outline-none focus-visible:shadow-none",
      )}
    >
      <Facts>{title}</Facts>
    </h2>
  );
  const closing = (
    <button
      type="button"
      aria-label="Cerrar"
      onClick={onClose}
      className={cn(closeButtonClass, "-mr-2 shrink-0")}
    >
      <X size={22} aria-hidden="true" />
    </button>
  );

  return (
    <section
      ref={section}
      aria-labelledby={titleId}
      // A click on its text keeps the focus here, so Esc still closes it.
      tabIndex={-1}
      data-presentation="detail-column"
      className={cn(
        "flex min-w-0 flex-col gap-3.5 rounded-tarjeta border border-borde bg-superficie p-5 text-texto outline-none",
        head.receipt &&
          "relative min-h-[600px] pl-[320px] has-data-no-receipt:min-h-0 has-data-no-receipt:pl-5",
      )}
    >
      {head.eyebrow === undefined ? (
        <div
          className={cn(
            "flex gap-3.5",
            head.receipt ? "items-start" : "items-center",
          )}
        >
          {head.avatar}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            {name}
            {head.line === undefined ? null : (
              <p className="tipo-secundario">
                <Facts>{head.line}</Facts>
              </p>
            )}
          </div>
          {head.status}
          {closing}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <p id={eyebrowId} className="flex-1 tipo-etiqueta">
              <Facts>{head.eyebrow}</Facts>
            </p>
            {closing}
          </div>
          <div className="flex items-center justify-between gap-2.5">
            {name}
            {head.status}
          </div>
          {head.line === undefined ? null : (
            <p className="flex items-start gap-1.5 tipo-secundario">
              <Facts>{head.line}</Facts>
            </p>
          )}
        </div>
      )}
      <InColumnContext value={true}>{children}</InColumnContext>
    </section>
  );
}
