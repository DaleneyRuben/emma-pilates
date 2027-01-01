import type { NotificationDto } from "@pilates/api-contracts";

import { noticeWords } from "./notice-lines";

const words = (type: string, title: string, message: string) =>
  noticeWords({
    id: "x",
    category: "booking_schedule",
    type,
    title,
    message,
    createdAt: "2026-11-18T15:00:00.000Z",
    readAt: null,
  } as NotificationDto);

// R10 (owner, 2027-01-01): what happened, and its class, day or person under it.
describe("noticeWords", () => {
  it.each([
    [
      "attendance_reminder",
      "Falta tomar asistencia",
      "Mat Pilates de hoy, 08:00 · Achumani.",
      "Mat Pilates · hoy, 08:00 · Achumani",
    ],
    [
      "attendance_reminder",
      "Falta tomar asistencia",
      "Falta tomar asistencia de Reformer Pilates del jue 31 dic, 09:00.",
      "Reformer Pilates · jue 31 dic, 09:00",
    ],
    [
      "attendance_review",
      "Asistencia por revisar",
      "Emma marcó asistencia y recepción no: Mat Pilates, jue 31 dic, 01:13.",
      "Emma · Mat Pilates · jue 31 dic, 01:13",
    ],
    [
      "session_assigned",
      "Nueva clase asignada",
      "Se te asignó Reformer Pilates del mié 2 dic, 18:00.",
      "Reformer Pilates · mié 2 dic, 18:00",
    ],
    [
      "session_cancelled",
      "Clase cancelada",
      "Se canceló Mat Pilates del sáb 21 nov, 08:00: no tuvo reservas.",
      "Mat Pilates · sáb 21 nov, 08:00 · No tuvo reservas",
    ],
    [
      "session_cancelled",
      "Clase cancelada",
      "Se canceló Mat Pilates del sáb 21 nov, 08:00.",
      "Mat Pilates · sáb 21 nov, 08:00",
    ],
    [
      "evaluation_booked",
      "Nueva evaluación",
      "Nueva evaluación agendada: lunes 28 de septiembre, 09:45, con Ana Pérez.",
      "Ana Pérez · lunes 28 de septiembre, 09:45",
    ],
  ])("puts the facts of %s under its title", (type, title, message, detail) => {
    expect(words(type, title, message)).toEqual({ title, detail });
  });

  it.each([
    ["del lun 14 dic al mié 16 dic", "14 al 16 dic"],
    ["del lun 30 nov al mié 2 dic", "30 nov al 2 dic"],
    ["el sáb 19 dic", "19 dic"],
  ])("says an approved day off by its days (%s)", (days, detail) => {
    const message = `Tus días libres ${days} están aprobados. Avisamos a tus clientas.`;
    expect(words("day_off_approved", "Días libres aprobados", message)).toEqual({
      title: "Días libres aprobados",
      detail,
    });
  });

  // Its message carries the reason, which the days alone would hide.
  it("keeps a refused day off whole", () => {
    const message =
      "No se aprobaron tus días libres del lun 30 nov al mié 2 dic. Motivo: hay muchas citas.";
    expect(words("day_off_rejected", "Días libres rechazados", message)).toEqual({
      title: "Días libres rechazados",
      detail: message,
    });
  });

  // Audit 2-169: the server writes a payment's sentence as the title, with no message.
  it("reads a notice with no message by its title", () => {
    const title = "Te pagamos Bs 845 por la quincena 16–30 nov.";
    expect(words("salary_paid", title, "")).toEqual({ title });
  });

  it("keeps words it does not know whole under their title", () => {
    expect(words("payment_expiring", "Un pago vence hoy a las 16:00", "Revísalo antes.")).toEqual({
      title: "Un pago vence hoy a las 16:00",
      detail: "Revísalo antes.",
    });
    expect(words("session_assigned", "Nueva clase asignada", "Mira tu agenda.").detail).toBe(
      "Mira tu agenda.",
    );
  });
});
