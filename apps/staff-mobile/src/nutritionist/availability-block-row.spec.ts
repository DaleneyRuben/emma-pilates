import type { AvailabilityBlockDto } from "@pilates/api-contracts";

import { blockDetail } from "./availability-block-row";

const block = (slotsPerWeek: number, upcomingBookedCount: number) =>
  ({
    id: "block-monday",
    branchId: "branch-centro",
    branchName: "Centro",
    weekday: 1,
    startsAtLocal: "09:00",
    endsAtLocal: "09:45",
    effectiveFrom: "2026-09-01",
    effectiveUntil: null,
    slotsPerWeek,
    upcomingBookedCount,
  }) as AvailabilityBlockDto;

// E-N05 (tester BUG4): a one-slot block reads «1 turno», not «1 turnos».
describe("blockDetail", () => {
  it("names a single slot in the singular", () => {
    expect(blockDetail(block(1, 0))).toBe("Centro · 1 turno · sin reservas");
  });

  it("names several slots in the plural", () => {
    expect(blockDetail(block(5, 2))).toBe("Centro · 5 turnos · 2 reservados");
  });
});
