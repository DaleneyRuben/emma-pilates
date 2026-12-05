import { dragKind, releaseSpeed, settlePage, shouldClose } from "./viewer-drag";

describe("dragKind", () => {
  it("waits until the finger has moved past the slop", () => {
    expect(dragKind(5, 4)).toBeNull();
  });

  it("reads a mostly sideways drag as a page turn", () => {
    expect(dragKind(-40, 10)).toBe("page");
    expect(dragKind(30, -20)).toBe("page");
  });

  it("reads a clearly downward drag as a close", () => {
    expect(dragKind(5, 40)).toBe("close");
  });

  it("ignores an upward or diagonal drag", () => {
    expect(dragKind(2, -40)).toBeNull();
    expect(dragKind(20, 30)).toBeNull();
  });
});

describe("settlePage", () => {
  const at = (index: number, dx: number, vx = 0) =>
    settlePage({ count: 3, dx, index, vx, width: 400 });

  it("stays on the page after a short slow drag", () => {
    expect(at(1, -60)).toBe(1);
    expect(at(1, 60)).toBe(1);
  });

  it("moves one page after a drag past a third of the width", () => {
    expect(at(1, -150)).toBe(2);
    expect(at(1, 150)).toBe(0);
  });

  it("moves one page after a short fling", () => {
    expect(at(0, -40, -0.8)).toBe(1);
    expect(at(2, 40, 0.8)).toBe(1);
  });

  it("never leaves the first or the last page", () => {
    expect(at(0, 300, 2)).toBe(0);
    expect(at(2, -300, -2)).toBe(2);
  });
});

describe("shouldClose", () => {
  it("closes past 120 pt or when thrown down", () => {
    expect(shouldClose(130, 0)).toBe(true);
    expect(shouldClose(40, 1.2)).toBe(true);
  });

  it("springs back after a short slow drag", () => {
    expect(shouldClose(80, 0.3)).toBe(false);
  });
});

describe("releaseSpeed", () => {
  it("keeps the speed of a finger lifted while moving", () => {
    expect(releaseSpeed(-0.8, 16)).toBe(-0.8);
  });

  it("drops the speed of a finger that rested before lifting", () => {
    expect(releaseSpeed(-0.8, 200)).toBe(0);
  });
});
