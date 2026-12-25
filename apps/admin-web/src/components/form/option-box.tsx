import { useId, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Check } from "../ui/icons";

/**
 * One option as a closed box (345) over the browser's own checkbox or radio:
 * a mark, its words and, under them, what it means. The chosen one has the
 * rose line.
 */
export function OptionBox({
  type,
  name,
  value,
  checked,
  note,
  onChange,
  children,
}: {
  type: "checkbox" | "radio";
  name?: string;
  value?: string;
  checked: boolean;
  /** What choosing it means. */
  note?: string;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  const id = useId();
  // With a note, the words name the option and the note describes it.
  const named =
    note === undefined
      ? {}
      : { "aria-labelledby": `${id}-name`, "aria-describedby": `${id}-note` };
  return (
    <label
      className={cn(
        "flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-texto bg-superficie px-3.5 py-2.5 tipo-cuerpo text-texto hover:bg-superficie-hundida has-focus-visible:shadow-foco",
        note !== undefined && "py-3",
        checked &&
          "border-primario shadow-[inset_0_0_0_1px_var(--color-primario)]",
      )}
    >
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
        {...named}
      />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center border-[1.5px]",
          type === "radio" ? "rounded-full" : "rounded-[6px]",
          checked
            ? "border-primario bg-primario text-sobre-primario"
            : "border-texto",
        )}
      >
        {checked ? <Check size={14} /> : null}
      </span>
      {note === undefined ? (
        children
      ) : (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span id={`${id}-name`}>{children}</span>
          <span id={`${id}-note`} className="tipo-compacto">
            {note}
          </span>
        </span>
      )}
    </label>
  );
}
