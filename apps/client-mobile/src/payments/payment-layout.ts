import { tabletMinimumWidth, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;
/** The type size from which a line and the receipt's row stack. */
const largeTypeScale = 1.2;
/** How much of a layer the next one covers, as round as its corners. */
export const paymentLayerRadius = 44;

type Look = {
  amount: TextVariant;
  deadline: TextVariant;
  line: TextVariant;
  /** Each step's title. */
  step: TextVariant;
};

const phoneLook: Look = {
  amount: "titulo-56",
  deadline: "capa-15-600",
  line: "cuerpo",
  step: "capa-titulo-20",
};

/**
 * The payment in layers (follow-up 361, «Pago» and «Regulariza tu pago»): the
 * amount on the ground, then the QR, the receipt and the button, each one a
 * layer over the end of the one before.
 */
export function paymentLayout({ fontScale, height, insetTop, width }: Window) {
  const backTop = insetTop + topPadding;
  const type = Math.min(fontScale, 1.3);
  if (width >= tabletMinimumWidth) {
    const shared = {
      backTop,
      branch: { right: -20, top: backTop + 56, width: 128 },
      stacked: false,
      type,
    } as const;
    if (width > height) {
      // Held sideways: the amount stays on the left, and the layers scroll on a panel.
      const panelLeft = Math.round(width * 0.4941);
      return {
        ...shared,
        contentTop: backTop + 52,
        layer: { bottom: 60, first: 24, last: 14, margin: 48, row: 88, top: 0 },
        look: {
          ...phoneLook,
          amount: "titulo-92",
          deadline: "capa-18-600",
          line: "cuerpo-18",
          step: "capa-titulo-22",
        } as Look,
        margin: 64,
        panelLeft,
        qr: 232,
        words: panelLeft - 64 - 40,
      };
    }
    const margin = Math.max((width - 520) / 2, 40);
    return {
      ...shared,
      contentTop: backTop + 60,
      layer: { bottom: 84, first: 36, last: 22, margin, row: 110, top: 52 },
      look: {
        ...phoneLook,
        amount: "titulo-76",
        deadline: "capa-18-600",
        line: "cuerpo-18",
        step: "capa-titulo-24",
      } as Look,
      margin,
      panelLeft: undefined,
      qr: 256,
      words: width - 2 * margin,
    };
  }
  const narrow = width < 360;
  const margin = narrow ? 20 : 24;
  return {
    backTop,
    branch: narrow ? { right: -20, top: 10, width: 96 } : undefined,
    contentTop: backTop + 48,
    layer: { bottom: 60, first: 24, last: 14, margin, row: 88, top: 20 },
    look: narrow ? { ...phoneLook, amount: "titulo-46" as const } : phoneLook,
    margin,
    panelLeft: undefined,
    qr: narrow ? 138 : 146,
    stacked: narrow || fontScale > largeTypeScale,
    type,
    words: width - 2 * margin,
  };
}

export type PaymentLayout = ReturnType<typeof paymentLayout>;

/** About how wide a letter of the plan's line is, for each point of its size. */
const letterWidth = 0.455;

/**
 * «Plan Trimestral 36 clases · empieza hoy», or its two parts one under the
 * other where the line has no room for both.
 */
export function planLines(
  planName: string | undefined,
  extra: string | null,
  { look, type, words }: Pick<PaymentLayout, "look" | "type" | "words">,
): string[] {
  const parts = [planName === undefined ? null : `Plan ${planName}`, extra].filter(
    (part) => part !== null,
  );
  const whole = parts.join(" · ");
  const size = look.line === "cuerpo-18" ? 18 : 15;
  const capital = (part: string) => part.charAt(0).toUpperCase() + part.slice(1);
  if (whole.length * letterWidth * size * type > words) return parts.map(capital);
  return whole === "" ? [] : [capital(whole)];
}

/** What the one solid button does next: her photo first, saved QR or not. */
export function paymentStep({
  hasPhoto,
  saved,
  uploading,
}: {
  hasPhoto: boolean;
  saved: boolean;
  uploading: boolean;
}): "choose" | "save" | "send" {
  if (hasPhoto || uploading) return "send";
  return saved ? "choose" : "save";
}
