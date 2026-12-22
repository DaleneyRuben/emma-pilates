import { cn } from "../../lib/cn";
import {
  segmentClass,
  segmentCurrentClass,
  segmentedBarClass,
} from "../ui/segmented";

/**
 * An exclusive choice that changes the form under it (RW-horario-nueva),
 * drawn as the selector over native radios.
 */
export function SegmentedChoice<Value extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  /** Nothing is chosen while the value matches none of the options. */
  value: Value | "";
  options: readonly (readonly [Value, string])[];
  onChange: (value: Value) => void;
}) {
  return (
    <fieldset className={cn(segmentedBarClass, "gap-0")}>
      <legend className="sr-only">{legend}</legend>
      {options.map(([option, label]) => (
        <label
          key={option}
          className={cn(
            segmentClass,
            "has-focus-visible:shadow-foco",
            option === value && segmentCurrentClass,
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
