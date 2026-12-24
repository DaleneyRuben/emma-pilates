import { illustrationAspect, type TextVariant } from "@pilates/mobile-core";

type Window = {
  fontScale: number;
  height: number;
  insetBottom: number;
  insetTop: number;
  width: number;
};

/** `friend-whole.png` is 1800 wide; its mat spans 14 to 1784 and its foot is at 893. */
const file = { foot: 893, matEnd: 1784, matWidth: 1770, width: 1800 };
/** Text grows to 1.3 at most, and the title to 1.1. */
const textCap = 1.3;
export const titleCap = 1.1;
/** Under this the figure stops shrinking and the page scrolls. */
const smallestCircle = 120;

type Sheet = {
  /** The least room between the rows and the button. */
  buttonGap: number;
  branch: { right: number; top: number; width: number } | undefined;
  /** The circle's diameter over the mat's width. */
  circle: number;
  foot: number;
  /** The air over the drawing against the air under it, and the least of each. */
  gaps: readonly [number, number];
  mat: number;
  padding: number;
  size: "stage" | "tall";
  title: TextVariant;
  titleHeight: number;
  titleTop: number;
};

function sheetFor({ fontScale, height, width }: Window, wide: boolean): Sheet {
  if (wide) {
    const lying = width > height;
    return {
      branch: { right: -26, top: 39, width: 146 },
      buttonGap: lying ? 31 : 51,
      circle: lying ? 336 / 490 : 460 / 640,
      foot: lying ? 22 : 42,
      gaps: lying ? [53, 48] : [126, 74],
      mat: lying ? Math.min(490, width * 0.41) : width * 0.8,
      padding: 24,
      size: "tall",
      title: lying ? "titulo-62" : "titulo-78",
      titleHeight: lying ? 68 : 162,
      titleTop: lying ? 38 : 96,
    };
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const largeType = fontScale > 1.2;
  return {
    branch: narrow ? { right: -8, top: 12, width: 47 } : { right: -12, top: 34, width: 69 },
    buttonGap: short ? 9 : 43,
    circle: narrow ? 168 / 288 : largeType ? 226 / 358 : 244 / 358,
    foot: short ? 14 : 42,
    gaps: short ? [40, 26] : [63, 50],
    mat: width - 32,
    padding: short ? 10 : 16,
    size: "stage",
    title: narrow ? "titulo-34" : "titulo-44",
    titleHeight: narrow ? 70 : 92,
    titleTop: short ? 14 : largeType ? 29 : 41,
  };
}

/**
 * «Tu pago está en revisión» (follow-up 362): title, line, circle, friend, mat
 * and button share the screen's middle. The layer stays at the foot; the
 * drawing takes the air between, and shrinks before the page scrolls.
 */
export function reviewLayout(window: Window, wide = false) {
  const { fontScale, height, insetBottom, insetTop, width } = window;
  const sheet = sheetFor(window, wide);
  const lying = wide && width > height;
  const text = Math.min(fontScale, textCap);
  const lineSize = wide ? 20 : width < 360 ? 16 : 17;
  const titleTop = insetTop + sheet.titleTop;
  const lineTop = height < 740 && !wide ? 8 : 12;
  const words =
    titleTop +
    sheet.titleHeight * Math.min(fontScale, titleCap) +
    lineTop +
    lineSize * 1.4 * text * (lying ? 1 : 2);
  const foot = Math.max(insetBottom + 8, sheet.foot);
  const row = Math.max(46, (wide ? 18 : 16) * 1.3 * text + 12);
  const layer =
    sheet.padding + row * 2 + 1 + sheet.buttonGap + (sheet.size === "tall" ? 60 : 54) + foot;
  const least = sheet.gaps.map((gap) => gap * 0.4) as [number, number];
  const room = height - words - layer - least[0] - least[1];
  const circle = Math.max(smallestCircle, Math.min(sheet.mat * sheet.circle, room));
  const scale = circle / sheet.circle / file.matWidth;
  return {
    branch: sheet.branch,
    buttonGap: sheet.buttonGap,
    buttonSize: sheet.size,
    circle: { left: (width - circle) / 2, size: circle },
    /** The figure is drawn in a mirror, so its mat starts at the file's other end. */
    figure: {
      height: (file.width / illustrationAspect.friendWhole) * scale,
      left: (width - file.matWidth * scale) / 2 - (file.width - file.matEnd) * scale,
      top: circle - file.foot * scale,
      width: file.width * scale,
    },
    foot,
    gaps: sheet.gaps,
    least,
    line: (wide ? "cuerpo-20" : width < 360 ? "capa-16" : "cuerpo-17") as TextVariant,
    lineTop,
    /** On a lying tablet the title and the line are one row each. */
    oneRow: lying,
    padding: sheet.padding,
    radius: wide ? 40 : 32,
    title: sheet.title,
    titleTop,
  };
}
