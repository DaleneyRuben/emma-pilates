import { changeLine, changeOf } from "./pay-period-change";

// AFT-026 (RW-personal-periodo): a change starts once the period in force
// runs out, at the new period's first start; the days between are paid
// apart as one short period («Pagar aparte», owner 2026-12-17).
describe("a Trainer's pay period change", () => {
  const today = "2026-12-17";

  it("starts at the new period's first start after her current one", () => {
    expect(changeOf("WEEKLY", "SEMIMONTHLY", today)).toEqual({
      period: "SEMIMONTHLY",
      startsOn: "2027-01-01",
      short: { from: "2026-12-21", until: "2027-01-01" },
    });
    expect(changeOf("MONTHLY", "WEEKLY", today)).toEqual({
      period: "WEEKLY",
      startsOn: "2027-01-04",
      short: { from: "2027-01-01", until: "2027-01-04" },
    });
    expect(changeOf("DAILY", "MONTHLY", today)).toEqual({
      period: "MONTHLY",
      startsOn: "2027-01-01",
      short: { from: "2026-12-18", until: "2027-01-01" },
    });
    expect(changeOf("SEMIMONTHLY", "WEEKLY", "2026-12-03")).toEqual({
      period: "WEEKLY",
      startsOn: "2026-12-21",
      short: { from: "2026-12-16", until: "2026-12-21" },
    });
  });

  it("leaves no short period when the new one starts right after", () => {
    expect(changeOf("WEEKLY", "DAILY", today)).toEqual({
      period: "DAILY",
      startsOn: "2026-12-21",
      short: null,
    });
  });

  // Independent review (AFT-027): during the short period of a change still
  // waiting, that short period is the one in progress, as the API counts it.
  it("starts after a short period already running", () => {
    const running = { from: "2026-12-28", until: "2027-01-01" };
    expect(changeOf("WEEKLY", "MONTHLY", "2026-12-29", running)).toEqual({
      period: "MONTHLY",
      startsOn: "2027-01-01",
      short: null,
    });
    expect(changeOf("WEEKLY", "DAILY", "2026-12-29", running)).toEqual({
      period: "DAILY",
      startsOn: "2027-01-01",
      short: null,
    });
    // Before it starts, the week in force decides.
    expect(changeOf("WEEKLY", "DAILY", "2026-12-24", running)).toEqual({
      period: "DAILY",
      startsOn: "2026-12-28",
      short: null,
    });
  });

  it("says how she is paid today, when the change starts and the days paid apart", () => {
    expect(
      changeLine("WEEKLY", {
        period: "SEMIMONTHLY",
        startsOn: "2027-01-01",
        short: { from: "2026-12-21", until: "2027-01-01" },
      }),
    ).toBe(
      "Hoy cobra por semana. Quincenal empieza el vie 1 ene; del lun 21 al jue 31 dic se le paga como un período corto.",
    );
    expect(
      changeLine("WEEKLY", {
        period: "DAILY",
        startsOn: "2026-12-21",
        short: null,
      }),
    ).toBe("Hoy cobra por semana. Diario empieza el lun 21 dic.");
    expect(
      changeLine("MONTHLY", {
        period: "WEEKLY",
        startsOn: "2027-01-04",
        short: { from: "2027-01-01", until: "2027-01-04" },
      }),
    ).toBe(
      "Hoy cobra por mes. Semanal empieza el lun 4 ene; del vie 1 al dom 3 ene se le paga como un período corto.",
    );
    expect(
      changeLine("DAILY", {
        period: "SEMIMONTHLY",
        startsOn: "2027-01-01",
        short: { from: "2026-12-31", until: "2027-01-01" },
      }),
    ).toBe(
      "Hoy cobra por día. Quincenal empieza el vie 1 ene; el jue 31 dic se le paga como un período corto.",
    );
    expect(
      changeLine("SEMIMONTHLY", {
        period: "WEEKLY",
        startsOn: "2027-01-04",
        short: { from: "2026-12-28", until: "2027-01-04" },
      }),
    ).toBe(
      "Hoy cobra por quincena. Semanal empieza el lun 4 ene; del lun 28 dic al dom 3 ene se le paga como un período corto.",
    );
  });
});
