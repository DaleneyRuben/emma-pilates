import { CivilDateInput } from "../../components/form/civil-date-input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { Input } from "../../components/ui/input";
import { boliviaToday } from "../../lib/bolivia-time";

/** An Expense's «Monto» and «Fecha», side by side on the laptop. */
export function AmountAndDateFields() {
  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-2.5">
      <FormField
        name="amountCentavos"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Monto</FormLabel>
            <FormControl>
              <Input inputMode="decimal" placeholder="Ej.: 450,50" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        name="date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Fecha</FormLabel>
            <FormControl>
              <CivilDateInput
                {...field}
                align="end"
                max={boliviaToday()}
                maxReason="La fecha no puede ser posterior a hoy."
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
