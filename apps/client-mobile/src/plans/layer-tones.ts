import { brand } from "@pilates/mobile-core";

export type LayerTone = "cream" | "ground" | "light" | "rose";

/** Each layer's colour (follow-ups 373 and 374), Plomo on all of them; a pair is a gradient. */
export const layerColors: Record<LayerTone, string | readonly [string, string]> = {
  cream: brand.nata,
  ground: brand.marfil,
  light: brand.white,
  rose: [brand.rosaEmpolvado, "#EAD5D0"],
};

/**
 * A Plan with a badge is rose, or white right under a rose one, where only its
 * badge tells it apart; the others are white, and cream right under a white
 * one, so two layers that touch never share a colour.
 */
export function layerTones(badged: readonly boolean[]): LayerTone[] {
  const tones: LayerTone[] = [];
  badged.forEach((badge, place) => {
    const over = tones[place - 1];
    if (badge) tones.push(over === "rose" ? "light" : "rose");
    else tones.push(over === "light" ? "cream" : "light");
  });
  return tones;
}

/** The three layers of «Muy pronto abrimos» and of the loading screen. */
export const threeTones = layerTones([false, true, false]);
