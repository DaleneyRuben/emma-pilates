import type { NotificationDto } from "@pilates/api-contracts";
import type { GlyphName } from "@pilates/mobile-core";

export type NotificationEntry =
  | { kind: "single"; key: string; notification: NotificationDto }
  | {
      kind: "group";
      key: string;
      label: string;
      items: NotificationDto[];
      unreadCount: number;
    };

// FIX-083 (Notificaciones, pick A): the plural line a group of each kind reads.
// A group counts read notices too, so the copy never calls them «nuevos», nor
// «por revisar»: a decided receipt or Freeze stays in it, read (FIX-090).
const plurals: Record<string, string> = {
  attendance_review: "asistencias por revisar",
  day_off_requested: "pedidos de días libres",
  evaluation_booked: "evaluaciones agendadas",
  // E-F06d: the nutritionist learns who cancelled.
  evaluation_cancelled: "evaluaciones canceladas",
  evaluation_rescheduled: "evaluaciones reprogramadas",
  equipment_issue_reported: "fallas de equipos",
  feedback_received: "comentarios",
  freeze_requested: "pedidos de pausa",
  payment_confirmed: "pagos confirmados",
  payment_expiring: "comprobantes recibidos",
  payment_submitted: "comprobantes recibidos",
  sale_mistake_reported: "avisos de venta con error",
  session_assigned: "clases asignadas",
  session_cancelled: "clases canceladas",
};

/** Board E-F06 (audit E24): the icon on each kind's disc. */
const icons: Record<string, GlyphName> = {
  attendance_reminder: "clock",
  attendance_review: "clock",
  client_plan_pause: "circlePause",
  // E-F06d draws the leaf.
  day_off_approved: "leaf",
  day_off_rejected: "sun",
  day_off_requested: "sun",
  equipment_issue_reported: "tool",
  evaluation_booked: "leaf",
  evaluation_cancelled: "leaf",
  evaluation_rescheduled: "leaf",
  feedback_received: "message",
  freeze_requested: "circlePause",
  payment_confirmed: "check",
  payment_expiring: "money",
  payment_submitted: "money",
  salaries_due: "money",
  // E-F06p, E-F07p.
  salary_attendance_missing: "calendar",
  salary_held: "money",
  salary_paid: "money",
  sale_mistake_reported: "money",
  session_assigned: "calendar",
  session_cancelled: "calendar",
  studio_closed: "calendar",
};

export const notificationIcon = (type: string): GlyphName => icons[type] ?? "bell";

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

const titled = new Set([
  "payment_expiring",
  "payout_qr_problem",
  "salary_attendance_missing",
  "salary_paid",
  "salary_ready",
]);

/**
 * A lone notice's row: its message, except where a board titles it.
 * E-F06d «Días libres aprobados · 14 al 16 dic»; E-I15a leads with
 * «Falta tomar asistencia» when the message no longer says it (BG-3).
 */
export function singleNoticeLabel(notification: NotificationDto): string {
  const { message, title, type } = notification;
  // A payment's whole sentence is its title (audit 2-169).
  if (message.trim() === "") return title;
  // A refusal keeps its message: it carries the reason.
  if (type === "day_off_approved") {
    const days = daysOff(message);
    return days === undefined ? message : `${title} · ${days}`;
  }
  // The class, the amount or the person stands in the title (audit 2-169, E-F06p).
  // A payment sent before follow-up 339b says it whole in its message.
  if (titled.has(type) && !message.startsWith("Te pagamos"))
    return `${title.replace(/\.$/, "")}. ${message}`;
  if (type === "attendance_reminder" && !message.startsWith(title)) {
    return `${title} · ${message.replace(/\.$/, "")}`;
  }
  return message;
}

function groupLabel(type: string, items: NotificationDto[]): string {
  const plural = plurals[type];
  if (plural !== undefined) return `${items.length} ${plural}`;
  return `${items[0]?.title ?? "Avisos"} · ${items.length}`;
}

/**
 * Notices of the same type collapse into one row («6 comentarios»);
 * a lone notice stays its own row. Entries keep the inbox's newest-first
 * order by their newest notice.
 */
export function groupNotifications(items: readonly NotificationDto[]): NotificationEntry[] {
  const byType = new Map<string, NotificationDto[]>();
  for (const item of items) {
    const same = byType.get(item.type);
    if (same === undefined) byType.set(item.type, [item]);
    else same.push(item);
  }
  return [...byType.entries()].map(([type, same]): NotificationEntry => {
    const [first] = same;
    if (same.length === 1 && first !== undefined) {
      return { kind: "single", key: first.id, notification: first };
    }
    return {
      kind: "group",
      key: type,
      label: groupLabel(type, same),
      items: same,
      unreadCount: same.filter((item) => !item.readAt).length,
    };
  });
}
