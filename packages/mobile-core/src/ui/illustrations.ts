import { type ClassDrawingName, classDrawingName, knownClass } from "@pilates/api-contracts";

import classSenior from "../../assets/ill/clase-60.png";
import classBarre from "../../assets/ill/clase-barre.png";
import guestClass from "../../assets/ill/clase-de-invitada.png";
import giftedMat from "../../assets/ill/clase-de-invitada-colchoneta.png";
import classGeneral1 from "../../assets/ill/clase-general-1.png";
import classGeneral2 from "../../assets/ill/clase-general-2.png";
import classGeneral3 from "../../assets/ill/clase-general-3.png";
import classGeneral4 from "../../assets/ill/clase-general-4.png";
import classGeneral5 from "../../assets/ill/clase-general-5.png";
import classMat from "../../assets/ill/clase-mat.png";
import classPrenatal from "../../assets/ill/clase-prenatal.png";
import classReformer from "../../assets/ill/clase-reformer.png";
import cobraWhite from "../../assets/ill/cobra_w.png";
import choosePlan from "../../assets/ill/elige-tu-plan.png";
import reformer from "../../assets/ill/elige-tu-plan-reformer.png";
import home from "../../assets/ill/inicio.png";
import inviteFriend from "../../assets/ill/invita-a-una-amiga.png";
import giftBox from "../../assets/ill/invita-a-una-amiga-regalo.png";
import paymentConfirmed from "../../assets/ill/pago-confirmado.png";
import ringClock from "../../assets/ill/pago-en-revision-aro.png";
import paymentReviewWide from "../../assets/ill/pago-en-revision-tableta.png";
import endedPlan from "../../assets/ill/plan-vencido.png";
import ballAndMat from "../../assets/ill/plan-vencido-pelota.png";
import plank from "../../assets/ill/plank.png";
import plankWhite from "../../assets/ill/plank_w.png";
import rama from "../../assets/ill/rama.png";
import reformerWhite from "../../assets/ill/reformer_w.png";
import sideWhite from "../../assets/ill/side_w.png";
import emptyGeneral from "../../assets/ill/vacia-general.png";
import emptyHistory from "../../assets/ill/vacia-historial.png";
import emptyObjects from "../../assets/ill/vacia-pelota.png";

/**
 * The app's drawings, copied from `design/system/ill/`. Each class has its
 * object (follow-up 373). Since follow-ups 380 and 381 a phone draws the woman
 * of the logo in Inicio and in «¡Pago confirmado!», and Pilates objects on the
 * rest; a tablet keeps her until the owner approves its boards.
 * These files carry their own circle, leaves and dots.
 */
export const illustrations = {
  /** Mi plan once the plan ended, on a phone. */
  ballAndMat,
  /** «Elige tu plan» on a tablet. */
  choosePlan,
  /** A class's drawing on a clear ground, filling its 48 pt disc. */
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
  /** The `_w` drawings are lines, for the main card. */
  cobraWhite,
  /** Every empty screen but a history, on a tablet. */
  emptyGeneral,
  /** «Todavía no tomaste clases», on a tablet. */
  emptyHistory,
  /** Every empty screen on a phone; `StateScreen` picks it. */
  emptyObjects,
  /** Mi plan's arch once the plan ended, on a tablet. */
  endedPlan,
  /** «Invita a una amiga», and «Tus invitadas» while empty, on a phone. */
  giftBox,
  /** The guest's Inicio on a phone. */
  giftedMat,
  /** The guest's arch in Inicio, on a tablet. */
  guestClass,
  /** Inicio without a Plan. */
  home,
  /** «Invita a una amiga» and «Tus invitadas» while empty, on a tablet. */
  inviteFriend,
  /** «¡Pago confirmado!», with its confetti. */
  paymentConfirmed,
  /** «Tu pago está en revisión» on a tablet. */
  paymentReviewWide,
  plank,
  plankWhite,
  rama,
  /** «Elige tu plan» on a phone. */
  reformer,
  reformerWhite,
  /** «Tu pago está en revisión» on a phone. */
  ringClock,
  sideWhite,
} as const;

/** Each file's width over its height, to size it from one side. */
export const illustrationAspect = {
  ballAndMat: 1,
  choosePlan: 970 / 598,
  cobra: 900 / 455,
  empty: 240 / 168,
  giftBox: 340 / 244,
  giftedMat: 296 / 236,
  home: 648 / 466,
  inviteFriend: 634 / 429,
  paymentConfirmed: 688 / 541,
  plank: 640 / 597,
  rama: 360 / 642,
  reformer: 252 / 204,
  ringClock: 330 / 272,
  /** The whole side stretch, figure and reformer, tight (item 5b). */
  side: 600 / 417,
} as const;

const classDrawings: Record<ClassDrawingName, number> = {
  barre: classBarre,
  general1: classGeneral1,
  general2: classGeneral2,
  general3: classGeneral3,
  general4: classGeneral4,
  general5: classGeneral5,
  mat: classMat,
  prenatal: classPrenatal,
  reformer: classReformer,
  senior: classSenior,
};

/** The drawing of a class in its disc; see `classDrawingName`. */
export function classThumbnail(classType: string): number {
  return classDrawings[classDrawingName(classType)];
}

/** A class type's white drawing for the main card; the side stretch for any but Mat and Reformer. */
export function classFigureWhite(classType: string): number {
  const known = knownClass(classType);
  if (known === "mat") return cobraWhite;
  return known === "reformer" ? reformerWhite : sideWhite;
}
