import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import { addDays, boliviaParts, formatDayTab } from "../lib/bolivia-time";
import { cn } from "../lib/cn";
import type { SessionStart } from "./session-create-form";
import { cancellationOf } from "./session-cancellation";
import { namesFor, type NameRoom } from "./block-names";
import { GridBlock } from "./grid-block";
import { EmptySlot } from "./empty-slot";
import { hasFolds, weekAxis, weekSegments } from "./week-folds";
import { dayItems, hourLabel, sessionSpan } from "./week-slots";

type Session = AdministratorSessionAvailabilityDto;

/** An hour at the usual letter size; it grows with a larger one (4A). */
const usualHour = 90;
const letterScale = () => {
  const size = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  return Math.max(1, (size || 16) / 16);
};
/** The air between a block and the lines around it. */
const inset = 3;
// A class of 45 minutes or more always has room for all its lines, which
// are four in a narrow day.
const minimumBlockHeight = (minutes: number, narrow: boolean) =>
  minutes < 45 ? 40 : narrow ? 67 : 64;

const columnsClass = "grid grid-cols-[52px_repeat(7,minmax(0,1fr))]";

/** The hours the grid spans: 06:00–22:00, widened to fit every Session. */
function hourRange(sessions: readonly Session[]) {
  let first = 6;
  let last = 22;
  for (const session of sessions) {
    const { start, end } = sessionSpan(session);
    first = Math.min(first, Math.floor(start / 60));
    last = Math.max(last, Math.ceil(end / 60));
  }
  return { first, last };
}

const classCount = (count: number) =>
  count === 0 ? "Sin clases" : count === 1 ? "1 clase" : `${count} clases`;

function DayHeader({
  day,
  today,
  count,
}: {
  day: string;
  today: boolean;
  count: number;
}) {
  const tab = formatDayTab(day);
  return (
    <span
      role="columnheader"
      className="flex flex-col items-center gap-0.5 py-2.5 text-texto"
    >
      <span className="tipo-columna">{tab.weekday}</span>
      <span
        className={cn(
          "flex h-[34px] min-w-[34px] items-center justify-center rounded-full tipo-titulo-bloque tabular",
          today && "bg-primario text-sobre-primario",
        )}
      >
        {tab.day}
      </span>
      <span className="tipo-pastilla">{today ? "Hoy" : classCount(count)}</span>
    </span>
  );
}

