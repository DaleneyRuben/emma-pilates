import type { FreezeReviewDto } from "@pilates/api-contracts";
import { wholeHealthPauses } from "./whole-health-pauses";

const first: FreezeReviewDto = {
  id: "first",
  kind: "health",
  clientId: "mariana",
  clientName: "Mariana Quiroga",
  clientPhoto: null,
  planName: "8 clases",
  startsOn: "2026-11-25",
  endsOn: "2026-11-29",
  reason: "Por salud",
  state: "approved",
  planEndsOn: "2026-12-04",
  planEndsOnAfter: "2026-11-29",
  decidedAt: "2026-11-27T13:00:00.000Z",
  decidedByName: "Ana Méndez",
  wholePause: {
    id: "first",
    state: "active",
    startsOn: "2026-11-25",
    endsOn: "2026-12-20",
    canBookFrom: "2026-12-21",
    halves: [
      {
        id: "first",
        startsOn: "2026-11-25",
        endsOn: "2026-11-29",
        planName: "8 clases",
        planEndsOnBefore: "2026-12-04",
        planEndsOn: "2026-11-29",
      },
      {
        id: "rest",
        startsOn: "2026-11-30",
        endsOn: "2026-12-20",
        planName: "12 clases",
        planEndsOnBefore: "2026-12-29",
        planEndsOn: "2027-01-19",
      },
    ],
  },
};
const rest: FreezeReviewDto = {
  ...first,
  id: "rest",
  planName: "12 clases",
  startsOn: "2026-11-30",
  endsOn: "2026-12-20",
  planEndsOn: "2026-12-29",
  planEndsOnAfter: "2027-01-19",
  decidedAt: "2026-11-27T15:00:00.000Z",
};
const whole = {
  startsOn: "2026-11-25",
  endsOn: "2026-12-20",
  planName: "12 clases",
  planEndsOn: "2026-12-29",
  planEndsOnAfter: "2027-01-19",
};

describe("the health pauses of «Decididas»", () => {
  it("makes one row of a pause two Plans share, given when it was", () => {
    expect(wholeHealthPauses([rest, first])).toEqual([{ ...first, ...whole }]);
  });

  it("does not say the day of the renewal when its first row is not listed", () => {
    expect(wholeHealthPauses([rest])).toEqual([
      { ...rest, ...whole, decidedAt: null },
    ]);
  });

  it("leaves every other row as it comes, in its place", () => {
    const own = { ...rest, id: "own", wholePause: undefined };
    const freeze = { ...own, id: "freeze", kind: "freeze" as const };
    expect(
      wholeHealthPauses([own, rest, freeze, first]).map(({ id }) => id),
    ).toEqual(["own", "freeze", "first"]);
  });
});
