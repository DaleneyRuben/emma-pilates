import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { SegmentedChoice } from "../components/form/segmented-choice";
import { CivilDateInput } from "../components/form/civil-date-input";
import { CivilTimeInput } from "../components/form/civil-time-input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { FormErrorSummary } from "../components/form/form-error-summary";
import { SidePanelBody, SidePanelFooter } from "../components/panel/side-panel";
import { Button } from "../components/ui/button";
import { InlineError } from "../components/ui/inline-error";
import { Input } from "../components/ui/input";
import { Select } from "../components/ui/select";
import {
  addDays,
  boliviaInstant,
  boliviaParts,
  boliviaToday,
  weekdayOf,
} from "../lib/bolivia-time";
import {
  activeClassTypesQueryOptions,
  branchTrainersQueryOptions,
} from "./schedule-queries";
import { scheduleProblem } from "./schedule-problems";
import { ClassTypeOptions, TrainerOptions } from "./session-options";
import { createdNotice } from "./schedule-notices";
import { useScheduleChange } from "./use-schedule-change";
import { DurationField } from "./duration-field";
import { startingMinutes } from "./duration-minutes";
import {
  createSchema,
  type CreateInput,
  type CreateOutput,
} from "./session-create-schema";
import { WeeklyRowsField } from "./weekly-rows-field";
import { toExclusiveEnd } from "./effective-until-dates";
import { EffectiveUntilItem } from "./effective-until-field";

/** A Bolivia date and wall clock picked from an empty AW02 slot. */
export type SessionStart = { date: string; time: string };

// AW03 create mode with follow-up 39 §1: "Una sola vez" makes one exception
// Session on a date; "Cada semana" makes a weekly Session Schedule from a
// Bolivia "Vigente desde" date, materialized 30 days ahead (ADR-0059).
// Opened from an empty slot (follow-up 96), the slot's day and hour fill
// Fecha and Hora, and the day carries into «Cada semana».
function comingSlotDate(start: SessionStart, today: string): string {
  const now = boliviaParts(new Date()).time;
  let date = start.date;
  while (date < today || (date === today && start.time <= now)) {
    date = addDays(date, 7);
  }
  return date;
}

