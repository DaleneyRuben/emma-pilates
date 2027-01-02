import { Facts } from "../components/ui/facts";
import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";
import type { ReactNode } from "react";
import {
  addDays,
  boliviaParts,
  formatDayTab,
  weekdayName,
  weekdayOf,
} from "../lib/bolivia-time";
import { ClassDrawing } from "../components/ui/class-drawing";
import { ChevronRight, X } from "../components/ui/icons";
import { StatusPill } from "../components/ui/status-pill";
import { cn } from "../lib/cn";
import { useEquipmentFlag } from "./equipment-flag-data";
import { EquipmentDot } from "./equipment-flags";
import { cancellationOf, causeShortLabel } from "./session-cancellation";
import { placesLeft, sessionLabel } from "./session-labels";

type Session = AdministratorSessionAvailabilityDto;

const countOf = (sessions: readonly Session[], day: string) =>
  sessions.filter(
    (session) =>
      cancellationOf(session) === null &&
      boliviaParts(session.startsAt).date === day,
  ).length;

const rowClass =
  "flex min-h-12 w-full items-center gap-2.5 py-2.5 text-left text-texto focus-visible:shadow-foco";

// A cancelled class is one quiet line where it was (RW-horario-cel).
function CancelledRow({
  session,
  onOpen,
}: {
  session: Session;
  onOpen: () => void;
}) {
  const cause = cancellationOf(session)?.cause ?? "studio";
  return (
    <button
      type="button"
      data-cancelled=""
      aria-label={sessionLabel(session)}
      onClick={onOpen}
      className={rowClass}
    >
      <X size={16} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 flex-1 tipo-secundario">
        <Facts>{`${boliviaParts(session.startsAt).time} · ${session.classTypeName} · ${causeShortLabel(cause)}`}</Facts>
      </span>
    </button>
  );
}

function ClassRow({
  session,
  onOpen,
}: {
  session: Session;
  onOpen: () => void;
}) {
  const flag = useEquipmentFlag(session.id);
  const left = session.capacity - session.bookedCount;
  return (
    <button
      type="button"
      aria-label={sessionLabel(session, flag)}
      onClick={onOpen}
      className={rowClass}
    >
      <ClassDrawing classTypeName={session.classTypeName} />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="tipo-titulo-seccion tabular">
          {boliviaParts(session.startsAt).time}
        </span>
        <span className="tipo-compacto-500">{session.classTypeName}</span>
        <span className="tipo-secundario break-words">
          {session.trainerName}
        </span>
      </span>
      {flag === undefined ? null : <EquipmentDot />}
      <StatusPill tone={left === 1 ? "accion" : "neutral"}>
        {left <= 0 && session.waitlistCount > 0
          ? `Llena · ${session.waitlistCount} en espera`
          : placesLeft(left)}
      </StatusPill>
      <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
    </button>
  );
}

// AW02 narrow (RW-horario-cel): the week as a strip of days with their
// number of classes, then the chosen day's classes one under another.
export function DayList({
  monday,
  today,
  day,
  onDayChange,
  sessions,
  onOpen,
  notice,
  emptyWeek,
}: {
  monday: string;
  today: string;
  day: string;
  onDayChange: (day: string) => void;
  sessions: readonly Session[];
  onOpen: (session: Session) => void;
  /** What the week needs, between the days and the classes. */
  notice?: ReactNode;
  /** Takes the day's place in a week with no class at all. */
  emptyWeek: ReactNode;
}) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const ofDay = sessions.filter(
    (session) => boliviaParts(session.startsAt).date === day,
  );
  const standing = countOf(sessions, day);
  const name = weekdayName(weekdayOf(day));

  return (
    <div className="flex flex-col gap-3">
      <div
        role="tablist"
        aria-label="Días de la semana"
        className="grid grid-cols-7 gap-[5px]"
      >
        {days.map((date) => {
          const tab = formatDayTab(date);
          const selected = date === day;
          const count = countOf(sessions, date);
          return (
            <button
              key={date}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={[
                `${tab.weekday} ${tab.day}`,
                ...(date === today ? ["hoy"] : []),
                count === 0
                  ? "sin clases"
                  : count === 1
                    ? "1 clase"
                    : `${count} clases`,
              ].join(", ")}
              onClick={() => onDayChange(date)}
              className={cn(
                "flex min-h-[58px] flex-col items-center justify-center gap-px rounded-panel py-1.5 focus-visible:shadow-foco",
                selected
                  ? "bg-primario text-sobre-primario"
                  : "bg-superficie text-texto",
              )}
            >
              <span className="tipo-pastilla">{tab.weekday}</span>
              <span className="tipo-boton tabular">{tab.day}</span>
              <span className="tipo-pastilla tabular">
                {count === 0 ? "—" : count}
              </span>
            </button>
          );
        })}
      </div>
      {notice}
      {sessions.length === 0 ? (
        emptyWeek
      ) : (
        <div role="tabpanel" className="flex flex-col gap-3 text-texto">
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <h2 className="tipo-titulo-seccion">
              {`${name.charAt(0).toLocaleUpperCase("es")}${name.slice(1)} ${Number(day.slice(8))}`}
              {day === today ? " · Hoy" : null}
            </h2>
            {standing === 0 && ofDay.length > 0 ? null : (
              <span className="tipo-compacto-500">
                {standing === 0
                  ? "Sin clases"
                  : standing === 1
                    ? "1 clase"
                    : `${standing} clases`}
              </span>
            )}
          </div>
          {ofDay.length === 0 ? (
            <p className="rounded-tarjeta border border-borde bg-superficie p-4 tipo-compacto">
              Sin clases este día.
            </p>
          ) : (
            <ul className="flex flex-col lineas-suaves [--linea-desde:58px]">
              {ofDay.map((session) => (
                <li key={session.id}>
                  {cancellationOf(session) === null ? (
                    <ClassRow
                      session={session}
                      onOpen={() => onOpen(session)}
                    />
                  ) : (
                    <CancelledRow
                      session={session}
                      onOpen={() => onOpen(session)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
