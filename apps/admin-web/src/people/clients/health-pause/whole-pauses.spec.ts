import type { HealthPauseDto } from "@pilates/api-contracts";
import { addDays, boliviaToday } from "../../../lib/bolivia-time";
import { splitPause } from "../../../test/health-pause-fixtures";
import { lastChangeBy } from "./health-pause-copy";
import { wholePauses } from "./whole-pauses";

describe("the whole health pause", () => {
  const today = boliviaToday();

  it("reads the two halves of a running pause as one", () => {
    const [first, rest] = splitPause(2);
    const whole = wholePauses([rest, first]);

    expect(whole).toHaveLength(1);
    expect(whole[0]).toMatchObject({
      id: rest.id,
      version: rest.version,
      state: "active",
      startsOn: first.startsOn,
      endsOn: rest.endsOn,
      canBookFrom: rest.canBookFrom,
      planEndsOnBefore: rest.planEndsOnBefore,
      planEndsOn: rest.planEndsOn,
      shared: true,
    });
    // The renewal neither gave it nor moved it.
    expect(lastChangeBy(whole[0]!, "granted")).toBe("Ana Méndez · vie 27 nov");
    expect(lastChangeBy(whole[0]!, "changed")).toBeNull();
  });

  it("has not started while its first half has not", () => {
    expect(wholePauses(splitPause(-3))).toMatchObject([
      { state: "scheduled", startsOn: addDays(today, 3) },
    ]);
  });

  it("still says when it began once the first half is over", () => {
    const [first, rest] = splitPause(10);
    expect(first.state).toBe("ended");
    expect(wholePauses([rest, first])).toMatchObject([
      { state: "active", startsOn: addDays(today, -10) },
    ]);
  });

  it("is gone once its last half ended", () => {
    const [first, rest] = splitPause(60);
    expect(wholePauses([rest, first])).toEqual([]);
  });

  it("says who moved a half after the renewal", () => {
    const [first, rest] = splitPause(2);
    const moved: HealthPauseDto = {
      ...rest,
      changes: [
        ...rest.changes,
        {
          ...rest.changes[0]!,
          kind: "changed",
          changedAt: "2026-11-28T15:00:00.000Z",
          changedByName: "Paula Rivas",
        },
      ],
    };
    const [whole] = wholePauses([moved, first]);
    expect(lastChangeBy(whole!, "changed")).toBe("Paula Rivas · sáb 28 nov");
  });

  it("keeps apart two pauses the API does not join", () => {
    const [first, rest] = splitPause(2);
    expect(
      wholePauses([
        { ...rest, wholePause: undefined },
        { ...first, wholePause: undefined },
      ]).map(({ id, shared }) => [id, shared]),
    ).toEqual([
      [first.id, false],
      [rest.id, false],
    ]);
  });

  it("is on one Plan again once the other half was taken off", () => {
    const [first, rest] = splitPause(2);
    const wholePause = {
      ...first.wholePause!,
      endsOn: first.endsOn,
      canBookFrom: first.canBookFrom,
      halves: first.wholePause!.halves.slice(0, 1),
    };
    expect(
      wholePauses([
        { ...rest, state: "removed", wholePause },
        { ...first, wholePause },
      ]),
    ).toMatchObject([{ id: first.id, endsOn: first.endsOn, shared: false }]);
  });
});
