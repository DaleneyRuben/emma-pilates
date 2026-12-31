import type { AdminSessionScheduleDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Info } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { TextLink } from "../components/ui/text-link";
import { boliviaToday, weekdayName } from "../lib/bolivia-time";
import { EndSeriesAction } from "./end-series-action";
import { firstChangeDate } from "./schedule-dates";
import { resumedNotice } from "./schedule-notices";
import { scheduleProblem } from "./schedule-problems";
import { branchSchedulesQueryOptions } from "./schedule-queries";
import { useScheduleChange } from "./use-schedule-change";

const seriesLine = ({
  classTypeName,
  weekday,
  startsAtLocal,
}: AdminSessionScheduleDto) =>
  `${classTypeName}, cada ${weekdayName(weekday)} ${startsAtLocal.slice(0, 5)}.`;

/**
 * Audit V06-1: a series paused with no return date publishes no more classes,
 * so nothing in the week leads to it. Horario says so in any week, with what
 * can be done about it. A failed read hides the notice, never the week.
 */
export function PausedSeriesNotice({
  branchId,
  onDone,
}: {
  branchId: string;
  onDone: (notice: string) => void;
}) {
  const schedules = useQuery(branchSchedulesQueryOptions(branchId));
  const today = boliviaToday();
  const paused = (schedules.data ?? []).filter(
    ({ pausedFrom, pausedUntil }) =>
      pausedFrom !== null && pausedFrom <= today && pausedUntil === null,
  );
  if (paused.length === 0) return null;
  return (
    <section
      aria-label="Series en pausa"
      className="flex items-start gap-2 rounded-control border border-borde bg-superficie px-3 pt-2.5 tipo-compacto text-texto"
    >
      <Info
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="mt-px shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {paused.map((schedule, index) => (
          <PausedSeries
            key={schedule.id}
            schedule={schedule}
            count={index === 0 ? paused.length : undefined}
            branchId={branchId}
            today={today}
            onDone={onDone}
          />
        ))}
      </div>
    </section>
  );
}

function PausedSeries({
  schedule,
  count,
  branchId,
  today,
  onDone,
}: {
  schedule: AdminSessionScheduleDto;
  /** How many there are, said before the first one. */
  count: number | undefined;
  branchId: string;
  today: string;
  onDone: (notice: string) => void;
}) {
  const change = useScheduleChange(branchId);
  const [ending, setEnding] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const line = seriesLine(schedule);
  const earliest = firstChangeDate(schedule, today);

  const resume = async () => {
    setFailure(null);
    try {
      await change.mutateAsync({
        kind: "resume-schedule",
        scheduleId: schedule.id,
      });
      onDone(resumedNotice);
    } catch (error) {
      setFailure(scheduleProblem(error).message);
    }
  };

  return (
    <div>
      <p>
        {count === undefined ? null : (
          <>
            <strong className="tipo-boton-chico">
              {count === 1 ? "1 serie en pausa." : `${count} series en pausa.`}
            </strong>{" "}
          </>
        )}
        {line}
      </p>
      <div className="flex gap-6">
        <TextLink
          aria-label={`Reanudar ${line.slice(0, -1)}`}
          disabled={change.isPending}
          onClick={() => void resume()}
        >
          Reanudar
        </TextLink>
        <TextLink
          danger
          aria-label={`Terminar ${line.slice(0, -1)}`}
          disabled={change.isPending}
          onClick={() => setEnding(true)}
        >
          Terminar
        </TextLink>
      </div>
      {failure === null ? null : (
        <div className="pb-2.5">
          <InlineError>{failure}</InlineError>
        </div>
      )}
      <EndSeriesAction
        open={ending}
        onOpenChange={setEnding}
        schedule={schedule}
        branchId={branchId}
        earliest={earliest}
        defaultDate={earliest}
        onDone={onDone}
        onFailure={setFailure}
      />
    </div>
  );
}
