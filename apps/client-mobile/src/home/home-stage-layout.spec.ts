import { homeStageLayout, type StageContent } from "./home-stage-layout";

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1);
const at = (width: number, height: number, content?: StageContent, fontScale = 1) =>
  homeStageLayout({ fontScale, foot: 0, height, top: 0, width }, width >= 700, content);

// Inicio without a Plan (follow-up 360): the approved sheet's own measures.
// Figure widths: alone, with more words and with the most.
describe("homeStageLayout", () => {
  it.each([
    ["390 × 844", 390, 844, [346, 320, 290], "titulo-pagina"],
    ["360 × 800", 360, 800, [326, 306, 280], "titulo-pagina"],
    ["375 × 667", 375, 667, [262, 240, 200], "titulo-pagina"],
    ["320 × 568", 320, 568, [206, 190, 170], "titulo-pagina"],
  ] as const)("draws %s as its sheet", (_name, width, height, figures, hello) => {
    figures.forEach((figure, words) => {
      const layout = at(width, height, { words: words as 0 | 1 | 2 });
      const drawn = layout.figure!;
      // The leaves stand 2 pt out of her room at each side.
      close(drawn.width, (figure * 350) / 346);
      close(drawn.height, drawn.width * 0.72);
      // In the middle, 4 pt to the right.
      close(drawn.left + drawn.width / 2, width / 2 + 4);
      expect(layout.hello).toBe(hello);
    });
  });

  it("shrinks the figure for large type, so the words keep their room", () => {
    const widths = ([0, 1, 2] as const).map((words) => at(390, 844, { words }, 1.3).figure!.width);
    expect(widths.map(Math.round)).toEqual([253, 253, 233]);
  });

  it.each([
    [834, 1194],
    [800, 1280],
  ])("centres a larger figure on a standing %i × %i tablet", (width, height) => {
    ([640, 600, 560] as const).forEach((figure, words) => {
      const layout = at(width, height, { words: words as 0 | 1 | 2 });
      const drawn = layout.figure!;
      close(drawn.width, (figure * 350) / 346);
      close(drawn.left + drawn.width / 2, width / 2);
      expect(layout.side).toBeUndefined();
    });
    expect(at(width, height)).toMatchObject({
      hello: "titulo-pagina",
      title: "titulo-seccion",
    });
  });

  it("stands the figure beside the words on a lying tablet", () => {
    const layout = at(1194, 834, { words: 2 });
    expect(layout.figure).toMatchObject({
      left: expect.closeTo(43, 0),
      width: expect.closeTo(536, 0),
    });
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
      const { arch, column, drawingTop, figure } = at(width, height, { guest });
      const drawing = (arch ?? figure)!;
      expect(drawing.left).toBeGreaterThanOrEqual(0);
      expect(drawing.left + drawing.width).toBeLessThan(column!.left);
      expect(column!.left + column!.width).toBeLessThanOrEqual(width - 32);
      // Over the tab bar.
      expect(174 + drawingTop + drawing.height).toBeLessThanOrEqual(height - 116);
    }
  });

  it("shrinks the figure on a shorter standing tablet", () => {
    expect(at(744, 1133).figure!.width).toBeLessThan(600);
    expect(at(744, 1133, { guest: true }).arch!.width).toBeLessThan(400);
  });

  // «Bienvenida»: the arch's width, alone and over a promotion, the
  // same when the title takes a second line (C02f8 to C02f11).
  it.each([
    [390, 844, 1, 240, 180, "titulo-pagina"],
    [360, 800, 1, 220, 170, "titulo-pagina"],
    [375, 667, 1, 190, 104, "titulo-pagina"],
    [320, 568, 1, 120, 120, "titulo-pagina"],
    [390, 844, 1.3, 170, 170, "titulo-pagina"],
    [834, 1194, 1, 420, 330, "titulo-pagina"],
    [800, 1280, 1, 440, 400, "titulo-pagina"],
    [1194, 834, 1, 370, 370, "titulo-pagina"],
  ] as const)(
    "draws the guest's arch at %i × %i, type %f",
    (width, height, fontScale, alone, promoted, title) => {
      const layout = at(width, height, { guest: true }, fontScale);
      close(layout.arch!.width, alone);
      close(layout.arch!.height, alone * 1.325);
      close(at(width, height, { guest: true, promotion: true }, fontScale).arch!.width, promoted);
      expect(layout.title).toBe(title);
      expect(layout.figure).toBeUndefined();
    },
  );

  // Follow-up 376: an iPhone SE hid half of «Reservar mi clase gratis» under the tab bar.
  it.each([
    ["an iPhone SE", 375, 667, 20, 132, 1, 144],
    ["a 320 × 568 phone", 320, 568, 20, 132, 1, 88],
    ["an iPhone SE with large type", 375, 667, 20, 132, 1.3, 115],
    // Text stops growing at 1.3 times, so the arch stops shrinking there.
    ["an iPhone SE with the largest type", 375, 667, 20, 132, 3.12, 115],
    ["an iPhone mini", 375, 812, 50, 132, 1, 212],
    ["a 360 × 740 phone with three buttons", 360, 740, 24, 162, 1, 156],
  ] as const)("shrinks the guest's arch on %s", (_name, width, height, top, foot, scale, arch) => {
    const layout = homeStageLayout({ fontScale: scale, foot, height, top, width }, false, {
      guest: true,
    });
    close(layout.arch!.width, arch);
    close(layout.arch!.height, arch * 1.325);
  });

  it.each([
    ["an iPhone 16 Pro", 402, 874, 62, 132, 240],
    ["a 390 × 844 iPhone", 390, 844, 47, 132, 240],
    ["a 360 × 800 phone with gestures", 360, 800, 24, 138, 220],
  ] as const)("keeps the board's arch on %s", (_name, width, height, top, foot, arch) => {
    const window = { fontScale: 1, foot, height, top, width };
    close(homeStageLayout(window, false, { guest: true }).arch!.width, arch);
  });

  it("keeps the board's arch on a common phone with the largest type", () => {
    const window = { fontScale: 3.12, foot: 132, height: 844, top: 47, width: 390 };
    close(homeStageLayout(window, false, { guest: true }).arch!.width, 170);
  });

  // 384 points hold two lines of the title, not one.
  it("counts the title's second line on a 384-point phone", () => {
    const arch = (width: number) =>
      homeStageLayout({ fontScale: 1, foot: 138, height: 760, top: 24, width }, false, {
        guest: true,
      }).arch!.width;
    expect(arch(384)).toBeLessThan(arch(390));
  });
});
