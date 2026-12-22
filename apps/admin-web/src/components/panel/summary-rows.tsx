import type { ReactNode } from "react";

// Read-only rows (AW22, AW29, 345): a closed card on the laptop, flat
// between two lines on the phone.
export function SummaryBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="tipo-titulo-bloque text-texto">{title}</h3>
      <dl className="flex flex-col divide-y divide-borde border-y border-borde md:rounded-tarjeta md:border md:bg-superficie md:px-4">
        {children}
      </dl>
    </section>
  );
}

export function SummaryRow({
  label,
  children,
  figure = false,
}: {
  label: string;
  children: ReactNode;
  /** Money and counts, stressed as a row title with tabular figures. */
  figure?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="tipo-compacto text-texto">{label}</dt>
      <dd
        className={
          figure
            ? "text-right tipo-compacto-500 text-texto tabular"
            : "text-right tipo-compacto-500 text-texto"
        }
      >
        {children}
      </dd>
    </div>
  );
}
