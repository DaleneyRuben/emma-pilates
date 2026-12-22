import { cn } from "../../lib/cn";
import { chipClass as baseChip, selectedClass } from "../ui/chip";
import { Check } from "../ui/icons";

const chipClass = cn(baseChip, "flex flex-1 cursor-pointer");
const chosenClass = selectedClass;

/**
 * A small exclusive choice drawn as side-by-side chips over native radios,
 * so keyboard and screen readers get the platform's radio group behavior.
 * `className` lays the chips out differently (AW24's 2×2 Role grid).
 */
export function ChoiceChips<Value extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  className,
  showLegend = false,
  onStrong = false,
}: {
  legend: string;
  name: string;
  /** No chip is chosen while the value matches none of the options. */
  value: Value | "";
  options: readonly (readonly [Value, string])[];
  onChange: (value: Value) => void;
  className?: string;
  /** Draw the legend as a field label above the chips. */
  showLegend?: boolean;
  /** Over the rose card: no white, the chosen one solid cacao. */
  onStrong?: boolean;
}) {
  return (
    <fieldset className={cn("flex gap-2", className)}>
      <legend
        className={showLegend ? "mb-2 tipo-compacto-500 text-texto" : "sr-only"}
      >
        {legend}
      </legend>
      {options.map(([option, label]) => (
        <label
          key={option}
          className={cn(
            chipClass,
            option === value && chosenClass,
            onStrong &&
              (option === value
                ? "bg-sobre-destacado text-sobre-primario border-sobre-destacado hover:bg-sobre-destacado"
                : "bg-transparent text-sobre-destacado border-sobre-destacado hover:bg-transparent"),
          )}
        >
          <input
            type="radio"
            name={name}
            value={option}
            checked={option === value}
            onChange={() => onChange(option)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

/**
 * A choice of several (345): one closed box per option over a native
 * checkbox; the chosen ones have the rose line.
 */
export function CheckOptions<Value extends string>({
  legend,
  name,
  values,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  values: readonly Value[];
  options: readonly (readonly [Value, string])[];
  onChange: (values: Value[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">{legend}</legend>
      {options.map(([option, label]) => {
        const checked = values.includes(option);
        return (
          <label
            key={option}
            className={cn(
              "flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border border-texto bg-superficie px-3.5 py-2 tipo-cuerpo text-texto hover:bg-superficie-hundida has-focus-visible:shadow-foco",
              checked &&
                "border-primario shadow-[inset_0_0_0_1px_var(--color-primario)]",
            )}
          >
            <input
              type="checkbox"
              name={name}
              value={option}
              checked={checked}
              onChange={() =>
                onChange(
                  checked
                    ? values.filter((value) => value !== option)
                    : [...values, option],
                )
              }
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-[5px] border",
                checked
                  ? "border-primario bg-primario text-sobre-primario"
                  : "border-texto",
              )}
            >
              {checked ? <Check size={14} /> : null}
            </span>
            {label}
          </label>
        );
      })}
    </fieldset>
  );
}
