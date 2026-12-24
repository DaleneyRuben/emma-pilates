import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";
import { boliviaParts } from "../lib/bolivia-time";
import { cn } from "../lib/cn";
import { useEquipmentFlag } from "./equipment-flag-data";
import { EquipmentDot } from "./equipment-flags";
import { cancellationOf, causeShortLabel } from "./session-cancellation";
import { placesLeft, sessionLabel, shortTypeName } from "./session-labels";
import { hasStarted } from "./session-seats";

type Session = AdministratorSessionAvailabilityDto;

/** Under this height a block has room for its hour and type alone. */
const threeLines = 64;

/** The places a class has left; the last one and a full one wear a tag. */
function Places({
  session,
  selected,
}: {
  session: Session;
  selected: boolean;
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
        "max-w-full truncate tipo-pastilla tabular",
        !selected && left <= 1 && "rounded-[6px] px-1.5 py-0.5",
        !selected && left === 1 && "bg-primario text-sobre-primario",
        !selected && left <= 0 && "border border-borde-fuerte",
      )}
    >
      {words}
    </span>
  );
}

// AW02 (RW-horario): a class in the week, its hour, short type and places
// left. A cancelled one keeps its place in a dashed box with its cause; a
// class short of Equipment wears a red dot. The class open beside the grid
// is solid Rosa profundo.
export function GridBlock({
  session,
  selected,
  onOpen,
  top,
  height,
}: {
  session: Session;
  selected: boolean;
  onOpen: (session: Session) => void;
  top: number;
  height: number;
}) {
  const flag = useEquipmentFlag(session.id);
  const cancellation = cancellationOf(session);
  const cancelled = cancellation !== null;
  const struck = cancelled && "line-through";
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
        "absolute inset-x-[3px] z-20 flex flex-col items-start justify-center overflow-hidden rounded-[12px] text-left focus-visible:shadow-foco",
        cancelled
          ? "border-[1.5px] border-dashed border-borde-fuerte bg-superficie-hundida px-2 py-1 text-texto"
          : "gap-0.5 border border-borde-fuerte bg-superficie px-2 py-1 text-texto hover:border-primario",
        // 6-03: a short class shows its two lines whole.
        height < threeLines && "gap-0 py-0",
        selected &&
          "border-solid border-primario bg-primario text-sobre-primario",
      )}
    >
      {flag === undefined || cancelled ? null : (
        <EquipmentDot light={selected} className="absolute top-1.5 right-1.5" />
      )}
      <span
        className={cn(
          cancelled ? "tipo-secundario" : "tipo-boton-chico",
          "tabular",
          struck,
        )}
      >
        {boliviaParts(session.startsAt).time}
      </span>
      <span className={cn("max-w-full truncate tipo-secundario", struck)}>
        {shortTypeName(session.classTypeName)}
      </span>
      {height < threeLines ? null : cancellation === null ? (
        <Places session={session} selected={selected} />
      ) : (
        causeShortLabel(cancellation.cause)
          .split(" · ")
          .map((words) => (
            <span key={words} className="tipo-pastilla">
              {words}
            </span>
          ))
      )}
    </button>
  );
}
