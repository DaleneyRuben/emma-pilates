import { useContext } from "react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";
import { FormLabelsContext } from "./form-context";
import {
  invalidFields,
  isMissing,
  missingDataTitle,
  summaryLabels,
} from "./form-errors";

/**
 * FIX-089 (FormB): the red box at the top of a form that failed to save,
 * «Faltan N datos para guardar», counting only empty fields (W8): each one
 * says under it what to write. Forms outside React Hook Form pass the count.
 */
export function FormErrorSummaryBox({
  count,
  announce = true,
}: {
  count: number;
  /** False where each field's own message is already an alert. */
  announce?: boolean;
}) {
  if (count === 0) return null;
  return (
    <div
      role={announce ? "alert" : undefined}
      data-slot="form-error-summary"
      className="marca-error-caja flex flex-col rounded-control bg-superficie py-2.5 pr-3 text-peligro inset-ring inset-ring-peligro"
    >
      <p className="tipo-compacto-500">{missingDataTitle(count)}</p>
    </div>
  );
}

/**
 * An unlabelled control's own name: its group's («Rol», never its first
 * option), its aria-label or its label's text.
 */
const controlName = (path: string): string | undefined => {
  const [control] = document.getElementsByName(path);
  if (control === undefined) return undefined;
  const label =
    control.closest("fieldset")?.querySelector("legend")?.textContent ??
    control.getAttribute("aria-label") ??
    (control as HTMLInputElement).labels?.[0]?.textContent ??
    undefined;
  return label?.trim() === "" ? undefined : label?.trim();
};

/** The summary of a `Form`, shown from its first save attempt on. */
export function FormErrorSummary() {
  const { errors, submitCount } = useFormState();
  const { getValues } = useFormContext();
  // A field that got a value, though not a valid one, is no longer missing.
  useWatch();
  const labels = useContext(FormLabelsContext);
  if (submitCount === 0) return null;
  return (
    <FormErrorSummaryBox
      count={
        summaryLabels(
          invalidFields(errors).filter(({ path }) =>
            isMissing(getValues(path) as unknown),
          ),
          labels?.current() ?? new Map<string, string>(),
          controlName,
        ).length
      }
    />
  );
}
