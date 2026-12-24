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

  it("says who gave it and who voided the renewal that split it", () => {
    const [first, rest] = splitPause(2);
    const { endsOn } = rest;
    const wholePause = {
      ...first.wholePause!,
      halves: [{ ...first.wholePause!.halves[0]!, endsOn }],
    };
    // The void gives the days back to the first half and writes it there.
    const changes: HealthPauseDto["changes"] = [
      ...first.changes,
      {
        ...first.changes[0]!,
        kind: "changed",
        changedAt: "2026-11-28T15:00:00.000Z",
        changedByName: "Paula Rivas",
      },
    ];
    const [whole] = wholePauses([
      { ...first, endsOn, changes, wholePause },
      { ...rest, state: "removed", wholePause },
    ]);
    expect(lastChangeBy(whole!, "granted")).toBe("Ana Méndez · vie 27 nov");
    expect(lastChangeBy(whole!, "changed")).toBe("Paula Rivas · sáb 28 nov");
  });

  it("says who gave each half once they are two pauses", () => {
    const [first, rest] = splitPause(2);
    const apart = (half: HealthPauseDto, index: number): HealthPauseDto => ({
      ...half,
      wholePause: {
        ...half.wholePause!,
        id: half.id,
        halves: [half.wholePause!.halves[index]!],
      },
    });
    const both = wholePauses([apart(rest, 1), apart(first, 0)]);
    expect(both.map((whole) => lastChangeBy(whole, "granted"))).toEqual([
      "Ana Méndez · vie 27 nov",
      "Ana Méndez · vie 27 nov",
    ]);
    expect(both.map((whole) => lastChangeBy(whole, "changed"))).toEqual([
      null,
      null,
    ]);
  });

  it("does not take the giver of another pause the same sale moved", () => {
    const [first, rest] = splitPause(2);
    const { changedAt } = rest.changes[0]!;
    const own = first.changes[0]!;
    const other: HealthPauseDto = {
      ...first,
      id: "other",
      state: "scheduled",
      startsOn: addDays(rest.endsOn, 5),
      endsOn: addDays(rest.endsOn, 9),
      wholePause: undefined,
      changes: [
        { ...own, changedByName: "Paula Rivas" },
        { ...own, kind: "changed", endsOn: addDays(rest.endsOn, 9), changedAt },
      ],
    };
    const [whole] = wholePauses([other, rest, first]);
    expect(lastChangeBy(whole!, "granted")).toBe("Ana Méndez · vie 27 nov");
  });
});
