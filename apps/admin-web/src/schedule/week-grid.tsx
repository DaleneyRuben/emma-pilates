import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TextLink } from "../components/ui/text-link";
import { addDays, formatDayTab } from "../lib/bolivia-time";
import { cn } from "../lib/cn";
import type { SessionStart } from "./session-create-form";
import { SessionBlock } from "./session-block";
import { EmptySlot } from "./empty-slot";
import { hasFolds, weekAxis, weekSegments } from "./week-folds";
import { dayItems, hourLabel, sessionSpan } from "./week-slots";

type Session = AdministratorSessionAvailabilityDto;

// W2 (verification 2026-11-20): a class is two lines (type; trainer and
// places), so an hour needs less height than FIX-084's four.
const hourHeight = 64;
// FIX-091 (W2, Horario B): a cancelled class is one thin line at its start.
const cancelledLineHeight = 22;
const minimumBlockHeight = 52;

const hourLines = (color: string) =>
  `repeating-linear-gradient(to bottom, transparent 0, transparent ${hourHeight - 1}px, var(${color}) ${hourHeight - 1}px, var(${color}) ${hourHeight}px)`;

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

// AW02 desktop: seven day columns on a shared Bolivia time axis. A Branch
// has one studio room, so each column is a single stack of blocks.
export function WeekGrid({
  monday,
  today,
  sessions,
  onOpen,
  onCreate,
}: {
  monday: string;
  today: string;
  sessions: readonly Session[];
  onOpen: (session: Session) => void;
  onCreate: (start: SessionStart) => void;
}) {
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
  const axis = weekAxis(segments, hourHeight);
  const { height } = axis;

  return (
    <div role="table" aria-label="Semana" className="flex flex-col gap-2">
      <div
        role="row"
        className="grid grid-cols-[44px_repeat(7,minmax(0,1fr))] gap-1.5 lg:grid-cols-7 xl:grid-cols-[64px_repeat(7,minmax(0,1fr))]"
      >
        <span aria-hidden="true" className="lg:hidden xl:block" />
        {days.map((day) => {
          const tab = formatDayTab(day);
          return (
            <span
              key={day}
              role="columnheader"
              className={cn(
                // Rosa Emma (RW-horario): a white pill per day; today's is
                // solid Rosa profundo with «· HOY», its column only soft 50.
                "flex items-baseline justify-center gap-1.5 rounded-panel bg-superficie px-1.5 py-[9px] tipo-etiqueta text-texto",
                day === today && "bg-primario text-sobre-primario",
              )}
            >
              {tab.weekday}
              <span className="tipo-titulo-fila tabular">{tab.day}</span>
              {day === today ? <span>· hoy</span> : null}
            </span>
          );
        })}
      </div>
      <div
        role="row"
        className="relative grid grid-cols-[44px_repeat(7,minmax(0,1fr))] gap-1.5 lg:grid-cols-7 xl:grid-cols-[64px_repeat(7,minmax(0,1fr))]"
        style={{ backgroundImage: hourLines("--color-borde") }}
      >
        <div
          aria-hidden="true"
          className="relative lg:hidden xl:block"
          style={{ height }}
        >
          {axis.openHours.map((hour) => {
            const top = axis.top(hour * 60);
            return top === 0 ? null : (
              <span
                key={hour}
                data-hour-label=""
                className="absolute left-0 -translate-y-1/2 tipo-compacto-500 text-texto tabular"
                style={{ top }}
              >
                {hourLabel(hour)}
              </span>
            );
          })}
        </div>
        {segments.map((segment, index) =>
          segment.kind === "fold" ? (
            // RW-horario: one strip across the days (after the hour column)
            // opens the full day. It comes first in the DOM, so Tab reaches
            // it before the day's slots and classes.
            <div
              key={`fold-${segment.from}`}
              role="cell"
              className="absolute right-0 left-[50px] z-10 lg:left-0 xl:left-[70px]"
              style={{
                top: (axis.starts[index] ?? 0) + 2,
                height: hourHeight - 4,
              }}
            >
              <button
                ref={
                  segments.findIndex((each) => each.kind === "fold") === index
                    ? firstStrip
                    : undefined
                }
                type="button"
                aria-expanded={false}
                onClick={() => toggle(false)}
                className="flex size-full items-center justify-center gap-1 rounded-panel border border-dashed border-borde-fuerte bg-superficie px-3 tipo-compacto text-texto hover:bg-superficie-hundida focus-visible:shadow-foco"
              >
                <span className="tipo-compacto-500">
                  {`Ver de ${hourLabel(segment.from)} a ${hourLabel(segment.to)}`}
                </span>
                <span>{" · sin clases esta semana"}</span>
                <ChevronDown size={18} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          ) : null,
        )}
        {days.map((day) => (
          <div
            key={day}
            role="cell"
            className={cn(
              "relative",
              day === today && "rounded-panel bg-superficie-hundida",
            )}
            style={{
              height,
              // Today's soft column covers the row's lines: it draws its own.
              ...(day === today
                ? { backgroundImage: hourLines("--color-borde") }
                : {}),
            }}
          >
            {dayItems(day, axis.openHours, sessions).map((item) => {
              if (item.kind === "slot") {
                return (
                  <EmptySlot
                    key={item.hour}
                    day={day}
                    hour={item.hour}
                    onCreate={onCreate}
                    style={{
                      top: axis.top(item.hour * 60) + 1,
                      height: hourHeight - 2,
                    }}
                  />
                );
              }
              const { session } = item;
              const top = axis.top(item.minutes) + 1;
              if ((session.cancellation ?? null) !== null) {
                return (
                  <SessionBlock
                    key={session.id}
                    session={session}
                    onOpen={onOpen}
                    className="absolute inset-x-1 z-20"
                    style={{ top, height: cancelledLineHeight }}
                  />
                );
              }
              const minutes =
                (new Date(session.endsAt).getTime() -
                  new Date(session.startsAt).getTime()) /
                60_000;
              return (
                <SessionBlock
                  key={session.id}
                  session={session}
                  onOpen={onOpen}
                  className="absolute inset-x-1 z-20"
                  style={{
                    top,
                    // Room for both lines even when the type wraps (W2).
                    height: Math.max(
                      (minutes / 60) * hourHeight - 2,
                      minimumBlockHeight,
                    ),
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      {!folded && hasFolds(hours, sessions) ? (
        // RW-horario-desplegado: the open week folds again.
        <TextLink
          ref={foldAgain}
          className="self-center"
          onClick={() => toggle(true)}
        >
          Plegar las horas sin clases
        </TextLink>
      ) : null}
    </div>
  );
}
