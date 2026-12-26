import { endedPlanLayout } from "./ended-plan-layout";

const at = (width: number, height: number, fontScale = 1) =>
  endedPlanLayout({ fontScale, height, width });

// The approved sheets «vencido-final» (2026-12-24).
describe("Mi plan's block once the plan ended", () => {
  it.each([
    ["a phone", at(390, 844), [204, 292, 24], "momento", false],
    ["a 320 pt phone", at(320, 568), [150, 214, 16], "titulo-pagina", true],
    ["large type", at(390, 844, 1.3), [190, 272, 24], "momento", true],
    ["an upright tablet", at(800, 1280), [290, 415, 166], "momento-tableta", false],
    ["a tablet on its side", at(1280, 800), [270, 386, 68], "momento-tableta", false],
  ] as const)("measures as the sheets on %s", (_, layout, [room, height, top], title, below) => {
    expect(layout).toMatchObject({ block: { height, room }, priceBelow: below, title, top });
  });

  // Follow-ups 380 and 383: the drawing stands at the right, under the block's top.
  it.each([
    [390, 844, 1, 216, 52],
    [320, 568, 1, 158, 38],
    [390, 844, 1.3, 201, 48],
    [360, 780, 1, 189, 45],
    [800, 1280, 1, 307, 74],
    [1194, 834, 1, 286, 69],
  ])("draws the ball at %i × %i, type %f", (width, height, fontScale, side, top) => {
    const { block, drawing } = at(width, height, fontScale);

    expect(drawing.height).toBe(drawing.width);
    expect(Math.abs(drawing.width - side)).toBeLessThanOrEqual(1);
    expect(Math.abs(drawing.top - top)).toBeLessThanOrEqual(1);
    // Whole inside the block.
    expect(drawing.top + drawing.height).toBeLessThan(block.height);
  });

  // «próximo» is 204 pt wide at 64, in the left one of two columns.
  it.each([
    [1366, 1024],
    [1194, 834],
    [1180, 820],
    [1133, 744],
    [1024, 768],
  ])("keeps «próximo» whole beside the ball on a lying %i × %i tablet", (width, height) => {
    const { block, drawing, gaps } = at(width, height);
    const column = (width - 216) / 2;

    expect(column - block.room - gaps.drawing).toBeGreaterThanOrEqual(207);
    expect(column - drawing.width).toBeGreaterThanOrEqual(203.5);
    expect(drawing.width).toBeGreaterThanOrEqual(200);
    expect(Math.abs(drawing.top + drawing.height / 2 - 211.5)).toBeLessThanOrEqual(1);
  });

  it("leaves «próximo» its room on a phone between two sheets", () => {
    const { block, title } = at(360, 780);

    expect(title).toBe("momento");
    expect(328 - block.room).toBeGreaterThanOrEqual(144);
    expect(block.height / block.room).toBeCloseTo(292 / 204, 1);
  });

  // Tester 5-26: «próximo» is 134 pt wide at 42 and 140 at 44, and it broke
  // before its last letter on a 360 pt phone with large type.
  it.each([
    [360, 1, 134],
    [360, 1.3, 140],
    [375, 1.3, 140],
    [390, 1.3, 140],
  ])("keeps «próximo» in one line at %i pt with type at %d", (width, fontScale, word) => {
    const { block, gaps } = at(width, 780, fontScale);

    // Android rounds each letter up, so the word needs a little more.
    expect(width - 32 - block.room - gaps.drawing).toBeGreaterThanOrEqual(word + 3);
  });

  it("keeps the small block at 320 pt with large type", () => {
    expect(at(320, 568, 1.3)).toMatchObject({ block: { room: 150 }, title: "titulo-pagina" });
  });

  it("leaves the price beside the ball with type barely larger", () => {
    expect(at(390, 844, 1.1).priceBelow).toBe(false);
  });
});
