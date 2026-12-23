import { useContext } from "react";
import { useFormState } from "react-hook-form";
import { FormLabelsContext } from "./form-context";
import { invalidFields, missingDataTitle, summaryLabels } from "./form-errors";

/**
 * FIX-089 (FormB): the red box at the top of a form that failed to save,
 * «Faltan N datos para guardar» over the missing fields' labels. Forms
 * outside React Hook Form pass the labels themselves.
 */
export function FormErrorSummaryBox({
  labels,
  announce = true,
}: {
  labels: readonly string[];
  /** False where each field's own message is already an alert. */
  announce?: boolean;
}) {
  if (labels.length === 0) return null;
  return (
    <div
      role={announce ? "alert" : undefined}
      data-slot="form-error-summary"
      className="marca-error-caja flex flex-col rounded-control bg-superficie py-2.5 pr-3 text-peligro inset-ring inset-ring-peligro"
    >
      <p className="tipo-compacto-500">{missingDataTitle(labels.length)}</p>
      <p className="tipo-compacto">{labels.join(" · ")}</p>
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
  const labels = useContext(FormLabelsContext);
  if (submitCount === 0) return null;
  return (
    <FormErrorSummaryBox
      labels={summaryLabels(
        invalidFields(errors),
        labels?.current() ?? new Map<string, string>(),
        controlName,
      )}
    />
  );
}
