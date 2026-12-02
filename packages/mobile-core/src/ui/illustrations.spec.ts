import { classThumbnail, illustrations } from "./illustrations";

// Redesign (option 3, lote 1 decision): Mat uses the cobra, Reformer the
// reformer and Cadillac the plank; class types are data, so any other type
// falls back to the side stretch. Thumbnails use the heavier `_t` stroke.
describe("classThumbnail", () => {
  it("picks the figure by the type's first word", () => {
    expect(classThumbnail("Mat Pilates").source).toBe(illustrations.cobraThumb);
    expect(classThumbnail("Reformer").source).toBe(illustrations.reformerThumb);
    expect(classThumbnail("Cadillac intermedio").source).toBe(illustrations.plankThumb);
  });

  it("falls back to the side stretch for any other type", () => {
    expect(classThumbnail("Barre").source).toBe(illustrations.sideThumb);
    expect(classThumbnail("").source).toBe(illustrations.sideThumb);
  });

  it("sizes each figure inside the 48 pt disc as the kit does", () => {
    expect(classThumbnail("Mat").width).toBe(58);
    expect(classThumbnail("Reformer").width).toBe(62);
    expect(classThumbnail("Cadillac").width).toBe(38);
    expect(classThumbnail("Barre").width).toBe(46);
  });

  it("keeps each figure's own proportions", () => {
    expect(classThumbnail("Cadillac").height).toBeCloseTo(38 * (298 / 320));
    expect(classThumbnail("Mat").height).toBeCloseTo(58 * (162 / 320));
    expect(classThumbnail("Barre").height).toBeCloseTo(46 * (219 / 320));
  });
});
