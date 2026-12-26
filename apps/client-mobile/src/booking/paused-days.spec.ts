import type { ClientSubscriptionDto } from "@pilates/api-contracts";

import { pausedDays, pauseOn } from "./paused-days";

const today = "2026-10-03";
const freeze = (startsOn: string, endsOn: string, state = "approved") =>
  ({ id: "freeze-1", state, startsOn, endsOn }) as ClientSubscriptionDto["freeze"];
const view = (more: object) =>
  ({ subscription: { endsOn: "2026-10-30" }, ...more }) as unknown as ClientSubscriptionDto;
const spans = (of: ClientSubscriptionDto, from = today) =>
  pausedDays(of, from).map(({ startsOn, endsOn }) => [startsOn, endsOn]);

describe("pausedDays", () => {
  it("is empty with no approved pause", () => {
    expect(pausedDays(undefined, today)).toEqual([]);
    expect(spans(view({ freeze: null }))).toEqual([]);
    expect(spans(view({ freeze: freeze("2026-10-05", "2026-10-06", "pending") }))).toEqual([]);
  });

  it("counts the other pauses, before or after hers, the nearest first", () => {
    expect(
      spans(
        view({
          freeze: freeze("2026-10-12", "2026-10-14"),
          otherPauses: [
            { startsOn: "2026-10-05", endsOn: "2026-10-06" },
            { startsOn: "2026-10-20", endsOn: "2026-10-21" },
          ],
        }),
      ),
    ).toEqual([
      ["2026-10-05", "2026-10-06"],
      ["2026-10-12", "2026-10-14"],
      ["2026-10-20", "2026-10-21"],
    ]);
  });

  it.each([
    ["no freeze", {}],
    ["one still pending", { freeze: freeze("2026-10-12", "2026-10-14", "pending") }],
  ])("counts the other pauses with %s", (_name, more) => {
    const otherPauses = [{ startsOn: "2026-10-05", endsOn: "2026-10-06" }];
    expect(spans(view({ ...more, otherPauses }))).toEqual([["2026-10-05", "2026-10-06"]]);
  });

  // The server's case: the 10th is paused and she is back on the 21st, not the 15th.
  it("joins pauses with no free day between them", () => {
    const joined = view({
      freeze: freeze("2026-10-15", "2026-10-20"),
      otherPauses: [{ startsOn: "2026-10-05", endsOn: "2026-10-14" }],
    });
    expect(spans(joined)).toEqual([["2026-10-05", "2026-10-20"]]);
    expect(pauseOn("2026-10-10", pausedDays(joined, today))?.endsOn).toBe("2026-10-20");
    expect(pauseOn("2026-10-21", pausedDays(joined, today))).toBeNull();
  });

  it("keeps one free day between two pauses free", () => {
    const apart = pausedDays(
      view({
        freeze: freeze("2026-10-16", "2026-10-20"),
        otherPauses: [{ startsOn: "2026-10-05", endsOn: "2026-10-14" }],
      }),
      today,
    );
    expect(apart).toHaveLength(2);
    expect(pauseOn("2026-10-15", apart)).toBeNull();
  });

  it("says when her Plan ends only on a pause inside it", () => {
    const ends = (startsOn: string, endsOn: string) =>
      pausedDays(view({ freeze: freeze(startsOn, endsOn) }), today)[0]?.planEndsOn;
    expect(ends("2026-10-12", "2026-10-14")).toBe("2026-10-30");
    // Her only pause, in the next Plan.
    expect(ends("2026-11-05", "2026-11-06")).toBeNull();
  });

  it("drops a pause that is over", () => {
    const otherPauses = [{ startsOn: "2026-10-01", endsOn: "2026-10-02" }];
    expect(spans(view({ otherPauses }))).toEqual([]);
  });

  it("says the Plan's end only for a pause inside that Plan", () => {
    const [inside, inTheNext] = pausedDays(
      view({
        otherPauses: [
          { startsOn: "2026-10-05", endsOn: "2026-10-06" },
          { startsOn: "2026-11-05", endsOn: "2026-11-06" },
        ],
      }),
      today,
    );
    expect(inside?.planEndsOn).toBe("2026-10-30");
    expect(inTheNext?.planEndsOn).toBeNull();
  });
});
