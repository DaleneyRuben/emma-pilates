import { brand } from "@pilates/mobile-core";

export type LayerTone = "deep" | "light1" | "light2" | "light3" | "ground";

const lights = ["light1", "light2", "light3"] as const;

/** Each layer's colour; Plomo reads on every light one, white on the deep one. */
export const layerColors: Record<LayerTone, string> = {
  deep: brand.rosaProfundo,
  ground: brand.marfil,
  light1: brand.tint,
  light2: brand.rosaEmpolvado,
  light3: brand.arenaClara,
};

/** The light colour of a place in the pile, over and over. */
export const lightTone = (place: number): LayerTone => lights[place % lights.length]!;

/**
 * Follow-up 357: a Plan with a badge is deep, unless the one over it already
 * is; every other takes the light of its place, counting the deep ones, so two
 * layers that touch never share a colour.
 */
export function layerTones(badged: readonly boolean[]): LayerTone[] {
  const tones: LayerTone[] = [];
  badged.forEach((badge, place) => {
    tones.push(badge && tones[place - 1] !== "deep" ? "deep" : lightTone(place));
  });
  return tones;
}
