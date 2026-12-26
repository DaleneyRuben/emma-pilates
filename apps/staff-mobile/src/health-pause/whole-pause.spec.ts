import type { HealthPauseDto } from "@pilates/api-contracts";

import { pauseFacts } from "./health-pause-copy";
import { firstHalf, secondHalf, wholePause } from "./split-pause-fixtures";
import { wholePauses } from "./whole-pause";

const [soldHalf] = secondHalf.changes;
const gaveAndChanged = (pause: HealthPauseDto) =>
  Object.fromEntries(pauseFacts(pause).filter(([label]) => label.startsWith("La ")));
const alone = (pause: HealthPauseDto) => ({
  ...wholePause,
  id: pause.id,
  startsOn: pause.startsOn,
  endsOn: pause.endsOn,
  halves: [{ ...wholePause.halves[0]!, id: pause.id }],
});

describe("who gave a pause that a renewal split", () => {
  it("names her when the half that was taken off began before the pause does now", () => {
    const moved = { startsOn: "2026-12-09", endsOn: "2026-12-17" };
    const later = { ...firstHalf.changes[0]!, ...moved, kind: "changed" as const };
    const kept = { ...firstHalf, ...moved };
    const left = alone(kept);
    const [pause] = wholePauses([
      {
        ...kept,
        wholePause: left,
        changes: [
          ...firstHalf.changes,
          { ...later, changedAt: "2026-11-28T15:00:00.000Z", changedByName: "Paula Rivas" },
        ],
      },
      {
        ...secondHalf,
        state: "removed",
        wholePause: left,
        changes: [
          soldHalf!,
          { ...soldHalf!, kind: "removed", changedAt: "2026-11-28T14:00:00.000Z" },
        ],
      },
    ]);

    expect(gaveAndChanged(pause!)).toEqual({
      "La dio": "Ana Méndez · vie 27 nov",
      "La cambió": "Paula Rivas · sáb 28 nov",
    });
  });

  it("names her on both when days opened between the halves", () => {
    const pauses = wholePauses([
      { ...secondHalf, wholePause: alone(secondHalf) },
      { ...firstHalf, wholePause: alone(firstHalf) },
    ]);

    expect(pauses.map(gaveAndChanged)).toEqual([
      { "La dio": "Ana Méndez · vie 27 nov" },
      { "La dio": "Ana Méndez · vie 27 nov" },
    ]);
  });

  it("does not take another pause the same sale moved for the one it split", () => {
    const [granted] = firstHalf.changes;
    const other = {
      ...firstHalf,
      id: "pause-9",
      startsOn: "2027-02-01",
      endsOn: "2027-02-10",
      wholePause: undefined,
      changes: [
        { ...granted!, changedAt: "2026-11-26T15:00:00.000Z", changedByName: "Paula Rivas" },
        { ...soldHalf!, kind: "changed" as const, startsOn: "2027-02-01", endsOn: "2027-02-10" },
      ],
    };
    const [, pause] = wholePauses([other, secondHalf, firstHalf]);

    expect(gaveAndChanged(pause!)).toEqual({ "La dio": "Ana Méndez · vie 27 nov" });
  });

  it("does not say a half taken off as the last change of the pause", () => {
    const left = alone(firstHalf);
    const [pause] = wholePauses([
      {
        ...secondHalf,
        state: "removed",
        wholePause: left,
        changes: [
          soldHalf!,
          { ...soldHalf!, kind: "changed", changedAt: "2026-11-28T14:00:00.000Z" },
        ],
      },
      { ...firstHalf, wholePause: left },
    ]);

    expect(gaveAndChanged(pause!)).toEqual({ "La dio": "Ana Méndez · vie 27 nov" });
  });
});
