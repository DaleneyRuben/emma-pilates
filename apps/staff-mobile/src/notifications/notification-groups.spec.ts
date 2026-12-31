import type { NotificationDto } from "@pilates/api-contracts";

import { groupNotifications, notificationIcon, singleNoticeLabel } from "./notification-groups";

const notice = (
  id: string,
  type: string,
  createdAt: string,
  readAt: string | null = null,
  title = "Aviso",
): NotificationDto => ({
  id,
  category: "subscription_payment",
  type,
  title,
  message: `Mensaje ${id}`,
  createdAt,
  readAt,
});

describe("groupNotifications", () => {
  it("collapses notices of the same type into one group, newest first", () => {
    const entries = groupNotifications([
      notice("f1", "feedback_received", "2026-11-18T15:00:00.000Z"),
      notice("p1", "payment_confirmed", "2026-11-18T14:00:00.000Z", null, "Pago confirmado"),
      notice("f2", "feedback_received", "2026-11-17T15:00:00.000Z", "2026-11-17T16:00:00.000Z"),
      notice("f3", "feedback_received", "2026-11-16T15:00:00.000Z"),
    ]);

    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      kind: "group",
      key: "feedback_received",
      label: "3 comentarios",
      unreadCount: 2,
    });
    expect(entries[0]?.kind === "group" && entries[0].items.map((item) => item.id)).toEqual([
      "f1",
      "f2",
      "f3",
    ]);
    expect(entries[1]).toMatchObject({ kind: "single", notification: { id: "p1" } });
  });

  it("names an unknown type by its title and count", () => {
    const entries = groupNotifications([
      notice("a", "something_new", "2026-11-18T15:00:00.000Z", null, "Aviso nuevo"),
      notice("b", "something_new", "2026-11-18T14:00:00.000Z", null, "Aviso nuevo"),
    ]);

    expect(entries[0]).toMatchObject({ kind: "group", label: "Aviso nuevo · 2" });
  });

  it("keeps a lone notice as a single row", () => {
    const entries = groupNotifications([
      notice("c", "session_cancelled", "2026-11-18T15:00:00.000Z"),
    ]);

    expect(entries).toEqual([
      expect.objectContaining({
        kind: "single",
        notification: expect.objectContaining({ id: "c" }),
      }),
    ]);
  });

  it("uses the plural copy of each staff notice", () => {
    const pair = (type: string) =>
      groupNotifications([
        notice("1", type, "2026-11-18T15:00:00.000Z"),
        notice("2", type, "2026-11-18T14:00:00.000Z"),
      ])[0];

    expect(pair("feedback_received")).toMatchObject({ label: "2 comentarios" });
    // FIX-090 (audit S10): a group counts settled notices too, so it never
    // claims they are all still «por revisar».
    expect(pair("payment_submitted")).toMatchObject({ label: "2 comprobantes recibidos" });
    expect(pair("freeze_requested")).toMatchObject({ label: "2 pedidos de pausa" });
    expect(pair("session_cancelled")).toMatchObject({ label: "2 clases canceladas" });
    expect(pair("session_assigned")).toMatchObject({ label: "2 clases asignadas" });
    expect(pair("evaluation_booked")).toMatchObject({ label: "2 evaluaciones agendadas" });
  });

  it("draws a freeze request with the pause in a circle", () => {
    expect(notificationIcon("freeze_requested")).toBe("circlePause");
  });

  it("names the round 2 kinds (E-F06d, E-F07b)", () => {
    const pair = (type: string) =>
      groupNotifications([
        notice("1", type, "2026-11-18T15:00:00.000Z"),
        notice("2", type, "2026-11-18T14:00:00.000Z"),
      ])[0];

    expect(pair("evaluation_cancelled")).toMatchObject({
      label: "2 evaluaciones canceladas",
    });
    expect(pair("attendance_review")).toMatchObject({ label: "2 asistencias por revisar" });
    expect(pair("day_off_requested")).toMatchObject({ label: "2 pedidos de días libres" });
    expect(pair("sale_mistake_reported")).toMatchObject({
      label: "2 avisos de venta con error",
    });
  });
});

