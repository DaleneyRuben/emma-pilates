import { endedPlanLayout } from "./ended-plan-layout";

const at = (width: number, height: number, fontScale = 1) =>
  endedPlanLayout({ fontScale, height, insetTop: 46, width });

// The approved sheets «vencido-final» (2026-12-24).
describe("Mi plan's arch once the plan ended", () => {
  it.each([
    ["a phone", at(390, 844), [204, 292, 24], "momento", false],
    ["a 320 pt phone", at(320, 568), [150, 214, 16], "momento-chico", true],
    ["large type", at(390, 844, 1.3), [190, 272, 24], "momento", true],
    ["an upright tablet", at(800, 1280), [290, 415, 166], "momento-tableta", false],
    ["a tablet on its side", at(1194, 834), [270, 386, 68], "momento-tableta", false],
  ] as const)("measures as the sheets on %s", (_, layout, [width, height, top], title, below) => {
    expect(layout).toMatchObject({ arch: { height, width }, priceBelow: below, title, top });
  });

  it("leaves «próximo» its room on a phone between two sheets", () => {
    const { arch, title } = at(360, 780);

    expect(title).toBe("momento");
    expect(328 - arch.width).toBeGreaterThanOrEqual(144);
    expect(arch.height / arch.width).toBeCloseTo(292 / 204, 1);
  });

  // Tester 5-26: «próximo» is 134 pt wide at 42 and 140 at 44, and it broke
  // before its last letter on a 360 pt phone with large type.
  it.each([
    [360, 1, 134],
    [360, 1.3, 140],
    [375, 1.3, 140],
    [390, 1.3, 140],
  ])("keeps «próximo» in one line at %i pt with type at %d", (width, fontScale, word) => {
    const { arch, gaps } = at(width, 780, fontScale);

    // Android rounds each letter up, so the word needs a little more.
    expect(width - 32 - arch.width - gaps.arch).toBeGreaterThanOrEqual(word + 3);
  });

  it("keeps the small arch at 320 pt with large type", () => {
    expect(at(320, 568, 1.3)).toMatchObject({ arch: { width: 150 }, title: "momento-chico" });
  });

  it("leaves the price beside the arch with type barely larger", () => {
    expect(at(390, 844, 1.1).priceBelow).toBe(false);
  });
});
