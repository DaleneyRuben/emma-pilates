const boliviaTimeZone = "America/La_Paz";

function boliviaCivilDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: boliviaTimeZone,
    year: "numeric",
  }).format(date);
}

function boliviaClock(date: Date): string {
  return new Intl.DateTimeFormat("es-BO", {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    timeZone: boliviaTimeZone,
  }).format(date);
}

type Unit = { long: [singular: string, plural: string]; short: string };

const units = {
  day: { long: ["día", "días"], short: "d" },
  hour: { long: ["hora", "horas"], short: "h" },
  minute: { long: ["minuto", "minutos"], short: "min" },
} satisfies Record<string, Unit>;

/**
 * How long ago something happened. The client app's long form («Hace 34
 * minutos», «Ayer, 14:00»); `short` is the staff rows' lower-case units
 * («hace 34 min», «hace 1 h»; E-D02a, E-D04T).
 */
export function formatNotificationTime(
  createdAt: string,
  now: Date,
  { short = false }: { short?: boolean } = {},
): string {
  const created = new Date(createdAt);
  const elapsedMinutes = Math.max(0, Math.floor((now.getTime() - created.getTime()) / 60_000));
  const ago = (amount: number, unit: Unit) =>
    short
      ? `hace ${amount} ${unit.short}`
      : `Hace ${amount} ${amount === 1 ? unit.long[0] : unit.long[1]}`;

  if (elapsedMinutes < 1) return short ? "hace un momento" : "Hace un momento";
  if (elapsedMinutes < 60) return ago(elapsedMinutes, units.minute);

  const yesterday = new Date(now.getTime() - 24 * 60 * 60_000);
  if (boliviaCivilDate(created) === boliviaCivilDate(yesterday)) {
    return `${short ? "ayer" : "Ayer"}, ${boliviaClock(created)}`;
  }
  if (elapsedMinutes < 24 * 60) return ago(Math.floor(elapsedMinutes / 60), units.hour);

  return ago(Math.max(2, Math.floor(elapsedMinutes / (24 * 60))), units.day);
}
