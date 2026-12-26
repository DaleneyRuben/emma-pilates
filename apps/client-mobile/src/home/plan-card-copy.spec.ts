import { planCardSubtitle, planCardTitle } from "./plan-card-copy";

// Follow-up 332 (C02q): five days or fewer before the end, the title warns.
describe("planCardTitle", () => {
  it("is the plan's name while more than five days are left", () => {
    expect(planCardTitle("Trimestral 36 clases", "2026-12-11", "2026-12-05")).toBe(
      "Trimestral 36 clases",
    );
  });

  it("counts the days left from five down to two", () => {
    expect(planCardTitle("Trimestral", "2026-12-10", "2026-12-05")).toBe(
      "Tu plan termina en 5 días",
    );
    expect(planCardTitle("Trimestral", "2026-12-08", "2026-12-05")).toBe(
      "Tu plan termina en 3 días",
    );
    expect(planCardTitle("Trimestral", "2026-12-07", "2026-12-05")).toBe(
      "Tu plan termina en 2 días",
    );
  });

  it("says mañana and hoy for the last two days", () => {
    expect(planCardTitle("Trimestral", "2026-12-06", "2026-12-05")).toBe("Tu plan termina mañana");
    expect(planCardTitle("Trimestral", "2026-12-05", "2026-12-05")).toBe("Tu plan termina hoy");
  });

  it("counts across a month's end", () => {
    expect(planCardTitle("Mensual", "2027-01-02", "2026-12-30")).toBe("Tu plan termina en 3 días");
  });

  // Saved data read after the end (offline) never claims «hoy».
  it("keeps the plan's name for an end already past", () => {
    expect(planCardTitle("Mensual", "2026-12-04", "2026-12-05")).toBe("Mensual");
  });
});

const home = {
  welcomeSeen: true,
  attendedThisWeek: 0,
  hasBooked: true,
  firstClass: null,
  presaleInterestRequested: false,
};
// Saturday 5 December 2026 in La Paz.
const today = "2026-12-05";

// Follow-up 332 (C02o, C02o2, C02o3, C02o4): the first matching rule wins.
describe("planCardSubtitle", () => {
  it("welcomes a client who never booked (C02o3)", () => {
    expect(
      planCardSubtitle({
        home: { ...home, hasBooked: false, attendedThisWeek: 2 },
        left: 35,
        today,
      }),
    ).toBe("¡Bienvenida! Reserva tu primera clase");
  });

  it("names her first class's weekday within the coming week (C02o4)", () => {
    // Thursday 10 December, 09:00 in La Paz.
    const firstClass = { bookingId: "booking-1", startsAt: "2026-12-10T13:00:00.000Z" };
    expect(planCardSubtitle({ home: { ...home, firstClass }, left: 35, today })).toBe(
      "¡Tu primera clase es el jueves! ✨",
    );
  });

  it("says hoy and mañana for her first class on the La Paz calendar", () => {
    // 23:30 on 5 December in La Paz is already 6 December in UTC.
    const tonight = { bookingId: "booking-1", startsAt: "2026-12-06T03:30:00.000Z" };
    expect(planCardSubtitle({ home: { ...home, firstClass: tonight }, left: 35, today })).toBe(
      "¡Tu primera clase es hoy! ✨",
    );
    const tomorrow = { bookingId: "booking-1", startsAt: "2026-12-06T13:00:00.000Z" };
    expect(planCardSubtitle({ home: { ...home, firstClass: tomorrow }, left: 35, today })).toBe(
      "¡Tu primera clase es mañana! ✨",
    );
  });

  it("gives the date of a first class a week or more away", () => {
    const later = { bookingId: "booking-1", startsAt: "2026-12-12T13:00:00.000Z" };
    expect(planCardSubtitle({ home: { ...home, firstClass: later }, left: 35, today })).toBe(
      "¡Tu primera clase es el sáb 12 dic! ✨",
    );
  });

  it("counts the classes she attended this week (C02o)", () => {
    expect(planCardSubtitle({ home: { ...home, attendedThisWeek: 2 }, left: 35, today })).toBe(
      "¡Llevas 2 clases esta semana! 💪",
    );
    expect(planCardSubtitle({ home: { ...home, attendedThisWeek: 1 }, left: 35, today })).toBe(
      "¡Llevas 1 clase esta semana! 💪",
    );
  });

  it("says the classes left otherwise (C02o2)", () => {
    expect(planCardSubtitle({ home, left: 35, today })).toBe("Te quedan 35 clases");
    expect(planCardSubtitle({ home, left: 1, today })).toBe("Te queda 1 clase");
    expect(planCardSubtitle({ home, left: 0, today })).toBe("No te quedan clases");
  });

  it("says none are left over the week's count once she can renew (idea 13)", () => {
    expect(
      planCardSubtitle({ home: { ...home, attendedThisWeek: 2 }, left: 0, ranOut: true, today }),
    ).toBe("No te quedan clases");
  });

  it("says the classes left while the summary loads or fails", () => {
    expect(planCardSubtitle({ home: undefined, left: 35, today })).toBe("Te quedan 35 clases");
  });
});

// Follow-up 334 (C02g): while the plan is frozen the card says the classes
// left, whatever she has booked or attended.
describe("planCardSubtitle while frozen", () => {
  it("says the classes left over the week's count", () => {
    expect(
      planCardSubtitle({ frozen: true, home: { ...home, attendedThisWeek: 2 }, left: 35, today }),
    ).toBe("Te quedan 35 clases");
  });

  it("says the classes left over the welcome and the first class", () => {
    expect(
      planCardSubtitle({ frozen: true, home: { ...home, hasBooked: false }, left: 36, today }),
    ).toBe("Te quedan 36 clases");
    expect(
      planCardSubtitle({
        frozen: true,
        home: {
          ...home,
          firstClass: { bookingId: "booking-1", startsAt: "2026-12-07T13:00:00.000Z" },
        },
        left: 35,
        today,
      }),
    ).toBe("Te quedan 35 clases");
  });
});
