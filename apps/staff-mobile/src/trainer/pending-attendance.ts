import {
  formatListDate,
  getListTrainerPendingAttendanceQueryKey,
  listTrainerPendingAttendance,
  type TrainerScheduleSessionDto,
} from "@pilates/api-contracts";
import { boliviaCivilDate, formatStartTime } from "@pilates/mobile-core";
import { useQuery } from "@tanstack/react-query";

import { readFailed } from "../query-reads";
import { agendaDayQuery } from "./agenda-schedule-query";

type Pending = Pick<
  TrainerScheduleSessionDto,
  "attendancePending" | "endsAt" | "sessionId" | "startsAt"
> & { cancellation?: unknown };

/**
 * Round 4 (follow-up 336, E-I14b, E-I14c): every class still waiting for her
 * attendance, oldest first: earlier days' (BG-4 read) and today's ended ones
 * the schedule flags, each once, cancelled ones aside.
 */
export function pendingClasses<T extends Pending>(earlier: readonly T[], today: readonly T[]): T[] {
  const seen = new Set<string>();
  return [...earlier, ...today.filter((item) => item.attendancePending === true)]
    .filter((item) => (item.cancellation ?? null) === null)
    .filter((item) => !seen.has(item.sessionId) && Boolean(seen.add(item.sessionId)))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
}

/** Day 8 of the month after the class's (La Paz) month, as a civil date. */
function deadlineOf(startsAt: string): string {
  const [year = 0, month = 1] = boliviaCivilDate(new Date(startsAt)).split("-").map(Number);
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return `${next.year}-${String(next.month).padStart(2, "0")}-08`;
}

/**
 * «mar 8 dic» (E-I14c, like the old «Plazo»; BG-15 computed here): the nearest
 * deadline still ahead among the classes, or the latest one when all passed.
 */
export function attendanceDeadlineLabel(startsAts: readonly string[], now: Date): string {
  const today = boliviaCivilDate(now);
  const deadlines = [...new Set(startsAts.map(deadlineOf))].sort();
  const ahead = deadlines.find((deadline) => deadline >= today);
  return formatListDate(ahead ?? deadlines[deadlines.length - 1] ?? today);
}

/** «Terminó a las 08:50» today; «mié 25 nov · terminó a las 18:50» another day. */
export function pendingCardDetail(item: Pick<Pending, "endsAt" | "startsAt">, now: Date): string {
  const ended = formatStartTime(item.endsAt);
  return boliviaCivilDate(new Date(item.startsAt)) === boliviaCivilDate(now)
    ? `Terminó a las ${ended}`
    : `${formatListDate(item.startsAt)} · terminó a las ${ended}`;
}

/** «+2 clases más sin asistencia». */
export function moreWithoutAttendance(count: number): string {
  return `+${count} ${count === 1 ? "clase" : "clases"} más sin asistencia`;
}

/**
 * The classes without attendance for Mi agenda: the BG-4 read plus today's
 * schedule (shared with the day list). A failed read says so, with what the
 * other one knows; an old server (404) lists none.
 */
export function usePendingAttendance(
  today: string,
  fetcher: typeof globalThis.fetch,
): { classes: TrainerScheduleSessionDto[]; failed: boolean; retry: () => void } {
  const earlier = useQuery({
    queryKey: getListTrainerPendingAttendanceQueryKey(),
    queryFn: ({ signal }) => listTrainerPendingAttendance({ signal }, fetcher),
    refetchOnMount: "always",
  });
  const day = useQuery(agendaDayQuery(today, fetcher));
  const earlierItems = earlier.data?.status === 200 ? earlier.data.data : [];
  const todayItems = day.data?.status === 200 ? day.data.data : [];
  return {
    classes: pendingClasses(earlierItems, todayItems),
    failed: readFailed(earlier) && (earlier.data as { status: number } | undefined)?.status !== 404,
    retry: () => void earlier.refetch(),
  };
}
