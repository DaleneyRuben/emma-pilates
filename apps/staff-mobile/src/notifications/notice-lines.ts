import type { NotificationDto } from "@pilates/api-contracts";

/** R10: what happened in a short title, and the class, the day or the person under it. */
export type NoticeWords = { detail?: string; title: string };

// The server writes «del lun 14 dic al mié 16 dic», or «el lun 14 dic» for one day.
const dayOffRange =
  /\bdel (?:[a-záé]{3} )?(\d{1,2})(?: ([a-z]{3}))? al (?:[a-záé]{3} )?(\d{1,2}) ([a-z]{3})\b/u;
const oneDayOff = /\bel (?:[a-záé]{3} )?(\d{1,2} [a-z]{3})\b/u;

/** «14 al 16 dic», «30 nov al 2 dic» or «14 dic»: no weekdays, the month once when shared. */
function daysOff(message: string): string | undefined {
  const range = dayOffRange.exec(message);
  if (range === null) return oneDayOff.exec(message)?.[1];
  const [, first, firstMonth, last, month] = range;
  const start = firstMonth === undefined || firstMonth === month ? first : `${first} ${firstMonth}`;
  return `${start} al ${last} ${month}`;
}

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ");
const capital = (words: string | undefined) =>
  words === undefined ? undefined : words.charAt(0).toUpperCase() + words.slice(1);

/** «Mat Pilates» and «hoy, 08:00» or «jue 31 dic, 09:00», as the server joins them. */
const classAndMoment = "(.+?) del? ((?:hoy|[a-záé]{3} \\d{1,2} [a-z]{3}), \\d{2}:\\d{2})";

const facts: Record<string, (message: string) => string | undefined> = {
  attendance_reminder: (message) => {
    const found = new RegExp(
      `^(?:Falta tomar asistencia de )?${classAndMoment}(?: · (.+?))?\\.?$`,
      "u",
    ).exec(message);
    return found === null ? undefined : join(found[1], found[2], found[3]);
  },
  attendance_review: (message) => {
    const found = /^(.+?) marcó asistencia y recepción no: (.+), ([^,]+, \d{2}:\d{2})\.?$/u.exec(
      message,
    );
    return found === null ? undefined : join(found[1], found[2], found[3]);
  },
  // A refusal keeps its message: it carries the reason.
  day_off_approved: daysOff,
  evaluation_booked: (message) => {
    const found = /^Nueva evaluación agendada: (.+), con (.+?)\.?$/u.exec(message);
    return found === null ? undefined : join(found[2], found[1]);
  },
  session_assigned: (message) => {
    const found = new RegExp(`^Se te asignó ${classAndMoment}\\.?$`, "u").exec(message);
    return found === null ? undefined : join(found[1], found[2]);
  },
  session_cancelled: (message) => {
    const found = new RegExp(`^Se canceló ${classAndMoment}(?:: (.+?))?\\.?$`, "u").exec(message);
    return found === null ? undefined : join(found[1], found[2], capital(found[3]));
  },
};

/**
 * A notice's two lines (R10). Words the app does not know keep the server's
 * message whole under its title.
 */
export function noticeWords({ message, title, type }: NotificationDto): NoticeWords {
  const short = title.replace(/\.$/, "");
  // A payment's whole sentence is its title (audit 2-169).
  if (message.trim() === "") return { title };
  return { title: short, detail: facts[type]?.(message) ?? message };
}
