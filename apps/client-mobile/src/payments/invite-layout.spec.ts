import { inviteLayout } from "./invite-layout";

const phone = { fontScale: 1, height: 844, insetTop: 46, width: 390 };

const close = (value: number, expected: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(1);

// «Invita a una amiga» (follow-ups 356 and 373): the measures of the approved
// sheets, counted from the top of the screen: the drawing [left, top, width,
// height]. Every other phone follows from them.
describe("inviteLayout", () => {
  it.each([
    ["390 × 844", 390, 844, 46, 1, [0, 86, 396, 268], "momento"],
    ["320 × 568", 320, 568, 6, 1, [32, 33, 260, 176], "titulo-pagina"],
    ["390 × 844 with large type", 390, 844, 46, 1.5, [52, 76, 290, 196], "momento"],
    ["834 × 1194", 834, 1194, 18, 1, [105, 49, 634, 429], "momento-tableta"],
    ["1194 × 834", 1194, 834, 18, 1, [328, 0, 546, 369], "momento-tableta"],
  ] as const)(
    "draws %s as its sheet",
    (_name, width, height, insetTop, fontScale, drawn, title) => {
      const layout = inviteLayout({ fontScale, height, insetTop, width });

      close(layout.friends.left, drawn[0]);
      close(layout.friends.top, drawn[1]);
      close(layout.friends.width, drawn[2]);
      close(layout.friends.height, drawn[3]);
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
      inviteLayout({ fontScale: 1, height, insetTop, width: 1280 }).friends;

    close(at(800, 24).height, 329);
    close(at(834, 24).height, 363);
    close(at(1024, 24).height, 369);
    close(at(600, 24).height, 217);
    close(at(800, 24).left + (at(800, 24).width * 195) / 396, 640);
  });

  it("moves the friends with a taller status bar", () => {
    const taller = inviteLayout({ ...phone, insetTop: 62 });

    close(taller.friends.top - inviteLayout(phone).friends.top, 16);
  });
});
