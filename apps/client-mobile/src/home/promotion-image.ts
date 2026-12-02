import type { PromotionImageSourceDto } from "@pilates/api-contracts";

// A tablet card stops at the 1440 px variant's 2× width so the image never
// upscales (UPL-002); Inicio's blocks line up with it.
export const promotionCardMaxWidth = 720;

export function choosePromotionImageSource(
  sources: readonly PromotionImageSourceDto[],
  cardWidth: number,
  pixelRatio: number,
): PromotionImageSourceDto | undefined {
  const needed = cardWidth * pixelRatio;
  const byWidth = [...sources].sort((a, b) => a.width - b.width);
  return byWidth.find((source) => source.width >= needed) ?? byWidth.at(-1);
}
