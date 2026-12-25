import { reviewLayout } from "./review-layout";

const close = (value: number, expected: number, by = 1.5) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(by);

// «Tu pago está en revisión» (follow-up 361): the approved sheets' measures:
// the title's top, the circle's diameter, the mat's margin and the title's style.
describe("reviewLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 47, 34, 1, false, 88, 244, 16, "momento"],
    ["320 × 568", 320, 568, 20, 0, 1, false, 34, 168, 16, "titulo-pagina"],
    ["large type", 390, 844, 47, 34, 1.4, false, 76, 226, 16, "momento"],
    ["an Android tablet", 800, 1280, 24, 0, 1, true, 120, 460, 80, "momento-tableta"],
    ["a lying iPad", 1194, 834, 24, 0, 1, true, 62, 336, 352, "momento-tableta"],
  ] as const)(
    "draws %s as its sheet",
    (_name, width, height, insetTop, insetBottom, fontScale, wide, top, circle, margin, title) => {
      const layout = reviewLayout({ fontScale, height, insetBottom, insetTop, width }, wide);
      const scale = layout.figure.width / 1800;

      expect(layout.titleTop).toBe(top);
      expect(layout.title).toBe(title);
      close(layout.circle.size, circle);
      close(layout.circle.left, (width - circle) / 2);
      close(layout.figure.left + 16 * scale, margin);
      // The mat's foot and the circle's are one line.
      close(layout.figure.top + 893 * scale, layout.circle.size, 0.01);
    },
  );

  it.each([
    ["375 × 667", 375, 667, 1, false],
    ["320 × 568 with large type", 320, 568, 1.3, false],
    ["1024 × 768", 1024, 768, 1, true],
    ["768 × 1024", 768, 1024, 1, true],
  ] as const)("shrinks the figure whole at %s", (_name, width, height, fontScale, wide) => {
    const { circle, figure } = reviewLayout(
      { fontScale, height, insetBottom: 0, insetTop: 20, width },
      wide,
    );
    const scale = figure.width / 1800;

    expect(circle.size).toBeGreaterThanOrEqual(120);
    // Both sides of the mat are as far from the screen's edges.
    close(figure.left + 16 * scale, width - (figure.left + 1786 * scale), 0.01);
    expect(figure.left + 16 * scale).toBeGreaterThanOrEqual(15.9);
  });
});