describe("notificationIcon", () => {
  it("gives the new kinds their own icon", () => {
    expect(notificationIcon("attendance_reminder")).toBe("clock");
    expect(notificationIcon("attendance_review")).toBe("clock");
    expect(notificationIcon("day_off_requested")).toBe("sun");
    expect(notificationIcon("day_off_approved")).toBe("leaf");
    expect(notificationIcon("day_off_rejected")).toBe("sun");
    expect(notificationIcon("sale_mistake_reported")).toBe("money");
    expect(notificationIcon("studio_closed")).toBe("calendar");
  });
});

describe("singleNoticeLabel", () => {
  // V07-04: «Revísalo antes de esa hora.» says no hour without its title.
  it("leads a payment about to lapse with its hour when the server says no more", () => {
    const title = "Un pago vence hoy a las 16:00";
    expect(singleNoticeLabel(one("payment_expiring", title, "Revísalo antes de esa hora."))).toBe(
      `${title}. Revísalo antes de esa hora.`,
    );
  });

  const one = (type: string, title: string, message: string) => ({
    ...notice("x", type, "2026-11-18T15:00:00.000Z", null, title),
    message,
  });

  it("reads a lone notice by its message", () => {
    expect(singleNoticeLabel(one("salary_paid", "Sueldo", "Te pagamos Bs 2.340."))).toBe(
      "Te pagamos Bs 2.340.",
    );
  });

  // E-F06d: «Días libres aprobados · 14 al 16 dic».
  it("titles a decided day off with its days", () => {
    expect(
      singleNoticeLabel(
        one(
          "day_off_approved",
          "Días libres aprobados",
          "Tus días libres del lun 14 dic al mié 16 dic están aprobados. Avisamos a tus clientas.",
        ),
      ),
    ).toBe("Días libres aprobados · 14 al 16 dic");
    const approved = (days: string) =>
      singleNoticeLabel(
        one(
          "day_off_approved",
          "Días libres aprobados",
          `Tus días libres ${days} están aprobados. Avisamos a tus clientas.`,
        ),
      );
    expect(approved("del lun 30 nov al mié 2 dic")).toBe("Días libres aprobados · 30 nov al 2 dic");
    expect(approved("el sáb 19 dic")).toBe("Días libres aprobados · 19 dic");
  });

  // Its message carries the reason, which the days alone would hide.
  it("keeps a refused day off whole", () => {
    const message =
      "No se aprobaron tus días libres del lun 30 nov al mié 2 dic. Motivo: hay muchas citas.";
    expect(singleNoticeLabel(one("day_off_rejected", "Días libres rechazados", message))).toBe(
      message,
    );
  });

  // Audit 2-169: the server writes a payment's sentence as the title, with no message.
  it("reads a notice with no message by its title", () => {
    const title = "Te pagamos Bs 845 por la quincena 16–30 nov.";
    expect(singleNoticeLabel(one("salary_paid", title, ""))).toBe(title);
  });

  // E-F06p: the title names the class, the message what to do.
  it("joins a pay notice's title and message, as the board does", () => {
    const title = "Falta la asistencia de Reformer (mar 15 dic)";
    const message = "Guárdala para revisar tu quincena.";
    expect(singleNoticeLabel(one("salary_attendance_missing", title, message))).toBe(
      "Falta la asistencia de Reformer (mar 15 dic). Guárdala para revisar tu quincena.",
    );
    expect(
      singleNoticeLabel(
        one("salary_paid", "Te pagamos Bs 50 por una evaluación.", "Mariana Peña, mié 16 dic."),
      ),
    ).toBe("Te pagamos Bs 50 por una evaluación. Mariana Peña, mié 16 dic.");
  });

  // E-I15a (owner: the first row is «Falta tomar asistencia»).
  it("leads the attendance reminder with its title", () => {
    expect(
      singleNoticeLabel(
        one(
          "attendance_reminder",
          "Falta tomar asistencia",
          "Mat Pilates de hoy, 08:00 · Achumani.",
        ),
      ),
    ).toBe("Falta tomar asistencia · Mat Pilates de hoy, 08:00 · Achumani");
    expect(
      singleNoticeLabel(
        one(
          "attendance_reminder",
          "Falta tomar asistencia",
          "Falta tomar asistencia de Mat Pilates del vie 27 nov, 08:00.",
        ),
      ),
    ).toBe("Falta tomar asistencia de Mat Pilates del vie 27 nov, 08:00.");
  });
});
