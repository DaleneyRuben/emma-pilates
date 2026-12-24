import classSenior from "../../assets/ill/class-60.png";
import classBarre from "../../assets/ill/class-barre.png";
import classGeneral1 from "../../assets/ill/class-general-1.png";
import classGeneral2 from "../../assets/ill/class-general-2.png";
import classGeneral3 from "../../assets/ill/class-general-3.png";
import classGeneral4 from "../../assets/ill/class-general-4.png";
import classGeneral5 from "../../assets/ill/class-general-5.png";
import classMat from "../../assets/ill/class-mat.png";
import classPrenatal from "../../assets/ill/class-prenatal.png";
import classReformer from "../../assets/ill/class-reformer.png";
import cobra from "../../assets/ill/cobra.png";
import cobraWhite from "../../assets/ill/cobra_w.png";
import friend from "../../assets/ill/friend.png";
import friendWhole from "../../assets/ill/friend-whole.png";
import friends from "../../assets/ill/friends.png";
import hojas from "../../assets/ill/hojas.png";
import leg from "../../assets/ill/leg.png";
import plank from "../../assets/ill/plank.png";
import plankWhite from "../../assets/ill/plank_w.png";
import rama from "../../assets/ill/rama.png";
import reformer from "../../assets/ill/reformer.png";
import reformerWhite from "../../assets/ill/reformer_w.png";
import side from "../../assets/ill/side.png";
import sideWhite from "../../assets/ill/side_w.png";
import stretch from "../../assets/ill/stretch.png";
import welcome from "../../assets/ill/welcome.png";

/**
 * The designer's pilates drawings (redesign, option 3), copied from
 * `design/system/ill/`.
 */
export const illustrations = {
  /** A class's drawing in colour, 192 × 192, filling its 48 pt disc (follow-up 359). */
  classBarre,
  classGeneral1,
  classGeneral2,
  classGeneral3,
  classGeneral4,
  classGeneral5,
  classMat,
  classPrenatal,
  classReformer,
  classSenior,
  cobra,
  /** The `_w` drawings are white lines, for the rosa profundo main card. */
  cobraWhite,
  /** The friend on the left of `friends`, alone, for «Elige tu plan». */
  friend,
  /** The same friend with her whole mat, for «Tu pago está en revisión». */
  friendWhole,
  /** Two friends facing each other in the cobra, for «Invita a una amiga». */
  friends,
  hojas,
  /** Her leg up on the reformer, for «¡Pago confirmado!». */
  leg,
  plank,
  plankWhite,
  rama,
  reformer,
  reformerWhite,
  side,
  sideWhite,
  /** The stretch over the reformer in colour, for Inicio without a Plan. */
  stretch,
  /** Her close up, for the guest's arch in Inicio. */
  welcome,
} as const;

/** Each file's width over its height, to size it from one side. */
export const illustrationAspect = {
  cobra: 900 / 455,
  friend: 1480 / 910,
  friendWhole: 1800 / 910,
  friends: 2960 / 910,
  leg: 1221 / 1154,
  plank: 640 / 597,
  rama: 360 / 642,
  reformer: 760 / 261,
  /** The whole side stretch, figure and reformer, tight (`side_w`; item 5b). */
  side: 600 / 417,
  /**
   * `side.png`: the same drawing padded so that, drawn centred and a little
   * wider than its disc (150 in 148), the whole figure shows inside it.
   */
  sideInDisc: 708 / 608,
  stretch: 1220 / 850,
  welcome: 853 / 1051,
} as const;

type KnownClass = "barre" | "mat" | "prenatal" | "reformer" | "senior";

/**
 * The studio's five classes, by a whole word of the name, so that neither
 * «Matinal» nor «Matías» is Mat. In this order: a «Mat Prenatal» is Prenatal.
 */
const knownWords: readonly [string, KnownClass][] = [
  ["prenatal", "prenatal"],
  ["60+", "senior"],
  ["barre", "barre"],
  ["reformer", "reformer"],
  ["mat", "mat"],
];

function knownClass(name: string): KnownClass | undefined {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9+]+/);
  return knownWords.find(([word]) => words.includes(word))?.[1];
}

const classDrawings: Record<KnownClass, number> = {
  barre: classBarre,
  mat: classMat,
  prenatal: classPrenatal,
  reformer: classReformer,
  senior: classSenior,
};

const generalDrawings = [
  classGeneral1,
  classGeneral2,
  classGeneral3,
  classGeneral4,
  classGeneral5,
] as const;

/**
 * The drawing of a class in its disc. A class outside the five takes a general
 * one, by the sum of its name's character codes: the same on every screen and
 * every phone. By the name because the history and the bookings carry no id.
 */
export function classThumbnail(classType: string): number {
  const known = knownClass(classType);
  if (known !== undefined) return classDrawings[known];
  let sum = 0;
  for (const letter of classType.trim().toLowerCase()) sum += letter.charCodeAt(0);
  return generalDrawings[sum % generalDrawings.length]!;
}

/** A class type's white drawing for the main card; the side stretch for any but Mat and Reformer. */
export function classFigureWhite(classType: string): number {
  const known = knownClass(classType);
  if (known === "mat") return cobraWhite;
  return known === "reformer" ? reformerWhite : sideWhite;
}
