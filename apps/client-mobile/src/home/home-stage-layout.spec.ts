import { homeStageLayout, type StageContent } from "./home-stage-layout";

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1);
const at = (
  width: number,
  height: number,
  insetTop: number,
  content?: StageContent,
  fontScale = 1,
) => homeStageLayout({ fontScale, height, insetTop, width }, width >= 700, content);

// Inicio without a Plan (follow-up 360): the approved sheet's own measures.
// Figure widths: alone, with more words and with the most.
describe("homeStageLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, [346, 320, 290], "titulo-40", { right: -20, top: 108, width: 112 }],
    ["360 × 800", 360, 800, 8, [326, 306, 280], "titulo-40", { right: -24, top: 70, width: 112 }],
    ["375 × 667", 375, 667, 4, [262, 240, 200], "titulo-36", { right: -16, top: 66, width: 89.6 }],
    [
      "320 × 568",
      320,
      568,
      4,
      [206, 190, 170],
      "titulo-pagina",
      { right: -16, top: 66, width: 78.4 },
    ],
  ] as const)("draws %s as its sheet", (_name, width, height, insetTop, figures, hello, branch) => {
    figures.forEach((figure, words) => {
      const layout = at(width, height, insetTop, { words: words as 0 | 1 | 2 });
      expect(layout.figure!.width).toBe(figure);
      close(layout.figure!.height, (figure * 850) / 1220);
      // In the middle, 4 pt to the right.
      close(layout.figure!.left + figure / 2, width / 2 + 4);
      expect(layout.hello).toBe(hello);
      expect(layout.branch).toEqual(branch);
    });
  });

  it("puts the circle behind her, just over the feet of the reformer", () => {
    const { circle, figure } = at(390, 844, 46);
    close(circle!.size, 221.4);
    close(circle!.left + circle!.size / 2, figure!.left + 158);
    close(circle!.top + circle!.size, figure!.height - 8);
  });

  it("lowers the branch under a notice, so the notice does not cover it", () => {
    expect(at(390, 844, 46, { notice: true, words: 2 }).branch).toEqual({
      right: -16,
      top: 240,
      width: 89.6,
    });
  });

  it("shrinks the figure for large type, so the words keep their room", () => {
    const widths = ([0, 1, 2] as const).map(
      (words) => at(390, 844, 46, { words }, 1.3).figure!.width,
    );
    expect(widths).toEqual([250, 250, 230]);
  });

  it.each([
    [834, 1194],
    [800, 1280],
  ])("centres a larger figure on a standing %i × %i tablet", (width, height) => {
    ([640, 600, 560] as const).forEach((figure, words) => {
      const layout = at(width, height, 24, { words: words as 0 | 1 | 2 });
      expect(layout.figure!.width).toBe(figure);
      close(layout.figure!.left + figure / 2, width / 2);
      expect(layout.side).toBeUndefined();
    });
    expect(at(width, height, 24)).toMatchObject({
      branch: { right: -26, top: 104, width: 145.6 },
      hello: "titulo-60",
      title: "titulo-seccion",
    });
  });

  it("stands the figure beside the words on a lying tablet", () => {
    const layout = at(1194, 834, 24, { words: 2 });
    expect(layout.figure).toMatchObject({ left: 46, width: 530 });
    expect(layout.column).toEqual({ left: 610, width: 460 });
    // The column's middle: halfway between 150 and 730.
    close(174 + layout.side!.minHeight / 2, 440);
  });

  it.each([
    [1024, 768],
    [1133, 744],
    [1280, 800],
    [1366, 1024],
  ])("keeps the figure and the words apart and inside a %i × %i tablet", (width, height) => {
    for (const guest of [false, true]) {
      const { arch, column, drawingTop, figure } = at(width, height, 24, { guest });
      const drawing = (arch ?? figure)!;
      expect(drawing.left).toBeGreaterThanOrEqual(0);
      expect(drawing.left + drawing.width).toBeLessThan(column!.left);
      expect(column!.left + column!.width).toBeLessThanOrEqual(width - 32);
      // Over the tab bar.
      expect(174 + drawingTop + drawing.height).toBeLessThanOrEqual(height - 116);
    }
  });

  it("shrinks the figure on a shorter standing tablet", () => {
    expect(at(744, 1133, 24).figure!.width).toBeLessThan(560);
    expect(at(744, 1133, 24, { guest: true }).arch!.width).toBeLessThan(400);
  });

  // «Bienvenida»: the arch's width, alone and over a promotion.
  it.each([
    [390, 844, 1, 240, 180, "titulo-32"],
    [360, 800, 1, 220, 170, "titulo-30"],
    [375, 667, 1, 190, 104, "titulo-30"],
    [320, 568, 1, 120, 120, "titulo-26"],
    [390, 844, 1.3, 170, 170, "titulo-32"],
    [834, 1194, 1, 420, 330, "titulo-52"],
    [800, 1280, 1, 440, 400, "titulo-52"],
    [1194, 834, 1, 370, 370, "titulo-46"],
  ] as const)(
    "draws the guest's arch at %i × %i, type %f",
    (width, height, fontScale, alone, promoted, title) => {
      const layout = at(width, height, 24, { guest: true }, fontScale);
      close(layout.arch!.width, alone);
      close(layout.arch!.height, alone * 1.325);
      close(
        at(width, height, 24, { guest: true, promotion: true }, fontScale).arch!.width,
        promoted,
      );
      expect(layout.title).toBe(title);
      expect(layout.figure).toBeUndefined();
    },
  );
});
