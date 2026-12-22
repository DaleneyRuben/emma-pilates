import { cn } from "../../lib/cn";
import { chipClass as baseChip, selectedClass } from "../ui/chip";
import { OptionBox } from "./option-box";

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
          className={cn(chipClass, option === value && chosenClass)}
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
      {options.map(([option, label]) => (
        <OptionBox
          key={option}
          type="checkbox"
          name={name}
          value={option}
          checked={values.includes(option)}
          onChange={(checked) =>
            onChange(
              checked
                ? [...values, option]
                : values.filter((value) => value !== option),
            )
          }
        >
          {label}
        </OptionBox>
      ))}
    </fieldset>
  );
}
