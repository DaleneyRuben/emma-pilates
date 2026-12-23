import type { ComponentProps } from "react";
import { useFormContext } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { fieldClass } from "../components/ui/field";
import { cn } from "../lib/cn";

// Follow-up 98: a length in minutes, read as «60 min» inside its field.
export function MinutesInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <div
      onClick={(event) => event.currentTarget.querySelector("input")?.focus()}
      className={cn(
        fieldClass,
        "flex h-[52px] min-w-0 cursor-text items-center gap-1 overflow-hidden focus-within:border-primario focus-within:shadow-[inset_0_0_0_1px_var(--color-primario)] has-[[aria-invalid=true]]:border-peligro has-[[aria-invalid=true]]:shadow-[inset_0_0_0_1px_var(--color-peligro)]",
        className,
      )}
    >
      <input
        inputMode="numeric"
        className="field-sizing-content h-full max-w-[70%] min-w-[2ch] bg-transparent tabular outline-none focus-visible:shadow-none"
        {...props}
      />
      <span aria-hidden="true">min</span>
    </div>
  );
}

export function DurationField({ description }: { description?: string }) {
  const { control } = useFormContext<{ durationMinutes: string }>();
  return (
    <FormField
      control={control}
      name="durationMinutes"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Duración</FormLabel>
          <FormControl>
            <MinutesInput {...field} />
          </FormControl>
          {description === undefined ? null : (
            <FormDescription>{description}</FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
