import {
  attendanceDeadlineLabel,
  moreWithoutAttendance,
  pendingCardDetail,
  pendingClasses,
} from "./pending-attendance";

const session = (sessionId: string, startsAt: string, endsAt: string, pending = true) => ({
  attendancePending: pending,
  bookedCount: 3,
  branchName: "Achumani",
  capacity: 8,
  classTypeName: "Mat Pilates",
  endsAt,
  sessionId,
  startsAt,
});

// Round 4 (follow-up 336, E-I14b–E-I14d): the oldest class without attendance
// leads the agenda; the rest wait in «Clases sin asistencia».
describe("pending attendance", () => {
  it("lists earlier days, then today's ended classes still pending, oldest first", () => {
    const earlier = [
      session("wed", "2026-11-25T22:00:00.000Z", "2026-11-25T22:50:00.000Z"),
      session("thu", "2026-11-26T13:00:00.000Z", "2026-11-26T13:50:00.000Z"),
    ];
    const today = [
      session("fri-18", "2026-11-27T22:00:00.000Z", "2026-11-27T22:50:00.000Z", false),
      session("fri-08", "2026-11-27T12:00:00.000Z", "2026-11-27T12:50:00.000Z"),
      {
        ...session("fri-07", "2026-11-27T11:00:00.000Z", "2026-11-27T11:50:00.000Z"),
        cancellation: { cause: "studio" },
      },
      // Repeated by both reads, it is listed once.
      session("thu", "2026-11-26T13:00:00.000Z", "2026-11-26T13:50:00.000Z"),
    ];

    expect(pendingClasses(earlier, today).map((item) => item.sessionId)).toEqual([
      "wed",
      "thu",
      "fri-08",
    ]);
  });

  it("gives day 8 of the month after the class, with its weekday", () => {
    const now = new Date("2026-11-27T14:00:00.000Z");
    expect(attendanceDeadlineLabel(["2026-11-25T22:00:00.000Z"], now)).toBe("mar 8 dic");
    expect(attendanceDeadlineLabel(["2026-12-31T23:00:00.000Z"], now)).toBe("vie 8 ene");
  });

  it("keeps the nearest deadline still ahead when an older one has passed", () => {
    const now = new Date("2026-11-27T14:00:00.000Z");
    expect(
      attendanceDeadlineLabel(["2026-10-30T22:00:00.000Z", "2026-11-25T22:00:00.000Z"], now),
    ).toBe("mar 8 dic");
    expect(attendanceDeadlineLabel(["2026-10-30T22:00:00.000Z"], now)).toBe("dom 8 nov");
  });

  it("says when the class ended, with its day when it was not today", () => {
    const now = new Date("2026-11-27T14:00:00.000Z");
    expect(
      pendingCardDetail(session("a", "2026-11-27T12:00:00.000Z", "2026-11-27T12:50:00.000Z"), now),
    ).toBe("Terminó a las 08:50");
    expect(
      pendingCardDetail(session("b", "2026-11-25T22:00:00.000Z", "2026-11-25T22:50:00.000Z"), now),
    ).toBe("mié 25 nov · terminó a las 18:50");
  });

  it("counts the others in words", () => {
    expect(moreWithoutAttendance(1)).toBe("+1 clase más sin asistencia");
    expect(moreWithoutAttendance(2)).toBe("+2 clases más sin asistencia");
  });
});
