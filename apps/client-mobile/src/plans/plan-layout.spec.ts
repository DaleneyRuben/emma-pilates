import { planLayout } from "./plan-layout";

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1.5);

// «Elige tu plan» (follow-ups 357, 380 and 383): the approved sheets' own measures,
// counted from the top of the screen: drawing [left, top, width], title [left,
// top] and where the offer's sheet starts.
describe("planLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, [130, 104, 252], [24, 112], 318, "momento"],
    ["375 × 667", 375, 667, 6, [158, 71, 210], [24, 70], 248, "momento"],
    ["360 × 800", 360, 800, 8, [120, 77, 233], [24, 74], 274, "momento"],
    ["320 × 568", 320, 568, 6, [141, 69, 173], [16, 68], 214, "titulo-pagina"],
    ["834 × 1194", 834, 1194, 18, [331, 119, 488], [56, 112], 534, "momento-tableta"],
    ["800 × 1280", 800, 1280, 18, [318, 116, 468], [56, 112], 514, "momento-tableta"],
    ["1194 × 834", 1194, 834, 18, [62, 361, 466], [56, 108], 46, "momento-tableta"],
  ] as const)(
    "draws %s as its sheet",
    (_name, width, height, insetTop, figure, title, content, variant) => {
      const layout = planLayout({ fontScale: 1, height, insetTop, width });

      const drawn = layout.figures.plans;
      close(drawn.left, figure[0]);
      close(drawn.top, figure[1]);
      close(drawn.width, figure[2]);
      expect([layout.titleLeft, layout.titleTop]).toEqual(title);
      close(layout.contentTop, content);
      expect(layout.titles.plans).toBe(variant);
      // The Reformer stands whole, over the offer's sheet or beside the panel.
      expect(drawn.top + drawn.height).toBeLessThanOrEqual(
        layout.panelLeft === undefined ? layout.contentTop : height - 95,
      );
      expect(drawn.left + drawn.width).toBeLessThan(layout.panelLeft ?? width);
      close(layout.contentTop + layout.sheetHeight, height);
    },
  );

  it("moves everything down with a taller status bar", () => {
    const window = { fontScale: 1, height: 932, width: 430 };
    const low = planLayout({ ...window, insetTop: 46 });
    const tall = planLayout({ ...window, insetTop: 59 });

    expect(tall.figures.plans.top - low.figures.plans.top).toBeCloseTo(13);
    expect(tall.titleTop - low.titleTop).toBe(13);
    expect(tall.contentTop - low.contentTop).toBeCloseTo(13);
  });

  // With larger type «tu plan» met the machine's bar on a 360 pt phone.
  it.each([
    [360, 800, 1.1, 121],
    [375, 812, 1.3, 121],
    [390, 844, 1.3, 121],
    [375, 667, 1.3, 121],
    [320, 568, 1.3, 94],
  ])("keeps «tu plan» off the machine at %i × %i, type %f", (width, height, fontScale, line) => {
    const layout = planLayout({ fontScale, height, insetTop: 20, width });
    const { left, width: drawn } = layout.figures.plans;
    const bar = left + (drawn * 32) / 252;

    expect(bar).toBeGreaterThanOrEqual(layout.titleLeft + line * 1.1 + 3.9);
  });

  // C08m, C08z4: «Emma Pilates» is 181 pt wide, and grows to 1.1 times with the type.
  it.each([
    [390, 844, 1, 169.6],
    [320, 568, 1, 109.5],
    [360, 800, 1, 140.5],
    [320, 568, 1.3, 92],
  ])(
    "stands the Reformer whole beside «Muy pronto» at %i × %i, type %f",
    (width, height, fontScale, figureWidth) => {
      const layout = planLayout({ fontScale, height, insetTop: 20, width });
      const { comingSoon, plans } = layout.figures;
      const words = layout.titleLeft + 181 * Math.min(fontScale, 1.1);

      close(comingSoon.width, figureWidth);
      expect(comingSoon.left).toBeGreaterThanOrEqual(words + 9);
      expect(comingSoon.left + comingSoon.width).toBeLessThan(width);
      // The same floor as on the Plans.
      close(comingSoon.top + comingSoon.height, plans.top + plans.height);
    },
  );

  // 08Tm: there the title is 340 pt wide and starts at 56.
  it.each([
    [834, 1194, 1],
    [800, 1280, 1],
    [744, 1133, 1],
    [834, 1194, 1.3],
  ])("stands it whole beside «Muy pronto» on a %i × %i tablet, type %f", (width, height, scale) => {
    const { comingSoon, plans } = planLayout({
      fontScale: scale,
      height,
      insetTop: 18,
      width,
    }).figures;

    if (width >= 800) {
      expect(comingSoon.left).toBeGreaterThanOrEqual(56 + 340 * Math.min(scale, 1.1) + 9);
    }
    expect(comingSoon.left + comingSoon.width).toBeLessThan(width);
    close(comingSoon.top + comingSoon.height, plans.top + plans.height);
  });

  it.each([
    [1280, 800],
    [1133, 744],
    [1024, 768],
  ])("keeps it under the title's words on a lying %i × %i tablet", (width, height) => {
    const { figures, panelLeft, titleTop } = planLayout({
      fontScale: 1,
      height,
      insetTop: 18,
      width,
    });

    expect(figures.plans.top).toBeGreaterThan(titleTop + 2 * 64);
    expect(figures.comingSoon.top).toBeGreaterThan(titleTop + 4 * 44);
    expect(figures.plans.left).toBeGreaterThanOrEqual(32);
    expect(figures.plans.left + figures.plans.width).toBeLessThan(panelLeft! - 32);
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
