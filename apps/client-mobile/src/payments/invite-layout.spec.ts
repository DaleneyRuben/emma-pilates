import { inviteLayout } from "./invite-layout";

const phone = { fontScale: 1, height: 844, insetTop: 46, width: 390 };

// «Invita a una amiga» (follow-up 356): the measures of the approved sheets,
// counted from the top of the screen. Every other phone follows from them.
describe("inviteLayout", () => {
  it("draws the 390 pt phone", () => {
    const layout = inviteLayout(phone);

    expect(layout.backTop).toBe(62);
    expect(layout.friends.top).toBe(124);
    expect(layout.friends.width).toBeCloseTo(740, -1);
    expect(layout.friends.height).toBeCloseTo(227.5, 0);
    expect(layout.circle.size).toBeCloseTo(480, 0);
    expect(layout.circle.top).toBeCloseTo(-164, 0);
    expect(layout).toMatchObject({ column: undefined, margin: 24, title: "titulo-44" });
    expect(layout.oneLineTitle).toBe(false);
  });

  it("draws smaller friends on a 320 pt phone", () => {
    const layout = inviteLayout({ fontScale: 1, height: 568, insetTop: 6, width: 320 });

    expect(layout.friends.top).toBe(58);
    expect(layout.friends.height).toBeCloseTo(150, 0);
    expect(layout.circle.size).toBeCloseTo(394, 0);
    expect(layout.circle.top).toBeCloseTo(-196, 0);
    expect(layout).toMatchObject({ margin: 16, narrow: true, title: "titulo-36" });
  });

  it("keeps the 44 pt title on a short 375 pt phone", () => {
    const layout = inviteLayout({ fontScale: 1, height: 667, insetTop: 6, width: 375 });

    expect(layout.friends.height).toBeCloseTo(175, 0);
    expect(layout.circle.top).toBeCloseTo(-240, 0);
    expect(layout).toMatchObject({ margin: 24, narrow: false, title: "titulo-44" });
  });

  it("makes room for large type", () => {
    const layout = inviteLayout({ ...phone, fontScale: 1.5 });

    expect(layout.friends.top).toBe(104);
    expect(layout.friends.height).toBeCloseTo(167, 0);
    expect(layout.circle.top).toBeCloseTo(-228, 0);
    expect(layout.largeType).toBe(true);
  });

  it("draws the tablet, upright and on its side", () => {
    const upright = inviteLayout({ fontScale: 1, height: 1194, insetTop: 18, width: 834 });
    expect(upright.friends).toMatchObject({ height: 364, top: 110, width: 1184 });
    expect(upright.circle).toEqual({ size: 1010, top: -590 });
    expect(upright).toMatchObject({ column: 460, oneLineTitle: false, title: "titulo-68" });

    const side = inviteLayout({ fontScale: 1, height: 834, insetTop: 18, width: 1194 });
    expect(side.friends).toMatchObject({ height: 313, top: 40, width: 1020 });
    expect(side.circle).toEqual({ size: 1100, top: -790 });
    expect(side).toMatchObject({ column: 460, oneLineTitle: true, title: "titulo-56" });
  });

  it("moves the friends and the circle with a taller status bar", () => {
    const taller = inviteLayout({ ...phone, insetTop: 62 });

    expect(taller.friends.top).toBe(140);
    expect(taller.circle.top).toBeCloseTo(-148, 0);
  });
});
