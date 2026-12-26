import { Link } from "@tanstack/react-router";
import { ClassDrawing } from "../components/ui/class-drawing";
import { ChevronRight } from "../components/ui/icons";
import { StatusPill } from "../components/ui/status-pill";
import { boliviaParts } from "../lib/bolivia-time";
import { HomeSection } from "./home-section";

type HomeClass = {
  id: string;
  startsAt: string;
  classTypeName: string;
  trainerName: string;
  bookedCount: number;
  capacity: number;
};

/** The places a class has left: the last one is solid, a full one is calm. */
function PlacesPill({ left }: { left: number }) {
  if (left <= 0) return <StatusPill tone="neutral">Llena</StatusPill>;
  return (
    <StatusPill tone={left === 1 ? "accion" : "neutral"}>
      {left === 1 ? "1 lugar" : `${left} lugares`}
    </StatusPill>
  );
}

/** «Clases de hoy» at the selected Branch; each one opens Horario. */
export function TodayClasses({ classes }: { classes: readonly HomeClass[] }) {
  return (
    <HomeSection
      title="Clases de hoy"
      aside={
        <span className="tipo-compacto-500">
          {classes.length === 1 ? "1 clase" : `${classes.length} clases`}
        </span>
      }
    >
      <ul className="flex flex-col lineas-suaves [--linea-desde:58px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
        {classes.map((item) => (
          <li key={item.id}>
            <Link
              to="/horario"
              className="flex min-h-12 items-center gap-2.5 py-2.5 focus-visible:shadow-foco"
            >
              <ClassDrawing classTypeName={item.classTypeName} />
              <span className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="tipo-titulo-seccion tabular">
                  {boliviaParts(item.startsAt).time}
                </span>{" "}
                <span className="tipo-compacto-500">{item.classTypeName}</span>{" "}
                <span className="tipo-secundario">{item.trainerName}</span>
              </span>
              <PlacesPill left={item.capacity - item.bookedCount} />
              <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
