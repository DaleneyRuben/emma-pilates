import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";
import type { ReactNode } from "react";
import { boliviaParts } from "../lib/bolivia-time";
import { cn } from "../lib/cn";
import { useEquipmentFlag } from "./equipment-flag-data";
import { EquipmentDot } from "./equipment-flags";
import { typeColour } from "./block-names";
import {
  cancellationOf,
  causeNarrowLabel,
  causeShortLabel,
} from "./session-cancellation";
import { placesLeft, sessionLabel, shortTypeName } from "./session-labels";
import { hasStarted } from "./session-seats";

type Session = AdministratorSessionAvailabilityDto;

/** Under this height a block has no room for the places. */
const withPlaces = 64;
/** From this height (50 minutes) a long name takes two lines. */
const twoLineName = 68;
/** Under this one the lines go closer together. */
const airy = 80;

/** The places a class has left; the last one and a full one wear a tag. */
function Places({
  session,
  selected,
  tight,
}: {
  session: Session;
  selected: boolean;
  tight: boolean;
}) {
  const left = session.capacity - session.bookedCount;
  if (selected && hasStarted(session)) {
    return <span className="tipo-pastilla">Pasada</span>;
  }
  const words =
    left <= 0 && session.waitlistCount > 0
      ? `Llena · ${session.waitlistCount}`
      : placesLeft(left);
  return (
    <span
      className={cn(
        "max-w-full shrink-0 truncate tipo-pastilla tabular",
        !selected &&
          left <= 1 &&
          cn("rounded-[6px] px-1.5", !tight && "py-0.5"),
        !selected && left === 1 && "bg-primario text-sobre-primario",
        !selected && left <= 0 && "border border-borde-fuerte bg-superficie",
      )}
    >
      {words}
    </span>
  );
}

function Line({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span data-line="" className={cn("max-w-full shrink-0", className)}>
      {children}
    </span>
  );
}

// AW02 (RW-horario, 4A): a class in the week, its hour, short type, who
// teaches it and the places left, on its type's colour. In a narrow day the
// hour and the type take a line each. A cancelled one keeps its place in a dashed box with its cause; a
// class short of Equipment wears a red dot. The class open beside the grid
// is solid Rosa profundo.
export function GridBlock({
  session,
  selected,
  onOpen,
  top,
  height,
  scale,
  trainer,
  narrow,
}: {
  session: Session;
  selected: boolean;
  onOpen: (session: Session) => void;
  top: number;
  height: number;
  /** Over 1 with a larger letter in the browser. */
  scale: number;
  /** Her name, in the room there is. */
  trainer: string;
  narrow: boolean;
}) {
  const flag = useEquipmentFlag(session.id);
  const cancellation = cancellationOf(session);
  const cancelled = cancellation !== null;
  const struck = cancelled && "line-through";
  const room = height / scale;
  const short = room < withPlaces;
  const time = (
    <span className="tipo-boton-chico tabular">
      {boliviaParts(session.startsAt).time}
    </span>
  );
  const type = shortTypeName(session.classTypeName);
  return (
    <button
      type="button"
      data-session-id={session.id}
      data-cancelled={cancelled ? "" : undefined}
      aria-label={sessionLabel(session, flag)}
      aria-current={selected ? "true" : undefined}
      onClick={() => onOpen(session)}
      style={{ top, height }}
      className={cn(
        "absolute inset-x-[3px] z-20 flex flex-col items-start justify-center overflow-hidden rounded-[12px] px-2 py-0.5 text-left text-texto focus-visible:shadow-foco",
        cancelled
          ? "border-[1.5px] border-dashed border-borde-fuerte bg-superficie-hundida"
          : cn(
              "border border-borde-fuerte hover:border-primario",
              typeColour(session.classTypeName),
            ),
        room >= airy && !narrow && "gap-px",
        (narrow || (room < airy && !short)) && "lineas-juntas",
        narrow && "px-1.5",
        // 6-03: a short class shows its lines whole.
        room < airy && "py-0",
        selected &&
          "border-solid border-primario bg-primario text-sobre-primario",
      )}
    >
      {flag === undefined || cancelled ? null : (
        <EquipmentDot light={selected} className="absolute top-1.5 right-1.5" />
      )}
      {narrow && !short ? (
        <>
          <Line className={cn("tipo-secundario", struck)}>{time}</Line>
          <Line className={cn("truncate tipo-secundario", struck)}>{type}</Line>
        </>
      ) : (
        <Line className={cn("truncate tipo-secundario", struck)}>
          {time} {type}
        </Line>
      )}
      <Line
        className={cn(
          cancelled ? "tipo-secundario" : "tipo-boton-chico",
          narrow || room < twoLineName ? "truncate" : "line-clamp-2",
        )}
      >
        {trainer}
      </Line>
      {short ? null : cancellation === null ? (
        <Places session={session} selected={selected} tight={room < airy} />
      ) : (
        <span className="max-w-full shrink-0 truncate tipo-pastilla">
          {narrow
            ? causeNarrowLabel(cancellation.cause)
            : causeShortLabel(cancellation.cause)}
        </span>
      )}
    </button>
  );
}
