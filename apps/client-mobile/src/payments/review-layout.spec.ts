import { reviewLayout } from "./review-layout";

const close = (value: number, expected: number, by = 3) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(by);

// «Tu pago está en revisión» (follow-ups 361 and 373): the approved sheets'
// measures: the title's top, the drawing [left, width] and the title's style.
describe("reviewLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 47, 34, 1, false, 88, [0, 390], "momento"],
    ["360 × 800", 360, 800, 24, 0, 1, false, 65, [0, 360], "momento"],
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
      expect(layout.whole).toBe(wide);
      // The layer covers her foot.
      expect(layout.figure.height).toBeGreaterThan(layout.figureRoom + 30 * (figure[1] / 910));
    },
  );

  it.each([
    ["390 × 844 with large type", 390, 844, 1.4, false],
    ["375 × 667", 375, 667, 1, false],
    ["320 × 568", 320, 568, 1, false],
    ["320 × 568 with large type", 320, 568, 1.3, false],
    ["1024 × 768", 1024, 768, 1, true],
    ["768 × 1024", 768, 1024, 1, true],
  ] as const)("never cuts her inside the screen at %s", (_name, width, height, fontScale, wide) => {
    const { figure, whole } = reviewLayout(
      { fontScale, height, insetBottom: 0, insetTop: 20, width },
      wide,
    );
    const scale = figure.height / 366;

    expect(scale).toBeGreaterThanOrEqual(0.45);
    if (whole) {
      close(figure.width, 650 * scale, 0.01);
    } else {
      expect(figure.left).toBeLessThanOrEqual(0.01);
      expect(figure.left + figure.width).toBeGreaterThanOrEqual(width - 0.5);
    }
  });

  it("draws her at two thirds on a 320 pt phone", () => {
    const { figure } = reviewLayout({
      fontScale: 1,
      height: 568,
      insetBottom: 0,
      insetTop: 20,
      width: 320,
    });
    close(figure.height / 366, 0.68, 0.06);
  });
});
