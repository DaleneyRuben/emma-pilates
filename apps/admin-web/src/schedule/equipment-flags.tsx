import { Link } from "@tanstack/react-router";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { TextLink } from "../components/ui/text-link";
import { cn } from "../lib/cn";
import { typeEquipment, type EquipmentFlag } from "./equipment-flag-data";

/**
 * FIX-084 (Horario A): a class with more places than working Equipment
 * carries only this small red dot; the panel explains it. On the chosen
 * class, solid Rosa profundo, the dot is light.
 */
export function EquipmentDot({
  light = false,
  className,
}: {
  light?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-testid="equipment-dot"
      className={cn(
        "size-[9px] shrink-0 rounded-full",
        light ? "bg-superficie" : "bg-peligro",
        className,
      )}
    />
  );
}

/** FIX-084: the panel's sentence for a class short of Equipment. */
export function EquipmentFlagNote({ flag }: { flag: EquipmentFlag }) {
  return (
    <InlineError still>
      {`Faltan equipos: ${flag.workingCount} ${typeEquipment(flag)} funcionando para ${flag.capacity} lugares. Baja su capacidad o revisa `}
      <TextLink asChild inline danger className="tipo-compacto-500">
        <Link to="/estudio/equipos">Equipos</Link>
      </TextLink>
      .
    </InlineError>
  );
}

/** Follow-up 170 §2: how many of the week's classes are short, in one box. */
export function EquipmentFlagsNotice({
  flags,
}: {
  flags: readonly EquipmentFlag[];
}) {
  if (flags.length === 0) return null;
  const text =
    flags.length === 1
      ? "1 clase con más lugares que equipos."
      : `${flags.length} clases con más lugares que equipos.`;
  return (
    <NeutralNotice icon="alert">
      <strong className="tipo-boton-chico">{text}</strong>
      {" Baja su capacidad o revisa Equipos. "}
      <span className="-mb-3 block">
        <TextLink asChild>
          <Link to="/estudio/equipos">Revisar</Link>
        </TextLink>
      </span>
    </NeutralNotice>
  );
}
