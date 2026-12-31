import type {
  AdminSessionScheduleDto,
  AdministratorSessionAvailabilityDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { parseCivilDate } from "../components/form/civil-date";
import { CivilDateInput } from "../components/form/civil-date-input";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { Users, X } from "../components/ui/icons";
import { Label } from "../components/ui/label";
import { weekdayName } from "../lib/bolivia-time";
import { ClassToEnd, Consequences } from "./class-to-end";
import { endedNotice } from "./schedule-notices";
import { branchTrainersQueryOptions } from "./schedule-queries";
import { scheduleProblem } from "./schedule-problems";
import { useScheduleChange } from "./use-schedule-change";

/** «18:00 – 19:00», from its Bolivia start and its length. */
const seriesHours = ({
  startsAtLocal,
  durationMinutes,
}: AdminSessionScheduleDto) => {
  const start = startsAtLocal.slice(0, 5);
  const [hours = 0, minutes = 0] = start.split(":").map(Number);
  const end = hours * 60 + minutes + durationMinutes;
  const two = (value: number) => String(value).padStart(2, "0");
  return `${start} – ${two(Math.floor(end / 60) % 24)}:${two(end % 60)}`;
};

// Ending a weekly schedule from a date cancels only its unbooked future
// Sessions; booked ones stay until edited or cancelled one by one (ADR-0059).
export function EndSeriesAction({
  open,
  onOpenChange,
  schedule,
  session,
  branchId,
  earliest,
  defaultDate,
  onDone,
  onFailure,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: AdminSessionScheduleDto;
  /** The class of the series the panel shows; none from Horario's notice. */
  session?: AdministratorSessionAvailabilityDto;
  branchId: string;
  earliest: string;
  defaultDate: string;
  onDone: (notice: string) => void;
  onFailure: (message: string | null) => void;
}) {
  const change = useScheduleChange(branchId);
  const [date, setDate] = useState(defaultDate);
  const dateId = useId();
  // Someone else may stand in for her in the class that is open.
  const own = session?.trainerStaffMemberId === schedule.trainerStaffMemberId;
  const trainers = useQuery({
    ...branchTrainersQueryOptions(branchId),
    enabled: open && !own,
  });
  const trainerName = own
    ? session?.trainerName
    : trainers.data?.find(({ id }) => id === schedule.trainerStaffMemberId)
        ?.name;
  const valid = parseCivilDate(date) !== null && date >= earliest;

  const end = async () => {
    onFailure(null);
    try {
      const outcome = await change.mutateAsync({
        kind: "end-schedule",
        scheduleId: schedule.id,
        effectiveFrom: date,
      });
      onOpenChange(false);
      if (outcome.kind === "end-schedule") {
        onDone(endedNotice(outcome.result, date));
      }
    } catch (error) {
      onOpenChange(false);
      onFailure(scheduleProblem(error).message);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="¿Terminar esta serie semanal?"
      confirmLabel="Terminar serie"
      busy={change.isPending}
      pending={!valid}
      onConfirm={() => void end()}
    >
      <ClassToEnd
        day={{
          above: "Cada",
          large: weekdayName(schedule.weekday).slice(0, 3),
        }}
        name={schedule.classTypeName}
        hours={seriesHours(schedule)}
        trainer={trainerName}
      />
      <Consequences
        rows={[
          { icon: X, text: "Las clases sin reservas se cancelan." },
          {
            icon: Users,
            text: "Las que tienen reservas o lista de espera se mantienen.",
          },
        ]}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={dateId}>Deja de repetirse desde</Label>
        <CivilDateInput id={dateId} value={date} onChange={setDate} />
      </div>
    </ConfirmDialog>
  );
}
