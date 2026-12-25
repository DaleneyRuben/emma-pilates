import type { ReactNode } from "react";

/** A titled block of Inicio, with a count or a link at the title's right. */
export function HomeSection({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const id = `inicio-${title.replaceAll(" ", "-").toLowerCase()}`;
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-3 pt-1.5 text-texto"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={id} className="tipo-titulo-seccion">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
