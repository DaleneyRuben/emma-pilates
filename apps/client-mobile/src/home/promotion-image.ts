import type { PromotionImageSourceDto } from "@pilates/api-contracts";

// On a tablet's single column, Inicio's blocks under the promotion stop at
// 720 pt, the column's width (the promotion card spans its row, follow-up 320).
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

// Follow-up 320 (02Tv): room the viewer keeps under the image for the headline
// and the description.
const viewerCopyRoom = 110;

/**
 * The viewer's image at 16:9: as wide as the screen in portrait; in landscape
 * as wide as the height under the top row allows once the copy has its room.
 * `bodyHeight` is 0 until the body has been measured.
 */
export function viewerImageSize(screenWidth: number, bodyHeight: number) {
  const room = bodyHeight - viewerCopyRoom;
  const width = bodyHeight > 0 ? Math.min(screenWidth, Math.round((room * 16) / 9)) : screenWidth;
  return { height: Math.round((width * 9) / 16), width };
}
