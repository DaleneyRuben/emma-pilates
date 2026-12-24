import { classThumbnail, illustrationAspect, illustrations } from "./illustrations";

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
    expect(classThumbnail("Barre").height).toBeCloseTo(46 * (330 / 363));
  });
});

// The package's TypeScript setup has no Node types, so the spec types the one
// file-system call it needs; Jest runs on Node and provides it.
declare const __dirname: string;
const { readFileSync } = jest.requireActual<{
  readFileSync(path: string): { readUInt32BE(offset: number): number };
}>("fs");

/** A PNG's width over its height, read from its header. */
function fileAspect(name: string): number {
  const png = readFileSync(`${__dirname}/../../assets/ill/${name}`);
  return png.readUInt32BE(16) / png.readUInt32BE(20);
}

// Item 5b (owner, 2026-12-04): the drawings are redrawn as vectors, so a file's
// size can change; each declared aspect must still be the file's own.
describe("the drawings' files", () => {
  it("match the aspect each is sized by", () => {
    expect(fileAspect("cobra.png")).toBeCloseTo(illustrationAspect.cobra, 3);
    expect(fileAspect("friend.png")).toBeCloseTo(illustrationAspect.friend, 3);
    expect(fileAspect("friends.png")).toBeCloseTo(illustrationAspect.friends, 3);
    expect(fileAspect("plank.png")).toBeCloseTo(illustrationAspect.plank, 3);
    expect(fileAspect("rama.png")).toBeCloseTo(illustrationAspect.rama, 3);
    expect(fileAspect("reformer.png")).toBeCloseTo(illustrationAspect.reformer, 3);
    expect(fileAspect("side_w.png")).toBeCloseTo(illustrationAspect.side, 3);
    expect(fileAspect("side.png")).toBeCloseTo(illustrationAspect.sideInDisc, 3);
    expect(fileAspect("side_t.png")).toBeCloseTo(363 / 330, 3);
  });
});
