import type { AdminPath } from "../app/navigation";
import { boliviaParts } from "../lib/bolivia-time";

export type PendingCounts = {
  payments: number;
  freezes: number;
  contactAlerts: number;
  feedback: number;
  lowStock: number;
  statements: number;
};

export type PendingKind = keyof PendingCounts;

export type PendingRow = {
  kind: PendingKind;
  count: number;
  title: string;
  /** What the title does not say already. */
  note?: string;
  to: AdminPath;
};

/**
 * P01's «Por resolver»: each waiting thing, how many, and the tab that
 * settles it, in the boards' order. Nothing waiting, no tile.
 */
export function pendingRows(
  counts: PendingCounts,
  context: { branchName: string | undefined; monthLabel: string },
): PendingRow[] {
  const row = (
    kind: PendingKind,
    [one, many]: readonly [string, string],
    note: string | undefined,
    to: AdminPath,
  ): PendingRow => ({
    kind,
    count: counts[kind],
    title: counts[kind] === 1 ? one : many,
    note,
    to,
  });
  return [
    row(
      "payments",
      ["Pago por revisar", "Pagos por revisar"],
      "Por QR, desde la app",
      "/dinero/pagos",
    ),
    row(
      "freezes",
      ["Pausa por decidir", "Pausas por decidir"],
      counts.freezes === 1 ? "Pedida desde la app" : "Pedidas desde la app",
      "/clientas/congelamientos",
    ),
    row(
      "contactAlerts",
      ["Clienta para contactar", "Clientas para contactar"],
      // It counts the three lists: no line names only one of them.
      undefined,
      "/clientas/para-contactar",
    ),
    row(
      "statements",
      ["Sueldo por aprobar", "Sueldos por aprobar"],
      context.monthLabel,
      "/dinero/sueldos",
    ),
    row(
      "feedback",
      ["Comentario nuevo", "Comentarios nuevos"],
      "Desde las apps",
      "/comentarios",
    ),
    row(
      "lowStock",
      ["Insumo con stock bajo", "Insumos con stock bajo"],
      context.branchName === undefined
        ? "La sucursal elegida"
        : `Sucursal ${context.branchName}`,
      "/estudio/insumos",
    ),
  ].filter(({ count }) => count > 0);
}

type DaySession = { startsAt: string; bookedCount: number; capacity: number };

/** P01's «Hoy en …»: today's classes, their bookings and the occupancy. */
export function todaySummary<Session extends DaySession>(
  sessions: readonly Session[],
  today: string,
): {
  classes: number;
  bookings: number;
  occupancyPercent: number | null;
  sessions: Session[];
} {
  const todays = sessions
    .filter((session) => boliviaParts(session.startsAt).date === today)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const bookings = todays.reduce(
    (sum, session) => sum + session.bookedCount,
    0,
  );
  const capacity = todays.reduce((sum, session) => sum + session.capacity, 0);
  return {
    classes: todays.length,
    bookings,
    occupancyPercent:
      capacity === 0 ? null : Math.round((bookings / capacity) * 100),
    sessions: todays,
  };
}
