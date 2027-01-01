import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * The one empty message (follow-up 345): no box, on the page's own ground.
 * A list's own empty state leads with its drawing and a section title;
 * inside a card or a panel (`bare`) it is the words alone.
 */
export function EmptyState({
  title,
  children,
  action,
  bare = false,
  className,
}: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  /** Inside a card that is already white (a table body, a panel). */
  bare?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2.5 text-center md:px-6 text-texto",
        bare ? "py-8" : "py-8 md:py-10",
        className,
      )}
    >
      {bare ? null : (
        <img
          src="/ilustraciones/vacia-pelota.png"
          srcSet="/ilustraciones/vacia-pelota@2x.png 2x, /ilustraciones/vacia-pelota@3x.png 3x"
          alt=""
          width={240}
          height={168}
          className="mb-2 h-[168px] w-[240px] max-w-none"
        />
      )}
      {title === undefined ? null : (
        <p className={bare ? "tipo-titulo-fila" : "tipo-titulo-seccion"}>
          {title}
        </p>
      )}
      {children === undefined ? null : (
        <div className="max-w-[420px] tipo-cuerpo has-[[data-titled]]:max-w-[640px]">
          {children}
        </div>
      )}
      {action === undefined ? null : (
        <div className="mt-2 max-[699.98px]:w-full max-[699.98px]:[&>*]:w-full">
          {action}
        </div>
      )}
    </div>
  );
}