// AW02 desktop: seven day columns on a shared Bolivia time axis, in one
// card. A Branch has one studio room, so each column is a single stack.
export function WeekGrid({
  monday,
  today,
  sessions,
  selectedId,
  room,
  onOpen,
  onCreate,
}: {
  monday: string;
  today: string;
  sessions: readonly Session[];
  /** The class open beside the grid. */
  selectedId?: string;
  /** How much of a name its columns have room for. */
  room: NameRoom;
  onOpen: (session: Session) => void;
  onCreate: (start: SessionStart) => void;
}) {
  const [scale] = useState(letterScale);
  const hourHeight = usualHour * scale;
  const narrow = room !== "whole";
  const nameOf = namesFor(
    room,
    sessions.map((session) => session.trainerName),
  );
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const { first, last } = hourRange(sessions);
  const hours = Array.from(
    { length: last - first },
    (_, index) => first + index,
  );
  // Follow-up 311, owner's decision 4: the empty hours start folded.
  // The page keys the grid on the week, so each week starts folded.
  const [folded, setFolded] = useState(true);
  // Focus follows the toggle that replaced the one clicked (review).
  const firstStrip = useRef<HTMLButtonElement>(null);
  const foldAgain = useRef<HTMLButtonElement>(null);
  const focusAfterToggle = useRef(false);
  const toggle = (next: boolean) => {
    focusAfterToggle.current = true;
    setFolded(next);
  };
  useEffect(() => {
    if (!focusAfterToggle.current) return;
    focusAfterToggle.current = false;
    (folded ? firstStrip : foldAgain).current?.focus();
  }, [folded]);
  const segments = weekSegments(hours, sessions, folded);
  const firstFold = segments.findIndex((segment) => segment.kind === "fold");
  const axis = weekAxis(segments, hourHeight);
  const { height } = axis;
  // Where the open week folds again: at the first stretch it would fold.
  const foldStart = weekSegments(hours, sessions, true).find(
    (segment) => segment.kind === "fold",
  )?.from;
  const standing = sessions.filter(
    (session) => cancellationOf(session) === null,
  );
  const lines = [
    ...axis.openHours.map((hour) => axis.top(hour * 60)),
    ...segments.flatMap((segment, index) =>
      segment.kind === "fold" ? [axis.starts[index] ?? 0] : [],
    ),
  ].filter((top) => top > 0);

  return (
    <div
      role="table"
      aria-label="Semana"
      className="overflow-hidden rounded-tarjeta border border-borde bg-superficie px-2.5 pb-2.5"
    >
      <div role="row" className={cn(columnsClass, "border-b border-borde")}>
        <span aria-hidden="true" />
        {days.map((day) => (
          <DayHeader
            key={day}
            day={day}
            today={day === today}
            count={
              standing.filter(
                (session) => boliviaParts(session.startsAt).date === day,
              ).length
            }
          />
        ))}
      </div>
      <div role="row" className={cn(columnsClass, "relative")}>
        <div aria-hidden="true" className="relative" style={{ height }}>
          {axis.openHours.map((hour) => (
            <span
              key={hour}
              data-hour-label=""
              className="absolute right-2 tipo-secundario text-texto tabular"
              style={{ top: axis.top(hour * 60) + 4 }}
            >
              {hourLabel(hour)}
            </span>
          ))}
        </div>
        {segments.map((segment, index) =>
          segment.kind === "fold" ? (
            // RW-horario: one strip across the days (after the hour column)
            // opens the full day. It comes first in the DOM, so Tab reaches
            // it before the day's slots and classes.
            <div
              key={`fold-${segment.from}`}
              role="cell"
              className="absolute right-0 left-[52px] z-10 h-11"
              style={{ top: axis.starts[index] ?? 0 }}
            >
              <button
                ref={firstFold === index ? firstStrip : undefined}
                type="button"
                aria-expanded={false}
                onClick={() => toggle(false)}
                className="flex size-full items-center justify-center gap-2 border-y border-dashed border-borde-fuerte bg-superficie-hundida px-3 text-texto focus-visible:shadow-foco"
              >
                <ChevronDown size={16} strokeWidth={1.7} aria-hidden="true" />
                <span className="tipo-compacto-500">
                  {`Ver de ${hourLabel(segment.from)} a ${hourLabel(segment.to)}`}
                </span>{" "}
                <span className="tipo-secundario">
                  · sin clases esta semana
                </span>
              </button>
            </div>
          ) : null,
        )}
        {!folded && foldStart !== undefined && hasFolds(hours, sessions) ? (
          // RW-horario-desplegado: the open week folds again.
          <div
            role="cell"
            className="absolute right-2 z-30"
            style={{ top: axis.top(foldStart * 60) + 8 }}
          >
            <Button
              ref={foldAgain}
              variant="neutral"
              size="sm"
              className="h-9 px-3 tipo-pastilla [&_svg]:size-3.5"
              onClick={() => toggle(true)}
            >
              <ChevronUp aria-hidden="true" />
              Plegar las horas sin clases
            </Button>
          </div>
        ) : null}
        {days.map((day) => (
          <div
            key={day}
            role="cell"
            className={cn(
              "relative border-l border-suave",
              !standing.some(
                (session) => boliviaParts(session.startsAt).date === day,
              ) && "bg-suave/35",
            )}
            style={{ height }}
          >
            {lines.map((top) => (
              <span
                key={top}
                aria-hidden="true"
                className="absolute inset-x-0 h-px bg-suave"
                style={{ top }}
              />
            ))}
            {dayItems(day, axis.openHours, sessions).map((item) => {
              if (item.kind === "slot") {
                return (
                  <EmptySlot
                    key={item.hour}
                    day={day}
                    hour={item.hour}
                    onCreate={onCreate}
                    style={{
                      top: axis.top(item.hour * 60) + inset,
                      height: hourHeight - inset * 2,
                    }}
                  />
                );
              }
              const { start, end } = sessionSpan(item.session);
              return (
                <GridBlock
                  key={item.session.id}
                  session={item.session}
                  selected={item.session.id === selectedId}
                  onOpen={onOpen}
                  top={axis.top(item.minutes) + inset}
                  height={Math.max(
                    ((end - start) / 60) * hourHeight - inset * 2,
                    minimumBlockHeight(end - start, narrow) * scale,
                  )}
                  scale={scale}
                  trainer={nameOf(item.session.trainerName)}
                  narrow={narrow}
                />
              );
            })}
          </div>
        ))}
        {sessions.length === 0 ? (
          <p
            role="cell"
            className="pointer-events-none absolute right-0 left-[52px] z-20 mx-auto w-fit rounded-tarjeta border border-borde bg-superficie px-[18px] py-3.5 tipo-compacto-500 text-texto"
            style={{ top: hourHeight + 6 }}
          >
            No hay clases programadas esta semana.
          </p>
        ) : null}
      </div>
    </div>
  );
}
