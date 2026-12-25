import { comingSoonCircle, planLayout } from "./plan-layout";

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1.5);

// «Elige tu plan» (follow-up 357): the approved sheets' own measures, counted
// from the top of the screen: friend [width, left, top], circle [size, left,
// top], title [left, top] and where the offer's block starts.
describe("planLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, [372, 18, 120], [216, 190, 126], [24, 112], 341, "momento"],
    ["375 × 667", 375, 667, 6, [310, 65, 84], [180, 208, 89], [24, 70], 267, "momento"],
    ["360 × 800", 360, 800, 8, [343, 17, 92], [199, 176, 97], [24, 74], 295, "momento"],
    ["320 × 568", 320, 568, 6, [256, 64, 80], [148, 182, 84], [16, 68], 230, "titulo-pagina"],
    [
      "834 × 1194",
      834,
      1194,
      18,
      [720, 114, 150],
      [418, 447, 162],
      [56, 112],
      579,
      "momento-tableta",
    ],
    [
      "800 × 1280",
      800,
      1280,
      18,
      [690, 110, 146],
      [400, 429, 157],
      [56, 112],
      557,
      "momento-tableta",
    ],
    [
      "1194 × 834",
      1194,
      834,
      18,
      [530, 30, 392],
      [307, 275, 400],
      [56, 108],
      46,
      "momento-tableta",
    ],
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

  it.each([
    [390, 844, 46, 69.4, 34, -12],
    [375, 667, 6, 56, 14, -10],
    [360, 800, 8, 56, 16, -10],
    [320, 568, 6, 47, 14, -8],
    [834, 1194, 18, 100.8, 30, -18],
    [1194, 834, 18, 145.6, 39, -26],
  ])(
    "keeps the branch clear of her head at %i × %i",
    (width, height, insetTop, size, top, right) => {
      expect(planLayout({ fontScale: 1, height, insetTop, width }).branch).toEqual({
        right,
        top,
        width: size,
      });
    },
  );

  it("takes a smaller circle beside the longer title of «Muy pronto abrimos», on a phone", () => {
    const phone = planLayout({ fontScale: 1, height: 844, insetTop: 46, width: 390 });
    const circle = comingSoonCircle(phone);
    close(circle.size, 198);
    close(circle.left, 208);
    close(circle.top, 134);

    const tablet = planLayout({ fontScale: 1, height: 1194, insetTop: 18, width: 834 });
    expect(comingSoonCircle(tablet)).toEqual(tablet.circle);
  });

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
