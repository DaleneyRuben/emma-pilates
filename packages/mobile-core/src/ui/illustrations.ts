import { type ClassDrawingName, classDrawingName, knownClass } from "@pilates/api-contracts";

import classSenior from "../../assets/ill/clase-60.png";
import classBarre from "../../assets/ill/clase-barre.png";
import guestClass from "../../assets/ill/clase-de-invitada.png";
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
import home from "../../assets/ill/inicio.png";
import inviteFriend from "../../assets/ill/invita-a-una-amiga.png";
import paymentConfirmed from "../../assets/ill/pago-confirmado.png";
import paymentReview from "../../assets/ill/pago-en-revision.png";
import paymentReviewWide from "../../assets/ill/pago-en-revision-tableta.png";
import endedPlan from "../../assets/ill/plan-vencido.png";
import plank from "../../assets/ill/plank.png";
import plankWhite from "../../assets/ill/plank_w.png";
import rama from "../../assets/ill/rama.png";
import reformerWhite from "../../assets/ill/reformer_w.png";
import sideWhite from "../../assets/ill/side_w.png";
import emptyGeneral from "../../assets/ill/vacia-general.png";
import emptyHistory from "../../assets/ill/vacia-historial.png";

/**
 * The app's drawings, copied from `design/system/ill/`. Since follow-up 373 the
 * woman of the logo, in soft fills, stands on nine screens and each class has
 * its object; those files carry their own circle, leaves and dots.
 */
export const illustrations = {
  /** «Elige tu plan». */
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
  /** Every empty screen but a history. */
  emptyGeneral,
  /** «Todavía no tomaste clases». */
  emptyHistory,
  /** Mi plan's arch once the plan ended. */
  endedPlan,
  /** The guest's arch in Inicio. */
  guestClass,
  /** Inicio without a Plan. */
  home,
  /** «Invita a una amiga» and «Tus invitadas» while empty. */
  inviteFriend,
  /** «¡Pago confirmado!», with its confetti. */
  paymentConfirmed,
  /** «Tu pago está en revisión», cut at a phone's two edges. */
  paymentReview,
  /** The same with her whole figure, where it does not reach both edges. */
  paymentReviewWide,
  plank,
  plankWhite,
  rama,
  reformerWhite,
  sideWhite,
} as const;

/** Each file's width over its height, to size it from one side. */
export const illustrationAspect = {
  choosePlan: 970 / 598,
  cobra: 900 / 455,
  empty: 240 / 168,
  home: 648 / 466,
  inviteFriend: 634 / 429,
  paymentConfirmed: 688 / 541,
  plank: 640 / 597,
  rama: 360 / 642,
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
