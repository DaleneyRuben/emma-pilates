import { Facts } from "../components/ui/facts";
import { IconDisc } from "../components/ui/icon-disc";
import { cn } from "../lib/cn";
import type { PauseEffect } from "./pause-effects";

/**
 * What a pause does, as rows of a `SummaryRows` (347, 348): a glyph on its
 * disc, what happens, and when.
 */
export function PauseEffectRows({
  effects,
}: {
  effects: readonly PauseEffect[];
}) {
  return effects.map(({ icon: Glyph, title, details }, row) => (
    <div
      key={`${row}-${title}`}
      className="relative flex min-h-[62px] flex-col justify-center gap-px py-2.5 pl-[50px]"
    >
      <dt className="tipo-titulo-fila text-texto">
        <IconDisc
          className={cn(
            "absolute left-0",
            details.length > 2 ? "top-2.5" : "top-1/2 -translate-y-1/2",
          )}
        >
          <Glyph size={20} aria-hidden="true" />
        </IconDisc>
        {title}
      </dt>
      {/* A term needs a definition, also when its title says it all. */}
      {details.length === 0 ? <dd className="sr-only">Sí</dd> : null}
      {details.map((detail, index) => (
        <dd
          key={`${index}-${detail}`}
          className="tipo-secundario text-texto tabular"
        >
          <Facts>{detail}</Facts>
        </dd>
      ))}
    </div>
  ));
}
