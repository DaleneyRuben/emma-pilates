import { inviteLayout } from "./invite-layout";

const phone = { fontScale: 1, height: 844, insetTop: 46, width: 390 };

// «Invita a una amiga» (follow-ups 356 and 358): the measures of the approved sheets,
// counted from the top of the screen. Every other phone follows from them.
describe("inviteLayout", () => {
  it("draws the 390 pt phone", () => {
    const layout = inviteLayout(phone);

    expect(layout.backTop).toBe(62);
    expect(layout.friends.top).toBe(124);
    expect(layout.friends.width).toBeCloseTo(740, -1);
    expect(layout.friends.height).toBeCloseTo(227.5, 0);
    expect(layout.circle.size).toBeCloseTo(222, 0);
    expect(layout.circle.top).toBeCloseTo(96, 0);
    expect(layout.branch).toBeUndefined();
    expect(layout).toMatchObject({ column: undefined, margin: 24, title: "momento" });
    expect(layout.oneLineTitle).toBe(false);
  });

  it("draws smaller friends on a 320 pt phone", () => {
    const layout = inviteLayout({ fontScale: 1, height: 568, insetTop: 6, width: 320 });

    expect(layout.friends.top).toBe(58);
    expect(layout.friends.height).toBeCloseTo(150, 0);
    expect(layout.circle.size).toBeCloseTo(146, 0);
    expect(layout.circle.top).toBeCloseTo(40, 0);
    expect(layout.branch).toEqual({ right: -14, top: 14, width: 78.4 });
    expect(layout).toMatchObject({ margin: 16, narrow: true, title: "titulo-pagina" });
  });

  it("keeps the 44 pt title on a short 375 pt phone", () => {
    const layout = inviteLayout({ fontScale: 1, height: 667, insetTop: 6, width: 375 });

    expect(layout.friends.height).toBeCloseTo(175, 0);
    expect(layout.circle.top).toBeCloseTo(37, 0);
    expect(layout.branch).toEqual({ right: -16, top: 14, width: 95.2 });
    expect(layout).toMatchObject({ margin: 24, narrow: false, title: "momento" });
  });

  it("draws a smaller branch on a 360 pt phone", () => {
    const layout = inviteLayout({ fontScale: 1, height: 800, insetTop: 8, width: 360 });

    expect(layout.friends.top).toBe(86);
    expect(layout.circle.size).toBeCloseTo(205, 0);
    expect(layout.circle.top).toBeCloseTo(60, 0);
    expect(layout.branch).toEqual({ right: -14, top: 20, width: 84 });
  });

  it("makes room for large type", () => {
    const layout = inviteLayout({ ...phone, fontScale: 1.5 });

    expect(layout.friends.top).toBe(104);
    expect(layout.friends.height).toBeCloseTo(167, 0);
    expect(layout.circle.top).toBeCloseTo(84, 0);
    expect(layout.largeType).toBe(true);
  });

  it("draws the tablet, upright and on its side", () => {
    const upright = inviteLayout({ fontScale: 1, height: 1194, insetTop: 18, width: 834 });
    expect(upright.friends).toMatchObject({ height: 364, top: 110, width: 1184 });
    expect(upright.circle.size).toBeCloseTo(355, 0);
    expect(upright.circle.top).toBeCloseTo(65, 0);
    expect(upright).toMatchObject({ column: 460, oneLineTitle: false, title: "momento-tableta" });

    const side = inviteLayout({ fontScale: 1, height: 834, insetTop: 18, width: 1194 });
    expect(side.friends).toMatchObject({ top: 52, width: 1020 });
    expect(side.friends.height).toBeCloseTo(313.6, 1);
    expect(side.circle.size).toBeCloseTo(306, 0);
    expect(side.circle.top).toBeCloseTo(13.5, 0);
    expect(side).toMatchObject({ column: 460, oneLineTitle: true, title: "momento-tableta" });
  });

  it("moves the friends and the circle with a taller status bar", () => {
    const taller = inviteLayout({ ...phone, insetTop: 62 });

    expect(taller.friends.top).toBe(140);
    expect(taller.circle.top).toBeCloseTo(112, 0);
  });
});
