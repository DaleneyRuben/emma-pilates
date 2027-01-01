import { weekAxis, type Segment } from "./week-folds";

const segments: Segment[] = [
  { kind: "hours", from: 6, to: 8 },
  { kind: "fold", from: 8, to: 18 },
  { kind: "hours", from: 18, to: 20 },
];

describe("the week's time axis", () => {
  it("gives a fold one strip of 44 px", () => {
    const axis = weekAxis(segments, 90);
    expect(axis.top(18 * 60)).toBe(2 * 90 + 44);
    expect(axis.height).toBe(4 * 90 + 44);
  });

  it("gives the strip the room a larger letter asks for", () => {
    const axis = weekAxis(segments, 90 * 1.5, 44 * 1.5);
    expect(axis.top(18 * 60)).toBe(1.5 * (2 * 90 + 44));
  });
});
