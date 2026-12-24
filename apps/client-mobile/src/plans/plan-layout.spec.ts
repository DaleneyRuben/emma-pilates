import { planLayout } from "./plan-layout";

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1.5);

// «Elige tu plan» (follow-up 357): the approved sheets' own measures, counted
// from the top of the screen: friend [width, left, top], circle [size, left,
// top], title [left, top] and where the offer's block starts.
describe("planLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, [372, 18, 94], [480, 176, -160], [24, 112], 315, "titulo-52"],
    ["375 × 667", 375, 667, 6, [310, 65, 50], [400, 192, -150], [24, 70], 233, "titulo-46"],
    ["360 × 800", 360, 800, 8, [343, 17, 58], [443, 162, -176], [24, 74], 261, "titulo-50"],
    ["320 × 568", 320, 568, 6, [256, 64, 48], [341, 166, -132], [16, 68], 198, "titulo-40"],
    ["834 × 1194", 834, 1194, 18, [720, 114, 76], [920, 380, -370], [56, 112], 505, "titulo-92"],
    ["800 × 1280", 800, 1280, 18, [690, 110, 76], [882, 364, -352], [56, 112], 487, "titulo-92"],
    ["1194 × 834", 1194, 834, 18, [560, 30, 372], [860, 292, -250], [56, 108], 46, "titulo-80"],
  ] as const)(
    "draws %s as its sheet",
    (_name, width, height, insetTop, friend, circle, title, content, variant) => {
      const layout = planLayout({ fontScale: 1, height, insetTop, width });

      close(layout.friend.width, friend[0]);
      close(layout.friend.left, friend[1]);
      close(layout.friend.top, friend[2]);
      close(layout.circle.size, circle[0]);
      close(layout.circle.left, circle[1]);
      close(layout.circle.top, circle[2]);
      expect([layout.titleLeft, layout.titleTop]).toEqual(title);
      close(layout.contentTop, content);
      expect(layout.titles.plans).toBe(variant);
    },
  );

  it("moves everything down with a taller status bar", () => {
    const window = { fontScale: 1, height: 932, width: 430 };
    const low = planLayout({ ...window, insetTop: 46 });
    const tall = planLayout({ ...window, insetTop: 59 });

    expect(tall.friend.top - low.friend.top).toBe(13);
    expect(tall.circle.top - low.circle.top).toBeCloseTo(13);
    expect(tall.titleTop - low.titleTop).toBe(13);
    expect(tall.contentTop - low.contentTop).toBeCloseTo(13);
  });

  it("keeps the panel for a tablet held sideways, and the arrow's place for narrow phones", () => {
    const at = (width: number, height: number) =>
      planLayout({ fontScale: 1, height, insetTop: 18, width });

    expect(at(1194, 834).panelLeft).toBe(590);
    expect(at(834, 1194).panelLeft).toBeUndefined();
    expect(at(390, 844)).toMatchObject({ compact: false, margin: 24, narrow: false });
    expect(at(360, 800)).toMatchObject({ compact: true, margin: 24, narrow: false });
    expect(at(320, 568)).toMatchObject({ compact: true, margin: 16, narrow: true });
  });

  it("stacks a Plan's lines from 1.2 times the type size", () => {
    const at = (fontScale: number) =>
      planLayout({ fontScale, height: 844, insetTop: 46, width: 390 }).largeType;

    expect(at(1.2)).toBe(false);
    expect(at(1.3)).toBe(true);
  });
});
