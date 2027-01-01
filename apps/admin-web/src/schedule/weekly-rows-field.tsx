import { Plus, Trash2 } from "../components/ui/icons";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  fieldMessageClass,
} from "../components/form/form";
import { CivilTimeInput } from "../components/form/civil-time-input";
import { Button } from "../components/ui/button";
import { InlineError } from "../components/ui/inline-error";
import { Select } from "../components/ui/select";
import { MinutesInput } from "./duration-field";
import { WeekdayOptions } from "./session-options";
import { nextRow, rowClash, rowLabel, type WeeklyRow } from "./weekly-rows";

const maxRows = 7;

// AW03 «Cada semana» with follow-ups 97 and 98: one row per weekday and
// time, each with its own minutes; a repeated or overlapping row is marked on
// its own line.
export function WeeklyRowsField() {
  const { control, formState } = useFormContext<{ rows: WeeklyRow[] }>();
  const { fields, append, remove } = useFieldArray({ control, name: "rows" });
  const rows = useWatch({ control, name: "rows" });
  // RW-horario-nueva-repetidos: once refused, the foot says so for its row.
  const clash = formState.errors.rows !== undefined && rowClash(rows) !== null;

  return (
    <div className="mt-1.5 flex flex-col gap-3 text-texto md:gap-3.5">
      <h3 className="tipo-titulo-seccion">Días y horas</h3>
      <div className="flex flex-col lineas-suaves rounded-tarjeta border border-borde bg-superficie">
        {fields.map((item, index) => (
          <FormField
            key={item.id}
            control={control}
            name={`rows.${index}.time`}
            render={({ field: time }) => (
              <FormItem className="px-2.5 py-2">
                <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_44px] items-start gap-2 max-md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_44px] max-[374.98px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px]!">
                  <FormField
                    control={control}
                    name={`rows.${index}.weekday`}
                    render={({ field: day, fieldState: dayState }) => (
                      // On a small phone the day takes a line of its own.
                      <FormItem className="max-[374.98px]:col-span-2">
                        <FormControl>
                          <Select
                            className="max-md:pr-8 max-md:pl-2.5"
                            {...day}
                            aria-label={`Día, fila ${index + 1}`}
                            aria-invalid={dayState.error !== undefined}
                          >
                            <WeekdayOptions />
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="min-w-0 max-[374.98px]:row-start-2">
                    <FormControl>
                      <CivilTimeInput
                        bare
                        className="max-md:px-2.5"
                        aria-label={`Hora, fila ${index + 1}`}
                        {...time}
                      />
                    </FormControl>
                  </div>
                  <FormField
                    control={control}
                    name={`rows.${index}.durationMinutes`}
                    render={({ field: minutes }) => (
                      <FormItem className="max-[374.98px]:row-start-2">
                        <FormControl>
                          <MinutesInput
                            className="max-md:px-2.5"
                            aria-label={`Duración, fila ${index + 1}, en minutos`}
                            {...minutes}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  {fields.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-[52px] w-11 p-0 text-peligro max-[374.98px]:col-start-3 max-[374.98px]:row-start-1"
                      aria-label={`Quitar ${rowLabel(rows[index] ?? { weekday: "", time: "", durationMinutes: "" }, index + 1)}`}
                      onClick={() => remove(index)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  ) : (
                    <span />
                  )}
                </div>
                <FormMessage />
                {formState.errors.rows?.[index]?.durationMinutes ? (
                  <p className={fieldMessageClass}>
                    {formState.errors.rows[index].durationMinutes.message}
                  </p>
                ) : null}
              </FormItem>
            )}
          />
        ))}
        {fields.length < maxRows ? (
          <div className="px-2.5 pt-1 pb-2.5">
            <Button
              type="button"
              variant="neutral"
              size="sm"
              onClick={() => append(nextRow(rows.at(-1)))}
            >
              <Plus className="size-4" aria-hidden="true" />
              Agregar día
            </Button>
          </div>
        ) : null}
      </div>
      {clash ? (
        <InlineError>
          Dos días se repiten o se cruzan. Revisa las filas.
        </InlineError>
      ) : (
        <p className="tipo-secundario text-texto">
          Cada día puede durar distinto; empieza en 60 minutos.
        </p>
      )}
    </div>
  );
}
