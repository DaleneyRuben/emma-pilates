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
  evaluation_cancelled: "evaluaciones canceladas por administración",
  evaluation_rescheduled: "evaluaciones reprogramadas",
  equipment_issue_reported: "fallas de equipos",
  feedback_received: "comentarios",
  freeze_requested: "pedidos de pausa",
  payment_confirmed: "pagos confirmados",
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
  day_off_approved: "sun",
  day_off_rejected: "sun",
  day_off_requested: "sun",
  equipment_issue_reported: "tool",
  evaluation_booked: "leaf",
  evaluation_cancelled: "leaf",
  evaluation_rescheduled: "leaf",
  feedback_received: "message",
  freeze_requested: "circlePause",
  payment_confirmed: "check",
  payment_submitted: "money",
  salary_paid: "money",
  sale_mistake_reported: "money",
  session_assigned: "calendar",
  session_cancelled: "calendar",
  studio_closed: "calendar",
};

export const notificationIcon = (type: string): GlyphName => icons[type] ?? "bell";

// «del 14 al 16 dic» / «del 30 nov al 2 dic» inside a day-off message.
const dayOffRange = /\bdel (\d{1,2}(?: [a-zé]{3})? al \d{1,2} [a-zé]{3})\b/u;

/**
 * A lone notice's row: its message, except where a board titles it.
 * E-F06d «Días libres aprobados · 14 al 16 dic»; E-I15a leads with
 * «Falta tomar asistencia» when the message no longer says it (BG-3).
 */
export function singleNoticeLabel(notification: NotificationDto): string {
  const { message, title, type } = notification;
  if (type === "day_off_approved" || type === "day_off_rejected") {
    const days = dayOffRange.exec(message)?.[1];
    return days === undefined ? message : `${title} · ${days}`;
  }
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
