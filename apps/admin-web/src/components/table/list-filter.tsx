import { useId } from "react";
import { cn } from "../../lib/cn";
import { ChevronDown, Filter, type Icon } from "../ui/icons";

/**
 * One allowlisted filter (ADR-0062) whose value lives in the route search
 * (ADR-0042); changing it goes back to the first page. A pill that reads
 * «Nutricionista: Todas» (345) over the native select.
 */
export function ListFilter<Value extends string>({
  label,
  value,
  options,
  icon: Glyph = Filter,
  valueOnly = false,
  onChange,
}: {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  /** What it filters by; a funnel when nothing says it better. */
  icon?: Icon;
  /** The pill reads its value alone, which already says what it is. */
  valueOnly?: boolean;
  onChange: (value: Value) => void;
}) {
  const id = useId();
  const chosen = options.find((option) => option.value === value)?.label ?? "";

  return (
    <div className="relative inline-flex h-11 max-w-full items-center self-start rounded-full border border-borde-fuerte bg-superficie px-3.5 text-texto focus-within:shadow-foco">
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as Value)}
        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full bg-transparent px-3.5 tipo-cuerpo outline-none focus-visible:shadow-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {/* What it reads sits over the select's own text; a click goes through. */}
      <span className="pointer-events-none relative flex w-full items-center gap-2 bg-superficie">
        <Glyph size={16} aria-hidden="true" className="shrink-0" />
        <span className="flex-1 truncate tipo-compacto-500">
          <label htmlFor={id} className={cn(valueOnly && "sr-only")}>
            {label}
          </label>
          <span aria-hidden="true">{valueOnly ? chosen : `: ${chosen}`}</span>
        </span>
        <ChevronDown size={16} aria-hidden="true" className="shrink-0" />
      </span>
    </div>
  );
}
