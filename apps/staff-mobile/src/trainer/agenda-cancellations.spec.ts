import { agendaHeading, cancelledReason, trainerAgendaSessions } from "./agenda-cancellations";

const running = { cancellation: null };
const cancelled = (cause: "minimum_not_met" | "studio" | "schedule_paused") => ({
  cancellation: { bookedCount: 1, cancelledAt: "2026-11-27T11:00:00.000Z", cause },
});

// Redesign round 2 (E-I01, E-I02, E-H01b; design principles §5).
describe("agenda cancellations", () => {
  it("names the day with no count, and says when none runs", () => {
    expect(agendaHeading("Hoy", [running, running, cancelled("studio")])).toBe("Hoy");
    expect(agendaHeading("Lunes", [running])).toBe("Lunes");
    expect(agendaHeading("Hoy", [cancelled("studio")])).toBe("Hoy · sin clases");
  });

  it("drops from the trainer's agenda the classes cancelled for too few bookings", () => {
    const studio = cancelled("studio");
    const minimum = cancelled("minimum_not_met");
    expect(trainerAgendaSessions([running, minimum, studio])).toEqual([running, studio]);
  });

  it("names the cause of the folded line, «por pocas reservas» on Horario", () => {
    expect(cancelledReason([cancelled("minimum_not_met")])).toBe("por pocas reservas");
    expect(cancelledReason([cancelled("studio"), cancelled("studio")])).toBe("por el estudio");
    expect(cancelledReason([cancelled("studio"), cancelled("schedule_paused")])).toBe("");
  });
});
