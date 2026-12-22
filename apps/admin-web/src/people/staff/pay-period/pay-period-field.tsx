import type { Control } from "react-hook-form";
import { ChoiceChips } from "../../../components/form/choice-chips";
import {
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "../../../components/form/form";
import type { StaffFormInput, StaffFormOutput } from "../staff-form-schema";
import { payPeriodOptions } from "./pay-period-options";

/**
 * RW-personal-nuevo-periodo (follow-up 339a): after «Sucursales asignadas»,
 * a new Instructora's «Período de pago», Mensual unless it is changed.
 */
export function PayPeriodField({
  control,
}: {
  control: Control<StaffFormInput, unknown, StaffFormOutput>;
}) {
  return (
    <FormField
      control={control}
      name="payPeriod"
      render={({ field }) => (
        <FormItem>
          <ChoiceChips
            legend="Período de pago"
            showLegend
            name={field.name}
            value={field.value ?? ""}
            options={payPeriodOptions}
            onChange={field.onChange}
            className="flex-wrap gap-1.5 [&>label]:flex-none"
          />
          <FormDescription>
            Solo para instructoras. Diario, semanal (lunes a domingo), quincenal
            (1–15 y 16–fin de mes) o mensual. Puedes cambiarlo después en su
            perfil.
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
