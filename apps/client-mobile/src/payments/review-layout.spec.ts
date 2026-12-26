import { reviewLayout } from "./review-layout";

const close = (value: number, expected: number, by = 3) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(by);

// «Tu pago está en revisión» (follow-ups 361, 373 and 380): the approved sheets'
// measures: the title's top, the drawing [left, width] and the title's style.
describe("reviewLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 47, 34, 1, false, 88, [30, 330], "momento"],
    ["360 × 800", 360, 800, 24, 0, 1, false, 65, [28, 305], "momento"],
    ["an Android tablet", 800, 1280, 24, 0, 1, true, 120, [-8, 872], "momento-tableta"],
    ["an iPad", 834, 1194, 24, 20, 1, true, 120, [-8, 910], "momento-tableta"],
    ["a lying iPad", 1194, 834, 24, 0, 1, true, 62, [208, 806], "momento-tableta"],
  ] as const)(
    "draws %s as its sheet",
    (_name, width, height, insetTop, insetBottom, fontScale, wide, top, figure, title) => {
      const layout = reviewLayout({ fontScale, height, insetBottom, insetTop, width }, wide);

      expect(layout.titleTop).toBe(top);
      expect(layout.title).toBe(title);
      close(layout.figure.left, figure[0]);
      close(layout.figure.width, figure[1]);
      if (wide) {
        // The layer covers her foot.
        expect(layout.figure.height).toBeGreaterThan(layout.figureRoom + 30 * (figure[1] / 910));
      }
    },
  );

  it.each([
    ["390 × 844 with large type", 390, 844, 1.4, false],
    ["375 × 667", 375, 667, 1, false],
    ["320 × 568", 320, 568, 1, false],
    ["320 × 568 with large type", 320, 568, 1.3, false],
    ["1024 × 768", 1024, 768, 1, true],
    ["768 × 1024", 768, 1024, 1, true],
  ] as const)("draws it whole at %s", (_name, width, height, fontScale, wide) => {
    const { figure, figureRoom } = reviewLayout(
      { fontScale, height, insetBottom: 0, insetTop: 20, width },
      wide,
    );
    const scale = figureRoom / 322;

    expect(scale).toBeGreaterThanOrEqual(0.45);
    if (wide) {
      close(figure.width, 650 * scale, 0.01);
    } else {
      // The ring: inside the screen, in its middle and clear of the layer.
      expect(figure.left).toBeGreaterThan(0);
      close(figure.left + figure.width / 2, width / 2, 0.01);
      expect(figure.top + figure.height).toBeLessThan(figureRoom);
    }
  });

  it("draws it at two thirds on a 320 pt phone", () => {
    const { figureRoom } = reviewLayout({
      fontScale: 1,
      height: 568,
      insetBottom: 0,
      insetTop: 20,
      width: 320,
    });
    close(figureRoom / 322, 0.68, 0.06);
  });
});
