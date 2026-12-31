import type { FreezeReviewDto } from "@pilates/api-contracts";
import { formatDayCount } from "../../lib/day-range";
import {
  freezeDecidedBy,
  freezeDecidedPlanEnd,
  freezePendingPlanEnd,
} from "./freeze-format";

const base: FreezeReviewDto = {
  id: "freeze-1",
  clientName: "Valeria Quiroga",
  clientPhoto: null,
  planName: "Paquete de 12 clases",
  startsOn: "2026-11-10",
  endsOn: "2026-11-16",
  reason: "Viaje",
  state: "requested",
  planEndsOn: "2027-02-05",
  planEndsOnAfter: "2027-02-12",
};

describe("freeze format (walkthrough findings 52/53)", () => {
  it("counts both frozen days", () => {
    expect(formatDayCount("2026-11-10", "2026-11-16")).toBe("7 días");
    expect(formatDayCount("2026-11-30", "2026-12-02")).toBe("3 días");
    expect(formatDayCount("2026-11-10", "2026-11-10")).toBe("1 día");
  });

  it("shows what approving a pending request does to the plan end", () => {
    // FIX-091 (W16 B): the review panel's «Vencería».
    expect(freezePendingPlanEnd(base)).toBe("vie 12 feb (antes vie 5 feb)");
    expect(freezePendingPlanEnd({ ...base, planEndsOnAfter: null })).toBe(
      "vie 5 feb",
    );
    expect(
      freezePendingPlanEnd({
        ...base,
        planEndsOn: undefined,
        planEndsOnAfter: undefined,
      }),
    ).toBeUndefined();
  });

  it("shows the new end of an approved freeze and the unchanged end of a refused one", () => {
    expect(freezeDecidedPlanEnd({ ...base, state: "approved" })).toBe(
      "vie 12 feb (antes vie 5 feb)",
    );
    expect(
      freezeDecidedPlanEnd({
        ...base,
        state: "refused",
        planEndsOnAfter: null,
      }),
    ).toBe("vie 5 feb");
    expect(
      freezeDecidedPlanEnd({
        ...base,
        state: "approved",
        planEndsOnAfter: undefined,
      }),
    ).toBe("vie 5 feb");
    expect(
      freezeDecidedPlanEnd({ ...base, planEndsOn: undefined }),
    ).toBeUndefined();
  });

  it("names who decided and when, in La Paz time", () => {
    const decided = {
      ...base,
      state: "approved" as const,
      decidedAt: "2026-11-08T14:15:00.000Z",
      decidedByName: "Paola Mendoza",
    };
    expect(freezeDecidedBy(decided)).toBe(
      "Decidida por Paola Mendoza · dom 8 nov · 10:15",
    );
    expect(freezeDecidedBy({ ...decided, decidedByName: null })).toBe(
      "Decidida · dom 8 nov · 10:15",
    );
    expect(freezeDecidedBy({ ...decided, decidedAt: null })).toBe(
      "Decidida por Paola Mendoza",
    );
    expect(
      freezeDecidedBy({ ...decided, decidedAt: null, decidedByName: null }),
    ).toBeUndefined();
  });
});

// Owner 2026-11-08: a withdrawal is the Client's, never a refusal.
describe("a withdrawn freeze", () => {
  it("reads «Retirada por la clienta» with the unchanged end", () => {
    const withdrawn: FreezeReviewDto = {
      ...base,
      state: "withdrawn",
      planEndsOnAfter: null,
      decidedAt: "2026-11-08T14:15:00.000Z",
      decidedByName: "Valeria Quiroga",
    };
    expect(freezeDecidedBy(withdrawn)).toBe(
      "Retirada por la clienta · dom 8 nov · 10:15",
    );
    expect(freezeDecidedPlanEnd(withdrawn)).toBe("vie 5 feb");
  });

  it("reads «Retirada por el estudio» when a staff member took it off", () => {
    expect(
      freezeDecidedBy({
        ...base,
        state: "withdrawn",
        planEndsOnAfter: null,
        decidedAt: "2026-11-08T14:15:00.000Z",
        decidedByName: "Carolina Rivas",
      }),
    ).toBe("Retirada por el estudio · dom 8 nov · 10:15");
  });

  it("stays hers when an older API does not say who withdrew it", () => {
    expect(
      freezeDecidedBy({ ...base, state: "withdrawn", decidedByName: null }),
    ).toBe("Retirada por la clienta");
  });

  it("says who gave a pause for her health, and the day", () => {
    expect(
      freezeDecidedBy({
        ...base,
        kind: "health",
        state: "approved",
        decidedAt: "2026-11-27T15:00:00.000Z",
        decidedByName: "Paola Mendoza",
      }),
    ).toBe("La dio Paola Mendoza · vie 27 nov");
  });
});
