import type { ReactNode } from "react";
import { Button } from "../ui/button";
import { Plus } from "../ui/icons";

/** A small count with a round button at each side (345). */
export function StepButtons({
  value,
  min,
  max,
  less,
  more,
  onChange,
  children,
}: {
  /** Null while what is typed is not a count. */
  value: number | null;
  min: number;
  max: number;
  less: string;
  more: string;
  onChange: (value: number) => void;
  /** The count itself: a figure or a field. */
  children: ReactNode;
}) {
  const from = value ?? min;
  return (
    <div className="flex items-center gap-2.5">
      <Button
        variant="neutral"
        size="icon"
        className="rounded-full border border-borde-fuerte"
        aria-label={less}
        disabled={from <= min}
        onClick={() => onChange(Math.min(from - 1, max))}
      >
        {/* RW-campana-panel: a flat bar in the brand's rose. */}
        <span
          aria-hidden="true"
          className="h-0.5 w-3.5 rounded-[1px] bg-primario"
        />
      </Button>
      {children}
      <Button
        variant="neutral"
        size="icon"
        className="rounded-full border border-borde-fuerte"
        aria-label={more}
        disabled={from >= max}
        onClick={() => onChange(from + 1)}
      >
        <Plus size={18} aria-hidden="true" />
      </Button>
    </div>
  );
}
