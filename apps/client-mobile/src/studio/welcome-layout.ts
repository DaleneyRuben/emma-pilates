import { maxTextScale, tabletMinimumWidth, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

type Disc = { left: number; size: number; top: number };
type StepText = {
  align: "center" | "left" | "right";
  /** None under a disc: the words take what they need. */
  height?: number;
  left: number;
  top: number;
  width: number;
};

/** The button, 460 pt wide, and its side margins. */
const tabletFooter = 460 + 32;
/** An upright tablet this tall takes the steps as drawn; a shorter one, closer. */
const tallTablet = 1250;
/** The type size from which the title takes three lines and the steps part. */
const largeTypeScale = 1.05;
/** The space over the first disc and between them grows when they are two. */
const twoSteps = { lead: 36 / 118, step: 170 / 140 };

const round = Math.round;

/** The discs down one column, left and right in turn, with their words beside. */
function downwards(
  {
    gap,
    lead,
    margin,
    size,
    step,
  }: { gap: number; lead: number; margin: number; size: number; step: number },
  width: number,
  count: number,
) {
  const apart = count < 3 ? round(step * twoSteps.step) : step;
  const first = lead + (count < 3 ? round(size * twoSteps.lead) : 0);
  const discs: Disc[] = [];
  const texts: StepText[] = [];
  // The words may run a little over the margin across from their disc.
  const words = width - 2 * margin - size - gap + (margin < 30 ? 8 : 0);
  for (let index = 0; index < count; index += 1) {
    const right = index % 2 === 1;
    const top = first + index * apart;
    const height = apart - 6;
    discs.push({ left: right ? width - margin - size : margin, size, top });
    texts.push({
      align: right ? "right" : "left",
      height,
      left: right ? width - margin - size - gap - words : margin + size + gap,
      top: top + size / 2 - height / 2,
      width: words,
    });
  }
  const at = discs.map(({ left, top }) => ({ x: left + size / 2, y: top + size / 2 }));
  let path = "";
  at.forEach(({ x, y }, index) => {
    const before = at[index - 1];
    path +=
      before === undefined
        ? `M-20 ${round(y - size * 0.6)}C${round(x / 2)} ${round(y - size * 0.75)} ${x} ${round(y - size / 2)} ${x} ${y}`
        : `C${before.x} ${round(before.y + apart * 0.7)} ${x} ${round(y - apart * 0.7)} ${x} ${y}`;
  });
  return { discs, height: first + (count - 1) * apart + size, path, texts };
}

/** Under a disc: two lines of title and two of detail, 118 pt at the usual type, and their gap. */
const words = { gap: 4, lines: 118, room: 130 };

/** What those words take over their room with large type (5-23). */
function wordsOver(fontScale: number) {
  const height = words.gap + words.lines * Math.min(fontScale, maxTextScale);
  return Math.max(0, Math.ceil(height) - words.room);
}

/** The discs across a tablet on its side, the middle one lower, with their words under them. */
function across(width: number, count: number, over: number) {
  const size = 184;
  const lead = 30;
  const apart = Math.min(360, (width - size) / 2 - 48);
  const at = Array.from({ length: count }, (_, index) => ({
    x: width / 2 + (index - (count - 1) / 2) * apart,
    y: lead + size / 2 + (index % 2 === 1 ? 50 : 0),
  }));
  let path = "";
  at.forEach(({ x, y }, index) => {
    const before = at[index - 1];
    if (before === undefined) {
      path += `M-20 ${y + 70}C${round(x * 0.34)} ${y + 90} ${round(x * 0.59)} ${y - 10} ${x} ${y}`;
    } else {
      const falls = y > before.y;
      path += `C${before.x + (falls ? 130 : 150)} ${before.y + (falls ? 10 : -10)} ${x - (falls ? 150 : 130)} ${y + 10} ${x} ${y}`;
    }
  });
  return {
    discs: at.map(({ x, y }) => ({ left: x - size / 2, size, top: y - size / 2 })),
    height: lead + 50 + size + 18 + words.room + over,
    path,
    texts: at.map(({ x, y }) => ({
      align: "center" as const,
      left: x - 140,
      top: y + size / 2 + 18,
      width: 280,
    })),
  };
}

/** The road's width, on a phone and on a tablet. */
const road = { phone: 12, tablet: 18 };
/** «Bienvenida a Emma» at the size of a moment. */
const titleWidth = 334;

/**
 * The welcome (follow-up 361): the greeting, then a road through one disc for
 * each step. Every measure but `top` starts under the greeting; `top` is the
 * greeting's own, from the top of the screen.
 */
export function welcomeLayout({ fontScale, height, insetTop, width }: Window, steps: number) {
  if (width >= tabletMinimumWidth) {
    const shared = {
      detail: "cuerpo" as TextVariant,
      road: road.tablet,
      title: "momento-tableta" as TextVariant,
      branch: { right: -34, top: insetTop + 6, width: 190 },
      footer: { bottom: 28, width: tabletFooter },
      lines: 2,
    } as const;
    const over = wordsOver(fontScale);
    return width > height
      ? {
          ...shared,
          ...across(width, steps, over),
          centred: true,
          margin: 97,
          // Large words take their room from here: both buttons stay in sight.
          top: insetTop + 48 - over,
        }
      : {
          ...shared,
          ...downwards(
            { gap: 40, lead: 86, margin: 90, size: 204, step: height < tallTablet ? 230 : 250 },
            width,
            steps,
          ),
          centred: false,
          footer: { bottom: 44, width: tabletFooter },
          margin: 90,
          top: insetTop + 72,
        };
  }
  const narrow = width < 360;
  const shared = {
    detail: (narrow ? "compacto" : "cuerpo") as TextVariant,
    road: road.phone,
    // Its own place on the ground, but smaller where the title reaches it.
    branch: width < 375 ? { right: -20, top: insetTop + 14, width: 64 } : undefined,
    centred: false,
    footer: { bottom: 20, width: undefined },
    top: insetTop + (narrow ? 18 : 32),
  } as const;
  const large = fontScale > largeTypeScale;
  if (large) {
    return {
      ...shared,
      ...downwards(
        narrow
          ? { gap: 14, lead: 30, margin: 16, size: 88, step: 176 }
          : { gap: 18, lead: 42, margin: 20, size: 108, step: 192 },
        width,
        steps,
      ),
      lines: 3,
      margin: narrow ? 20 : 24,
      title: (narrow ? "titulo-pagina" : "momento") as TextVariant,
    };
  }
  return narrow
    ? {
        ...shared,
        ...downwards({ gap: 16, lead: 22, margin: 20, size: 96, step: 118 }, width, steps),
        lines: 2,
        margin: 20,
        title: "titulo-pagina" as TextVariant,
      }
    : {
        ...shared,
        ...downwards({ gap: 24, lead: 47, margin: 24, size: 118, step: 140 }, width, steps),
        lines: 2,
        margin: 24,
        // Its first line stays whole on a phone narrower than the sheet's.
        title: (titleWidth * fontScale > width - 48 ? "titulo-pagina" : "momento") as TextVariant,
      };
}

export type WelcomeLayout = ReturnType<typeof welcomeLayout>;
