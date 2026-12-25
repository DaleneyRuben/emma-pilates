import { paidDots, paidLayout } from "./paid-layout";

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1.5);

// «¡Pago confirmado!» (follow-up 360): the approved sheet's own measures,
// counted from the top of the screen: figure [width, left, top], circle [size,
// left, top] and the title's style.
describe("paidLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, [322, 36, 66], [250, 60, 108], "momento"],
    ["360 × 800", 360, 800, 8, [290, 37, 33], [225, 58, 71], "momento"],
    ["375 × 667", 375, 667, 6, [250, 64, 27], [194, 83, 60], "momento"],
    ["320 × 568", 320, 568, 6, [188, 67, 25], [146, 81, 49], "titulo-pagina"],
  ] as const)("draws %s as its sheet", (_name, width, height, insetTop, figure, circle, title) => {
    const layout = paidLayout({ fontScale: 1, height, insetTop, width });

    close(layout.figure.width, figure[0]);
    close(layout.figure.left, figure[1]);
    close(layout.figure.top, figure[2]);
    close(layout.circle.size, circle[0]);
    close(layout.circle.left, circle[1]);
    close(layout.circle.top, circle[2]);
    expect(layout.title).toBe(title);
  });

  it.each([
    ["834 × 1194", 834, 1194, [590, 125, 91], [458, 170, 168], "momento-tableta"],
    ["800 × 1280", 800, 1280, [590, 108, 111], [458, 153, 188], "momento-tableta"],
    ["1194 × 834", 1194, 834, [520, 58, 163], [404, 97, 231], "momento-tableta"],
  ] as const)("draws the %s tablet as its sheet", (_name, width, height, figure, circle, title) => {
    const layout = paidLayout({ fontScale: 1, height, insetTop: 24, width }, true);

    close(layout.figure.width, figure[0]);
    close(layout.figure.left, figure[1]);
    close(layout.figure.top, figure[2]);
    close(layout.circle.size, circle[0]);
    close(layout.circle.left, circle[1]);
    close(layout.circle.top, circle[2]);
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
    expect(layout.figure.width).toBe(230);
    expect(layout.figure.left).toBeGreaterThan(70);
  });

  it("places nine dots around the figure, inside the screen", () => {
    for (const [width, height] of [
      [390, 844],
      [360, 800],
      [375, 667],
      [320, 568],
    ] as const) {
      const dots = paidDots(paidLayout({ fontScale: 1, height, insetTop: 24, width }));
      expect(dots).toHaveLength(9);
      for (const dot of dots) {
        expect(dot.left).toBeGreaterThanOrEqual(0);
        expect(dot.left + dot.size).toBeLessThanOrEqual(width);
        expect(dot.top).toBeGreaterThanOrEqual(24);
      }
    }
  });
});
