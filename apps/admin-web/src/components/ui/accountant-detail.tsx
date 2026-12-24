import { useId, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { ChevronDown, FileText } from "./icons";

export type AccountantRow = {
  name: string;
  figure: string;
  note: ReactNode;
};

/**
 * 9F: the technical words of the reports, for whoever keeps the books. It
 * comes closed, and opens and closes with a tap.
 */
export function AccountantDetail({
  rows,
  children,
}: {
  rows: readonly AccountantRow[];
  /** What stands for the rows while they load, or when they fail. */
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section
      className={cn(
        "mt-1 rounded-boton border border-borde-fuerte text-texto",
        open && "bg-superficie",
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-[54px] w-full items-center gap-3 rounded-boton px-4 text-left tipo-boton-borde focus-visible:shadow-foco md:px-5"
      >
        <FileText size={20} aria-hidden="true" />
        <span className="flex-1">Ver detalle para mi contador</span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={cn(open && "rotate-180")}
        />
      </button>
      <div id={id} hidden={!open} className="px-4 pb-2 md:px-5">
        {children ?? (
          <dl className="divide-y divide-borde border-t border-borde tipo-cuerpo">
            {rows.map(({ name, figure, note }) => (
              <div
                key={name}
                className="grid grid-cols-[1fr_auto] items-baseline gap-x-3.5 gap-y-0.5 py-3 min-[700px]:grid-cols-[200px_150px_1fr] min-[700px]:gap-x-5"
              >
                <dt>{name}</dt>
                <dd className="tipo-titulo-fila tabular">{figure}</dd>
                <dd className="max-[699px]:col-span-2 max-[699px]:tipo-secundario">
                  {note}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
