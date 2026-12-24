import type { ReactNode } from "react";

/** 9F: a titled part of Dinero, with a link beside its title. */
export function ReportBlock({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="mt-2 flex min-w-0 flex-col gap-3.5 text-texto"
    >
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <h2 className="tipo-titulo-seccion">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
