import { inviteLayout } from "./invite-layout";

const phone = { fontScale: 1, height: 844, insetTop: 46, width: 390 };

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1);

// «Invita a una amiga» (follow-ups 356 and 381 to 383): the measures of the approved
// sheets, counted from the top of the screen: the drawing [left, top, width,
// height]. Every other phone follows from them.
describe("inviteLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, 1, [39, 90, 312, 224], "momento"],
    ["320 × 568", 320, 568, 6, 1, [48, 36, 224, 160], "titulo-pagina"],
    ["390 × 844 with large type", 390, 844, 46, 1.5, [70, 79, 249, 179], "momento"],
    ["834 × 1194", 834, 1194, 18, 1, [145, 56, 544, 390], "momento-tableta"],
    ["1194 × 834", 1194, 834, 18, 1, [379, 29, 436, 313], "momento-tableta"],
  ] as const)(
    "draws %s as its sheet",
    (_name, width, height, insetTop, fontScale, drawn, title) => {
      const layout = inviteLayout({ fontScale, height, insetTop, width });

      close(layout.figure.left, drawn[0]);
      close(layout.figure.top, drawn[1]);
      close(layout.figure.width, drawn[2]);
      close(layout.figure.height, drawn[3]);
      expect(layout.title).toBe(title);
    },
  );

  it("gives each size its margins and its title's lines", () => {
    const at = (width: number, height: number, fontScale = 1) =>
      inviteLayout({ fontScale, height, insetTop: 6, width });

    expect(inviteLayout(phone).backTop).toBe(62);
    expect(at(390, 844)).toMatchObject({ column: undefined, margin: 24, narrow: false });
    expect(at(320, 568)).toMatchObject({ margin: 16, narrow: true });
    expect(at(375, 667)).toMatchObject({ margin: 24, narrow: false, title: "momento" });
    expect(at(390, 844, 1.5).largeType).toBe(true);
    expect(at(834, 1194)).toMatchObject({ column: 460, oneLineTitle: false });
    expect(at(1194, 834)).toMatchObject({ column: 460, oneLineTitle: true });
  });

  // Follow-up 374: an Android tablet is lower than the sheet, and «Tus invitadas»
  // went under the tab bar.
  it("takes from the drawing what a lying tablet lacks in height", () => {
    const at = (height: number, insetTop: number) =>
      inviteLayout({ fontScale: 1, height, insetTop, width: 1280 }).figure;

    close(at(800, 24).height, 270);
    close(at(834, 24).height, 306);
    close(at(1024, 24).height, 313);
    close(at(600, 24).height, 184);
    close(at(800, 24).left + at(800, 24).width / 2, 640);
    // Whole under a status bar 24 pt high.
    for (const height of [600, 744, 800, 834]) expect(at(height, 24).top).toBeGreaterThan(24);
  });

  it("moves the drawing with a taller status bar", () => {
    const taller = inviteLayout({ ...phone, insetTop: 62 });

    close(taller.figure.top - inviteLayout(phone).figure.top, 16);
  });

  it.each([
    [390, 844, 1],
    [375, 667, 1],
    [360, 800, 1],
    [320, 568, 1],
    [390, 844, 1.5],
  ])("keeps the gift box off the edges and over the title at %i × %i, type %f", (...at) => {
    const [width, height, fontScale] = at;
    const { figure, figureFoot } = inviteLayout({ fontScale, height, insetTop: 20, width });

    close(figure.left + figure.width / 2, width / 2);
    expect(figure.left).toBeGreaterThanOrEqual(16);
    expect(figure.top + figure.height).toBeLessThanOrEqual(figureFoot);
  });

  // 16Tv: from the title to the foot of «Tus invitadas» there are 340 pt, and the bar
  // starts 90 over the screen's foot.
  it.each([
    [1194, 834, 24],
    [1280, 800, 24],
    [1133, 744, 24],
    [1024, 768, 24],
  ])("leaves «Tus invitadas» over the bar on a lying %i × %i tablet", (width, height, insetTop) => {
    const { figureFoot, gaps } = inviteLayout({ fontScale: 1, height, insetTop, width });

    expect(figureFoot + gaps.title + 340 + 16).toBeLessThanOrEqual(height - 90);
  });

  // Under the drawing's foot there are 450 pt, 480 with «Podrás cambiarlo de nuevo el …».
  it("shrinks the drawing only on a low upright tablet", () => {
    const at = (width: number, height: number) =>
      inviteLayout({ fontScale: 1, height, insetTop: 24, width });

    expect(at(768, 1024).figureFoot + 480 + 16).toBeLessThanOrEqual(1024 - 90);
    expect(at(768, 1024).figure.width).toBeGreaterThan(400);
    close(at(820, 1180).figure.width, 544);
  });

  // Follow-up 382: 338 pt down on the board, so that «Tus invitadas» stands over the bar.
  it("starts the title's block close under the gift box on a regular phone", () => {
    const { figureFoot, gaps } = inviteLayout(phone);

    close(figureFoot + gaps.title, 338);
  });
});
