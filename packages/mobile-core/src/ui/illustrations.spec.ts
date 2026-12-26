import {
  classFigureWhite,
  classThumbnail,
  illustrationAspect,
  illustrations,
} from "./illustrations";

const generalClasses = [
  illustrations.classGeneral1,
  illustrations.classGeneral2,
  illustrations.classGeneral3,
  illustrations.classGeneral4,
  illustrations.classGeneral5,
];

// Owner, 2026-12-24 (follow-up 359): five classes have a drawing of their own,
// found by name; any other takes one of five general ones, always the same.
describe("classThumbnail", () => {
  it.each([
    ["Mat Pilates", illustrations.classMat],
    ["Clase de mat", illustrations.classMat],
    ["Reformer Pilates", illustrations.classReformer],
    ["REFORMER avanzado", illustrations.classReformer],
    ["Barre", illustrations.classBarre],
    ["Prenatal", illustrations.classPrenatal],
    ["Mat Prenatal", illustrations.classPrenatal],
    ["60+", illustrations.classSenior],
    ["Pilates 60+", illustrations.classSenior],
    ["Reformer (60+)", illustrations.classSenior],
  ])("knows «%s» by its name", (name, drawing) => {
    expect(classThumbnail(name)).toBe(drawing);
  });

  it.each([
    "Matinal",
    "Matías",
    "Formato libre",
    "Matrona",
    "Barrel",
    "Clase de 60 min",
    "160+",
    "Cadillac",
  ])("does not take «%s» for one of the five", (name) => {
    expect(generalClasses).toContain(classThumbnail(name));
  });

  // The sum of the name's character codes, over five: the same on every phone.
  it.each([
    ["Yoga", illustrations.classGeneral3],
    ["Stretching", illustrations.classGeneral4],
    ["Torre", illustrations.classGeneral2],
  ])("always gives «%s» the same general drawing", (name, drawing) => {
    expect(classThumbnail(name)).toBe(drawing);
    expect(classThumbnail(` ${name.toUpperCase()} `)).toBe(drawing);
  });

  it("uses the five general drawings", () => {
    const names = ["a", "b", "c", "d", "e"];
    expect(new Set(names.map(classThumbnail)).size).toBe(5);
    expect(classThumbnail("")).toBe(illustrations.classGeneral1);
    // «a» is 97: 97 % 5 = 2, the third.
    expect(classThumbnail("a")).toBe(illustrations.classGeneral3);
  });
});

// The white drawings of the main cards: Mat and Reformer have one.
describe("classFigureWhite", () => {
  it("knows Mat and Reformer, and draws the side stretch for any other", () => {
    expect(classFigureWhite("Mat Pilates")).toBe(illustrations.cobraWhite);
    expect(classFigureWhite("Reformer Pilates")).toBe(illustrations.reformerWhite);
    for (const name of ["Barre", "Prenatal", "60+", "Matinal", "Cadillac"]) {
      expect(classFigureWhite(name)).toBe(illustrations.sideWhite);
    }
  });
});

// The package's TypeScript setup has no Node types, so the spec types the one
// file-system call it needs; Jest runs on Node and provides it.
declare const __dirname: string;
const { readFileSync } = jest.requireActual<{
  readFileSync(path: string): { readUInt32BE(offset: number): number };
}>("fs");

function fileWidth(name: string): number {
  return readFileSync(`${__dirname}/../../assets/ill/${name}`).readUInt32BE(16);
}

/** A PNG's width over its height, read from its header. */
function fileAspect(name: string): number {
  const png = readFileSync(`${__dirname}/../../assets/ill/${name}`);
  return png.readUInt32BE(16) / png.readUInt32BE(20);
}

// Item 5b (owner, 2026-12-04): the drawings are redrawn as vectors, so a file's
// size can change; each declared aspect must still be the file's own.
describe("the drawings' files", () => {
  it("match the aspect each is sized by", () => {
    expect(fileAspect("cobra_w.png")).toBeCloseTo(illustrationAspect.cobra, 3);
    expect(fileAspect("elige-tu-plan.png")).toBeCloseTo(illustrationAspect.choosePlan, 3);
    expect(fileAspect("inicio.png")).toBeCloseTo(illustrationAspect.home, 3);
    expect(fileAspect("invita-a-una-amiga.png")).toBeCloseTo(illustrationAspect.inviteFriend, 3);
    expect(fileAspect("pago-confirmado.png")).toBeCloseTo(illustrationAspect.paymentConfirmed, 3);
    expect(fileAspect("plank.png")).toBeCloseTo(illustrationAspect.plank, 3);
    expect(fileAspect("rama.png")).toBeCloseTo(illustrationAspect.rama, 3);
    expect(fileAspect("side_w.png")).toBeCloseTo(illustrationAspect.side, 3);
    expect(fileAspect("elige-tu-plan-reformer.png")).toBeCloseTo(illustrationAspect.reformer, 3);
    expect(fileAspect("clase-de-invitada-colchoneta.png")).toBeCloseTo(
      illustrationAspect.giftedMat,
      3,
    );
    expect(fileAspect("invita-a-una-amiga-regalo.png")).toBeCloseTo(illustrationAspect.giftBox, 3);
    expect(fileAspect("plan-vencido-pelota.png")).toBeCloseTo(illustrationAspect.ballAndMat, 3);
    expect(fileAspect("pago-en-revision-aro.png")).toBeCloseTo(illustrationAspect.ringClock, 3);
    for (const empty of ["vacia-general.png", "vacia-historial.png", "vacia-pelota.png"]) {
      expect(fileAspect(empty)).toBeCloseTo(illustrationAspect.empty, 3);
    }
  });

  // Follow-up 373: one sharp file besides the plain one keeps the app light. A
  // drawing wide enough for a tablet is sharp on a phone at twice its size.
  it.each([
    ["inicio", 2],
    ["elige-tu-plan", 2],
    ["invita-a-una-amiga", 2],
    ["clase-de-invitada", 2],
    ["pago-confirmado", 2],
    ["pago-en-revision-tableta", 2],
    ["plan-vencido", 3],
    ["elige-tu-plan-reformer", 2],
    ["clase-de-invitada-colchoneta", 2],
    ["plan-vencido-pelota", 2],
    ["pago-en-revision-aro", 2],
    ["invita-a-una-amiga-regalo", 2],
    ["vacia-pelota", 3],
    ["vacia-general", 3],
    ["vacia-historial", 3],
    ["clase-mat", 2],
    ["clase-mat", 3],
  ])("has %s at %i times its size", (name, scale) => {
    expect(fileWidth(`${name}@${scale}x.png`)).toBe(fileWidth(`${name}.png`) * scale);
  });
});
