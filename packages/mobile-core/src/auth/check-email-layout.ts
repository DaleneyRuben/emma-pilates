import { tabletMinimumWidth } from "../ui/tablet-layout";
import type { TextVariant } from "../ui/type-scale";

type Window = { height: number; insetTop: number; width: number };

type Look = { email: TextVariant; line: TextVariant; notice: TextVariant; title: TextVariant };

const phoneLook: Look = {
  email: "capa-18-600",
  line: "cuerpo-17",
  notice: "paso-15",
  title: "titulo-42",
};
const tabletLook: Look = {
  email: "correo-21",
  line: "cuerpo-20",
  notice: "cuerpo-17",
  title: "bienvenida-58",
};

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
      look: tabletLook,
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
    look: narrow ? { ...phoneLook, title: "titulo-36" as const } : phoneLook,
    side: narrow ? 20 : 24,
    tablet: false,
    titleTop: narrow ? 10 : 22,
  };
}
