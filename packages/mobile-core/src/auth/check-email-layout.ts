import { tabletMinimumWidth } from "../ui/tablet-layout";
import type { TextVariant } from "../ui/type-scale";

type Window = { height: number; insetTop: number; width: number };

/**
 * «Revisa tu correo» (follow-up 361, 14B): the email over its words, with the
 * button at a phone's foot and right under them on a tablet; held sideways,
 * the email stands beside them.
 */
export function checkEmailLayout({ height, insetTop, width }: Window) {
  // What `Screen` leaves between the status bar and a screen's back control.
  const backTop = insetTop + 16;
  if (width >= tabletMinimumWidth) {
    const lying = width > height;
    return {
      backTop,
      branch: { right: -20, top: backTop + 60, width: 128 },
      contentTop: lying ? 60 : backTop + 140,
      drawing: 480,
      footBottom: 36,
      lying,
      title: "momento-tableta" as TextVariant,
      side: lying ? 80 : (width - 520) / 2,
      tablet: true,
      titleTop: 22,
    };
  }
  const narrow = width < 360;
  return {
    backTop,
    branch: narrow ? { right: -20, top: 10, width: 96 } : undefined,
    contentTop: backTop + (narrow ? 50 : 48),
    drawing: narrow ? 264 : 342,
    footBottom: narrow ? 20 : 36,
    lying: false,
    title: (narrow ? "titulo-pagina" : "momento") as TextVariant,
    side: narrow ? 20 : 24,
    tablet: false,
    titleTop: narrow ? 10 : 22,
  };
}
