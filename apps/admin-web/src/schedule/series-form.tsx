import { zodResolver } from "@hookform/resolvers/zod";
import type {
  AdminSessionScheduleDto,
  AdministratorSessionAvailabilityDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { parseCivilDate } from "../components/form/civil-date";
import { CivilDateInput } from "../components/form/civil-date-input";
import { CivilTimeInput } from "../components/form/civil-time-input";
import { parseCivilTime } from "../components/form/civil-time";
import { wholeNumberField } from "../components/form/number-field";
import { InlineError } from "../components/ui/inline-error";
import { panelFormClass } from "./panel-form";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select } from "../components/ui/select";
import { boliviaParts, boliviaToday } from "../lib/bolivia-time";
import { DurationField } from "./duration-field";
import { sessionMinutesField } from "./duration-minutes";
import { firstChangeDate } from "./schedule-dates";
import {
  fromExclusiveEnd,
  lastDateProblem,
  toExclusiveEnd,
} from "./effective-until-dates";
import { EffectiveUntilItem } from "./effective-until-field";
import { branchTrainersQueryOptions } from "./schedule-queries";
import { replacedNotice } from "./schedule-notices";
import { scheduleProblem } from "./schedule-problems";
import { TrainerOptions, WeekdayOptions } from "./session-options";
import { useScheduleChange } from "./use-schedule-change";

const seriesSchema = (earliest: string) =>
  z
    .object({
      trainerStaffMemberId: z.string().min(1, "Elige una instructora."),
      weekday: z.string().regex(/^[1-7]$/, "Elige un día."),
      time: z
        .string()
        .refine((time) => parseCivilTime(time) !== null, "Elige la hora."),
      durationMinutes: sessionMinutesField,
      capacity: wholeNumberField(1, 100, "Entre 1 y 100 lugares."),
      effectiveFrom: z
        .string()
        .refine(
          (date) => parseCivilDate(date) !== null,
          "Elige desde qué fecha rige.",
        )
        .refine(
          (date) => date >= earliest,
          "Elige una fecha desde hoy y posterior al inicio de la serie.",
        ),
      effectiveUntil: z.string(),
    })
    .superRefine((values, context) => {
      const problem = lastDateProblem(
        values.effectiveUntil,
        values.effectiveFrom,
      );
      if (problem !== null) {
        context.addIssue({
          code: "custom",
          path: ["effectiveUntil"],
          message: problem,
        });
      }
    });

type SeriesInput = z.input<ReturnType<typeof seriesSchema>>;
type SeriesOutput = z.output<ReturnType<typeof seriesSchema>>;

// "Esta y las futuras" (follow-up 39 §1, ADR-0059): the weekly schedule is
// replaced from a Bolivia date; only unbooked future Sessions change, and a
// Session with Bookings or a waitlist keeps its time until edited itself.
export function SeriesForm({
  session,
  schedule,
  branchId,
  failure,
  onFailure,
  onDone,
}: {
  session: AdministratorSessionAvailabilityDto;
  schedule: AdminSessionScheduleDto;
  branchId: string;
  failure: string | null;
  onFailure: (message: string | null) => void;
  onDone: (notice: string) => void;
}) {
  const today = boliviaToday();
  const earliest = firstChangeDate(schedule, today);
  const sessionDate = boliviaParts(session.startsAt).date;
  const defaultDate = sessionDate > earliest ? sessionDate : earliest;
  const change = useScheduleChange(branchId);
  const trainers = useQuery(branchTrainersQueryOptions(branchId));
  const form = useForm<SeriesInput, unknown, SeriesOutput>({
    resolver: zodResolver(seriesSchema(earliest)),
    defaultValues: {
      trainerStaffMemberId: schedule.trainerStaffMemberId,
      weekday: String(schedule.weekday),
      time: schedule.startsAtLocal,
      durationMinutes: String(schedule.durationMinutes),
      capacity: String(schedule.capacity),
      effectiveFrom: defaultDate,
      effectiveUntil: fromExclusiveEnd(schedule.effectiveUntil),
    },
  });

  const submit = form.handleSubmit(async (values) => {
    onFailure(null);
    try {
      const outcome = await change.mutateAsync({
        kind: "replace-schedule",
        scheduleId: schedule.id,
        input: {
          branchId,
          classTypeId: schedule.classTypeId,
          trainerStaffMemberId: values.trainerStaffMemberId,
          weekday: Number(values.weekday),
          startsAtLocal: values.time,
          durationMinutes: values.durationMinutes,
          capacity: values.capacity,
          effectiveFrom: values.effectiveFrom,
          effectiveUntil: toExclusiveEnd(values.effectiveUntil),
        },
      });
      if (outcome.kind === "replace-schedule") {
        onDone(replacedNotice(outcome.result, values.effectiveFrom));
      }
    } catch (error) {
      const problem = scheduleProblem(error);
      if (
        problem.field === undefined ||
        problem.field === "capacity" ||
        problem.field === "classTypeId"
      ) {
        onFailure(problem.message);
      } else {
        form.setError(
          problem.field === "date" ? "effectiveFrom" : problem.field,
          {
            message: problem.message,
          },
        );
      }
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className={panelFormClass}>
        <FormErrorSummary />
        <h3 className="mt-1.5 tipo-titulo-seccion text-texto">
          Serie semanal de {schedule.classTypeName}
        </h3>
        <p className="tipo-secundario text-texto">
          Las clases que ya tienen reservas o lista de espera se mantienen sin
          cambios.
        </p>
        <FormField
          control={form.control}
          name="trainerStaffMemberId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Instructora</FormLabel>
              <FormControl>
                <Select {...field}>
                  <TrainerOptions
                    trainers={trainers.data ?? []}
                    current={
                      session.trainerStaffMemberId ===
                      schedule.trainerStaffMemberId
                        ? {
                            id: session.trainerStaffMemberId,
                            name: session.trainerName,
                          }
                        : undefined
                    }
                  />
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="fila-de-campos [--campos:3] max-[374.98px]:grid-cols-2 max-[374.98px]:*:first:col-span-2">
          <FormField
            control={form.control}
            name="weekday"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Día de la semana</FormLabel>
                <FormControl>
                  <Select {...field}>
                    <WeekdayOptions />
                  </Select>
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
                  <CivilTimeInput bare {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DurationField />
        </div>
        <FormField
          control={form.control}
          name="capacity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Capacidad</FormLabel>
              <FormControl>
                <Input inputMode="numeric" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="effectiveFrom"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Vigente desde</FormLabel>
              <FormControl>
                <CivilDateInput {...field} />
              </FormControl>
              <FormDescription>
                Fecha en hora de Bolivia. Las clases anteriores no cambian.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="effectiveUntil"
          render={({ field }) => <EffectiveUntilItem {...field} />}
        />
        {failure === null ? null : <InlineError>{failure}</InlineError>}
        <Button
          type="submit"
          className="min-[700px]:self-start"
          busy={change.isPending}
        >
          Guardar
        </Button>
      </form>
    </Form>
  );
}
