import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ChevronRight, Clock, MapPin, Users } from "../components/ui/icons";
import { countFormat } from "../components/table/pagination";
import { boliviaParts } from "../lib/bolivia-time";
import { cn } from "../lib/cn";

const counted = (count: number, one: string, many: string) =>
  `${countFormat.format(count)} ${count === 1 ? one : many}`;

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 tipo-compacto tabular">
      {icon}
      {children}
    </p>
  );
}

/**
 * The rose card that leads Inicio (RW-inicio): today's classes at the
 * selected Branch, their bookings and occupancy, over the reformer's
 * drawing; on a day with no classes, another drawing and the Branch.
 */
export function TodayHero({
  branchName,
  day,
  failed,
}: {
  branchName: string;
  /** Undefined until the week has been read. */
  day:
    | {
        classes: number;
        bookings: number;
        occupancyPercent: number | null;
        sessions: readonly { startsAt: string; endsAt: string }[];
      }
    | undefined;
  failed: boolean;
}) {
  const first = day?.sessions[0];
  const last = day?.sessions.at(-1);
  return (
    <section
      aria-label="Hoy"
      className="relative flex flex-col gap-1.5 overflow-hidden rounded-hero bg-destacado px-5 pt-5 pb-2 text-sobre-destacado"
    >
      <img
        src={
          first === undefined
            ? "/ilustraciones/lateral.png"
            : "/ilustraciones/reformer-ancho.png"
        }
        alt=""
        className={cn(
          "pointer-events-none absolute md:right-0 md:bottom-[66px]",
          // Without classes the card is shorter, and the raised hand must stay
          // inside it: 12 px of rose over it, whatever the card's height.
          first === undefined
            ? "right-0 bottom-[52px] h-[calc(100%-64px)] mask-[linear-gradient(90deg,transparent_0,#000_40%)] md:h-[calc(100%-78px)] md:max-h-[208px]"
            : "-right-[18px] bottom-14 w-[180px] max-[23.43rem]:right-0 max-[23.43rem]:bottom-[52px] max-[23.43rem]:w-[104px] max-[19.99rem]:hidden mask-[linear-gradient(90deg,transparent_0,#000_40%),linear-gradient(#000_78%,transparent_98%)] mask-intersect md:w-[330px]",
        )}
      />
      <div className="relative flex max-w-[220px] flex-col gap-1.5 md:max-w-[420px]">
        <h2 className="tipo-etiqueta">
          {first === undefined || day === undefined
            ? "Hoy"
            : `Hoy · ${counted(day.classes, "clase", "clases")}`}
        </h2>
        {day === undefined ? (
          <p className="tipo-compacto">
            {failed
              ? "No pudimos cargar las clases de hoy."
              : "Cargando las clases de hoy…"}
          </p>
        ) : first === undefined || last === undefined ? (
          <>
            <p className="py-0.5 tipo-titulo-seccion">Sin clases hoy.</p>
            <Line icon={<MapPin size={16} aria-hidden="true" />}>
              Sucursal {branchName}
            </Line>
          </>
        ) : (
          <>
            <p className="py-0.5 tipo-titulo-seccion">
              {counted(day.bookings, "reserva", "reservas")}
            </p>
            <Line icon={<Users size={16} aria-hidden="true" />}>
              {day.occupancyPercent ?? 0} % de ocupación
            </Line>
            <Line icon={<Clock size={16} aria-hidden="true" />}>
              De {boliviaParts(first.startsAt).time} a{" "}
              {boliviaParts(last.endsAt).time}
            </Line>
          </>
        )}
      </div>
      <Link
        to="/horario"
        className="relative mt-auto inline-flex min-h-[44px] items-center gap-0.5 self-end rounded-[6px] tipo-boton-chico focus-visible:shadow-foco"
      >
        Ver horario
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}
