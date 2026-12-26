import { maxTextScale, textVariants } from "@pilates/mobile-core";

import { welcomeLayout } from "./welcome-layout";

const at = (width: number, height: number, { fontScale = 1, insetTop = 46, steps = 3 } = {}) =>
  welcomeLayout({ fontScale, height, insetTop, width }, steps);

// The approved sheets 6C (2026-12-24), measured from each step's disc.
describe("the welcome's path of steps", () => {
  it("goes from side to side on a phone, 140 pt apart", () => {
    const { discs, lines, path } = at(390, 844);

    expect(discs).toEqual([
      { left: 24, size: 118, top: 47 },
      { left: 248, size: 118, top: 187 },
      { left: 24, size: 118, top: 327 },
    ]);
    expect(lines).toBe(2);
    // It comes in from the left edge and ends in the last disc.
    expect(path.startsWith("M-20 ")).toBe(true);
    expect(path.endsWith("83 386")).toBe(true);
  });

  it("writes each step beside its disc, towards it", () => {
    const { texts } = at(390, 844);

    expect(texts).toEqual([
      { align: "left", height: 134, left: 166, top: 39, width: 208 },
      { align: "right", height: 134, left: 16, top: 179, width: 208 },
      { align: "left", height: 134, left: 166, top: 319, width: 208 },
    ]);
  });

  it.each([
    ["a 320 pt phone", at(320, 568, { insetTop: 20 }), 96, 118, "titulo-pagina", 2],
    ["large type", at(390, 844, { fontScale: 1.3 }), 108, 192, "momento", 3],
    ["an upright tablet", at(800, 1280, { insetTop: 24 }), 204, 250, "momento-tableta", 2],
    ["a shorter upright tablet", at(834, 1194, { insetTop: 24 }), 204, 230, "momento-tableta", 2],
  ] as const)("measures as the sheets on %s", (_, layout, size, step, title, lines) => {
    const [first, second] = layout.discs;

    expect(first?.size).toBe(size);
    expect((second?.top ?? 0) - (first?.top ?? 0)).toBe(step);
    expect(layout).toMatchObject({ lines, title });
  });

  it("opens the two steps left when the time to cancel is unknown", () => {
    const { discs } = at(390, 844, { steps: 2 });

    expect(discs.map(({ top }) => top)).toEqual([83, 253]);
  });

  it("goes across a tablet on its side, with the words under each disc", () => {
    const { centred, discs, texts } = at(1194, 834, { insetTop: 24 });

    expect(centred).toBe(true);
    expect(discs.map(({ left, size }) => left + size / 2)).toEqual([237, 597, 957]);
    expect(discs.map(({ top }) => top)).toEqual([30, 80, 30]);
    expect(texts[0]).toMatchObject({ align: "center", left: 97, top: 232, width: 280 });
  });

  // Tester 5-23: «Empezar» touched «de tolerancia.», the last line under the lowest disc.
  it.each([1, 1.15, 1.3, 2])(
    "leaves the words their room over the button at %s type",
    (fontScale) => {
      const { height, detail, texts } = at(1194, 834, { fontScale, insetTop: 24 });
      const type = Math.min(fontScale, maxTextScale);
      const words =
        4 +
        2 * (textVariants["titulo-seccion"].lineHeight + textVariants[detail].lineHeight) * type;

      expect(height).toBeGreaterThanOrEqual((texts[1]?.top ?? 0) + words);
    },
  );

  it("takes that room from over the greeting, so that both buttons stay in sight", () => {
    const usual = at(1194, 834, { insetTop: 24 });
    const large = at(1194, 834, { fontScale: 1.3, insetTop: 24 });

    expect(usual).toMatchObject({ height: 412, top: 72 });
    expect(large.top + large.height).toBe(usual.top + usual.height);
    expect(large.top).toBeGreaterThanOrEqual(24 + 16);
  });

  it("keeps every step on the narrowest tablet on its side", () => {
    const { discs } = at(1024, 768, { insetTop: 24 });

    expect(discs[0]?.left).toBeGreaterThanOrEqual(48);
    expect((discs[2]?.left ?? 0) + 184).toBeLessThanOrEqual(1024 - 48);
  });

  it("centres two steps on a tablet on its side", () => {
    const { discs } = at(1194, 834, { insetTop: 24, steps: 2 });

    expect(discs.map(({ left, size }) => left + size / 2)).toEqual([417, 777]);
  });

  it("keeps the leaves off the title on a phone narrower than the sheet's", () => {
    const { branch } = at(360, 780);

    // «Bienvenida a Emma» ends 312 pt from the left.
    expect(360 - (branch?.right ?? 0) - (branch?.width ?? 0)).toBeGreaterThanOrEqual(312);
    expect(at(390, 844).branch).toBeUndefined();
  });

  it("draws the button 460 pt wide on a tablet, inside its margins", () => {
    expect(at(800, 1280).footer.width).toBe(460 + 32);
    expect(at(1194, 834).footer.width).toBe(460 + 32);
  });
});
