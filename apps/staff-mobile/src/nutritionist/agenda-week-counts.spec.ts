import type { NutritionistAgendaEntryDto } from "@pilates/api-contracts";

import { weekCounts } from "./agenda-sections";

const evaluation = (
  evaluationId: string,
  startsAt: string,
  attendance: "attended" | "no_show" | null = null,
) =>
  ({
    evaluationId,
    clientName: "Mariana Peña",
    startsAt,
    endsAt: new Date(new Date(startsAt).getTime() + 45 * 60_000).toISOString(),
    durationMinutes: 45,
    branchId: "branch-centro",
    branchName: "Centro",
    kind: "follow_up",
    attendance,
  }) as NutritionistAgendaEntryDto;

const today = "2026-12-10";
const tomorrow = "2026-12-11";
// 10 Dec at 11:00 in La Paz (UTC-4).
const now = new Date("2026-12-10T15:00:00.000Z").getTime();

// Tester OBS3: the strip counts what the day shows. An evaluation that ended
// and was marked is listed nowhere, so «Hoy» does not count it.
describe("weekCounts", () => {
  it("leaves out today's evaluation that ended and was marked", () => {
    const agenda = [evaluation("ended-marked", "2026-12-10T13:00:00.000Z", "no_show")];

    expect(weekCounts(agenda, [today, tomorrow], { marks: {}, now })).toEqual({
      [today]: 0,
      [tomorrow]: 0,
    });
  });

  it("leaves out one marked in this visit, before the agenda reloads", () => {
    const agenda = [evaluation("ended", "2026-12-10T13:00:00.000Z")];

    expect(weekCounts(agenda, [today], { marks: { ended: "attended" }, now })).toEqual({
      [today]: 0,
    });
  });

  it("counts the coming ones, the one in progress and an ended one still unmarked", () => {
    const agenda = [
      evaluation("ended-unmarked", "2026-12-10T12:00:00.000Z"),
      evaluation("in-progress", "2026-12-10T14:30:00.000Z", "attended"),
      evaluation("later", "2026-12-10T17:00:00.000Z"),
      evaluation("tomorrow", "2026-12-11T13:00:00.000Z"),
    ];

    expect(weekCounts(agenda, [today, tomorrow], { marks: {}, now })).toEqual({
      [today]: 3,
      [tomorrow]: 1,
    });
  });
});
