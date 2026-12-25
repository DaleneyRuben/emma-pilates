import { paidLayout } from "./paid-layout";

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1.5);

// «¡Pago confirmado!» (follow-up 360): the approved sheet's own measures,
// counted from the top of the screen: the drawing [left, top,
// width], where its room ends, and the title's style.
describe("paidLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, [8, 64, 374], 370, "momento"],
    ["360 × 800", 360, 800, 8, [12, 31, 337], 307, "momento"],
    ["375 × 667", 375, 667, 6, [42, 24, 290], 262, "momento"],
    ["320 × 568", 320, 568, 6, [51, 24, 218], 202, "titulo-pagina"],
  ] as const)("draws %s as its sheet", (_name, width, height, insetTop, figure, foot, title) => {
    const layout = paidLayout({ fontScale: 1, height, insetTop, width });

    close(layout.figure.left, figure[0]);
    close(layout.figure.top, figure[1]);
    close(layout.figure.width, figure[2]);
    close(layout.foot, foot);
    expect(layout.title).toBe(title);
  });

  it.each([
    ["834 × 1194", 834, 1194, [74, 87, 685], "momento-tableta"],
    ["800 × 1280", 800, 1280, [57, 107, 685], "momento-tableta"],
    ["1194 × 834", 1194, 834, [13, 160, 604], "momento-tableta"],
  ] as const)("draws the %s tablet as its sheet", (_name, width, height, figure, title) => {
    const layout = paidLayout({ fontScale: 1, height, insetTop: 24, width }, true);

    close(layout.figure.left, figure[0]);
    close(layout.figure.top, figure[1]);
    close(layout.figure.width, figure[2]);
    expect(layout.title).toBe(title);
  });

  it("stands the words beside the figure only on a lying tablet", () => {
    const at = (width: number, height: number) =>
      paidLayout({ fontScale: 1, height, insetTop: 24, width }, true);
    expect(at(1194, 834).side).toBe(630);
    expect(at(834, 1194).side).toBeUndefined();
    for (const [width, height] of [
      [1024, 768],
      [1133, 744],
      [1366, 1024],
    ] as const) {
      const { figure, side } = at(width, height);
      expect(figure.left).toBeGreaterThan(0);
      expect(figure.left + figure.width).toBeLessThan(side!);
      expect(figure.top + figure.height).toBeLessThan(height);
    }
  });

  it("breaks the title in two only where there is height for it", () => {
    const at = (width: number, height: number) =>
      paidLayout({ fontScale: 1, height, insetTop: 24, width }).twoLineTitle;
    expect([at(390, 844), at(360, 800), at(375, 667), at(320, 568)]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("shrinks the figure for large type, so the words keep their room", () => {
    const layout = paidLayout({ fontScale: 1.3, height: 844, insetTop: 46, width: 390 });
    close(layout.figure.width, 267);
    expect(layout.figure.left).toBeGreaterThan(60);
  });

  it("keeps the whole drawing inside every phone, under the status bar", () => {
    for (const [width, height] of [
      [390, 844],
      [360, 800],
      [375, 667],
      [320, 568],
    ] as const) {
      const { figure } = paidLayout({ fontScale: 1, height, insetTop: 24, width });
      expect(figure.left).toBeGreaterThanOrEqual(0);
      expect(figure.left + figure.width).toBeLessThanOrEqual(width);
      expect(figure.top).toBeGreaterThanOrEqual(24);
    }
  });
});
