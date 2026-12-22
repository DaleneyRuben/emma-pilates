import { cn } from "../../lib/cn";

type Tone = "accion" | "advertencia" | "error" | "exito" | "neutral";

const pill =
  "inline-flex h-6 shrink-0 items-center rounded-[8px] px-2 tipo-pastilla whitespace-nowrap";

// A tag (follow-up 345): solid Rosa profundo is what asks for attention or
// is live now, a fine rose outline is a calm state, and red a refusal. On a
// chosen row (`plain`) it is light text with no box. The word carries the
// state, never the colour alone.
export function StatusPill({
  tone,
  plain = false,
  children,
}: {
  tone: Tone;
  /** On a chosen row: the word alone, in the row's light text. */
  plain?: boolean;
  children: string;
}) {
  const calm = tone === "exito" || tone === "neutral";
  return (
    <span
      data-status={calm ? "calma" : undefined}
      data-status-pill={calm ? undefined : ""}
      className={cn(
        pill,
        plain
          ? "px-0"
          : tone === "accion"
            ? "bg-primario text-sobre-primario"
            : tone === "error"
              ? "bg-superficie text-peligro inset-ring inset-ring-peligro"
              : "bg-superficie text-texto inset-ring inset-ring-borde-fuerte",
      )}
    >
      {children}
    </span>
  );
}
