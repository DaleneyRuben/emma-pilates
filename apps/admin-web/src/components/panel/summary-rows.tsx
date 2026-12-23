import { useId, type ReactNode } from "react";
import { cn } from "../../lib/cn";

/** A titled part of a record: its name, one small action, its content. */
export function PanelBlock({
  title,
  action,
  children,
}: {
  title: string;
  /** «Corregir», or the × that leaves an edit. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 pt-1.5 md:gap-3.5 text-texto"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id={titleId} className="tipo-titulo-bloque">
          {title}
        </h3>
        {/* 44 px to touch without pushing the title down. */}
        {action === undefined ? null : (
          <div className="-my-3 flex shrink-0">{action}</div>
        )}
      </div>
      {children}
    </section>
  );
}

/**
 * Label and value pairs: a closed card on the laptop, flat on the phone
 * unless it is inside a sheet (`boxed`).
 */
export function SummaryRows({
  boxed = false,
  bare = false,
  children,
}: {
  boxed?: boolean;
  /** Already inside a card on the laptop: only the lines between rows. */
  bare?: boolean;
  children: ReactNode;
}) {
  return (
    <dl
      className={cn(
        "flex flex-col divide-y divide-borde border-borde text-texto",
        boxed
          ? "rounded-tarjeta border bg-superficie px-4"
          : bare
            ? "border-y md:border-y-0"
            : "border-y md:rounded-tarjeta md:border md:bg-superficie md:px-4",
      )}
    >
      {children}
    </dl>
  );
}

// Read-only rows (AW22, AW29, 345).
export function SummaryBlock({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PanelBlock title={title} action={action}>
      <SummaryRows>{children}</SummaryRows>
    </PanelBlock>
  );
}

export function SummaryRow({
  label,
  children,
  figure = false,
  wideLabel = false,
}: {
  label: string;
  children: ReactNode;
  /** Money and counts, with tabular figures. */
  figure?: boolean;
  /** A label that says more than its value. */
  wideLabel?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-3">
      <dt
        className={cn(
          "tipo-compacto text-texto",
          wideLabel ? "min-w-0" : "max-w-[45%] shrink-0",
        )}
      >
        {label}
      </dt>
      <dd
        className={
          figure
            ? "min-w-0 text-right tipo-compacto-500 text-pretty break-words text-texto tabular"
            : "min-w-0 text-right tipo-compacto-500 text-pretty break-words text-texto"
        }
      >
        {children}
      </dd>
    </div>
  );
}
