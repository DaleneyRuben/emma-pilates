import type { Page } from "@playwright/test";
import {
  inlineLinkSizes,
  typeScale,
  type TypeStyle,
} from "../../src/components/ui/typography";

/**
 * The checker of the type scale and the colours for the running admin web,
 * applied to every visible text node of a page (follow-up 345).
 */

/** One visible text node, measured in the browser (see `collectTexts`). */
export type MeasuredText = {
  text: string;
  family: string;
  size: number;
  weight: number;
  color: string;
  background: string;
  opacity: number;
  upper: boolean;
  /** Inside a disabled control. */
  off: boolean;
  underlined: boolean;
};

const PLOMO = "rgb(74, 74, 74)";
const CACAO = "rgb(106, 70, 67)";
const PROFUNDO = "rgb(147, 97, 93)";
const ROJO = "rgb(160, 70, 64)";
const EMPOLVADO = "rgb(218, 189, 184)";
const SUAVE = "rgb(239, 225, 221)";
const LIGHT = new Set(["rgb(255, 253, 250)", "rgb(255, 255, 255)"]);

// What each text colour may never sit on (345, «Pairs that fail»). Light
// text needs Rosa profundo or cacao under it.
const FORBIDDEN: Record<string, readonly string[]> = {
  [PLOMO]: [PROFUNDO],
  [CACAO]: [PROFUNDO],
  [PROFUNDO]: [EMPOLVADO, SUAVE, PROFUNDO],
  [ROJO]: [EMPOLVADO, PROFUNDO],
};

function badPair({ color, background }: MeasuredText): boolean {
  return LIGHT.has(color)
    ? background !== PROFUNDO && background !== CACAO
    : (FORBIDDEN[color] ?? []).includes(background);
}

type Entry = [name: string, style: TypeStyle];
const styles = Object.entries(typeScale) as Entry[];

function sizesOf([name, style]: Entry, narrow: boolean): readonly number[] {
  if (name === "enlace-en-linea") return inlineLinkSizes;
  return [narrow && style.narrow !== undefined ? style.narrow : style.size];
}

const families = ["Oranienbaum", "Crimson Pro", "Fira Sans"] as const;

function matches(text: MeasuredText, family: string, narrow: boolean) {
  return (entry: Entry) => {
    const [, style] = entry;
    return (
      style.family === family &&
      style.weight === text.weight &&
      (style.upper ?? false) === text.upper &&
      sizesOf(entry, narrow).some((s) => Math.abs(s - text.size) < 0.5)
    );
  };
}

export function findTypeProblems(
  texts: MeasuredText[],
  narrow: boolean,
): { text: string; problems: string[] }[] {
  return texts.flatMap((text) => {
    const family =
      families.find((name) => text.family.includes(name)) ?? text.family;
    const problems: string[] = [];
    if (!styles.some(matches(text, family, narrow))) {
      problems.push(
        `off the scale (${family} ${text.size} ${text.weight}${text.upper ? " upper" : ""})`,
      );
    }
    if (!LIGHT.has(text.color) && FORBIDDEN[text.color] === undefined) {
      problems.push(`colour ${text.color}`);
    } else if (badPair(text)) {
      problems.push(`${text.color} on ${text.background}`);
    }
    // A control that is off is drawn at 40 %; nothing else is dimmed.
    if (text.opacity < 0.99 && !text.off) {
      problems.push(`opacity ${text.opacity.toFixed(2)}`);
    }
    if (text.underlined) problems.push("underlined (no link is, 345)");
    return problems.length ? [{ text: text.text, problems }] : [];
  });
}

/**
 * Measures every visible text node of the page: the computed family, size,
 * weight, colour, accumulated opacity, case, the first painted background
 * behind it, whether its control is off and whether it is underlined.
 */
export function collectTexts(page: Page): Promise<MeasuredText[]> {
  return page.evaluate(() => {
    const clear = (c: string) =>
      c === "rgba(0, 0, 0, 0)" || c === "transparent";
    // The painted ground: translucent layers (a row's hover fill, a scrim)
    // are blended over what is under them, as the eye sees them.
    const backgroundOf = (el: Element) => {
      const layers: number[][] = [];
      for (let e: Element | null = el; e; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor;
        if (!c || clear(c)) continue;
        const [r = 0, g = 0, b = 0, a = 1] = (c.match(/[\d.]+/g) ?? []).map(
          Number,
        );
        layers.push([r, g, b, a]);
        if (a >= 1) break;
      }
      let ground = [255, 255, 255];
      for (const [r = 0, g = 0, b = 0, a = 1] of layers.reverse()) {
        ground = [r, g, b].map((v, i) =>
          Math.round(v * a + ground[i]! * (1 - a)),
        );
      }
      return `rgb(${ground.join(", ")})`;
    };
    const opacityOf = (el: Element) => {
      let o = 1;
      for (let e: Element | null = el; e; e = e.parentElement) {
        o *= Number(getComputedStyle(e).opacity);
      }
      return o;
    };
    const underlined = (el: Element) => {
      let e: Element | null = el;
      for (let k = 0; e && k < 6; e = e.parentElement, k++) {
        if (getComputedStyle(e).textDecorationLine.includes("underline")) {
          return true;
        }
      }
      return false;
    };

    const out: MeasuredText[] = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent?.trim() ?? "";
      const el = node.parentElement;
      if (!text || !el || el.closest("script,style,svg,noscript")) continue;
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      // Skips hidden text and the 1 px screen-reader-only text.
      if (rect.width <= 1 || rect.height <= 1) continue;
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      // Text drawn fully transparent at rest (a slot's «+ 07:00» before
      // hover) is not seen.
      if (opacityOf(el) === 0) continue;
      out.push({
        text: text.slice(0, 50),
        family: cs.fontFamily,
        size: parseFloat(cs.fontSize),
        weight: Number(cs.fontWeight),
        color: cs.color,
        background: backgroundOf(el),
        opacity: opacityOf(el),
        upper: cs.textTransform === "uppercase",
        off: el.closest(":disabled, [aria-disabled=true]") !== null,
        underlined: underlined(el),
      });
    }
    return out;
  });
}
