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
      const drawn = layout.figure;
      // The leaves stand 2 pt out of her room at each side.
      close(drawn.width, (figure * 350) / 346);
      close(drawn.height, drawn.width * 0.72);
      // In the middle, 4 pt to the right.
      close(drawn.left + drawn.width / 2, width / 2 + 4);
      expect(layout.hello).toBe(hello);
    });
  });

  it("shrinks the figure for large type, so the words keep their room", () => {
    const widths = ([0, 1, 2] as const).map((words) => at(390, 844, { words }, 1.3).figure.width);
    expect(widths.map(Math.round)).toEqual([253, 253, 233]);
  });

  it.each([
    [834, 1194],
    [800, 1280],
  ])("centres a larger figure on a standing %i × %i tablet", (width, height) => {
    ([640, 600, 560] as const).forEach((figure, words) => {
      const layout = at(width, height, { words: words as 0 | 1 | 2 });
      const drawn = layout.figure;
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
      const { column, drawingTop, figure: drawing } = at(width, height, { guest });
      expect(drawing.left).toBeGreaterThanOrEqual(0);
      expect(drawing.left + drawing.width).toBeLessThan(column!.left);
      expect(column!.left + column!.width).toBeLessThanOrEqual(width - 32);
      // Over the tab bar.
      expect(174 + drawingTop + drawing.height).toBeLessThanOrEqual(height - 116);
    }
  });

  it("shrinks the figure on a shorter standing tablet", () => {
    expect(at(744, 1133).figure.width).toBeLessThan(600);
    expect(at(744, 1133, { guest: true }).drawingHeight).toBeLessThan(456);
  });

  // Follow-up 383: the mat's room on a tablet, alone and over a promotion, and its middle.
  it.each([
    [834, 1194, 456, 358, 417],
    [800, 1280, 478, 435, 400],
    [1194, 834, 430, 430, 311],
  ] as const)(
    "draws the guest's mat on a %i × %i tablet",
    (width, height, alone, promoted, middle) => {
      const layout = at(width, height, { guest: true });
      const { figure } = layout;
      close(layout.drawingHeight, alone);
      close(figure.width, (alone * 296) / 250);
      close(figure.left + figure.width / 2, middle);
      expect(figure.left).toBeGreaterThanOrEqual(32);
      expect(figure.top + figure.height).toBeLessThan(layout.drawingHeight);
      close(at(width, height, { guest: true, promotion: true }).drawingHeight, promoted);
      expect(layout.title).toBe("titulo-pagina");
    },
  );

  it("centres the mat on the words' middle on a lying tablet", () => {
    const { drawingHeight, drawingTop } = at(1194, 834, { guest: true });
    close(174 + drawingTop + drawingHeight / 2, 440);
  });

  // Follow-up 380: on a phone the gifted mat stands in a room 250 pt high at 390
  // wide, lower where the screen or the type asks for it (C02f7 to C02f11).
  it.each([
    [390, 844, 1, 250, 238.5],
    [360, 800, 1, 230.8, 225.3],
    [375, 667, 1, 240.4, 137.8],
    [320, 568, 1, 159, 159],
    [390, 844, 1.3, 225.3, 225.3],
  ] as const)(
    "draws the guest's mat at %i × %i, type %f",
    (width, height, fontScale, alone, promoted) => {
      const layout = at(width, height, { guest: true }, fontScale);
      const figure = layout.figure;
      close(layout.drawingHeight, alone);
      close(figure.width, (alone * 296) / 250);
      close(figure.left + figure.width / 2, width / 2);
      expect(figure.left).toBeGreaterThanOrEqual(16);
      expect(figure.top + figure.height).toBeLessThan(layout.drawingHeight);
      expect(layout).toMatchObject({ guest: true, title: "titulo-pagina" });
      close(at(width, height, { guest: true, promotion: true }, fontScale).drawingHeight, promoted);
    },
  );

  // Follow-up 376: an iPhone SE hid half of «Reservar mi clase gratis» under the tab bar.
  it.each([
    ["an iPhone SE", 375, 667, 20, 132, 1, 190.8],
    ["a 320 × 568 phone", 320, 568, 20, 132, 1, 116.6],
    ["an iPhone SE with large type", 375, 667, 20, 132, 1.3, 152.4],
    // Text stops growing at 1.3 times, so the drawing stops shrinking there.
    ["an iPhone SE with the largest type", 375, 667, 20, 132, 3.12, 152.4],
    ["a 360 × 740 phone with three buttons", 360, 740, 24, 162, 1, 208],
  ] as const)("shrinks the guest's mat on %s", (_name, width, height, top, foot, scale, room) => {
    const window = { fontScale: scale, foot, height, top, width };
    close(homeStageLayout(window, false, { guest: true }).drawingHeight, room);
  });

  it.each([
    ["an iPhone 16 Pro", 402, 874, 62, 132, 1, 257.7],
    ["a 390 × 844 iPhone", 390, 844, 47, 132, 1, 250],
    ["an iPhone mini", 375, 812, 50, 132, 1, 240.4],
    ["a 360 × 800 phone with gestures", 360, 800, 24, 138, 1, 230.8],
    ["a common phone with the largest type", 390, 844, 47, 132, 3.12, 225.3],
  ] as const)("keeps the board's room on %s", (_name, width, height, top, foot, scale, room) => {
    const window = { fontScale: scale, foot, height, top, width };
    close(homeStageLayout(window, false, { guest: true }).drawingHeight, room);
  });

  // 384 points hold two lines of the title, not one.
  it("counts the title's second line on a 384-point phone", () => {
    const room = (width: number) =>
      homeStageLayout({ fontScale: 1, foot: 138, height: 740, top: 24, width }, false, {
        guest: true,
      }).drawingHeight;
    expect(room(384)).toBeLessThan(room(390) - 15);
  });
});