export function SessionCreateForm({
  branchId,
  start,
  onDone,
}: {
  branchId: string;
  start?: SessionStart;
  onDone: (notice: string) => void;
}) {
  const today = boliviaToday();
  // FIX-090: a past slot never proposes a past date or hour; it proposes the
  // next coming day with the slot's weekday.
  const startDate =
    start === undefined ? undefined : comingSlotDate(start, today);
  const change = useScheduleChange(branchId);
  const classTypes = useQuery(activeClassTypesQueryOptions());
  const trainers = useQuery(branchTrainersQueryOptions(branchId));
  const [failure, setFailure] = useState<string | null>(null);
  const form = useForm<CreateInput, unknown, CreateOutput>({
    resolver: zodResolver(createSchema(today)),
    defaultValues: {
      frequency: "once",
      classTypeId: "",
      trainerStaffMemberId: "",
      time: start?.time ?? "",
      durationMinutes: startingMinutes,
      capacity: "",
      date: startDate ?? "",
      rows: [
        {
          weekday: startDate === undefined ? "" : String(weekdayOf(startDate)),
          time: start?.time ?? "",
          durationMinutes: startingMinutes,
        },
      ],
      effectiveFrom: startDate ?? "",
      effectiveUntil: "",
    },
  });
  const frequency = useWatch({ control: form.control, name: "frequency" });

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const shared = {
      branchId,
      classTypeId: values.classTypeId,
      trainerStaffMemberId: values.trainerStaffMemberId,
      capacity: values.capacity,
    };
    try {
      const outcome = await change.mutateAsync(
        values.frequency === "once"
          ? {
              kind: "create-session",
              input: {
                ...shared,
                startsAt: boliviaInstant(values.date, values.time),
                durationMinutes: Number(values.durationMinutes),
              },
            }
          : {
              kind: "create-schedules",
              input: {
                ...shared,
                effectiveFrom: values.effectiveFrom,
                effectiveUntil: toExclusiveEnd(values.effectiveUntil),
                rows: values.rows.map((row) => ({
                  weekday: Number(row.weekday),
                  startsAtLocal: row.time,
                  durationMinutes: Number(row.durationMinutes),
                })),
              },
            },
      );
      onDone(createdNotice(outcome));
    } catch (error) {
      const problem = scheduleProblem(error);
      const weekly = values.frequency === "weekly";
      // Of several weekly hours, the API does not say which one crosses.
      if (problem.field === undefined || (problem.field === "time" && weekly)) {
        setFailure(problem.message);
        return;
      }
      if (problem.field === "classTypeId") {
        setFailure("Revisa los datos: hay un valor que no es válido.");
      }
      const field =
        problem.field === "date" && weekly ? "effectiveFrom" : problem.field;
      form.setError(field, { message: problem.message });
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          <FormField
            control={form.control}
            name="frequency"
            render={({ field }) => (
              <SegmentedChoice
                legend="Frecuencia"
                name={field.name}
                value={field.value}
                options={[
                  ["once", "Una sola vez"],
                  ["weekly", "Cada semana"],
                ]}
                onChange={field.onChange}
              />
            )}
          />
          {frequency === "weekly" ? (
            <p className="tipo-secundario text-texto">
              Genera las clases de los próximos 30 días y las sigue creando cada
              semana.
            </p>
          ) : null}
          <FormField
            control={form.control}
            name="classTypeId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tipo de clase</FormLabel>
                <FormControl>
                  <Select
                    {...field}
                    onChange={(event) => {
                      field.onChange(event);
                      const chosen = classTypes.data?.find(
                        (classType) => classType.id === event.target.value,
                      );
                      if (chosen && !form.getFieldState("capacity").isDirty) {
                        form.setValue(
                          "capacity",
                          String(chosen.defaultCapacity),
                        );
                      }
                    }}
                  >
                    <ClassTypeOptions classTypes={classTypes.data ?? []} />
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="trainerStaffMemberId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Instructora</FormLabel>
                <FormControl>
                  <Select {...field}>
                    <TrainerOptions trainers={trainers.data ?? []} />
                  </Select>
                </FormControl>
                <FormDescription>
                  Solo instructoras asignadas a esta sucursal.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {frequency === "once" ? (
            <div className="grid grid-cols-2 gap-2.5">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha</FormLabel>
                    <FormControl>
                      <CivilDateInput {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hora</FormLabel>
                    <FormControl>
                      <CivilTimeInput {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          ) : (
            <WeeklyRowsField />
          )}
          {frequency === "once" ? (
            <DurationField description="Empieza en 60 minutos; cámbiala si esta clase dura distinto." />
          ) : null}
          <FormField
            control={form.control}
            name="capacity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Capacidad</FormLabel>
                <FormControl>
                  <Input inputMode="numeric" {...field} />
                </FormControl>
                <FormDescription>
                  Se llena con la capacidad del tipo de clase; ajústala si hay
                  equipo fuera de servicio.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {frequency === "weekly" ? (
            <FormField
              control={form.control}
              name="effectiveFrom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vigente desde</FormLabel>
                  <FormControl>
                    <CivilDateInput {...field} />
                  </FormControl>
                  <FormDescription>Fecha en hora de Bolivia.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}
          {frequency === "weekly" ? (
            <FormField
              control={form.control}
              name="effectiveUntil"
              render={({ field }) => <EffectiveUntilItem {...field} />}
            />
          ) : null}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <Button type="submit" size="lg" busy={change.isPending}>
            Guardar
          </Button>
        </SidePanelFooter>
      </form>
    </Form>
  );
}
